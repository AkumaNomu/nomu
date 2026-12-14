# Architecture / route map

**Rendering approach:** Astro static output + opt-in serverless API routes (`prerender=false`) deployed via `@astrojs/vercel`. The public HTML is static; Svelte components hydrate only where interaction is needed. No SPA router and no always-on server.

```text
Browser (HTML/CSS static, Svelte islands when needed)
  ├── /, /work/, /work/[slug]/, /about/, /music/  Astro HTML
  ├── /writing/, /writing/[slug]/       Astro + MDX static HTML
  │      └── ArticleDiscussion.svelte  calls /api/posts/* + /api/auth/me
  ├── /tools/, /tools/[slug]/           Astro + one tool island per page
  ├── /account/*                        Astro + AuthForm.svelte
  └── /api/*                            Astro on-demand Vercel functions
               ├── Better Auth (passwords, sessions)
               └── Neon Postgres (profiles, posts, comments, votes)
```

Source layout:

```text
src/
  layouts/SiteLayout.astro       global shell/header/nav
  styles/tokens.css             canonical visual tokens
  styles/global.css             components/layout responsive CSS
  content.config.ts             MDX schema
  content/writing/*.{md,mdx}    published and draft posts
  content/work/*.{md,mdx}       project case studies
  data/music.ts                 favorite-song metadata
  data/tools.ts                 searchable tool registry and metadata
  components/tools/*.svelte     tiny browser tools and directory
  components/community/*.svelte public account/discussion UI
  lib/security/validation.ts   framework-independent validation
  lib/server/*                  PRIVATE server-only auth/db functions
  middleware.ts                request locals
  pages/                        Astro route files
db/migrations/                  Neon SQL source of truth
scripts/sync-posts.ts          MDX metadata -> Neon post index
```

## Why this scales

Pages are HTML by default, tool scripts load only when their page is open, and community endpoints scale as serverless functions. Organize later by domains (tools, posts, accounts), **not** a global state store. Use native CSS Grid on page shells, Flexbox inside controls, and container queries where local component widths demand them.

## Grid specifications

| Window | Columns | Typical regions |
|---|---:|---|
| >= 901px | 12 | Main reading/tool area spans 8 centered columns |
| 681–900px | 8 | Main area spans 6 centered columns |
| <= 680px | 4 | Main area spans all 4 columns |

Use `minmax(0,1fr)` to prevent overflow. Cap reading column at 70ch. Tools generally use a constrained ~800px container instead of filling the entire wide grid.

## Backend request flow

1. Svelte makes same-origin `fetch('/api/...')`.
2. Better Auth validates and manages the session cookie.
3. Mutation endpoint checks Origin and validates input.
4. `auth.api.getSession()` verifies the session server-side.
5. Server fetches role/ownership or checks post existence through Neon SQL.
6. Server performs the mutation and returns JSON with no-store headers.

Do not connect to Neon from browser islands. Keep `DATABASE_URL` server-only and authorize every mutation explicitly.
