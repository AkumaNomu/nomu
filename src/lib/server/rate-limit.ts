import { createHmac } from 'node:crypto';
import type { APIContext } from 'astro';
import { neonPool } from './neon-auth';

type RateLimitOptions = {
  /** Stable route label, e.g. "login-ip". */
  scope: string;
  /** Authenticated account ID, when adding an account-keyed limit. */
  userId?: string;
  limit: number;
  windowSeconds: number;
};

function fingerprint(scope: string, subject: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error('Rate limit key is not configured.');
  const key = createHmac('sha256', secret).update('nomu-rate-limit-key-v1').digest();
  return createHmac('sha256', key)
    .update(`${scope}\0${subject}`)
    .digest('hex');
}

function limitedResponse(retryAfter: number, limit: number) {
  return new Response(JSON.stringify({ error: 'Please wait before trying again.' }), {
    status: 429,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
      'retry-after': String(retryAfter),
      'x-ratelimit-limit': String(limit),
      'x-ratelimit-remaining': '0'
    }
  });
}

/**
 * Atomically increments a Postgres fixed-window counter. It fails closed if the
 * database, trusted client address, or secret is unavailable; no process-local
 * state or caller-supplied forwarding header is used.
 */
export async function enforceRateLimit(context: APIContext, options: RateLimitOptions): Promise<Response | null> {
  if (!Number.isInteger(options.limit) || options.limit < 1 || !Number.isInteger(options.windowSeconds) || options.windowSeconds < 1) {
    return new Response(JSON.stringify({ error: 'Rate limit is unavailable.' }), {
      status: 503,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' }
    });
  }
  if (!context.clientAddress) {
    return new Response(JSON.stringify({ error: 'Rate limit is unavailable.' }), {
      status: 503,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' }
    });
  }

  try {
    const subject = options.userId ? `user:${options.userId}` : `ip:${context.clientAddress}`;
    const key = fingerprint(options.scope, subject);
    const { rows } = await neonPool().query<{ hits: number; retry_after: number }>(
      `insert into public.nomu_rate_limits(bucket_key, window_started_at, hits)
       values ($1, clock_timestamp(), 1)
       on conflict (bucket_key) do update set
         window_started_at = case
           when public.nomu_rate_limits.window_started_at <= clock_timestamp() - ($2 * interval '1 second')
             then clock_timestamp()
           else public.nomu_rate_limits.window_started_at
         end,
         hits = case
           when public.nomu_rate_limits.window_started_at <= clock_timestamp() - ($2 * interval '1 second')
             then 1
           else least(public.nomu_rate_limits.hits + 1, $3)
         end
       returning hits,
         greatest(1, ceil(extract(epoch from (window_started_at + ($2 * interval '1 second') - clock_timestamp())))::integer) as retry_after`,
      [key, options.windowSeconds, options.limit + 1]
    );

    const row = rows[0];
    if (!row) throw new Error('Rate limit query returned no row.');
    if (row.hits > options.limit) return limitedResponse(row.retry_after, options.limit);

    // Opportunistically trim expired keys without scanning on every request.
    if (row.hits === 1 && Math.random() < 0.01) {
      await neonPool().query("delete from public.nomu_rate_limits where window_started_at < now() - interval '48 hours'");
    }
    return null;
  } catch {
    return new Response(JSON.stringify({ error: 'Rate limiting is temporarily unavailable.' }), {
      status: 503,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' }
    });
  }
}
