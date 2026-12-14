import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import matter from 'gray-matter';

const baseUrl = new URL(process.env.NOMU_SMOKE_URL ?? 'https://nomu-y2k.vercel.app');
assert.equal(baseUrl.protocol, 'https:', 'Smoke checks require HTTPS.');

const failures = [];
async function get(path) {
  const url = new URL(path, baseUrl);
  try {
    return await fetch(url, { headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(15000) });
  } catch (error) {
    failures.push(`${path}: ${error instanceof Error ? error.message : 'request failed'}`);
    return null;
  }
}

async function expectStatus(path, expected = 200) {
  const response = await get(path);
  if (!response) return null;
  if (response.status !== expected) failures.push(`${path}: expected HTTP ${expected}, got ${response.status}`);
  return response;
}

const sitemap = await expectStatus('/sitemap.xml');
let publishedPaths = [];
if (sitemap) {
  const xml = await sitemap.text();
  publishedPaths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => new URL(loc).pathname);
  if (!publishedPaths.includes('/')) failures.push('Sitemap does not include the homepage.');
  for (const path of publishedPaths) {
    const response = await expectStatus(path);
    if (!response?.ok || !/html/i.test(response.headers.get('content-type') ?? '')) continue;
    const html = await response.text();
    if (/<footer\b/i.test(html)) failures.push(`${path} contains a footer.`);
    if (/\beyebrow\b/i.test(html)) failures.push(`${path} contains an eyebrow label.`);
    for (const name of ['Sweetcorn', 'Paper Shaders', '@thi.ng/pixel-dither', 'Pixelarticons']) {
      if (html.toLowerCase().includes(name.toLowerCase())) failures.push(`${path} exposes implementation dependency: ${name}.`);
    }
  }
}

for (const filename of ['notes-on-tiny-utilities.mdx', 'the-small-web.mdx']) {
  const source = await readFile(new URL(`../src/content/writing/${filename}`, import.meta.url), 'utf8');
  const slug = filename.replace(/\.mdx$/, '');
  if (!matter(source).data.draft) failures.push(`${filename} is expected to remain a draft.`);
  await expectStatus(`/writing/${slug}/`, 404);
}

for (const path of ['/account/', '/account/register/']) {
  const response = await expectStatus(path);
  if (response?.ok) {
    const html = await response.text();
    if (!/name="robots" content="noindex, nofollow"/.test(html)) failures.push(`${path} should be noindex.`);
    if (path.endsWith('/register/') && !html.includes('Account registration is currently unavailable.')) {
      failures.push('Registration page does not explain that sign-up is currently unavailable.');
    }
  }
}

const article = await get('/writing/trying-to-make-playlists-flow-better/');
if (article?.ok) {
  const html = await article.text();
  if (!html.includes('aria-label="Table of contents"')) failures.push('Article is missing its table of contents.');
  if (!/<pre\b[\s\S]*?<code\b/.test(html)) failures.push('Article is missing rendered code blocks.');
}

const root = await get('/');
if (root) {
  const requiredHeaders = [
    ['content-security-policy', 'Content-Security-Policy'],
    ['x-content-type-options', 'X-Content-Type-Options'],
    ['x-frame-options', 'X-Frame-Options'],
    ['referrer-policy', 'Referrer-Policy'],
    ['permissions-policy', 'Permissions-Policy']
  ];
  for (const [header, label] of requiredHeaders) if (!root.headers.get(header)) failures.push(`Homepage is missing ${label}.`);
}

for (const path of ['/api/auth/me', '/api/posts/nomus-v3/activity', '/api/posts/nomus-v3/comments']) {
  const response = await expectStatus(path);
  const cache = response?.headers.get('cache-control') ?? '';
  if (response && !/no-store/i.test(cache)) failures.push(`${path} is not marked no-store.`);
  if (!response?.ok) continue;
  if (path === '/api/auth/me' || path.endsWith('/activity')) {
    try {
      const payload = await response.json();
      if (path === '/api/auth/me' && (payload.configured !== true || payload.registrationEnabled !== false || payload.user !== null)) {
        failures.push('Anonymous auth status is not configured with registration disabled.');
      }
      if (path.endsWith('/activity') && (
        payload.configured !== true ||
        !Number.isSafeInteger(payload.upvotes) || payload.upvotes < 0 ||
        !Number.isSafeInteger(payload.commentCount) || payload.commentCount < 0 ||
        typeof payload.voted !== 'boolean'
      )) failures.push('Neon activity response has an unexpected shape.');
    } catch {
      failures.push(`${path} did not return valid JSON.`);
    }
  }
}

if (failures.length) {
  console.error(`Production smoke failed (${failures.length} issue${failures.length === 1 ? '' : 's'}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Production smoke passed: ${publishedPaths.length} sitemap pages, site-wide design/library-copy checks, draft exclusion, MDX navigation/code blocks, security headers, and three read-only APIs (${baseUrl.origin}).`);
}
