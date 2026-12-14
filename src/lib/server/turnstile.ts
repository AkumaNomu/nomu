export async function verifyTurnstile(token: unknown, clientIp: string | null) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const siteUrl = process.env.PUBLIC_SITE_URL;
  if (!secret || typeof token !== 'string' || token.length === 0 || token.length > 2048 || !siteUrl) return false;
  let expectedHostname: string;
  try { expectedHostname = new URL(siteUrl).hostname.toLowerCase(); }
  catch { return false; }
  const params = new URLSearchParams({ secret, response: token });
  if (clientIp) params.set('remoteip', clientIp);
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: params, signal: AbortSignal.timeout(6000)
    });
    const result = await response.json() as { success?: boolean; hostname?: string; action?: string };
    return response.ok
      && result.success === true
      && result.hostname?.toLowerCase() === expectedHostname
      && result.action === 'register';
  } catch { return false; }
}
