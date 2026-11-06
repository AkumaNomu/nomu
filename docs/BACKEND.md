# Backend: authentication and community

Astro endpoints run as Vercel serverless functions. Neon PostgreSQL stores Better Auth users, sessions, and NOMU community data. Password hashing and cookie sessions are handled by Better Auth. The public interface accepts usernames and passwords only; internal email aliases are deterministic, non-deliverable identifiers used by Better Auth's email/password engine.

## Schema and migrations

SQL migrations live in `db/migrations/`. They are append-only and run through `npm run db:migrate`, which prefers `DATABASE_MIGRATION_URL` (direct Neon connection), records checksums in `public.nomu_schema_migrations`, serializes runners with a PostgreSQL advisory lock, and applies each migration transactionally. Never edit a migration after it has been applied; add a new numbered migration.

`npm run db:sync` reads `src/content/writing/*.{md,mdx}` frontmatter and synchronizes the post index. Article bodies stay in the static Astro build. Draft and removed posts are marked inactive; comments are retained. Run migrations before syncing.

Community tables are `nomu_profiles`, `nomu_posts`, `nomu_comments`, `nomu_votes`, and `nomu_comment_limits`. Better Auth uses the standard `user`, `session`, `account`, and `verification` tables. NOMU tables are prefixed to avoid collisions with pre-existing Neon data. The server connects using `DATABASE_URL`; do not expose it to browser code.

## Username and password accounts

Better Auth's username plugin validates and authenticates usernames. The adapter still requires an email field, so `configuredAuthEmail()` builds an opaque HMAC alias from the normalized username. The alias is never accepted from or shown to visitors. `AUTH_ALIAS_HMAC_SECRET` and `AUTH_INTERNAL_EMAIL_DOMAIN` must remain stable or existing accounts cannot log in. No email is collected and email recovery is intentionally unavailable.

Registrations are disabled by default. Set `REGISTRATION_ENABLED=true` only after abuse controls are configured. Production sign-up also requires Cloudflare Turnstile (`PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`).

## API map

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/auth/me` | Public | Return the current verified session handle |
| POST | `/api/auth/register` | Public + verification | Create username/password account and profile |
| POST | `/api/auth/login` | Public | Create a session cookie |
| POST | `/api/auth/logout` | Session optional | End the session |
| GET | `/api/posts/:slug/activity` | Public | Return vote/comment counts and viewer vote |
| POST | `/api/posts/:slug/vote` | Authenticated | Set the viewer's vote state |
| GET | `/api/posts/:slug/comments` | Public | Return latest 50 visible comments |
| POST | `/api/posts/:slug/comments` | Authenticated | Add plain-text comment |
| DELETE | `/api/comments/:id/` | Author or admin | Delete a comment |

Mutations check the request origin, validate payloads, verify Better Auth sessions server-side, and apply ownership/role checks before SQL writes. Personalized responses use `no-store`. Svelte renders comment strings as text.

## Operations

- Apply `npm run db:migrate`, then `npm run db:sync` before enabling community features.
- Review and hide comments through a trusted database console (`status='hidden'`) until a moderation UI exists.
- Promote a user by updating `nomu_profiles.role` using a trusted database console.
- Reset a username's password from a trusted interactive terminal with `npm run auth:reset-password`. It prompts for the username and password without echoing the password, updates the Better Auth credential hash, and revokes all sessions. Run it with a trusted migration or runtime database URL; never pass the new password as a command argument.
- Keep registration disabled until Turnstile and distributed rate limiting are active. The current comment cooldown is a per-user application limit, not a perimeter rate limiter.
- Durable rate limits use the `nomu_rate_limits` table and atomic Postgres upserts shared across Vercel instances. Limits are keyed by HMAC fingerprints of `APIContext.clientAddress` and, for authenticated writes, the account ID. No caller-provided forwarding header is trusted. Current windows: login 10/15 minutes/IP; registration 5/hour/IP; comments 12/10 minutes/IP and 5/10 minutes/account (plus the existing 30-second account cooldown); votes 120/minute/IP and 30/minute/account; comment deletion 20/minute/IP and 10/minute/account. Limit-store or client-address failures return 503 rather than bypassing enforcement; over-limit requests return 429 with `Retry-After`. Old buckets are opportunistically removed after 48 hours.
- Back up Neon and test restores before production use.
- No email recovery, moderation dashboard, notification system, media upload, threaded comments, video downloader, or cloud conversion service is included.
