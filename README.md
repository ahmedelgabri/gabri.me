# gabri.me

Ahmed El Gabri's personal website and blog, built with Astro. The design is
called Zellij, and it is as much the point of the site as the writing is.

Live site: [https://gabri.me](https://gabri.me)

## The design

Zellij is grounded in Cairo's Islamic architectural history rather than in
generic ornament: a manuscript carpet page framed by an exact star-and-cross
girih system, a computed two-centred arch struck over every post title, and a
rosette lattice drifting in the margins. Light mode is a qishani ivory
manuscript page; dark mode is the Blue Quran — gold on indigo, not an inverted
light theme.

The arches, lattice construction, three.js layers, and theme observatory are documented in [docs/DESIGNS.md](./docs/DESIGNS.md).

## Tech Stack

- **Framework**: Astro 7, with React 19 for the components used inside MDX
- **Content**: MDX through Astro content collections
- **Styling**: the design carries its own CSS in `src/styles/global.css`, with
  each component's rules kept beside it, over the reset in
  `src/styles/reset.css`
- **Graphics**: computed SVG throughout, and three.js for the night sky, the
  lattice pencil and the footer astrolabe
- **Language**: TypeScript (strict mode), checked with tsrs
- **Testing**: Vitest in isolated Node threads, with React Testing Library and
  happy-dom for DOM tests
- **Tooling**: oxlint (type-aware) and oxfmt
- **Environment**: Nix flakes
- **Deployment**: Cloudflare Workers

## Development

### Prerequisites

This project uses Nix for environment management. Enter the development shell:

```bash
nix develop
```

That gives you Node, pnpm, actionlint, the Astro language server and Cloudflare's
CLI, `cf`. Inside this repo `cf` runs the version pinned in `package.json`, the
one CI deploys with. The shell caches compiled Node modules in
`node_modules/.cache/node` unless you already set `NODE_COMPILE_CACHE`. CI
uses `nix develop .#ci` without that cache.

For local browser measurements, `nix develop .#perf` provides Node, pnpm and
OpenSSL. It sets `PLAYWRIGHT_DRIVER` to the Playwright module path and
`PLAYWRIGHT_BROWSERS_PATH` to the directory containing Chromium.

### Commands

```bash
# Start development server
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview

# Run tests
pnpm test

# Run tests with UI
pnpm test:ui

# Run tests (CI)
pnpm test:run

# Lint
pnpm lint

# Format
pnpm format

# Generate Astro types and check .ts, .tsx and .astro files
pnpm type-check
```

`pnpm type-check` runs `astro sync` before tsrs. It uses
`tsconfig.astro.json` to load `@astrojs/ts-content-mapper` for Astro files
under `src/`. Run it after editing an Astro component or page. `pnpm lint`
alone does not check template types.

**Note**: This project uses `pnpm`, not `npm` or `yarn`.

## Project Structure

```
src/
├── _content/          # MDX content
│   ├── blog/          # Blog posts (slug/post.mdx)
│   └── weekly-links/  # Weekly links (slug/post.mdx), not currently rendered
├── assets/            # Images used by pages and cards
├── components/        # Layout partials and components available to MDX bodies
├── config/            # Site metadata
├── layouts/           # Layout.astro: the site's only layout
├── lib/               # Content, excerpts, sitemap, robots, geometry and WebGL
├── pages/             # Routes and endpoints
├── styles/            # global.css: the design's base stylesheet
└── content.config.ts  # Collection definitions and schemas
```

`src/layouts/Layout.astro` is the site's only layout: it owns the whole `<head>`
(metadata, OpenGraph and Twitter cards, the pre-paint theme script) and the
carpet-page frame, and imports `src/styles/global.css`, the design's base
stylesheet.

## Routes

| Route          | Page                      |
| -------------- | ------------------------- |
| `/`            | Home                      |
| `/blog/[slug]` | Every published blog post |
| `/404`         | Page not found            |

Alongside them: `/feed.xml`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`,
`/og/[slug].png` (per-post social cards rendered with Satori) and `/card` (a
terminal business card, `curl gabri.me/card`).

## Content

Blog posts are MDX files at `src/_content/blog/{slug}/post.mdx`, loaded as an
Astro content collection. Each one carries YAML frontmatter validated against
the schema in `src/content.config.ts`:

```mdx
---
title: Post Title
date: 2024-01-01
published: true
tags: [tag1, tag2]
---

Post content here with full MDX support...
```

`published` defaults to `true` and `tags` to `[]`. `excerpt` is optional; when
it is absent, one is generated from the body.

Post bodies get `YouTube` and the design's prose link component supplied to
them, and can import anything else they need. Code fences are highlighted by
Shiki in dual light/dark themes, configured in `markdown.config.ts`, which also
turns a `filename=` or `title=` on the fence into a title bar above the block.

## Deployment

Deployed to Cloudflare Workers. Pages are prerendered to static HTML at build
time and served straight from Workers static assets; the `/card` endpoint is the
one thing rendered on demand, in the Worker itself, through
`@astrojs/cloudflare`. Cloudflare compresses the responses.

`pnpm build` writes everything to `.cloudflare/output/v1/workers/default`: the
site to `assets` and the Worker to `bundle`. The Worker itself is configured in
`cloudflare.config.ts`: `htmlHandling` is `drop-trailing-slash` so URLs behave
the way Astro's `trailingSlash: 'never'` writes them, and the `/feed`, `/work`
and `/blog` redirects declared in `astro.config.ts` are compiled into
`assets/_redirects` as 301s.

Always deploy with `--prebuilt`. Without it `cf` runs `astro build` itself and
skips the step in `pnpm build` that adds Markdown negotiation to the Worker.

```bash
pnpm exec cf deploy --prebuilt             # production
pnpm exec cf deploy --prebuilt --dry-run   # offline check, no credentials needed
```

CI (`.github/workflows/ci.yml`) runs the tests, linter, formatter check, type
check and build. On `main` it deploys; on a pull request it uploads a preview
version with `cf workers versions create --preview-alias`, giving every branch its
own URL, and keeps a single sticky comment on the PR pointing at it. Pull
requests from forks skip both, as they have no credentials.

It needs two repository secrets, `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID`, plus a repository _variable_ `GA4_TRACKING_ID` — a GA4
measurement ID is public, and it is only handed to the production build so that
previews carry no analytics at all.

The custom domain, gabri.me, is set in `cloudflare.config.ts`.

## Documentation

Supporting documentation lives in `docs/`. The README and agent instructions stay at the repository root.

- [Site design](./docs/DESIGNS.md)
- [Content collections migration](./docs/MIGRATION-CONTENT-COLLECTIONS.md)
- [UnoCSS removal](./docs/MIGRATION-UNOCSS.md)
- [IndexNow setup and submission](./docs/INDEXNOW.md)

## License

MIT
