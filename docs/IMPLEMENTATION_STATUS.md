# Implementation status

Updated: 2026-11-07

## Completed locally

- Astro static site, compact responsive navigation, one Times family, cream palette, pixel texture/cursor, and no footer or eyebrow labels.
- Homepage site index/tool listing removed. The homepage has a four-row Library table for Sweetcorn, Paper Shaders, `@thi.ng/pixel-dither`, and Pixelarticons.
- Six local tools, including PNG/JPEG/WebP dithering with Atkinson, Floyd–Steinberg, and Bayer 4×4.
- MDX collection with generated H2/H3 TOC, LaTeX via KaTeX, Shiki code blocks, and copy controls.
- Better Auth username/password routes and Neon SQL community endpoints. Raw Better Auth API paths return 404.
- Privacy, community rules, 404, RSS, robots, and sitemap routes. Draft writing stays out of published pages and feeds.
- Latest local checks: `npm test` passed (22 tests), `npm run check` passed (48 Astro files, zero diagnostics), `npm run build` passed with the Vercel header patch step. `npm audit --omit=dev` reports zero vulnerabilities.
- Trusted interactive password reset CLI is implemented; it prompts without echo, hashes with Better Auth, updates the credential account, and revokes its sessions.
- Temporary published-MDX build fixture confirmed generated TOC, KaTeX, highlighted TypeScript code, and the light Shiki theme; the sample article was restored to draft and removed from the final output.
- Home HTML is 5,771 bytes and references 10,340 bytes of shared CSS; it loads no KaTeX or client JavaScript. Image-dither worker bundle is 26,554 bytes and starts only on user action.
- Public Vercel production deployment: `dpl_BAZ69qLK7km23dLb3ab2ejE7jGCh`, ready in `fra1` at [nomu-y2k.vercel.app](https://nomu-y2k.vercel.app). Home, auth status, community reads, and an invalid-login request returned the expected 200/401 responses. Production HTML and API responses now carry CSP/security headers; the canonical URL and Library table are correct.
- Isolated Neon project `curly-moon-92839209`; production branch `br-restless-paper-b92hwb30` and staging branch `br-lively-waterfall-b9ud87ua`. All three migrations, including `20261106000300_rate_limits.sql`, are recorded on both branches with matching checksums. Runtime roles have the needed rate-limit table privileges.
- Staging runtime role password was rotated after accidental exposure in a tool response; Vercel Preview `DATABASE_URL` now uses the rotated credential. Production credentials were not exposed.
- Added migration `20261106000300_rate_limits.sql` plus atomic, fail-closed Neon request limits for login, registration, comments, votes, and comment deletion. Unit coverage verifies hashed identity keys, account limits that persist across IP changes, 429 retry guidance, and 503 failure behavior. Preview returned 401 for 10 bad logins then 429 on the 11th; anonymous comment creation returned 401 for 12 attempts then 429 on the 13th. Staging stores only 64-character HMAC keys. Production recorded a hashed limiter counter.
- Added Astro page CSP hashes and Vercel Build Output response headers. A published-MDX fixture build confirmed TOC, KaTeX, Shiki output, and math/code style attributes pass the scoped `style-src-attr` policy. Browser Preview verified island hydration and JSON formatting with no CSP/runtime errors.
- Staging API integration passed: username login, verified session/profile, registration-disabled response, comment creation and cooldown, comment read/delete, upvote on/off and activity counts, logout, and session end. The synthetic account and post were removed after the checks.
- Existing `withdots.studio` project and unrelated Neon project were left untouched.

## Launch gates still open

- Production is public on the Vercel hostname. Registration remains disabled pending owner Turnstile credentials and live widget/hostname verification.
- No real writing is marked published, so the public writing archive currently has no articles or active discussion slugs. The available sample articles remain drafts.
- The work page has no real portfolio entries. Owner-supplied work details are needed before it can show portfolio work.
- End-to-end registration remains unverified because no owner Turnstile credentials were provided. The complete login/logout/comment/vote/delete lifecycle passed against the isolated staging branch.
- Responsive checks at 390/768/1440px and a browser-based image-processing test remain open; the available in-app browser confirmed the current 1280px layout, while static build, dither algorithm unit tests, and CSS breakpoint inspection passed.
- No custom domain, social preview image, abuse-contact address, or production backup/restore rehearsal was configured.

## Infrastructure references

- Vercel project: `nomu-y2k` (`prj_BphjhPXeh9JaaVPhYaUmocm2s7R5`), Node 24, Functions in `fra1`.
- Neon project: `nomu-y2k` (`curly-moon-92839209`), `aws-eu-central-1`.
- Default site hostname: `nomu-y2k.vercel.app`.

No connection strings, passwords, signing secrets, cookies, or account credentials belong in this report.
