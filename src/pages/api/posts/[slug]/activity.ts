import type { APIRoute } from 'astro';
import { validSlug } from '../../../../lib/security/validation';
import { isDatabaseConfigured } from '../../../../lib/server/config';
import { requireUser } from '../../../../lib/server/auth';
import { neonPool } from '../../../../lib/server/neon-auth';
import { json } from '../../../../lib/server/http';
export const prerender = false;

export const GET: APIRoute = async (context) => {
  const slug = context.params.slug;
  if (!validSlug(slug)) return json({ error: 'Invalid post.' }, 400);
  if (!isDatabaseConfigured()) return json({ configured: false, upvotes: 0, commentCount: 0, voted: false });
  try {
    const user = await requireUser(context);
    const { rows } = await neonPool().query<{ upvotes: string; comment_count: string; voted: boolean }>(
      `select
        (select count(*) from public.nomu_votes v where v.post_slug = p.slug) as upvotes,
        (select count(*) from public.nomu_comments c where c.post_slug = p.slug and c.status = 'published') as comment_count,
        exists(select 1 from public.nomu_votes v where v.post_slug = p.slug and v.user_id = $2) as voted
       from public.nomu_posts p where p.slug = $1 and p.active = true`, [slug, user?.id ?? null]
    );
    const activity = rows[0];
    if (!activity) return json({ error: 'Post not found.' }, 404);
    return json({ configured: true, upvotes: Number(activity.upvotes), commentCount: Number(activity.comment_count), voted: activity.voted });
  } catch {
    return json({ error: 'Could not read activity.' }, 500);
  }
};
