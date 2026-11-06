export async function verifyTurnstile(token: unknown, clientIp: string | null) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || typeof token !== 'string' || !token) return false;
  const params = new URLSearchParams({ secret, response: token });
  if (clientIp) params.set('remoteip', clientIp);
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: params, signal: AbortSignal.timeout(6000)
    });
    const result = await response.json() as { success?: boolean };
    return response.ok && result.success === true;
  } catch { return false; }
}
