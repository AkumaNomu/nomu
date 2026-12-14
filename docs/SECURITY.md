# Security checklist

This is an implementation checklist, not a security certification.

## Current safeguards

- Better Auth owns password hashing and cookie sessions; usernames are normalized and validated.
- Database credentials and HMAC alias secrets remain server-only.
- Mutations validate input and request origin. Authenticated writes verify the Better Auth session and check roles/ownership; the public comment-report route is explicitly anonymous, rate-limited, and insert-only.
- Public Astro pages are static; personalized API responses use `no-store`.
- Comments render as text, never trusted HTML.
- File utilities run locally in the browser and enforce size/type boundaries where applicable.
- Registration is disabled by default and production registration requires Turnstile verification.
- Login, registration, comment creation, voting, and comment deletion use atomic Neon-backed request limits. Bucket identifiers are HMACed; limits are shared across serverless instances and fail closed if enforcement is unavailable.
- Comment abuse reports are same-origin, bounded, and limited to five submissions per hour per trusted client address. Reports snapshot comment context; only an administrative database connection can read them. Reporter identity and raw client IP are not stored.
- Verified account-removal requests can be processed through `npm run auth:remove-account`, which requires the administrative migration URL and exact-username confirmation and cannot remove the last admin. It deletes sessions, credentials, profile, comments, and votes in one transaction.
- `npm run auth:ban-account` bans a member and revokes every stored session in one transaction; admin roles cannot be banned through this command. Login, voting, commenting, and comment deletion all require an active profile. A ban leaves existing comments visible.
- Astro emits per-page CSP meta policies with hashes for generated inline scripts/styles. Vercel adds `frame-ancestors`, `base-uri`, `form-action`, and `object-src` response directives plus MIME, framing, referrer, and permissions headers. Scripts remain hash/source restricted. `style-src-attr 'unsafe-inline'` is scoped to style attributes because build-time Shiki and KaTeX emit trusted token/math styles; authored MDX remains repository-trusted content.

## Before enabling registration or inviting community users

1. Configure Turnstile for the exact production hostname. The server requires Siteverify success, the configured hostname, and action `register`; exercise valid, wrong-host, wrong-action, expired, and missing tokens when production keys are available.
2. Tune the durable limits to observed legitimate and abusive traffic; the current values are initial safeguards, not a substitute for Vercel Firewall or a dedicated abuse review.
3. Session cookies, origin checks, username login, logout, comments, voting, and deletion were exercised on the isolated Vercel preview with a disposable staging account.
4. Verify banned users cannot write, comment ownership rules, and concurrent vote behavior.
5. A one-time production snapshot restore was verified on an isolated Neon branch. Neon Free currently includes six-hour history and one manual snapshot; scheduled snapshots require a paid plan, with snapshot storage billed at $0.09/GB-month. See [Neon's backup documentation](https://neon.com/docs/guides/backup-restore). Decide on recurring backups and retention before inviting community users. Keep production deployment and database credentials in their respective secret stores.
6. Keep `BETTER_AUTH_SECRET`, `AUTH_ALIAS_HMAC_SECRET`, and the internal alias domain stable; rotating them requires a planned account migration. Rotating the auth secret also changes rate-limit fingerprints, so previous windows stop applying.
7. The community page links to the report action on each comment. Review reports using the private SQL procedure in `BACKEND.md`; pending reports remain until review and resolved reports should be removed after 90 days.
8. Browser-check CSP after deployment, including hydrated islands, Shiki code, KaTeX, and Turnstile once site keys exist. Avoid logging request bodies, passwords, tokens, or connection strings.
9. Review crypto tool language; AES-GCM notes are a utility, not a replacement for an audited password manager. Base64 is encoding, not encryption.

## Limits

There is no email-based account recovery, full moderation dashboard, notification service, media upload, video-download service, or cloud file conversion backend. Do not represent these as implemented. Production Neon queries and the public Vercel deployment are live; the full account/community lifecycle is staging-tested. Comment-report input and missing-comment behavior are covered by endpoint tests and the Preview deployment.
