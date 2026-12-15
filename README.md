# rahulja.in — Rahul Jain's personal website

A fast static site with a simple home page and a generated project showcase:
six open-source project pages with fresh screenshots, architecture diagrams,
FAQs, structured data, and per-project social images. Zero runtime JavaScript,
zero runtime dependencies.

Live: <https://rahulja.in> · Projects: <https://rahulja.in/projects/>

## Quick start

```sh
npm ci
npm run dev        # http://localhost:5173
npm run build      # dist/ (includes generated project pages)
npm run preview    # serve dist/ on :4173
npm test           # Playwright tests
npm run test:unit  # Node unit tests for the showcase generator
```

Node 20 is pinned by `.nvmrc`.

## How it works

- `showcase.json` lives in each showcased repository and is the source of truth
  for its card and detail page (tagline, summary, problem, features, stack,
  FAQ, links, image crop, diagram).
- `scripts/showcase.mjs --refresh` fetches the allowlisted repositories at
  pinned commits, validates `showcase.json` and diagrams, renders READMEs via
  the GitHub Markdown API, derives WebP assets (hero, diagram, README images)
  and 1200×630 social images, then writes `src/projects.snapshot.json` and
  `src/showcase-assets/`.
- `npm run build` runs generation from that committed snapshot, builds the
  Vite multi-page site (`index.html`, `projects/index.html`,
  `projects/<slug>/index.html`, `404.html`), and writes `public/sitemap.xml`
  and `public/_redirects`.
- `.github/workflows/showcase-refresh.yml` runs weekly, opens/updates a snapshot
  PR after all gates pass, and files an issue on failure.
- Cloudflare Pages is the canonical host (`npm run build` → `dist`).
  `.github/workflows/deploy.yml` mirrors `dist/` to GitHub Pages after CI and
  pings IndexNow.

## Commands

| Command                   | What it does                                          |
| ------------------------- | ----------------------------------------------------- |
| `npm run dev`             | Vite dev server                                       |
| `npm run build`           | Generate project pages + production build into `dist` |
| `npm run preview`         | Serve the production build                            |
| `npm run update:projects` | Refresh the snapshot from GitHub (`GH_TOKEN`)         |
| `npm run test:unit`       | Node unit tests (`scripts/showcase.test.mjs`)         |
| `npm test`                | Playwright tests                                      |
| `npm run lint`            | Prettier check                                        |
| `npm run format`          | Prettier write                                        |

## Layout

```
index.html                 Home page
src/style.css              All styles (light/dark, responsive)
src/project-template.html  Detail page template
src/projects-index.html    /projects/ page template
src/projects.snapshot.json Generated snapshot (committed)
src/showcase-assets/       Derived project images + README fragments
scripts/showcase.mjs       Snapshot refresh + page generator
scripts/showcase.test.mjs  Unit tests + validator fixtures
public/                    Static assets, fonts, favicons, llms.txt
  assets/fonts/            Inter (OFL)
  assets/cormorant-garamond/ Cormorant Garamond (OFL)
tests/                     Playwright specs (e2e, seo, structured data, font)
.github/workflows/         ci.yml, deploy.yml, showcase-refresh.yml
```

## Documentation

Full local documentation (PRD, technical design, SEO/PWA, assets, runbook,
known issues) lives under `docs/` and is gitignored. Agent rules live in
`AGENTS.md`.

## Showcased projects

Each repository carries `showcase.json` at its root:

- GroupingMessages
- NotifyAvailability
- vision202020
- materialisheep (Material HN)
- Pi-setup
- Programming-Quiz-System

## Deploy

Canonical: Cloudflare Pages builds `master` with `npm run build` and serves
`dist/`. After CI passes on `master`, `.github/workflows/deploy.yml` mirrors
the same build to `gh-pages` and submits the sitemap URLs to IndexNow.
