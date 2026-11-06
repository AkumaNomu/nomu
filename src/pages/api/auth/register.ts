import type { APIRoute } from 'astro';
import { normalizeUsername, validUsername, validPassword } from '../../../lib/security/validation';
import { isBackendConfigured } from '../../../lib/server/config';
import { auth, configuredAuthEmail, neonPool } from '../../../lib/server/neon-auth';
import { json, rejectCrossOrigin, readPayload } from '../../../lib/server/http';
import { verifyTurnstile } from '../../../lib/server/turnstile';
import { enforceRateLimit } from '../../../lib/server/rate-limit';
export const prerender = false;

export const POST: APIRoute = async (context) => {
  if (rejectCrossOrigin(context)) return json({ error: 'Invalid request origin.' }, 403);
  if (process.env.REGISTRATION_ENABLED !== 'true') return json({ error: 'Registration is currently disabled.' }, 503);
  if (!isBackendConfigured() || !auth) return json({ error: 'Community backend is not configured.' }, 503);
  const limited = await enforceRateLimit(context, { scope: 'register-ip', limit: 5, windowSeconds: 60 * 60 });
  if (limited) return limited;
  const body = await readPayload(context);
  const username = normalizeUsername(body?.username);
  const password = body?.password;
  if (!validUsername(username)) return json({ error: 'Username must be 3–24 characters (a-z, 0-9, underscore, hyphen).' }, 400);
  if (!validPassword(password)) return json({ error: 'Password must be 12–128 characters.' }, 400);
  // No open public admin-createUser route: Turnstile is required in deployed environments.
  if (process.env.NODE_ENV === 'production' && !await verifyTurnstile(body?.turnstileToken, context.clientAddress ?? null)) {
    return json({ error: 'Human verification failed.' }, 403);
  }
  let email: string;
  try { email = configuredAuthEmail(username); }
  catch { return json({ error: 'Server auth configuration is incomplete.' }, 503); }
  try {
    const usernameApi = auth.api as unknown as { signUpEmail(options: { headers: Headers; body: { email: string; name: string; password: string; username: string }; asResponse: true }): Promise<Response> };
    const response = await usernameApi.signUpEmail({
      headers: context.request.headers,
      body: { email, name: username, password, username },
      asResponse: true
    });
    if (!response.ok) return json({ error: 'Username is unavailable or signup failed.' }, response.status);
    const result = await response.clone().json() as { user?: { id?: string } };
    const userId = result.user?.id;
    if (!userId) return json({ error: 'Account creation returned no user.' }, 500);
    try {
      await neonPool().query('insert into public.nomu_profiles (id, username) values ($1, $2)', [userId, username]);
    } catch {
      await neonPool().query('delete from public."user" where id = $1', [userId]);
      return json({ error: 'Username is unavailable.' }, 409);
    }
    return response;
  } catch {
    return json({ error: 'Unable to create the account.' }, 500);
  }
};
