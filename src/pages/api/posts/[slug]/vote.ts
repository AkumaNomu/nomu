import type { APIRoute } from 'astro';
import { validSlug } from '../../../../lib/security/validation';
import { isDatabaseConfigured } from '../../../../lib/server/config';
import { requireActiveProfile } from '../../../../lib/server/auth';
import { neonPool } from '../../../../lib/server/neon-auth';
import { json, rejectCrossOrigin, readPayload } from '../../../../lib/server/http';
import { enforceRateLimit } from '../../../../lib/server/rate-limit';
export const prerender = false;

export const POST: APIRoute = async (context) => {
  if (rejectCrossOrigin(context)) return json({ error: 'Invalid request origin.' }, 403);
  const slug = context.params.slug;
  if (!validSlug(slug)) return json({ error: 'Invalid post.' }, 400);
  if (!isDatabaseConfigured()) return json({ error: 'Community not configured.' }, 503);
  const ipLimited = await enforceRateLimit(context, { scope: 'vote-ip', limit: 120, windowSeconds: 60 });
  if (ipLimited) return ipLimited;
  const user = await requireActiveProfile(context);
  if (!user) return json({ error: 'Log in to vote.' }, 401);
  const userLimited = await enforceRateLimit(context, { scope: 'vote-user', userId: user.id, limit: 30, windowSeconds: 60 });
  if (userLimited) return userLimited;
  const body = await readPayload(context);
  if (typeof body?.voted !== 'boolean') return json({ error: 'Specify the desired vote state.' }, 400);
  try {
    const client = await neonPool().connect();
    try {
      await client.query('begin');
      const { rowCount } = await client.query('select slug from public.nomu_posts where slug = $1 and active = true for share', [slug]);
      if (!rowCount) { await client.query('rollback'); return json({ error: 'Post not found.' }, 404); }
      if (body.voted) {
        await client.query('insert into public.nomu_votes(post_slug, user_id) values ($1, $2) on conflict do nothing', [slug, user.id]);
      } else {
        await client.query('delete from public.nomu_votes where post_slug = $1 and user_id = $2', [slug, user.id]);
      }
      await client.query('commit');
      return json({ voted: body.voted });
    } catch (error) { await client.query('rollback'); throw error; }
    finally { client.release(); }
  } catch {
    return json({ error: 'Unable to save vote.' }, 500);
  }
};
