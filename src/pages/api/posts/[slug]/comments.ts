import type { APIRoute } from 'astro';
import { validSlug, validComment } from '../../../../lib/security/validation';
import { isDatabaseConfigured } from '../../../../lib/server/config';
import { requireActiveProfile } from '../../../../lib/server/auth';
import { neonPool } from '../../../../lib/server/neon-auth';
import { json, rejectCrossOrigin, readPayload } from '../../../../lib/server/http';
import { enforceRateLimit } from '../../../../lib/server/rate-limit';
export const prerender = false;

export const GET: APIRoute = async (context) => {
  const slug = context.params.slug;
  if (!validSlug(slug)) return json({ error: 'Invalid post.' }, 400);
  if (!isDatabaseConfigured()) return json({ configured: false, comments: [] });
  try {
    const { rows } = await neonPool().query(
      `select c.id, c.author_id as "authorId", p.username, c.body, c.created_at as "createdAt"
       from public.nomu_comments c join public.nomu_profiles p on p.id = c.author_id
       where c.post_slug = $1 and c.status = 'published'
       order by c.created_at desc limit 50`, [slug]
    );
    return json({ configured: true, comments: rows });
  } catch { return json({ error: 'Could not retrieve comments.' }, 500); }
};

export const POST: APIRoute = async (context) => {
  if (rejectCrossOrigin(context)) return json({ error: 'Invalid request origin.' }, 403);
  const slug = context.params.slug;
  if (!validSlug(slug)) return json({ error: 'Invalid post.' }, 400);
  if (!isDatabaseConfigured()) return json({ error: 'Community not configured.' }, 503);
  const ipLimited = await enforceRateLimit(context, { scope: 'comment-ip', limit: 12, windowSeconds: 10 * 60 });
  if (ipLimited) return ipLimited;
  const user = await requireActiveProfile(context);
  if (!user) return json({ error: 'Log in to comment.' }, 401);
  const userLimited = await enforceRateLimit(context, { scope: 'comment-user', userId: user.id, limit: 5, windowSeconds: 10 * 60 });
  if (userLimited) return userLimited;
  const body = await readPayload(context);
  if (!validComment(body?.body)) return json({ error: 'Comment must be 3–1500 characters.' }, 400);
  const client = await neonPool().connect();
  try {
    await client.query('begin');
    const { rowCount } = await client.query('select slug from public.nomu_posts where slug = $1 and active = true for share', [slug]);
    if (!rowCount) { await client.query('rollback'); return json({ error: 'Post not found.' }, 404); }
    await client.query("insert into public.nomu_comment_limits(user_id, last_created_at) values ($1, now() - interval '31 seconds') on conflict do nothing", [user.id]);
    const { rows } = await client.query<{ last_created_at: Date }>('select last_created_at from public.nomu_comment_limits where user_id = $1 for update', [user.id]);
    if (Date.now() - new Date(rows[0]!.last_created_at).getTime() < 30_000) {
      await client.query('rollback');
      return json({ error: 'Please wait 30 seconds between comments.' }, 429);
    }
    await client.query('insert into public.nomu_comments(post_slug, author_id, body) values ($1, $2, $3)', [slug, user.id, (body.body as string).trim()]);
    await client.query('update public.nomu_comment_limits set last_created_at = now() where user_id = $1', [user.id]);
    await client.query('commit');
    return json({ ok: true }, 201);
  } catch {
    await client.query('rollback');
    return json({ error: 'Could not publish comment.' }, 500);
  } finally { client.release(); }
};
