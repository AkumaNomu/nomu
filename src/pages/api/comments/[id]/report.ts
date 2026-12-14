import type { APIRoute } from 'astro';
import { isDatabaseConfigured } from '../../../../lib/server/config';
import { json, readPayload, rejectCrossOrigin } from '../../../../lib/server/http';
import { neonPool } from '../../../../lib/server/neon-auth';
import { enforceRateLimit } from '../../../../lib/server/rate-limit';
import { validCommentReport, validUuid } from '../../../../lib/security/validation';

export const prerender = false;

export const POST: APIRoute = async (context) => {
  if (rejectCrossOrigin(context)) return json({ error: 'Invalid request origin.' }, 403);
  const id = context.params.id;
  if (!validUuid(id)) {
    return json({ error: 'Invalid comment.' }, 400);
  }
  if (!isDatabaseConfigured()) return json({ error: 'Reporting is temporarily unavailable.' }, 503);
  const limited = await enforceRateLimit(context, { scope: 'comment-report-ip', limit: 5, windowSeconds: 60 * 60 });
  if (limited) return limited;
  const payload = await readPayload(context, 3000);
  if (!validCommentReport(payload)) return json({ error: 'Choose a report reason and keep details under 500 characters.' }, 400);

  try {
    const { rowCount } = await neonPool().query(
      `insert into public.nomu_comment_reports(comment_id, post_slug, comment_body, reason, details)
       select id, post_slug, body, $2, $3
       from public.nomu_comments
       where id = $1 and status = 'published'`,
      [id, payload.reason, payload.details?.trim() ?? '']
    );
    if (!rowCount) return json({ error: 'Comment not found.' }, 404);
    return json({ ok: true }, 201);
  } catch {
    return json({ error: 'Could not submit the report.' }, 500);
  }
};
