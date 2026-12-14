import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { APIContext } from 'astro';

const { queryMock, verifiedSessionMock, signInMock, rateLimitMock, databaseConfiguredMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
  verifiedSessionMock: vi.fn(),
  signInMock: vi.fn(),
  rateLimitMock: vi.fn(),
  databaseConfiguredMock: vi.fn()
}));
vi.mock('../src/lib/server/neon-auth', () => ({
  neonPool: () => ({ query: queryMock }),
  verifiedSession: (...args: unknown[]) => verifiedSessionMock(...args),
  auth: { api: { signInUsername: (...args: unknown[]) => signInMock(...args) } },
  isNeonConfigured: true
}));
vi.mock('../src/lib/server/rate-limit', () => ({ enforceRateLimit: (...args: unknown[]) => rateLimitMock(...args) }));
vi.mock('../src/lib/server/config', () => ({ isDatabaseConfigured: () => databaseConfiguredMock() }));

import { requireActiveProfile } from '../src/lib/server/auth';
import { POST as login } from '../src/pages/api/auth/login';
import { DELETE as deleteComment } from '../src/pages/api/comments/[id]/index';

function context(url: string, method: string, payload?: unknown, params: Record<string, string> = {}): APIContext {
  const headers = new Headers({ origin: new URL(url).origin });
  if (payload !== undefined) headers.set('content-type', 'application/json');
  const request = new Request(url, { method, headers, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
  return { request, params, clientAddress: '192.0.2.9' } as unknown as APIContext;
}

describe('banned account protections', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMock.mockResolvedValue({ rows: [{ username: 'nomu_07', role: 'member' }], rowCount: 1 });
    verifiedSessionMock.mockResolvedValue({ user: { id: 'ce0df861-96ac-4a9d-86de-332adf7bb318' } });
    signInMock.mockResolvedValue(new Response(JSON.stringify({ user: { id: 'ce0df861-96ac-4a9d-86de-332adf7bb318' } }), { status: 200, headers: { 'content-type': 'application/json' } }));
    rateLimitMock.mockResolvedValue(null);
    databaseConfiguredMock.mockReturnValue(true);
  });

  it('does not let an existing banned session mutate comments', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ role: 'banned' }], rowCount: 1 });
    const response = await deleteComment(context(
      'https://nomu.invalid/api/comments/ce0df861-96ac-4a9d-86de-332adf7bb318/',
      'DELETE',
      undefined,
      { id: 'ce0df861-96ac-4a9d-86de-332adf7bb318' }
    ));
    expect(response.status).toBe(401);
    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  it('rejects malformed UUID comment IDs before querying Neon', async () => {
    const response = await deleteComment(context(
      'https://nomu.invalid/api/comments/------------------------------------/',
      'DELETE',
      undefined,
      { id: '------------------------------------' }
    ));
    expect(response.status).toBe(400);
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('revokes a newly authenticated banned session and returns the generic login error', async () => {
    queryMock.mockResolvedValueOnce({ rows: [{ role: 'banned' }], rowCount: 1 });
    const banned = await login(context('https://nomu.invalid/api/auth/login', 'POST', { username: 'nomu_07', password: 'correct horse battery staple' }));
    expect(banned.status).toBe(401);
    expect(queryMock).toHaveBeenNthCalledWith(2, 'delete from public.session where "userId" = $1', ['ce0df861-96ac-4a9d-86de-332adf7bb318']);

    signInMock.mockResolvedValueOnce(new Response('{"error":"Incorrect username or password."}', { status: 401, headers: { 'content-type': 'application/json' } }));
    const unknown = await login(context('https://nomu.invalid/api/auth/login', 'POST', { username: 'nomu_07', password: 'correct horse battery staple' }));
    expect(unknown.status).toBe(401);
    await expect(banned.json()).resolves.toEqual(await unknown.json());
  });

  it('allows the same verified login path for an active profile', async () => {
    const response = await login(context('https://nomu.invalid/api/auth/login', 'POST', { username: 'nomu_07', password: 'correct horse battery staple' }));
    expect(response.status).toBe(200);
    expect(queryMock).toHaveBeenCalledWith('select role from public.nomu_profiles where id = $1', ['ce0df861-96ac-4a9d-86de-332adf7bb318']);
  });

  it('allows an active profile through the verified-session guard', async () => {
    await expect(requireActiveProfile(context('https://nomu.invalid/api/test', 'GET'))).resolves.toEqual({
      id: 'ce0df861-96ac-4a9d-86de-332adf7bb318', username: 'nomu_07', role: 'member'
    });
  });
});
