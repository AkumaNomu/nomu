# Performance report

Updated: 2026-11-07

## Method

Measurements used Lighthouse 13.6.0 with headless Chrome 156, mobile form factor, Moto G Power 2022 emulation, 150 ms round-trip latency, 1,638.4 Kbps throughput, and 4× CPU slowdown (`throttlingMethod: simulate`). Lighthouse Performance was run three times on the production deployment before the article-loading change and three times on the production deployment after promotion. Values below are medians; the single-route sweep is diagnostic only. These are lab results, not field-user data.

## Article loading and image-ratio correction

The representative route was `/writing/nomus-v3/`. Before the change, its discussion island hydrated immediately and all four article images were eligible for eager loading. The article now gives its images intrinsic dimensions, lazy loading, and async decoding; discussion hydrates when it approaches the viewport.

| Metric | Production before | Current production | Change |
| --- | ---: | ---: | ---: |
| Lighthouse Performance | 100 | 100 | unchanged |
| Largest Contentful Paint | 946 ms | 940 ms | 6 ms faster; too small to claim a material gain |
| Total Blocking Time | 0 ms | 80 ms | 80 ms higher |
| Cumulative Layout Shift | 0.000 | 0.000 | unchanged |
| Transferred bytes | 193,201 B | 172,256 B | 20,945 B less (10.8%) |
| Requests | 16 | 9 | 7 fewer |

The reduction is primarily fewer requests and deferred discussion loading. Images still load as readers approach them; no content was removed. Before runs transferred 193,197–193,218 bytes and used 16 requests. The first after-change sample used distorted image heights on narrow screens and is superseded below. The current layout preserves each image's source aspect ratio; four article screenshots account for 152,644 B of the current run's transfer.

## Representative public routes

The pre-change three-run audit used the same mobile profile. Medians:

| Route | Performance | LCP | TBT | CLS | Transfer |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/` | 100 | 838 ms | 24 ms | 0.000 | 7,389 B |
| `/writing/nomus-v3/` | 100 | 946 ms | 0 ms | 0.000 | 193,201 B |
| `/tools/image-dither/` | 100 | 830 ms | 2 ms | 0.000 | 31,464 B |

Single diagnostic runs also covered about, work, music, writing archive, the code-heavy article, tools index, JSON formatter, image converter, AES-GCM, account, SHA-256, and Base64. Scores were 99–100, LCP 802–962 ms, and CLS 0.000. Single-run TBT varied up to 147 ms, so it should not be interpreted as a stable comparison.

## Current production refresh

After the responsive-image and accessible-wordmark corrections were promoted on 2026-11-07, Lighthouse 13.6.0 with Headless Chrome 156 repeated each route three times using the same mobile emulation and throttling described above. Values below are medians; LCP and transfer values are rounded to whole units.

| Route | Performance | LCP | TBT | CLS | Transfer | Requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 100 | 842 ms | 0 ms | 0.000 | 7,408 B | 4 |
| `/writing/nomus-v3/` | 100 | 940 ms | 80 ms | 0.000 | 172,256 B | 9 |
| `/tools/image-dither/` | 100 | 824 ms | 0 ms | 0.000 | 31,498 B | 8 |

These current production results confirm the earlier route budgets. Lab scores do not provide field-user Web Vitals.

## Image and JavaScript notes

- Six imported article images were converted/resized to WebP; their combined source size fell from 2.07 MB to 331 KB (84%).
- The MAI source image was reduced from 2.79 MB PNG to 39 KB WebP; the build keeps Sweetcorn-generated, dithered project covers.
- The home route transfers about 7.4 KB and does not load KaTeX or client JavaScript. The image-dither worker bundle is 26,554 bytes and starts only after user action.
- Lighthouse Production reports a 100 performance score after promotion; field LCP, INP, and CLS are not available yet.

## Current limits

Lighthouse measurements vary with CDN cache state and browser scheduling. The article’s LCP difference is too small to claim a material rendering-speed gain; the demonstrated improvement is lower initial transfer and fewer requests. Keep MDX images below the fold lazy-loaded with explicit dimensions, and preserve eager loading for any future true LCP image.
