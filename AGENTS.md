# AGENTS.md — read before changing this repository

You are maintaining NOMU / WWW, a small personal portfolio, writing archive, and utility directory. The owner will continue development with Codex. Treat this file and `docs/*` as the source of product decisions.

## Product decisions — preserve unless explicitly changed

- Authentic **late-1990s/early-2000s handmade web** aesthetic, **LIGHT MODE**, cream reading surfaces, navy underlined links, restrained purple/acid lime/pixel texture. No OS windows, Internet Explorer frame, fake toolbars, terminals, neon-on-black or generic SaaS dashboards.
- A 12-column desktop, 8-column tablet, 4-column mobile layout. Content max-width 1180px. Mobile stacks and remains touch-friendly (44px minimum major controls).
- Static Astro pages for published content; Svelte 5 only for actual client interactions. Use vanilla CSS, shared tokens (`src/styles/tokens.css`) and semantic HTML. Avoid adding a component library or client-side SPA.
- Utilities should be local to the browser whenever possible; zero account requirement for tools and reading.
- Blog authored in MDX with generated TOC, LaTeX, and code blocks; interactions stored in Neon. Username/password login only in user-facing UI. No email input.
- Neon PostgreSQL + Better Auth + Vercel. NO PocketBase, server VPS, or additional backend until justified.
- Keep compact navigation, no footer or eyebrow labels, one era-appropriate font family, subtle dither/pixel textures, and a custom cursor. Tool routes foreground the tool itself.

## Before coding

1. Read `README.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/BACKEND.md`, and `docs/SECURITY.md`.
2. Run `npm ci`, `npm run check`, `npm test`, `npm run build`; log the exact errors.
3. Add `.env` from `.env.example`, never print/share secrets. Ask the owner for missing credentials; do not invent them.
4. Check installed Astro 7 / Better Auth / Neon API signatures against current official docs before changing dependencies. Keep the lockfile pinned.
5. When changing DB schema, add a NEW migration; do not silently edit deployed migrations.

## Development contracts

- New tool: create Svelte component in `src/components/tools`, register it in `src/data/tools.ts`, render from `src/pages/tools/[slug].astro`, write limits/privacy and test edge cases. Do not label a placeholder working.
- New MDX post: place in `src/content/writing/*.md[x]` with `title`, `description`, `date`, `tags`, `draft`, then run `npm run db:sync` in the target environment. A published post without a matching DB record cannot receive votes/comments.
- Shared styles: add tokens to `src/styles/tokens.css`, styling to `global.css`, not scattered inline colors. Maintain contrast and focus visibility.
- API routes require `export const prerender = false`, server-side input validation, verified Better Auth sessions, origin checks for mutations, role/ownership checks before Neon SQL writes, and no-store responses.
- Secrets must never reach browser islands. Never import `src/lib/server/**` into Svelte or prefix server secrets with `PUBLIC_`.
- Every mutation MUST authorize explicitly. Never trust caller-provided `user_id` or `role`.
- Keep user text escaped; do not use `{@html}` on comments. User accounts have no email recovery; don't pretend otherwise.

## First recommended Codex task

> Install dependencies, run Astro type checks and Vitest, fix compile/runtime issues with minimal changes, test responsive layout at 390/768/1440 px, connect a disposable Neon branch, apply migrations, sync sample posts, exercise register/login/logout/comment/upvote/delete paths, and report every remaining security or deployment blocker. Preserve the product's old-web visual direction.

## Known intentional non-features

No video-downloader backend, no real cloud file conversion service, no email/password recovery flow, no full moderation dashboard, no notifications, no social feed, no threaded comments, no infinite pagination, no media uploads, no production rate-limiting service. Do not claim otherwise.
