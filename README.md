# rahulja.in — Rahul Jain's personal website

A one-page static website: animated name heading and two social links
(LinkedIn, GitHub). No JavaScript, no backend — one HTML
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
tests/                Playwright specs (e2e, seo, structured data, font)
.github/workflows/    ci.yml (test on push/PR) · deploy.yml (manual deploy)
```

## Documentation

A full documentation set (PRD, technical design, SEO/PWA, asset
inventory, runbook, known-issues register) is maintained locally under
`docs/` and is gitignored — it is not committed or pushed to this
repository. Agent rules live in `AGENTS.md`.

## Deploy

Manual only: run the `Deploy` workflow in GitHub Actions
(`workflow_dispatch`). It builds with Vite and publishes `dist/` to
GitHub Pages. It does not run on push.
