# Vercel and Neon deployment

## Local prerequisites

- Node.js 22.12 or newer.
- A Neon database connection string. Use the pooled, least-privilege runtime connection for serverless requests and a direct migration connection for schema changes.
- A durable `BETTER_AUTH_SECRET` and `AUTH_ALIAS_HMAC_SECRET`; never commit `.env`.
- Cloudflare Turnstile keys before enabling public registration.

## Database setup

1. Create a Neon project or a dedicated branch for NOMU. Existing databases may contain unrelated tables; NOMU migrations add only its auth and `nomu_*` tables.
2. Put the pooled Neon runtime connection in `DATABASE_URL` locally. Use `DATABASE_MIGRATION_URL` for migrations when a direct connection is available.
3. Run `npm run db:migrate` and inspect the migration ledger and newly created tables.
4. Run `npm run db:sync` to publish the MDX frontmatter index.

## Vercel setup

1. The isolated Vercel project is `nomu-y2k`, using the Astro preset, Node 24, and Frankfurt Functions (`fra1`) next to the dedicated EU database. The original `withdots.studio` project is separate and unchanged.
2. Add these project environment variables to Preview and Production as appropriate:

| Variable | Scope | Purpose |
|---|---|---|
| `PUBLIC_SITE_URL` | Public | Canonical site origin and Better Auth origin |
| `DATABASE_URL` | Secret | Neon pooled PostgreSQL connection |
| `BETTER_AUTH_SECRET` | Secret | Better Auth signing and encryption |
| `AUTH_ALIAS_HMAC_SECRET` | Secret | Stable username-to-internal-alias mapping |
| `AUTH_INTERNAL_EMAIL_DOMAIN` | Server | Internal non-deliverable alias domain |
| `REGISTRATION_ENABLED` | Server | Account registration switch; defaults off |
| `PUBLIC_TURNSTILE_SITE_KEY` | Public | Turnstile widget |
| `TURNSTILE_SECRET_KEY` | Secret | Turnstile verification |

3. Set `PUBLIC_SITE_URL` to the deployment origin used for Better Auth. Keep registration disabled until Turnstile and rate limiting are ready.
4. Use the isolated `nomu-y2k-staging` Neon branch for preview credentials. Run migrations and MDX sync against that branch, then verify auth, cookies, comments, votes, and ownership checks before launch.
5. The production branch is dedicated to NOMU and must be migrated separately after preview passes. Production registration is disabled until Turnstile credentials and browser verification are configured.
6. The public production deployment is live at `https://nomu-y2k.vercel.app`. No custom domain is connected. Public registration remains disabled.
7. Public and API responses use Astro CSP hashes and security headers patched into Vercel Build Output by `scripts/patch-vercel-output.mjs` after Astro finishes. `vercel.json` mirrors the headers for standard Vercel builds. Canonical metadata uses `https://nomu-y2k.vercel.app`; update `astro.config.mjs` when the production domain changes.

## Commands

```sh
npm ci
npm run check
npm test
npm run build
npm run db:migrate
npm run db:sync
```

Do not run migrations against another project's existing branch. The production and staging branches were created in the dedicated NOMU project and have all three versioned migrations applied. The community lifecycle and distributed IP-limit thresholds were tested on staging; production has anonymous API and limiter-write smoke checks only. Never attach preview code to production credentials.
