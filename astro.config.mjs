import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import svelte from '@astrojs/svelte';
import vercel from '@astrojs/vercel';
import sweetcorn from '@sweetcorn/astro';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Static HTML by default. Any API route declares `prerender = false`.
export default defineConfig({
  // Static canonical metadata always points at the public production origin.
  // PUBLIC_SITE_URL remains the Better Auth origin for each runtime environment.
  site: 'https://nomu-y2k.vercel.app',
  output: 'static',
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "form-action 'self'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self' https://challenges.cloudflare.com",
        "frame-src https://challenges.cloudflare.com"
      ],
      scriptDirective: { resources: ["'self'", 'https://challenges.cloudflare.com'] },
      // Shiki's build-time highlighter emits trusted token colors as style attributes.
      styleDirective: { resources: [{ resource: "'unsafe-inline'", kind: 'attribute' }] }
    }
  },
  markdown: {
    shikiConfig: { theme: 'github-light' },
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [[rehypeKatex, { trust: false, strict: 'error' }]]
    })
  },
  integrations: [svelte(), mdx(), sweetcorn()],
  adapter: vercel(),
  devToolbar: { enabled: false }
});
