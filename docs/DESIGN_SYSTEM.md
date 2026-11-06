# Design system — NOMU / WWW

## Direction

Hand-coded web circa 1998–2001, but with modern ergonomics. Inspirations: old independent link directories, webrings, monochrome text, stippled/dither pixels, violet section bars, subtle acid-lime and burgundy markers. The whole site is **light mode**, not a fake operating system or a hacker terminal. Prefer less ornament over new clutter.

## Principles

1. **Links look like links** — always underline and remain keyboard accessible.
2. **Tools have four steps** — input, optional settings, one action, result. No login needed to use them.
3. **Content before chrome** — no browser address bar, window UI, taskbar or fake file explorer.
4. **Layout does not fight mobile** — stack columns; avoid tiny text and sideways overflow.
5. **Decorate edges, not reading surfaces** — dither in masthead/top strip and small badges, not behind paragraphs.
6. **Accessibility over literal authenticity** — visible focus, semantic headings, status announcements, keyboard controls, minimum 44px major controls.
7. Use one era-appropriate font family sitewide, compact navigation, no footer or eyebrow labels, and a custom pixel cursor. Tool routes lead with the tool interface.

## Palette

Canonical variables in `src/styles/tokens.css`; generated `design/tokens.json` can be refreshed with `npm run tokens:export`:

| Token | Value | Role |
|---|---|---|
| `--color-page` | `#f7f4e9` | warm outer canvas |
| `--color-surface` | `#fffdf6` | reading pane |
| `--color-ink` | `#171528` | body text |
| `--color-link` | `#172f96` | links |
| `--color-link-visited` | `#673a83` | visited links |
| `--color-accent` | `#7c2ca5` | narrow purple header strips |
| `--color-lime` | `#c3ef26` | action/highlight markers |
| `--color-burgundy` | `#8f1b39` | tiny editorial accents |
| `--color-line` | `#30245b` | thin structure borders |

Typography uses Times New Roman throughout, a common system font in the target era. No external font requests or bundled fonts. Heading scales are responsive `clamp()`, article body 1–1.08rem.

## Layout and spacing

- 1180px maximum shell, center-aligned, light ivory surface.
- CSS Grid 12/8/4 columns with gap `--space-5` and responsive `--grid-gutter`.
- Main/aside are 8/4 desktop, 5/3 mid-size, 4/4 stacked mobile.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48 px (`--space-1` to `--space-7`).
- Border radius 0. Mostly 1px separators, dotted row lines; no excessive shadows.
- Default text min 16px in reading surfaces. Compact metadata may be smaller but never essential instructions.

## Components / patterns

- **SiteLayout:** compact masthead, decorative pixel band, accessible anchor nav, body slot.
- **Section header:** tiny square bullet + serif section title and single ruled border.
- **Directory row:** underlined title, one-line description, optional `[planned]` badge.
- **Tool frame:** slim purple heading bar, plain input(s), action, explicit result with copy/download.
- **Discussion:** vote toggle, count, comment form, flat comments and deletion link. No nested threads at launch.
- **Account form:** handle and password only; status and error inline, no email request.

## Responsive QA checklist

Test 360, 390, 680, 768, 1024, 1440 px. Ensure nav links wrap, no horizontal page scroll, visible keyboard focus, native selects and file inputs remain usable, upload button does not fire with no file, text long hashes wrap, image download remains tappable, and registration Turnstile fits at narrow widths.

Test `prefers-reduced-motion`. A fully functional page should also make sense with JavaScript disabled, except the explicitly interactive tools and community functions.

View `/styleguide/` after starting Astro for live token reference.
