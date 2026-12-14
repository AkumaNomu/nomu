import type { APIRoute } from 'astro';
import { isDatabaseConfigured } from '../../../../lib/server/config';
import { requireActiveProfile } from '../../../../lib/server/auth';
import { neonPool } from '../../../../lib/server/neon-auth';
import { json, rejectCrossOrigin } from '../../../../lib/server/http';
import { enforceRateLimit } from '../../../../lib/server/rate-limit';
import { validUuid } from '../../../../lib/security/validation';
export const prerender = false;
export const DELETE: APIRoute = async (context) => {
  if (rejectCrossOrigin(context)) return json({ error: 'Invalid request origin.' }, 403);
  const id = context.params.id;
  if (!validUuid(id)) return json({ error: 'Invalid comment.' }, 400);
  if (!isDatabaseConfigured()) return json({ error: 'Community not configured.' }, 503);
  const ipLimited = await enforceRateLimit(context, { scope: 'comment-delete-ip', limit: 20, windowSeconds: 60 });
  if (ipLimited) return ipLimited;
  const actor = await requireActiveProfile(context);
  if (!actor) return json({ error: 'Log in.' }, 401);
  const userLimited = await enforceRateLimit(context, { scope: 'comment-delete-user', userId: actor.id, limit: 10, windowSeconds: 60 });
  if (userLimited) return userLimited;
  try {
    const { rows } = await neonPool().query<{ author_id: string }>('select author_id from public.nomu_comments where id = $1', [id]);
    const comment = rows[0];
    if (!comment) return json({ error: 'Not found.' }, 404);
    if (comment.author_id !== actor.id && actor.role !== 'admin') return json({ error: 'Forbidden.' }, 403);
    await neonPool().query('delete from public.nomu_comments where id = $1', [id]);
    return json({ ok: true });
  } catch { return json({ error: 'Could not delete comment.' }, 500); }
};
