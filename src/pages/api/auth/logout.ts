import type { APIRoute } from 'astro';
import { json, rejectCrossOrigin } from '../../../lib/server/http';
import { auth } from '../../../lib/server/neon-auth';
export const prerender = false;
export const POST: APIRoute = async (context) => {
  if (rejectCrossOrigin(context)) return json({ error: 'Invalid request origin.' }, 403);
  if (!auth) return json({ ok: true });
  return auth.api.signOut({ headers: context.request.headers, asResponse: true });
};
