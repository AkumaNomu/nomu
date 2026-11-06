import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

type WritingPost = CollectionEntry<'writing'>;
const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

export const GET: APIRoute = async ({ site }) => {
  if (!site) return new Response('Site URL is required to build the feed.', { status: 500 });
  const posts = ((await getCollection('writing')) as WritingPost[])
    .filter((post) => !post.data.draft)
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  const items = posts.map((post) => {
    const link = new URL(`/writing/${post.id}/`, site).toString();
    return `    <item><title>${escapeXml(post.data.title)}</title><link>${escapeXml(link)}</link><guid>${escapeXml(link)}</guid><description>${escapeXml(post.data.description)}</description><pubDate>${post.data.date.toUTCString()}</pubDate></item>`;
  }).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>NOMU / WWW — writing</title><link>${escapeXml(site.toString())}</link><description>Published writing from NOMU / WWW.</description>\n${items}\n</channel></rss>`, {
    headers: { 'content-type': 'application/rss+xml; charset=utf-8' }
  });
};
