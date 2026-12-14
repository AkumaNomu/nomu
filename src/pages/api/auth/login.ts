import type { APIRoute } from 'astro';
import { normalizeUsername, validUsername } from '../../../lib/security/validation';
import { json, rejectCrossOrigin, readPayload } from '../../../lib/server/http';
import { auth, isNeonConfigured, neonPool } from '../../../lib/server/neon-auth';
import { enforceRateLimit } from '../../../lib/server/rate-limit';
export const prerender = false;
export const POST: APIRoute = async (context) => {
  if (rejectCrossOrigin(context)) return json({ error: 'Invalid request origin.' }, 403);
  if (!auth || !isNeonConfigured) return json({ error: 'Community backend is not configured.' }, 503);
  const limited = await enforceRateLimit(context, { scope: 'login-ip', limit: 10, windowSeconds: 15 * 60 });
  if (limited) return limited;
  const body = await readPayload(context);
  const username = normalizeUsername(body?.username);
  if (!validUsername(username) || typeof body?.password !== 'string') return json({ error: 'Incorrect username or password.' }, 401);
  try {
    const usernameApi = auth.api as unknown as { signInUsername(options: { headers: Headers; body: { username: string; password: string }; asResponse: true }): Promise<Response> };
    const response = await usernameApi.signInUsername({
      headers: context.request.headers,
      body: { username, password: body.password },
      asResponse: true
    });
    if (!response.ok) return json({ error: 'Incorrect username or password.' }, 401);
    const result = await response.clone().json() as { user?: { id?: string } };
    const userId = result.user?.id;
    if (!userId) return json({ error: 'Incorrect username or password.' }, 401);
    let role: string | undefined;
    try {
      const { rows } = await neonPool().query<{ role: string }>(
        'select role from public.nomu_profiles where id = $1', [userId]
      );
      role = rows[0]?.role;
    } catch {
      await neonPool().query('delete from public.session where "userId" = $1', [userId]).catch(() => undefined);
      return json({ error: 'Login service is temporarily unavailable.' }, 503);
    }
    if (!role || role === 'banned') {
      await neonPool().query('delete from public.session where "userId" = $1', [userId]).catch(() => undefined);
      return json({ error: 'Incorrect username or password.' }, 401);
    }
    return response;
  } catch {
    return json({ error: 'Incorrect username or password.' }, 401);
  }
};
