# NOMU / WWW

A personal portfolio, MDX writing archive, favorite-songs list, and small browser utilities. Astro renders static pages; Svelte 5 hydrates only where interaction is needed. The visual language takes cues from handmade late-1990s and early-2000s websites: cream reading surfaces, underlined navy links, one period-appropriate font family, compact navigation, pixel details, and light mode.

Live site: [nomu-y2k.vercel.app](https://nomu-y2k.vercel.app).

## Stack

- Astro 7 and MDX for static pages and articles
- Svelte 5 islands for utilities and community interactions
- Neon PostgreSQL and Better Auth for username/password sessions, comments, and votes
- Vercel adapter and serverless API routes
- KaTeX, syntax-highlighted code blocks, and generated article table of contents
- Sweetcorn image service for build-time dithered project covers; Paper Shaders GPU dithering for the local image tool

## Local development

Requires Node.js 22.12 or newer.

```sh
npm ci
cp .env.example .env
npm run dev
```

The public pages and local-only utilities work without backend credentials. Community actions stay disconnected until Neon and Better Auth are configured. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for deployment and database setup.

## Writing posts

Create `.md` or `.mdx` files under `src/content/writing/` with `title`, `description`, `date`, `tags`, and `draft` frontmatter. The build renders posts as static HTML with a generated table of contents. Math supports `$inline$` and `$$display$$` LaTeX. Fenced code blocks include a copy button. Run `npm run db:sync` after publishing a post to update the Neon discussion index.

## Music and projects

Favorite-song metadata lives in `src/data/music.ts`; add a record there to update `/music/`. Audio files are not copied into the site. Project case studies live in `src/content/work/*.mdx`; add an entry there to update `/work/` and its detail page.

## Useful commands

```sh
npm run check
npm test
npm run build
npm run db:migrate
npm run db:sync
npm run auth:reset-password
```

## Scope

Working browser utilities include JSON formatting, Base64, SHA-256, AES-GCM text, image conversion, and image dithering. Video downloads and cloud conversions are not implemented. Account recovery by email, a full moderation dashboard, notifications, media uploads, threaded comments, and a social feed are also out of scope.

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/BACKEND.md](docs/BACKEND.md), [docs/SECURITY.md](docs/SECURITY.md), and [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) before extending the site.
