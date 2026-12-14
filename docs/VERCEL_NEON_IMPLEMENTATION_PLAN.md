# NOMU / WWW: implementation and deployment handoff

Date: 2026-11-06. This is the implementation handoff and detailed target plan. The site has since been implemented and deployed; use [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for current evidence, deployment IDs, remaining launch gates, and any checklist items still open.

## 1. Read this first

The owner requested a complete implementation of the documented launch features, performance optimization, and deployment using Vercel and Neon. The owner explicitly confirmed:

- Replace Supabase entirely, including authentication and database access.
- Complete the documented launch scope; keep deferred media services deferred.
- Posts must load from MDX and provide a table of contents, LaTeX mathematics, code blocks, and normal rich Markdown features.

These decisions supersede the Supabase-specific requirements in the existing `AGENTS.md` and documentation. They do not supersede the design, privacy, security, or static-rendering requirements. Translate `auth.getUser()` into the replacement auth library's verified server-session check; do not simply remove authentication checks.

This file records the intended implementation sequence. It predates the current deployment. Recheck the implementation status and live provider state before performing any remaining item; do not treat this plan's original observations as current facts.

### Preserve these contracts

- Astro static pages for published content; Svelte 5 only for actual interactions.
- Vanilla CSS, shared tokens, semantic HTML; no new component library or SPA.
- Light cream reading surfaces, navy underlined links, restrained purple/lime/pixel details, and one Times New Roman family throughout. No fake OS/browser frames, terminals, or dark redesign.
- 1180px maximum shell; 12/8/4 column responsive layout; 44px major touch targets.
- Reading and browser tools require no account. Local tool inputs stay on the device.
- Username/password account UI only. No email input or email recovery promises.
- Never expose secrets or import `src/lib/server/**` into browser components.
- Comments remain escaped plain text. MDX is trusted repository-authored code, never user-submitted content.
- Add new migrations; never silently rewrite a migration that may have been applied.

### Scope boundaries

Launch includes home, work, about, writing archive/articles, tools directory, account flows, comments, upvotes, moderation procedures, and all five implemented tools. Add publishing essentials such as 404, sitemap, RSS, canonical metadata, privacy information, community rules, and an abuse contact.

Do not add video-download infrastructure, cloud conversions, media uploads, notifications, social feeds, threaded comments, infinite pagination, or a full moderation dashboard. Keep any listed planned utility visibly marked as planned. Production abuse controls are required despite not being implemented in the starter.

## 2. Target architecture and decisions

| Concern | Target |
| --- | --- |
| Hosting and CDN | Vercel, using the Astro adapter |
| Published pages and articles | Build-time Astro HTML generated from repository content |
| Article source | `src/content/writing/*.mdx`; preserve existing `.md` compatibility |
| Interactions | Route-specific Svelte islands and same-origin Astro API routes |
| Database | Neon-hosted Postgres |
| Authentication | Proposed self-managed Better Auth in Vercel API routes, backed by Neon; prove required flows first |
| Math | Proposed build-time `remark-math` + `rehype-katex`, with local KaTeX assets |
| Code highlighting | Astro's build-time Shiki integration, light theme |
| Community data | Profiles, published-post metadata, comments, votes |
| Operations | Versioned migrations, isolated environments, monitoring, tested recovery |

Neon stores backend data; Vercel serves the website and API. Do not add Neon Functions, realtime, object storage, an AI gateway, or another backend without a demonstrated requirement.

As checked during planning, Neon Managed Auth's published supported-plugin list does not include Better Auth's username plugin. Self-managed Better Auth is a proposed fit, not a verified installation. Recheck current official documentation and the installed package version. The implementation must also prove signup without collecting a real email, password administration, session revocation, and complete protection of exposed auth endpoints.

If the auth prototype cannot meet these requirements, document the exact failure and resolve the architecture with the owner. Do not silently retain Supabase, invent password storage, or add an email field.

## 3. Phase A: inventory and baseline

1. Read `AGENTS.md`, `README.md`, and all `docs/*.md`, especially architecture, backend, security, design, content, tools, deployment, and decisions.
2. Inspect the working tree and existing uncommitted changes. Planning inspection found no `.git`, `node_modules`, or lockfile; treat that as a dated observation. If Git is still absent, initialize local version control, verify ignore rules, and ask only for the missing remote destination when needed. Do not overwrite a remote repository.
3. Inspect `.env.example` and configuration names without printing secret values. Copy to `.env` only if `.env` does not already exist. Missing credentials are a blocker for their dependent integration tests, not for unrelated implementation work.
4. Record Node/npm versions. Use a maintained Node version compatible with installed Astro, the Vercel runtime, and the package engine requirement. Verify package availability and compatibility against official documentation before replacing unavailable versions.
5. Run these commands individually and capture exit status and exact errors in a sanitized baseline report:

   ```powershell
   npm install
   npm run check
   npm test
   npm run build
   ```

6. Fix baseline compile/runtime problems with minimal changes before feature work. Preserve and commit the generated `package-lock.json`; use `npm ci` for subsequent clean installs and CI.
7. Inventory every page, API route, component, test, script, placeholder, environment variable, and external service. Verify whether any live Supabase users, comments, votes, deployment, or domain already exist before choosing a migration path.
8. Start the actual Astro application and capture representative pages at 390/768/1440px. Only rendered Astro routes count as implementation verification.
9. Create `docs/IMPLEMENTATION_STATUS.md` with completed steps, command results, unresolved blockers, chosen package versions, and environment identifiers. Record identifiers only where appropriate; never record credentials, cookies, or passwords.

**Exit gate:** a reproducible local baseline, lockfile, known failures, and a verified inventory. Clearly distinguish a broken baseline from newly introduced failures.

## 4. Phase B: auth prototype and infrastructure setup

1. Discover connected Vercel/Neon tools and reuse existing accounts and intended projects. Inspect read-only state before provisioning. Identify project/team, production branch, regions, domain, and available spending limits. Do not provision duplicate or paid infrastructure merely to bypass missing access.
2. Set up isolated development, preview, and production database environments. Never attach untrusted preview code to production credentials. Use synthetic test data; do not copy real users or password material into ordinary previews.
3. Choose a Vercel function region close to the Neon database. Document the selected regions and cost/latency tradeoffs. Enable scale-to-zero where appropriate and measure its effect rather than promising free, instant responses.
4. Use a pooled application connection where compatible with the selected driver/auth adapter. Use a separate migration connection and role where required. Verify transaction semantics, serverless connection reuse, SSL, and prepared-statement compatibility.
5. Install compatible, reviewed Better Auth and database packages. Reuse existing validation and route boundaries. Add only the required adapter/plugin dependencies.
6. Prototype these flows against a disposable database: username registration, login, reload persistence, expiry/renewal, logout, admin password reset, and session invalidation after reset or ban.
7. Better Auth's username plugin still documents an email field during signup. If internal aliases are needed, create opaque aliases exclusively on the server using an owner-controlled domain. Suppress mail delivery and verification/recovery email flows. Never accept the alias or role from the browser. Preserve any secret needed to resolve existing accounts.
8. Inspect every raw Better Auth endpoint exposed by the integration. Ensure direct calls cannot bypass registration disablement, Turnstile, validation, rate limits, or role restrictions. Use supported server hooks/routing controls, not only hidden UI.
9. Enforce secure production cookies, appropriate SameSite settings, trusted origins, CSRF protection, and safe local return URLs. Test the actual Vercel proxy environment. Verify authorization against server-side session state; never trust a supplied user ID or decoded-but-unverified token.
10. Implement the admin reset CLI without passing passwords in process arguments or printing them in logs. Document identity verification, secure credential delivery, and session revocation. Do not expose it as a public reset endpoint.

**Exit gate:** a demonstrated username-only account lifecycle on the proposed stack, with guarded raw auth routes and no Supabase runtime dependency in the prototype.

## 5. Phase C: schema, data access, and migration

### Schema and privilege model

1. Preserve `supabase/migrations/20261105000100_initial.sql` as historical source. Create a new provider-neutral migration directory, such as `db/migrations`, and a documented migration runner with a ledger and concurrency protection.
2. Generate/review Better Auth's required schema for the installed version. Do not hand-invent library tables or assume auth IDs are UUIDs. Choose application FK types to match the proven auth adapter.
3. Recreate application constraints: unique normalized usernames, allowed roles (`member`, `admin`, `banned`), stable post slugs, comment length/status constraints, timestamps, and one vote per account/post.
4. Remove assumptions about Supabase `auth.users`, `anon`, `authenticated`, PostgREST, and service-role credentials. Define least-privilege runtime grants and separate migration/admin access. Keep RLS where useful, but verify it works with the actual connection role and auth context. Do not claim RLS protection when the runtime bypasses it.
5. Implement explicit server-side authorization for all private reads and writes. Profiles returned publicly must never contain credential, alias, or session fields.
6. Index observed access patterns: comments by post/time and author/time, vote uniqueness, username lookup, session lookup/expiry, and the chosen rate-limit storage. Confirm with query plans rather than adding speculative indexes.

### Replace the backend

7. Update `src/lib/server/config.ts`, `src/lib/server/auth.ts`, `src/middleware.ts`, `src/env.d.ts`, and every `src/pages/api/**` route to use the new verified auth/database layer.
8. Preserve the documented route contracts wherever practical: auth me/register/login/logout, post activity, comment list/create, vote control, and author/admin comment deletion. Update clients and documentation together for intentional changes.
9. Keep `export const prerender = false`, input validation, origin checks for mutations, authorization, bounded payloads, consistent error responses, and `private, no-store` behavior.
10. Make vote changes retry-safe. Prefer an explicit desired vote state with atomic insert-on-conflict/delete over a read-then-toggle race; keep the visible toggle interaction. Update the API contract and Svelte client together.
11. Make the 30-second per-user comment delay atomic in the database. A transaction/row lock or equivalent must reject simultaneous requests; a separate lookup followed by insert is insufficient.
12. Fetch comment authors efficiently with joins/bounded queries. Return only approved public fields. Preserve hidden-comment exclusion and the latest-50 limit; do not add infinite pagination.
13. Replace `scripts/sync-posts.ts` and `scripts/reset-password.ts`. Use one validated article manifest/metadata parser shared with the build, rather than the current regex-only frontmatter parser. Match nested paths, canonical IDs, drafts, dates, and slugs exactly to Astro's content collection.
14. Make `db:sync` idempotent. Missing/drafted posts must become inactive without automatic deletion of their discussion. Reject comments/votes on inactive or unknown posts. Require an explicit destructive operation to remove preserved discussion.
15. After replacement flows pass, remove `@supabase/ssr`, `@supabase/supabase-js`, runtime references, obsolete secrets, and provider-specific UI messages. Historical migration/decision references may remain labeled as history.

### Existing-data branch

16. If no live data exists, initialize the new schema and synthetic test accounts. Do not create a migration of imaginary users.
17. If real data exists, take a verified backup, inventory identities and dependent rows, and rehearse import on an isolated environment. Preserve or explicitly map user IDs, authorship, roles, timestamps, visibility, and votes. Reconcile counts, uniqueness, and FK integrity.
18. Verify password migration feasibility for the exact source hashes and destination library. Do not promise compatible passwords or sessions. If transfer is unsupported, agree an admin-assisted account transition; email recovery is unavailable.
19. Plan a write freeze/final delta import if necessary. Keep the old data recoverable through the cutover window. Do not retire the source project until recovery and reconciliation have passed.

**Exit gate:** every application backend flow uses Neon and the replacement auth system; data integrity and failure cases pass; source history is preserved.

## 6. Phase D: MDX publishing and article reader

This phase is required by the owner's explicit follow-up. Implement it as part of launch, not a later enhancement.

### Content source and publishing

1. Keep posts in `src/content/writing/*.mdx` and load them through Astro content collections. Preserve existing `.md` support. Do not move article bodies into Neon or introduce a CMS/runtime Markdown endpoint.
2. Retain validated frontmatter: `title`, `description`, `date`, `tags`, `draft`. Document any additional optional field before use. Filter drafts out of routes, archive, RSS, sitemap, and the active DB post index.
3. Generate article paths statically in `src/pages/writing/[slug].astro`. Render with the installed Astro content API. Match the exact same slug/manifest to `db:sync` and discussion APIs.
4. Preserve stable URLs. Detect duplicate IDs, malformed frontmatter, invalid dates, and conflicting paths during checks/build. Document renames and intentional redirects.
5. Keep normal MDX imports and trusted Astro components working. Interactive Svelte embeds are opt-in per post; never hydrate every article merely to render prose.

### Automatic table of contents

6. Read headings from Astro's rendered content metadata, such as `const { Content, headings } = await render(post)` when supported by the installed version. Build an Astro TOC component; do not maintain a second hand-written heading list.
7. Include article `h2`/`h3` headings in document order. Exclude the page-title `h1` and discussion headings. Handle skipped heading levels without invalid nested lists.
8. Use the actual generated heading IDs so repeated headings, punctuation, non-ASCII titles, and inline formatting produce working links. Do not create an independent slugging algorithm.
9. Render a semantic `<nav aria-label="Table of contents">` with real anchors. Keep it usable without JavaScript. Desktop may use a restrained sticky aside; mobile places it above the article, optionally in native `<details>`.
10. Omit the TOC when there are no included headings. Ensure anchor destinations remain visible, long labels wrap, keyboard focus is visible, and reduced-motion preferences are respected. Scroll tracking is optional and must not be required for basic navigation.

### LaTeX mathematics

11. Configure compatible `remark-math`, `rehype-katex`, and `katex` packages in the Astro/MDX pipeline. Verify MDX inherits the configured plugins and does not apply them twice.
12. Support inline `$...$` and display `$$...$$` mathematics. Verify fractions, sums, Greek symbols, aligned equations, escaped currency dollars, and math-like text in code spans/blocks.
13. Render math during the build. Ship local KaTeX CSS/fonts on article pages that need them; avoid a third-party CDN and browser-wide math rendering script. Math fonts are a justified exception to the system-font body/UI rule.
14. Use safe KaTeX options, including `trust: false` and documented expansion/size limits. Preserve accessible MathML output where supported. Pick and document an author-visible error policy; invalid formulas must not silently appear correct.
15. Contain wide display equations with local horizontal scrolling. Never let a formula create horizontal scrolling for the whole page.
16. Document the supported KaTeX subset. This is mathematical LaTeX, not a full TeX engine or arbitrary `.tex` document compiler.

### Code blocks and rich Markdown

17. Use Astro's build-time Shiki integration with a readable light theme; no browser syntax-highlighting bundle. Support fenced languages, inline code, plaintext, and a documented unknown-language fallback.
18. Preserve whitespace and exact source text. Keep long code lines scrollable inside the block. Ensure sufficient contrast, readable mobile text, and keyboard access to overflowing blocks.
19. Add a small progressive copy-code control. It must copy source without line numbers, show an accessible result, handle clipboard failures, and leave code readable without JavaScript. Language labels/filenames are useful; avoid a complex code-editor UI.
20. Verify headings, links, emphasis, ordered/unordered lists, quotes, horizontal rules, tables, task lists, footnotes, images, and trusted MDX components. Reuse built-in support; add a compatible plugin only for a required unsupported feature.
21. Provide prose styles in `src/styles/global.css` and tokens in `src/styles/tokens.css`. Tables, code, and math scroll locally; images have alt text and stable dimensions; normal paragraph links remain underlined.
22. Treat MDX as executable build input. Accept it only from trusted repository authors. Do not render comments or public submissions as MDX, HTML, or math with trusted extensions.

### Required reader verification

23. Add a content fixture outside the published collection, or a draft test post excluded from all public outputs, covering nested/repeated/non-ASCII headings, math, code, tables, images, footnotes, and a trusted component.
24. Add meaningful integration/browser checks for TOC targets, draft exclusion, math output, highlighted code, copy behavior, and parity between article slugs and DB sync. Check both `.mdx` and retained `.md` behavior.
25. Inspect the built article with JavaScript disabled and at 360/390/768/1440px. TOC links, prose, math, and code must remain readable; only optional copy/interaction controls may need JavaScript.
26. Extend `docs/CONTENT.md` with a complete authoring example, supported syntax, math caveats, optional embeds, image conventions, preview commands, and the publish/build/sync procedure.

**Exit gate:** a real MDX file becomes static HTML with a working automatic TOC, accessible math, highlighted/copyable code, rich Markdown, stable URLs, and working Neon-backed discussion.

## 7. Phase E: finish pages, community UI, and local tools

1. Audit every navigation link and destination in `src/layouts/SiteLayout.astro` and `src/pages`. Complete empty, busy, error, unavailable, success, and unauthenticated states. Replace infrastructure instructions in visitor-facing UI with useful plain-language messages; keep setup details in developer docs.
2. Request the owner's final biography, project descriptions/URLs/images, contact link, and publishable posts early. Continue independent work while waiting. Do not invent achievements, fake projects, testimonials, or a reachable contact address. Clearly list missing content as a launch blocker.
3. Finish the home/work/about/writing/tool pages without redesigning them. Keep post sorting, date formatting, tag display, titles, descriptions, canonical URLs, and cross-links consistent.
4. Implement a useful static 404, sitemap, RSS, social metadata, privacy page, and community rules. Validate site URLs, exclude drafts/test content, and prevent preview URLs from entering production metadata. Mark previews noindex; do not rely on robots directives to protect confidential data.
5. Complete account forms with input constraints, safe password-manager autocomplete, visible errors, return-path validation, and reliable logout. Preserve a readable account/session status without showing aliases or secrets.
6. Complete comments/votes with accurate counts, guarded actions, clear disabled states, duplicate-submission protection, and recoverable API errors. Refresh only necessary state after changes. Do not add hidden comments to public responses.
7. Keep the registry in `src/data/tools.ts` and routing in `src/pages/tools/[slug].astro`. Retain search/category behavior and accurate `working`/`planned` labels.
8. Verify these concrete tool cases:

   | Tool | Required cases |
   | --- | --- |
   | Image converter | Valid PNG/JPEG/WebP conversions, actual encoded output format, unsupported browser encoding, JPEG alpha flattened correctly, corrupt/mislabeled files, empty selection, 15MB cap, excessive pixel dimensions, download and object-URL cleanup |
   | SHA-256 | Known text/file vectors, Unicode, empty input, 25MB cap, unsupported Web Crypto, correct hex output, copy failure |
   | AES-GCM text vault | Round trip, Unicode, fresh salt/IV, wrong password, modified/truncated/version-invalid envelope, password limits, bounded decode/iteration input, no sensitive logging, documented existing `nomu1.` compatibility |
   | JSON | Valid/invalid/empty input, prettify/minify, deeply nested/large input limits, Unicode, documented precision behavior for large numeric values, copy failure |
   | Base64 | UTF-8 round trip, emoji/non-Latin text, invalid padding/alphabet, malformed decoded UTF-8, empty input, practical size limits, copy failure |

9. Verify local processing in the browser network panel. No text, files, passwords, or ciphertext may be sent to backend/analytics endpoints. Explain privacy and limits beside each tool.
10. Keep expensive crypto parameters intact unless a deliberate security/compatibility change is justified. Improve responsiveness through profiling, workers, bounded inputs, and cleanup, not weaker cryptography.

**Exit gate:** all documented launch pages and five local tools work honestly, with final owner content or explicitly tracked content blockers.

## 8. Phase F: production security and operations

1. [x] Build a route-by-route matrix listing methods, public/private status, validated inputs, session requirement, role/ownership checks, rate limits, and response caching. Include raw auth-library endpoints, not just custom wrappers. See [API_ROUTE_MATRIX.md](API_ROUTE_MATRIX.md).
2. Validate body size, JSON content type, username normalization, password limits, slug format, comment length, record IDs, and return URLs on the server. Use parameterized SQL exclusively. Bound database timeouts and error payloads.
3. Keep every mutating route protected against cross-origin requests, including login/logout and auth-library mutations. Ensure error paths do not accidentally omit security/cache headers.
4. Enforce author/admin-only deletion and member/admin-only community writes. Test missing profiles and banned users. Define bans to revoke access to mutation routes and sessions as supported; document whether existing content remains visible. Do not silently delete historical content on ban.
5. Add durable distributed limits for registration, login, comment creation, votes, and sensitive admin actions. Use Vercel Firewall where supported by the selected plan, plus account-keyed application controls where necessary. An in-memory Map or the existing non-atomic cooldown is not sufficient.
6. Choose limits from expected traffic and abuse risk; document thresholds, windows, storage, trusted client-address handling, and failure behavior. Exercise concurrent requests across instances. Return clear 429 responses and retry guidance without leaking account existence.
7. Verify Turnstile server-side, including allowed hostname/action when configured. Test missing, malformed, repeated, expired, and wrong-host tokens. Protect secrets; do not enable public registration until protections pass.
8. [x] Avoid username enumeration through login errors. Explicitly document any accepted availability disclosure during registration. Prevent account/profile races with transactions or a tested compensating mechanism. Login errors are generic; signup's availability disclosure is recorded in `BACKEND.md`; profile-creation failure deletes the newly created Better Auth user.
9. Add HTTPS-appropriate security headers and a tested CSP compatible with Astro, Shiki, KaTeX, and Turnstile. Do not add broad wildcards or `unsafe-eval` as an unexplained shortcut. Match supported CSP configuration to the installed Astro adapter.
10. Confirm secret files are ignored. Review built assets, public source maps if enabled, logs, and screenshots for leaked credentials. Never publish `.env`, `.vercel` pulled secrets, browser auth state, passwords, or database dumps.
11. Document comment hiding/deletion, admin promotion, bans, abuse handling, data retention, account removal requests, and privacy contact procedures. A tested restricted CLI/database procedure is sufficient; no moderation dashboard is required.
12. Configure operational visibility: deployment failures, API errors/latency, database connections/query errors, registration spikes, rate limits, and spend alerts. Do not log request bodies, comments, passwords, aliases, cookies, or tokens.
13. [ ] Set backup/retention appropriate to the selected Neon plan. Rehearse restore into an isolated target and prove data/application checks pass. Document recovery steps, expected data-loss window, recovery time, and who can execute them. The manual restore rehearsal and branch-based runbook are complete; Free currently provides six-hour history plus one expiring manual snapshot, the full cutover RTO remains unmeasured, and recurring backup frequency/retention needs owner approval.
14. Document secret rotation and session invalidation. If internal alias lookup depends on a secret/domain, preserve it securely and require a tested account-mapping migration before changing it.

**Exit gate:** registration remains disabled until abuse controls pass; known launch-critical security findings are fixed; recovery and moderation are executable.

## 9. Phase G: performance work with measurable budgets

"Optimize to the max" means remove measured bottlenecks while preserving correctness, security, accessibility, and operating cost. It is not a promise of universal perfect scores or unlimited infrastructure.

### Capture comparable baselines

1. Measure the production build and deployed preview, not only development mode. Include home, work, writing archive, a plain article, a math/code-heavy article, accounts, directory, and each tool.
2. Record route asset sizes, initial/transferred JavaScript, CSS, image sizes, request counts, main-thread work, layout shifts, and server timings. Use the same test device/network profile for comparisons.
3. Run several Lighthouse samples and report the median and variation. Measure mobile interactions separately; Lighthouse alone does not prove field INP or accessibility.

### Optimize frontend and content

4. Keep public HTML static and avoid auth/database lookups in the critical path of reading a page. Load discussion when visible or intentionally requested; retain a clear loading state and avoid layout shifts.
5. Remove global hydration and unused dependencies. Load tool code only on its own route. Keep TOC, math, and syntax highlighting build-time/static; keep copy-code progressive and small.
6. Optimize images with appropriate format, responsive sizes, explicit dimensions, and lazy loading below the fold. Do not lazy-load the actual LCP image. Avoid unnecessary hero artwork or texture downloads.
7. Preserve system body/UI fonts. Self-host only needed KaTeX font assets; measure article-only loading and font-related shifts. Do not preload every math font or add external font services.
8. Cache fingerprinted static assets immutably through the CDN. Keep document cache/revalidation consistent with atomic deployments. Never publicly cache authenticated responses or personalized vote/session data; retain API `no-store` contracts.
9. Profile large image/JSON/crypto workloads. Use workers where they improve responsiveness, explicit input/pixel caps, cancellation where practical, and cleanup of object URLs and retained buffers. Preserve security parameters.

### Optimize backend

10. Reduce duplicate session checks and database round trips within a request. Use bounded joins/aggregates, projections, transactions, and appropriate indexes. Avoid fetching every row just to count it.
11. Inspect representative queries with suitable `EXPLAIN` tooling on nonproduction data. Include realistic comment/vote counts and simultaneous clients. Apply schema/index changes through new migrations.
12. Measure warm and post-suspension database/API latency, auth latency, connection pressure, and error rate. Tune pooling, regions, and compute from evidence. Only increase paid minimum compute within the owner's agreed budget.

### Initial acceptance targets

| Metric | Target and interpretation |
| --- | --- |
| Mobile Lighthouse performance | Median >=95 on representative public pages under a documented profile; record exceptions and causes |
| LCP | <=2.5 seconds at field p75 when enough data exists |
| INP | <=200ms at field p75 when enough data exists |
| CLS | <=0.1 at field p75 when enough data exists |
| Content route JavaScript | No global framework hydration; proposed <=75KB compressed first-party initial JS, with any exception explicitly explained |
| Article reader | TOC, prose, math, code, and links usable without JavaScript |
| API latency | Establish measured cold/warm p50/p95 and a documented budget per operation before final tuning; separate auth/network/database work |
| Accessibility/layout | No known critical automated findings; manual keyboard/readability checks pass; no whole-page horizontal overflow |

Treat these as targets to verify, not completed results. Do not weaken validation, reduce password hashing strength, cache personal data, or hide failures to improve scores. Keep before/after evidence in `docs/PERFORMANCE.md`.

**Exit gate:** repeatable measurements demonstrate improvement; agreed budgets pass or remaining exceptions are reported explicitly.

## 10. Phase H: verification and release gates

Add meaningful tests for the new behavior and security boundaries. Avoid tests that merely mirror implementation details or excessive repetition of already passing checks.

### Automated checks

1. Run the existing validation/alias tests; adapt or replace obsolete provider-specific tests while preserving relevant coverage. Add auth/session, authorization, publication-sync, race-condition, and reader tests where behavior changes.
2. Use browser/integration tests against an isolated Neon environment with two ordinary accounts plus admin and banned roles. Clean synthetic data without broad or computed production deletes.
3. Run `npm run check`, `npm test`, and `npm run build`. Add clearly named integration/browser scripts only when implemented; label new commands in documentation. A skipped credential-dependent suite is not a pass.
4. Test baseline and migrated data where a live-data migration exists. Reconcile records and user mappings. Exercise migration re-entry/idempotency and failure recovery.

### Required scenarios

| Area | Pass conditions |
| --- | --- |
| Accounts | Signup, duplicate/concurrent username, disabled registration, invalid Turnstile, valid/invalid login, reload, expiry/renewal, logout, safe return paths |
| Auth boundaries | Direct library endpoint bypass attempts fail; forged/expired session rejected; reset/ban/session revocation behaves as documented |
| Community | Visible-only comments, latest-50 behavior, missing/inactive post rejection, comment limits, author/admin delete, other-user delete denied |
| Concurrency | Repeated desired-state votes remain correct; no duplicate votes; simultaneous comments respect atomic cooldown; limits hold across instances |
| Content | `.mdx` static routes, retained `.md`, draft exclusion, manifest/DB parity, duplicate slug detection, valid RSS/sitemap/canonicals |
| Reader | Every TOC link resolves; repeated/non-ASCII headings work; math/MathML and Shiki output exist; code copy works/fails gracefully; no-JS reading works |
| Tools | All cases in Phase E; network inspection confirms local-only processing |
| Abuse/errors | Origin attacks, oversized/malformed payloads, missing auth, banned users, database outage, 429, and server errors behave safely |
| Caching/secrets | No personal-response caching; no credentials in built client assets, logs, or test artifacts |

### Visual and accessibility checks

5. Inspect actual application routes at 360/390/680/768/1024/1440px. Include long usernames, headings, hashes, tables, equations, code, errors, and Turnstile at narrow widths.
6. Test keyboard navigation, focus order/visibility, form labeling/errors, screen-reader status announcements, touch targets, contrast, 200% zoom, reduced motion, and JavaScript-disabled reading.
7. Exercise current Chrome and Firefox, plus WebKit/Safari where available. Document any browser/API limitation rather than claiming an untested browser works.

**Exit gate:** checks/build pass, critical browser/security flows pass on the deployment candidate, visual direction is preserved, and remaining limitations are explicit.

## 11. Phase I: Vercel/Neon deployment and cutover

### Environment configuration

Use isolated values per environment. The following names are proposed for the new implementation; confirm actual library requirements and document final names in `.env.example`. Never copy real values into documentation.

| Variable/configuration | Exposure | Purpose |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | Public | Correct canonical site origin |
| `DATABASE_URL` | Server only | Restricted runtime database connection |
| `DATABASE_MIGRATION_URL` | Migration job only | Elevated/direct connection if required by migration tooling |
| `BETTER_AUTH_SECRET` | Server only | Auth library signing/encryption, following installed-version requirements |
| `BETTER_AUTH_URL` or equivalent | Server configuration | Correct auth origin/base URL; verify library naming |
| `AUTH_INTERNAL_EMAIL_DOMAIN` | Server configuration, conditional | Owner-controlled alias domain only if the proven auth design needs it |
| `AUTH_ALIAS_HMAC_SECRET` | Server only, conditional | Stable alias mapping only if required |
| `REGISTRATION_ENABLED` | Server only | Fail-closed signup gate |
| `PUBLIC_TURNSTILE_SITE_KEY` | Public | Human-verification widget |
| `TURNSTILE_SECRET_KEY` | Server only | Server verification |
| Rate-limit configuration/secrets | Server/platform only | Only for the selected durable implementation |

Do not use a Neon database password in browser code. The replacement stack must not require Supabase credentials. Configure secrets through connected tools or secure environment mechanisms without exposing values to chat, logs, command arguments, or committed files.

### Deployment procedure

1. Verify the intended Git remote/commit, Vercel team/project, domain, Neon project/branch, environment mapping, and authorized spending. Reuse authorization already given; ask only for genuinely missing access or decisions.
2. Configure the Astro framework preset and compatible Node runtime. Use `npm ci` and `npm run build`; let the installed Astro Vercel adapter manage output. Verify current official configuration rather than copying old adapter examples.
3. Connect Git-based previews where appropriate. Gate release on checks, tests, browser/security proof, and performance budgets. Keep PR/preview secrets away from untrusted forks and do not expose production data through previews.
4. Run migrations and post sync as explicit, targeted release steps with serialized execution. Do not apply production schema changes opportunistically from every preview build or runtime request.
5. Deploy a preview against its isolated database; verify full flows over HTTPS, including cookies, trusted origins, Turnstile, same-origin requests, rate limits, MDX reader assets, and local tools.
6. Prepare a production backup and compatible migration/cutover plan. For existing users, perform the rehearsed final data transition and reconcile before enabling writes.
7. Apply additive/backward-compatible production migrations and sync the exact publication manifest for the candidate. Coordinate post visibility with the app release and retain prior data for rollback.
8. Stage a production-target deployment without assigning the live domain, using the current supported Vercel workflow. Test that deployment with production configuration. Do not assume promoting a preview preserves the exact tested build or environment.
9. Check the staged host's canonical URL, auth origins/cookies, and Turnstile allowlist deliberately. Do not widen origin trust to all preview domains. Use only synthetic verification actions on production data.
10. Promote the tested production deployment. Verify custom-domain DNS/HTTPS and rerun critical smoke tests on the real origin: page, MDX/TOC/math/code, login/logout, comment/vote/delete, registration protection, and tool download.
11. Enable registration only after the actual deployed protections pass. Observe logs, errors, database pressure, and key flows through an initial monitoring window; report measured findings.

### Rollback and recovery

12. Record the previous deployment, compatible schema versions, and backup/recovery references before release. Keep credentials out of these records.
13. If smoke tests or monitoring reveal critical errors, disable risky writes/registration and restore the last compatible application deployment. Verify the real domain after rollback.
14. An application rollback does not undo migrations or recover lost data. Prefer forward fixes for compatible schema changes. Restore data only through the rehearsed recovery procedure, accounting for writes after the backup and avoiding unreviewed data loss.
15. Do not delete the old Supabase project or revoke the only recovery access as part of initial launch. Once data reconciliation, recovery, and the agreed retention window are complete, retire obsolete infrastructure and credentials deliberately. Final runtime and deployment must have no Supabase dependency.

**Exit gate:** intended domain serves the verified release, backend flows use Neon, monitoring is active, and rollback/recovery procedures are recorded and tested.

## 12. Documentation, checkpoints, and final handoff

1. Update `README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/BACKEND.md`, `docs/SECURITY.md`, `docs/DEPLOYMENT.md`, `docs/CONTENT.md`, `docs/TOOLS.md`, and `.env.example` to match the final stack and behavior. Add a dated decision entry explaining the owner-authorized Supabase replacement and auth choice.
2. Replace the old mandatory Supabase-specific agent instructions with equivalent verified-session, authorization, migration, and credential requirements for the implemented stack. Preserve unrelated product decisions and existing useful comments.
3. Document each new command, migration directory, role/grant model, post manifest/sync behavior, inactive-post policy, auth endpoint guard, recovery CLI, rate limits, and operational owner actions.
4. Work in reviewable checkpoints: baseline; auth proof; schema/backend; MDX reader; remaining features; security; measured optimization; verified deployment. At each checkpoint record changed behavior, evidence, and blockers. Do not mark future phases complete because their files exist.
5. When a dependency is blocked, keep advancing independent tasks and report the precise missing input. Never claim successful integration without credentials or successful content replacement without actual owner content.
6. At completion provide:
   - Production URL, target team/project/environment, deployed commit, and verified deployment status.
   - Implemented features, including MDX source, automatic TOC, math, code, and community behavior.
   - Exact check/test/build outcomes and browser/security verification coverage.
   - Before/after performance measurements, cold/warm API observations, and field-data limitations.
   - Migration/reconciliation status, remaining historical infrastructure, and recovery references.
   - Monitoring, rate-limit, moderation, backup, and admin recovery instructions.
   - Any remaining blocker, accepted limitation, cost decision, or missing owner content.

## 13. Definition of done

- [x] Reproducible clean install from the pinned lockfile, with passing type checks/tests/production build. An isolated `npm ci` installed 562 packages; npm emitted an esbuild `allowScripts` notice, but the clean copy passed `npm run check` and `npm run build`; the current workspace passes 46 tests across 10 files, a 64-file check, and the production build.
- [x] Static Astro/Svelte site retains the documented light old-web design and responsive layout; responsive checks at 360/390/768/1440px report no horizontal overflow.
- [x] Approved owner biography, project, writing, song, and utility content is present; all 23 current sitemap URLs return 200.
- [x] Posts load from repository MDX; both actual drafts return 404; the content loader supports `.md` and `.mdx`.
- [x] Generated TOC, LaTeX, highlighted code, copy controls, rich Markdown, and static reading output verified. The published playlist article shows TOC/code; a local build of the math draft verified KaTeX, TOC, Shiki, and copy-control output, then restored the draft.
- [x] Article URLs and Neon publication index were synchronized on staging and production; inactive posts are handled by the sync process.
- [ ] Username-only account lifecycle, admin recovery, comments, votes, authorization, and bans pass. Staging lifecycle and CLI/unit checks pass; the confirmation-gated admin-promotion command now supports first-admin bootstrap. No live banned-account integration was run.
- [x] All six working browser tools pass the documented limit, edge-case, accessibility, and local-privacy matrix. Chrome 156 covers text limits and malformed inputs, file hashing, AES-GCM failure/size limits, image conversion, and all six dither algorithms plus output bounds. Firefox 159.0.1 verifies all six tools at 360/390/768/1440px; functional Base64/JSON/SHA-256/AES-GCM/image-conversion/dithering flows; unsupported MIME and malformed PNG rejection; and image/dither 15 MB and hash 25 MB limits. Each tool route scores 100 for Lighthouse accessibility, best practices, and SEO; keyboard focus/encoding and clipboard-denial feedback pass. Source inspection confirms the tools do not upload inputs. Evidence is in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) and [PERFORMANCE.md](PERFORMANCE.md).
- [x] No Supabase dependency remains in runtime dependencies, deployment configuration, or operational commands; legacy Supabase migration history is retained only as documentation/history.
- [ ] Secrets, session protection, CSP, Turnstile, durable limits, and raw auth endpoint guards are verified. CSP, session, limits, auth guards, and Neon `sslmode=verify-full` are verified; live Turnstile verification awaits owner keys, and registration correctly remains disabled.
- [x] Performance targets are measured and disclosed: mobile Lighthouse scores 100 on the homepage, representative article, and image-dither tool. Their median LCP values are 842 ms, 940 ms, and 824 ms, respectively, with zero CLS. The corrected article layout transfers 172,256 B across nine requests, 10.8% below the 193,201 B baseline; the earlier 46.7% figure used distorted image dimensions and is superseded. See [PERFORMANCE.md](PERFORMANCE.md).
- [x] Production Vercel deployment and Neon backend are live; public smoke checks pass and the account/community lifecycle passed on isolated staging.
- [ ] Monitoring, moderation, backup restore, application rollback, and account recovery are usable. Reporting, CLI recovery, and restore rehearsal exist; manual Vercel/Neon log checks are documented. A daily GET-only GitHub smoke workflow is authored but awaits push to the default branch, Actions enablement, and notification configuration. Recurring backups remain unconfigured.
- [x] Documentation matches the actual release and clearly identifies deferred media features; the four supplied libraries are absent from rendered public-page content.

Current launch decisions still required: provide production Turnstile keys or keep registration disabled; set a privacy/account-request contact channel; decide whether to retain Neon Free or approve a paid recurring-backup plan. See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for deployment IDs and verification details.

## 14. Official references to recheck during implementation

These links informed the plan. Package and platform behavior can change; use the installed version and current official documentation before implementation.

- [Astro content collections](https://docs.astro.build/en/guides/content-collections/)
- [Astro Markdown features and heading metadata](https://docs.astro.build/en/guides/markdown-content/)
- [Astro MDX integration](https://docs.astro.build/en/guides/integrations-guide/mdx/)
- [Astro on-demand rendering](https://docs.astro.build/en/guides/on-demand-rendering/)
- [Astro Vercel adapter](https://docs.astro.build/en/guides/integrations-guide/vercel/)
- [Better Auth username plugin](https://better-auth.com/docs/plugins/username)
- [Better Auth Astro integration](https://better-auth.com/docs/integrations/astro)
- [Neon Managed Auth plugin support](https://neon.com/docs/auth/guides/plugins)
- [Neon documentation](https://neon.com/docs)
- [remark-math and rehype-katex](https://github.com/remarkjs/remark-math)
- [KaTeX options](https://katex.org/docs/options)
- [KaTeX supported functions](https://katex.org/docs/supported)
- [KaTeX security](https://katex.org/docs/security)
- [Vercel deployment documentation](https://vercel.com/docs/deployments)
- [Vercel deployment promotion](https://vercel.com/docs/deployments/promoting-a-deployment)
- [Core Web Vitals](https://web.dev/articles/vitals)
