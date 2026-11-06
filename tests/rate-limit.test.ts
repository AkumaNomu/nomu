import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { APIContext } from 'astro';

const { queryMock } = vi.hoisted(() => ({ queryMock: vi.fn() }));
vi.mock('../src/lib/server/neon-auth', () => ({ neonPool: () => ({ query: queryMock }) }));

import { enforceRateLimit } from '../src/lib/server/rate-limit';

describe('distributed rate limits', () => {
  beforeEach(() => {
    queryMock.mockReset();
    process.env.BETTER_AUTH_SECRET = 'rate-limit-tests-use-a-long-secret-value-123456';
  });

  it('uses a hashed request identity and permits requests inside the window', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ hits: 1, retry_after: 60 }] });
    const context = { clientAddress: '198.51.100.12' } as APIContext;

    await expect(enforceRateLimit(context, { scope: 'login-ip', limit: 10, windowSeconds: 900 })).resolves.toBeNull();
    const [sql, params] = queryMock.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('on conflict (bucket_key) do update');
    expect(params[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(params[0]).not.toContain('198.51.100.12');
  });

  it('keys account limits across IP changes', async () => {
    queryMock.mockResolvedValue({ rows: [{ hits: 1, retry_after: 600 }] });
    const options = { scope: 'comment-user', userId: 'account-uuid', limit: 5, windowSeconds: 600 };
    await enforceRateLimit({ clientAddress: '198.51.100.12' } as APIContext, options);
    await enforceRateLimit({ clientAddress: '203.0.113.8' } as APIContext, options);
    expect(queryMock.mock.calls[0]?.[1]?.[0]).toBe(queryMock.mock.calls[1]?.[1]?.[0]);
  });

  it('returns a no-store 429 with retry guidance when the window is exceeded', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ hits: 11, retry_after: 42 }] });
    const response = await enforceRateLimit(
      { clientAddress: '198.51.100.12' } as APIContext,
      { scope: 'login-ip', limit: 10, windowSeconds: 900 }
    );

    expect(response?.status).toBe(429);
    expect(response?.headers.get('cache-control')).toBe('private, no-store');
    expect(response?.headers.get('retry-after')).toBe('42');
    await expect(response?.json()).resolves.toEqual({ error: 'Please wait before trying again.' });
  });

  it('fails closed when the trusted client address is unavailable', async () => {
    const response = await enforceRateLimit({} as APIContext, { scope: 'login-ip', limit: 10, windowSeconds: 900 });
    expect(response?.status).toBe(503);
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('fails closed when the rate-limit store is unavailable', async () => {
    queryMock.mockRejectedValueOnce(new Error('database unavailable'));
    const response = await enforceRateLimit(
      { clientAddress: '198.51.100.12' } as APIContext,
      { scope: 'login-ip', limit: 10, windowSeconds: 900 }
    );
    expect(response?.status).toBe(503);
  });
});
