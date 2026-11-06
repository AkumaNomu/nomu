import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ site }) => {
  const sitemap = site ? new URL('/sitemap.xml', site).toString() : '/sitemap.xml';
  return new Response(`User-agent: *\nAllow: /\nDisallow: /account/\nDisallow: /api/\nDisallow: /styleguide/\nSitemap: ${sitemap}\n`, {
    headers: { 'content-type': 'text/plain; charset=utf-8' }
  });
};
