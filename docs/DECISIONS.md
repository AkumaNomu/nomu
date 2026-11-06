# Decision log (2026-11-05)

**Framework** — Astro 7 instead of Next.js. The bulk of this site is static content and local utilities, so static HTML with selective islands keeps client JavaScript low. API endpoints can be serverless where needed.

**Interactive UI** — Svelte 5 islands instead of React as the default. Only a tool's own client-side code should load on its own route; avoid global hydration.

**Layout and CSS** — Browser-native CSS Grid, Flexbox and custom properties, not a CSS component library. This supports 12 / 8 / 4 responsive layouts and an authentic early-web visual language.

**Backend** — Neon PostgreSQL + Better Auth + Astro API routes on Vercel. The owner does not have or want an always-on server.

**Authentication** — Better Auth username/password sessions with server-mapped opaque internal email aliases. Consequence: no ordinary email recovery; credentials/alias mapping require backups and care.

**Blog** — Local MDX plus Neon metadata index rather than dynamic CMS. Comments and upvotes live in Neon, posts remain Git-versioned.

**Tools** — Browser Web APIs when possible; a video downloader stays planned until a lawful, resource-bounded backend can be built.

**Design** — Light cream HTML, blue underlined links, one era-appropriate Times family, thin dark outlines, small purple and lime accents, restrained dither/pixel details, and a pixel cursor. No footer or eyebrow copy. No fake OS/browser frame.

**Backend (2026-11-06)** — At the owner's direction, replace Supabase entirely with Neon Postgres and Better Auth, keeping username/password-only account UI. Use isolated staging and production Neon branches, least-privilege runtime roles, Vercel-hosted Astro endpoints, and keep public registration off until Turnstile and rate limiting are ready. Supabase-specific migrations remain as history only.
