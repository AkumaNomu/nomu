import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

type WritingPost = CollectionEntry<'writing'>;
type WorkProject = CollectionEntry<'work'>;
const staticPaths = ['/', '/work/', '/writing/', '/music/', '/tools/', '/about/', '/privacy/', '/community/'];
const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

export const GET: APIRoute = async ({ site }) => {
  if (!site) return new Response('Site URL is required to build a sitemap.', { status: 500 });
  const posts = ((await getCollection('writing')) as WritingPost[]).filter((post) => !post.data.draft);
  const projects = (await getCollection('work')) as WorkProject[];
  const urls = [...staticPaths, ...posts.map((post) => `/writing/${post.id}/`), ...projects.map((project) => `/work/${project.id}/`)]
    .map((path) => `  <url><loc>${escapeXml(new URL(path, site).toString())}</loc></url>`)
    .join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`, {
    headers: { 'content-type': 'application/xml; charset=utf-8' }
  });
};
