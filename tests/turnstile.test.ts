import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyTurnstile } from '../src/lib/server/turnstile';

describe('Turnstile registration verification', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-turnstile-secret');
    vi.stubEnv('PUBLIC_SITE_URL', 'https://nomu-y2k.vercel.app');
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function response(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  }

  it('accepts only a successful registration token for the configured hostname', async () => {
    fetchMock.mockResolvedValueOnce(response({ success: true, hostname: 'NOMU-Y2K.VERCEL.APP', action: 'register' }));
    await expect(verifyTurnstile('valid-token', '203.0.113.10')).resolves.toBe(true);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const params = new URLSearchParams(String(init.body));
    expect(params.get('secret')).toBe('test-turnstile-secret');
    expect(params.get('response')).toBe('valid-token');
    expect(params.get('remoteip')).toBe('203.0.113.10');
  });

  it('rejects a successful token from another hostname', async () => {
    fetchMock.mockResolvedValueOnce(response({ success: true, hostname: 'attacker.example', action: 'register' }));
    await expect(verifyTurnstile('valid-token', null)).resolves.toBe(false);
  });

  it('rejects a token issued for a different action', async () => {
    fetchMock.mockResolvedValueOnce(response({ success: true, hostname: 'nomu-y2k.vercel.app', action: 'login' }));
    await expect(verifyTurnstile('valid-token', null)).resolves.toBe(false);
  });

  it('fails closed for invalid tokens, oversized tokens, and upstream errors', async () => {
    fetchMock.mockResolvedValueOnce(response({ success: false, hostname: 'nomu-y2k.vercel.app', action: 'register' }));
    await expect(verifyTurnstile('bad-token', null)).resolves.toBe(false);
    await expect(verifyTurnstile('x'.repeat(2049), null)).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fetchMock.mockRejectedValueOnce(new Error('upstream unavailable'));
    await expect(verifyTurnstile('valid-token', null)).resolves.toBe(false);
  });

  it('fails closed when the required server configuration is missing or malformed', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    await expect(verifyTurnstile('valid-token', null)).resolves.toBe(false);
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-turnstile-secret');
    vi.stubEnv('PUBLIC_SITE_URL', 'not a URL');
    await expect(verifyTurnstile('valid-token', null)).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
