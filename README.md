# rahulja.in — Rahul Jain's personal website

A one-page static website: animated name heading, rotating descriptors
(Software Engineer · Avid Reader · Tech Enthusiast · Gamer · Amateur
Guitarist), and four social links. No JavaScript, no backend — one HTML
file and one stylesheet, built with Vite and served from GitHub Pages at
<https://rahulja.in>.

## Quick start

```sh
npm ci
npm run dev        # http://localhost:5173
```

Node 20 matches CI (`.github/workflows/ci.yml`).

## Commands

| Command           | What it does                                 |
| ----------------- | -------------------------------------------- |
| `npm run dev`     | Vite dev server                              |
| `npm run build`   | Production build into `dist/`                |
| `npm run preview` | Serve the production build locally           |
| `npm run lint`    | Prettier format check over the whole repo    |
| `npm run format`  | Prettier write over the whole repo           |
| `npm test`        | Playwright tests (Chromium, Firefox, WebKit) |

## Layout

```
index.html            The page (meta/SEO tags, JSON-LD, content)
src/style.css         All styling and animation
public/               Static files copied verbatim to dist/
  assets/favicons/    Icon set            assets/images/  Social image
  assets/cormorant-garamond/  Display font
tests/                Playwright specs (e2e, seo, structured data, font, animation)
.github/workflows/    ci.yml (test on push/PR) · deploy.yml (manual deploy)
docs/                 Full documentation set — start at docs/README.md
```

## Documentation

- [PRD](docs/PRD.md) — product requirements as built
- [Technical design](docs/TD.md) — stack, architecture, build, tests
- [SEO and PWA](docs/SEO-PWA.md) — meta tags, structured data, manifest
- [Assets](docs/ASSETS.md) — inventory of `public/`
- [Runbook](docs/RUNBOOK.md) — install, test, CI, deploy steps
- [Known issues](docs/KNOWN-ISSUES.md) — audit register (observations only)

## Deploy

Manual only: run the `Deploy` workflow in GitHub Actions
(`workflow_dispatch`). It builds with Vite and publishes `dist/` to
GitHub Pages. It does not run on push.
