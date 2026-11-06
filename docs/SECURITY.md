# Security checklist

This is an implementation checklist, not a security certification.

## Current safeguards

- Better Auth owns password hashing and cookie sessions; usernames are normalized and validated.
- Database credentials and HMAC alias secrets remain server-only.
- Mutations validate input and request origin, verify the Better Auth session, and check roles/ownership before writes.
- Public Astro pages are static; personalized API responses use `no-store`.
- Comments render as text, never trusted HTML.
- File utilities run locally in the browser and enforce size/type boundaries where applicable.
- Registration is disabled by default and production registration requires Turnstile verification.
- Login, registration, comment creation, voting, and comment deletion use atomic Neon-backed request limits. Bucket identifiers are HMACed; limits are shared across serverless instances and fail closed if enforcement is unavailable.
- Astro emits per-page CSP meta policies with hashes for generated inline scripts/styles. Vercel adds `frame-ancestors`, `base-uri`, `form-action`, and `object-src` response directives plus MIME, framing, referrer, and permissions headers. Scripts remain hash/source restricted. `style-src-attr 'unsafe-inline'` is scoped to style attributes because build-time Shiki and KaTeX emit trusted token/math styles; authored MDX remains repository-trusted content.

## Before enabling registration or inviting community users

1. Configure Turnstile for the exact production hostname and exercise valid, invalid, expired, and missing tokens.
2. Tune the durable limits to observed legitimate and abusive traffic; the current values are initial safeguards, not a substitute for Vercel Firewall or a dedicated abuse review.
3. Session cookies, origin checks, username login, logout, comments, voting, and deletion were exercised on the isolated Vercel preview with a disposable staging account.
4. Verify banned users cannot write, comment ownership rules, and concurrent vote behavior.
5. Set up Neon backups and test a restore. Keep production deployment and database credentials in their respective secret stores.
6. Keep `BETTER_AUTH_SECRET`, `AUTH_ALIAS_HMAC_SECRET`, and the internal alias domain stable; rotating them requires a planned account migration. Rotating the auth secret also changes rate-limit fingerprints, so previous windows stop applying.
7. The privacy notice and community rules are in place. Define an abuse contact and moderation workflow before inviting users.
8. Browser-check CSP after deployment, including hydrated islands, Shiki code, KaTeX, and Turnstile once site keys exist. Avoid logging request bodies, passwords, tokens, or connection strings.
9. Review crypto tool language; AES-GCM notes are a utility, not a replacement for an audited password manager. Base64 is encoding, not encryption.

## Limits

There is no email-based account recovery, full moderation dashboard, notification service, media upload, video-download service, or cloud file conversion backend. Do not represent these as implemented. Production Neon queries and the public Vercel deployment are live; only staging has completed account and community lifecycle testing.
