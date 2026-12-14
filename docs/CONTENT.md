# Writing and projects

## Adding a blog post

Add `src/content/writing/my-new-post.mdx`:

```mdx
---
title: "A small new idea"
description: "One sentence to display in the archive."
date: 2026-11-05
tags: ["design", "coding"]
draft: false
---

# Your Markdown or MDX content here
```

Posts are rendered from the local Astro content collection at build time. Keep the MDX file as the canonical article; the database stores only the metadata index required by comments and votes. Drafts must not appear in article routes, archive listings, sitemap, RSS, or the published-post index.

### Article reader features

- An automatic table of contents uses rendered `h2` and `h3` headings. Keep headings descriptive; do not hand-maintain a second TOC.
- Inline and display math use KaTeX. Example: `$E = mc^2$` and `$$\sum_{i=1}^{n} i = \frac{n(n+1)}{2}.$$` KaTeX supports common mathematical LaTeX commands, not full `.tex` documents.
- Fenced code blocks use build-time Shiki highlighting. Include a language where known:

  ```ts
  export function greet(name: string) {
    return `hello, ${name}`;
  }
  ```

- Standard Markdown headings, lists, quotes, tables, links, images, and inline code work. MDX can use trusted repository components; do not put visitor comments or other user-submitted content into MDX.
- Code copy controls are optional enhancements. Article text, TOC navigation, math, and code must remain readable without JavaScript.

After adding or changing a published post, build the site and run the post-index sync command for the intended environment. Confirm the generated article route and database slug match before testing discussion. Never sync test fixtures or production data from an untrusted preview.

Astro's `src/content.config.ts` validates this frontmatter. The file name becomes the slug. Put `draft: true` to exclude a post from static routes. The social preview card is `public/social-card.png`, referenced by the shared page layout.

**Then run `npm run db:sync`** against the intended Neon branch to register published posts for discussion. Draft and removed posts are marked inactive; comments are retained so the sync cannot silently erase discussions.

## Updating projects

Edit `src/content/work/*.mdx` for project entries. The work index and case-study pages are generated from the validated content collection.

## Metadata

Astro layout includes page title, description, canonical URL, robots metadata, Open Graph and Twitter card metadata. The site provides RSS, sitemap, and robots routes. Set `PUBLIC_SITE_URL` to the final domain before production.
