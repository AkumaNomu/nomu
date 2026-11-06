import type { APIContext } from 'astro';
export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'private, no-store',
    'x-content-type-options': 'nosniff'
  }});
}
export function rejectCrossOrigin(context: APIContext): boolean {
  const origin = context.request.headers.get('origin');
  // All interactive mutations originate from browser fetch with an Origin header.
  return !origin || origin !== new URL(context.request.url).origin;
}
export async function readPayload(context: APIContext, maxBytes = 8000): Promise<Record<string, unknown> | null> {
  if (!context.request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return null;
  const contentLength = context.request.headers.get('content-length');
  if (contentLength !== null && (!/^\d+$/.test(contentLength) || Number(contentLength) > maxBytes)) return null;
  if (!context.request.body) return null;

  const reader = context.request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const body: unknown = JSON.parse(raw);
    return body !== null && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : null;
  } catch { return null; }
  finally { reader.releaseLock(); }
}
