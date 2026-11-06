import { describe, expect, it } from 'vitest';
import type { APIContext } from 'astro';
import { readPayload, rejectCrossOrigin } from '../src/lib/server/http';
import { ALL as rejectRawAuthRoute } from '../src/pages/api/auth/[...all]';

function context(request: Request): APIContext {
  return { request } as APIContext;
}

describe('server request guards', () => {
  it('accepts a bounded JSON object', async () => {
    const request = new Request('https://nomu.invalid/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"ok":true}'
    });
    await expect(readPayload(context(request), 32)).resolves.toEqual({ ok: true });
  });

  it('rejects payloads over the byte limit, even without a content-length header', async () => {
    const request = new Request('https://nomu.invalid/api', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'é'.repeat(32) })
    });
    await expect(readPayload(context(request), 32)).resolves.toBeNull();
  });

  it('rejects non-JSON and malformed JSON bodies', async () => {
    const textRequest = new Request('https://nomu.invalid/api', { method: 'POST', body: 'text' });
    const malformedRequest = new Request('https://nomu.invalid/api', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{'
    });
    await expect(readPayload(context(textRequest))).resolves.toBeNull();
    await expect(readPayload(context(malformedRequest))).resolves.toBeNull();
  });

  it('requires an exact same-origin mutation origin', () => {
    const sameOrigin = new Request('https://nomu.invalid/api/vote', {
      method: 'POST', headers: { origin: 'https://nomu.invalid' }
    });
    const crossOrigin = new Request('https://nomu.invalid/api/vote', {
      method: 'POST', headers: { origin: 'https://other.invalid' }
    });
    const missingOrigin = new Request('https://nomu.invalid/api/vote', { method: 'POST' });
    expect(rejectCrossOrigin(context(sameOrigin))).toBe(false);
    expect(rejectCrossOrigin(context(crossOrigin))).toBe(true);
    expect(rejectCrossOrigin(context(missingOrigin))).toBe(true);
  });

  it('does not expose raw Better Auth HTTP routes', async () => {
    const request = new Request('https://nomu.invalid/api/auth/sign-up/email', { method: 'POST' });
    const response = await rejectRawAuthRoute(context(request));
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: 'Not found.' });
  });
});
