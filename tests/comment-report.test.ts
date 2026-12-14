import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { APIContext } from 'astro';

const query = vi.fn();
const isDatabaseConfigured = vi.fn();
const enforceRateLimit = vi.fn();
vi.mock('../src/lib/server/config', () => ({ isDatabaseConfigured: () => isDatabaseConfigured() }));
vi.mock('../src/lib/server/neon-auth', () => ({ neonPool: () => ({ query }) }));
vi.mock('../src/lib/server/rate-limit', () => ({ enforceRateLimit: (...args: unknown[]) => enforceRateLimit(...args) }));

import { POST } from '../src/pages/api/comments/[id]/report';

const id = 'ce0df861-96ac-4a9d-86de-332adf7bb318';
function context(payload: unknown, options: { id?: string; origin?: string } = {}): APIContext {
  const headers = new Headers({ 'content-type': 'application/json' });
  headers.set('origin', options.origin ?? 'https://nomu.invalid');
  const request = new Request('https://nomu.invalid/api/comments/report-id/report', {
    method: 'POST', headers, body: JSON.stringify(payload)
  });
  return { request, params: { id: options.id ?? id }, clientAddress: '192.0.2.1' } as unknown as APIContext;
}

describe('comment abuse report route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isDatabaseConfigured.mockReturnValue(true);
    enforceRateLimit.mockResolvedValue(null);
    query.mockResolvedValue({ rowCount: 1, rows: [] });
  });

  it('rejects cross-origin reports before using the database', async () => {
    const response = await POST(context({ reason: 'spam' }, { origin: 'https://other.invalid' }));
    expect(response.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });

  it('rejects malformed comment ids and report reasons', async () => {
    const badId = await POST(context({ reason: 'spam' }, { id: 'not-a-uuid' }));
    const badReason = await POST(context({ reason: 'threats' }));
    expect(badId.status).toBe(400);
    expect(badReason.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  it('honors the shared IP rate limit', async () => {
    enforceRateLimit.mockResolvedValue(new Response('limited', { status: 429 }));
    const response = await POST(context({ reason: 'spam' }));
    expect(response.status).toBe(429);
    expect(query).not.toHaveBeenCalled();
  });

  it('stores a bounded report snapshot with parameterized input', async () => {
    const response = await POST(context({ reason: 'private-info', details: 'A phone number is visible.' }));
    expect(response.status).toBe(201);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('select id, post_slug, body, $2, $3'), [id, 'private-info', 'A phone number is visible.']);
    await expect(response.json()).resolves.toEqual({ ok: true });
  });

  it('does not disclose or create a report for a missing or hidden comment', async () => {
    query.mockResolvedValue({ rowCount: 0, rows: [] });
    const response = await POST(context({ reason: 'other' }));
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: 'Comment not found.' });
  });
});
