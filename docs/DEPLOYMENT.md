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

3. Set `PUBLIC_SITE_URL` to the deployment origin used for Better Auth. The registration widget uses the `register` action, and Siteverify checks both that action and the hostname from `PUBLIC_SITE_URL`. Keep registration disabled until Turnstile and rate limiting are ready.
4. Use the isolated `nomu-y2k-staging` Neon branch for preview credentials. Run migrations and MDX sync against that branch, then verify auth, cookies, comments, votes, and ownership checks before launch.
5. The production branch is dedicated to NOMU and must be migrated separately after preview passes. Production registration is disabled until Turnstile credentials and browser verification are configured.
6. The public production deployment is live at `https://nomu-y2k.vercel.app`. No custom domain is connected. Public registration remains disabled.
7. Public and API responses use Astro CSP hashes and security headers patched into Vercel Build Output by `scripts/patch-vercel-output.mjs` after Astro finishes. `vercel.json` mirrors the headers for standard Vercel builds. Canonical metadata uses `https://nomu-y2k.vercel.app`; update `astro.config.mjs` when the production domain changes.

## Monitoring

- `.github/workflows/production-smoke.yml` runs the read-only production smoke check daily, manually, and on pushes to `main`/`master`. It has read-only repository permissions, uses no secrets, and sends only GET requests to the public site. GitHub Actions must be enabled and this workspace's changes must reach the repository's default branch before the scheduled run is active; configure repository notifications if failed-run alerts are wanted.
- Manual production checks use Vercel runtime and request logs. From a linked project, query recent function failures with `vercel logs runtime --environment production --query 'level:error' --since 1h`; inspect HTTP 5xx traffic with `vercel logs requests --query 'httpStatus >= 500'`. See [Vercel CLI log documentation](https://vercel.com/docs/cli/logs).
- The current Vercel Hobby project retains only a short runtime-log window. A query for 24 hours was rejected; the most recent 30-minute error/fatal query returned no logs. Neon production also returned no `ERROR` logs in the same 30-minute window.
- Vercel/Neon log checks are manual. The repository has a daily GitHub smoke workflow, but it is not active until pushed to the repository's default branch and Actions are enabled. No failed-run alert recipient is confirmed; one clean query is not continuous monitoring.

## Backup and restore status

- Neon project `nomu-y2k` is on the Free plan. Current [Neon backup documentation](https://neon.com/docs/guides/backup-restore) says Free includes one manual snapshot; automated schedules require a paid plan, and snapshot storage is currently $0.09/GB-month. The Free history window is six hours ([history-window limits](https://neon.com/docs/postgres/backup-restore/history-window)). The project was not upgraded.
- A manual production snapshot (`snap-little-brook-b9p2titl`) was created on 2026-11-07 at 00:03:22 UTC and restored to isolated branch `nomu-prod-restore-rehearsal-2026-11-07`. Migration count, active MDX post count, comments, and votes matched production. The snapshot and rehearsal branch expire on 2026-11-14 at 00:00 UTC. Neon currently reports no automatic snapshot schedule.
- Recovery point objective (RPO): an incident discovered within six hours can use Neon history to recover to a point before the incident. Beyond that window, the only older preserved point is the manual snapshot timestamp above, while it remains available. After it expires, incidents older than the rolling six-hour history have no documented recovery point. The current backup plan therefore does not provide a bounded RPO for user-generated data.
- Recovery time objective (RTO): the restore rehearsal created the recovered branch in about 14 seconds, but full validation, Vercel connection cutover, and service verification were not timed. Do not treat 14 seconds as an end-to-end RTO.

### Recovery runbook

1. The project owner opens Neon Console → project `nomu-y2k` → `main` → Backup & restore. Identify the incident time and select a recovery point before it. Avoid one-step restore until the point has been validated; an immediate restore changes the root branch, though Neon retains the previous branch as a backup.
2. Prefer **Multi-step restore** to create a separate branch and leave production untouched while reviewing the data. For a point within the six-hour history window, create a branch at the selected timestamp. For an older recovery point, select the preserved snapshot `nomu-production-restore-rehearsal-2026-11-07` if it has not expired. Neon documents these restore choices in its [Backup & restore guide](https://neon.com/docs/guides/backup-restore).
3. Attach a compute to the restored branch. In Neon SQL Editor, verify the migration ledger and compare active post, published comment, vote, and profile counts with known-good records. Check important rows and foreign-key integrity before cutover. Never run account-removal or cleanup scripts during recovery validation.
4. If application migrations were released after the recovery point, run `npm run db:migrate` against the restored branch using its migration URL. Run `npm run db:sync` against it to reconcile the Git-versioned MDX index. Recheck the resulting schema and post index.
5. In Vercel project `nomu-y2k`, update Production `DATABASE_URL` (and `DATABASE_MIGRATION_URL` if later migrations must run) to the validated branch using the Vercel environment-variable UI. Do not place credentials in chat, logs, or this file. Redeploy the current production build so Functions use the replacement branch.
6. Run `npm run smoke:production`; then verify login/session reads, post activity, comments reads, security headers, and Vercel/Neon error logs. Keep the original root and restored branch until counts and application behavior are confirmed. If cutover fails, restore the previous environment values and redeploy before investigating.
7. Record the incident, selected recovery timestamp, branch IDs, row-count reconciliation, start/end times, and final cutover result. Delete temporary branches only after the owner confirms they are no longer needed.

The project owner controls Neon recovery and Vercel Production credentials. No backup schedule or paid-plan change is authorized/configured. Decide on snapshot frequency, retention, and funding before enabling public registration or inviting community users; do not present this one-time rehearsal as a recurring backup.

## Commands

`npm run smoke:production` performs GET-only checks against `https://nomu-y2k.vercel.app`; set `NOMU_SMOKE_URL` to verify another HTTPS deployment. It does not sign in, mutate content, or write to Neon.

```sh
npm ci
npm run check
npm test
npm run build
npm run smoke:production
npm run db:migrate
npm run db:sync
npm run auth:remove-account
npm run auth:ban-account
npm run auth:promote-admin
```

Do not run migrations against another project's existing branch. The production and staging branches were created in the dedicated NOMU project and have all five versioned migrations applied. The community lifecycle and distributed IP-limit thresholds were tested on staging; production has anonymous API and limiter-write smoke checks only. Never attach preview code to production credentials.
