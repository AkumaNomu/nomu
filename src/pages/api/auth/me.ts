import type { APIRoute } from 'astro';
import { currentProfile } from '../../../lib/server/auth';
import { isBackendConfigured } from '../../../lib/server/config';
import { json } from '../../../lib/server/http';
export const prerender = false;
export const GET: APIRoute = async (context) => {
  const configured = isBackendConfigured();
  const registrationEnabled = configured
    && process.env.REGISTRATION_ENABLED === 'true'
    && Boolean(process.env.PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY);
  if (!configured) return json({ configured: false, registrationEnabled: false, user: null });
  try {
    const user = await currentProfile(context);
    return json({ configured: true, registrationEnabled, user });
  } catch { return json({ configured: true, registrationEnabled, user: null }); }
};
