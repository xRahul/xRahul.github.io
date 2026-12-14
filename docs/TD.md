# Technical design — as built

## Stack

| Layer    | Choice                                                       | Anchor                                         |
| -------- | ------------------------------------------------------------ | ---------------------------------------------- |
| Page     | Single static HTML file, 232 lines                           | `index.html`                                   |
| Style    | One CSS file, 217 lines, no preprocessor                     | `src/style.css`                                |
| Build    | Vite 7.3.1, default configuration                            | `package.json:8`, no `vite.config.*` in repo   |
| Test     | Playwright 1.58 (`@playwright/test`)                         | `package.json:26`                              |
| Format   | Prettier 3.8.1                                               | `package.json:27`, `.prettierrc`               |
| Runtime  | Node 20 in CI (no `engines`, no `.nvmrc`)                    | `.github/workflows/ci.yml`, `deploy.yml`       |
| Hosting  | GitHub Pages via `peaceiris/actions-gh-pages`, custom domain | `.github/workflows/deploy.yml`, `public/CNAME` |
| Language | ES module package (`"type": "module"`)                       | `package.json:5`                               |

There is no application JavaScript. The only script tag is the JSON-LD data
block. Icons are inline SVG paths with a Font Awesome Free 6.5.2 licence
comment in `index.html`.

## Architecture and data flow

```
Browser
  -> GET /                index.html (Vite dev server locally,
                                     static dist/ in production)
  -> GET /src/style.css   linked stylesheet (bundled by Vite at build)
  -> GET /assets/cormorant-garamond/*.woff2   preloaded font
  -> GET /manifest.json, favicons, rahul-jain.jpg   static files from public/
  -> outbound links       four external social profiles (new page load)
```

Vite copies `public/` verbatim into `dist/` at build time and processes the
stylesheet/page referenced from `index.html`. Nothing is rendered on a
server; GitHub Actions builds and publishes `dist/` only when a human runs
the manual deploy workflow (see [Runbook](RUNBOOK.md)).

## Page structure (`index.html`)

1. `<head>` — charset, viewport, theme color, Bing verification meta,
   Microsoft tile metas, Open Graph and Twitter tags, font preload,
   manifest/icons, stylesheet link, JSON-LD `Person` block.
2. `<body>` — one centered column (`.innie`):
   - `h1.title.flip-animation`: letters `R A H U L  J A I N` as spans with
     inline `--i: 1..9`; CSS staggers `flip` by `calc(0.1s * var(--i))`.
   - `h2.subtitle.swap-animation`: five descriptor spans, grid-stacked in
     one cell, shown one at a time by `swap-1`…`swap-5` keyframes.
   - `span.subnote`: the four icon links.

## Styling and animation (`src/style.css`)

- `@font-face`: Cormorant Garamond 600, woff2 only, `font-display: swap`,
  Latin-oriented `unicode-range`. Title stack falls back to
  Book Antiqua/Palatino/serif; subtitle and subnote use the serif stack.
- Layout: `body` and `.innie` are flex columns centered on both axes;
  `body` is `min-height: 100vh`.
- Flip: `animation: flip 6s infinite`, `transform: rotateY(360deg)` held
  to 95% — most of the cycle is static, the visible flip is brief.
  `will-change: transform` on the letter spans.
- Swap: each span has `animation-duration: 6s`, staggered visibility
  windows (span 1 from 0% with wrap-around, spans 2–5 in successive
  10% windows). Hidden spans use `opacity: 0` + `visibility: hidden`.
- Responsive: below 540px, title/subtitle/subnote use `vw` font sizes.
- No `prefers-reduced-motion` handling exists (see Known issues).

## Performance decisions visible in code

- Font preloaded in `<head>` (`rel="preload"`, woff2, `crossorigin`).
- Only the woff2 font is referenced; a 685,732-byte `.ttf` sits unused in
  the same folder and is still copied to `dist/` (see Known issues).
- Swap animation animates `opacity`/`visibility` only (compositor-friendly),
  avoiding layout work per cycle.
- Social preview image is referenced by URL only; no `<img>` on the page.

## Testing (`playwright.config.ts`, `tests/`)

Three desktop projects — Chromium, Firefox, WebKit — run against
`npm run dev` at `http://localhost:5173` (auto-started by Playwright).
CI raises retries to 2 and workers to 1. Six spec files cover title/
heading/links (`e2e.spec.ts`), OG/Twitter/favicon tags (`seo.spec.ts`),
JSON-LD (`structured-data.spec.ts`), font-display
(`font-performance.spec.ts`), animation container presence
(`animation-verification.spec.ts`), and an FPS measurement
(`benchmark.spec.ts`). Two of these assert weakly — recorded, not fixed,
in [Known issues](KNOWN-ISSUES.md).

## Configuration surface

- `.prettierrc`: semicolons, single quotes, tab width 2, trailing commas es5.
- `package.json` scripts are the whole command surface (see Runbook).
- No environment variables, secrets, or config files are read by the site.
  The deploy workflow uses the built-in `GITHUB_TOKEN`.

## History in one paragraph

First commit 2015-02-07 was a Jekyll site with posts, forms, and analytics;
the repository evolved through several redesigns into the current single
static page built with Vite. Remote branches from that history and from
automated fix bots still exist; they are not part of the current site and
were left untouched by this documentation pass.
