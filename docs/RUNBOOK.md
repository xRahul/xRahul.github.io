# Runbook

## Prerequisites

- Node 20 (what CI uses in `.github/workflows/ci.yml` and `deploy.yml`).
  There is no `engines` field or `.nvmrc`, so nothing enforces this locally.
- npm, for `package-lock.json` reproducibility (`npm ci`).

## Install

```sh
npm ci
```

## Commands (`package.json` scripts)

| Command           | Runs                 | Notes                                                                     |
| ----------------- | -------------------- | ------------------------------------------------------------------------- |
| `npm run dev`     | `vite`               | Dev server at `http://localhost:5173`; Playwright starts it automatically |
| `npm run build`   | `vite build`         | Output in `dist/` (gitignored)                                            |
| `npm run preview` | `vite preview`       | Serves the production build locally                                       |
| `npm run lint`    | `prettier --check .` | Format check over the whole repo, docs included                           |
| `npm run format`  | `prettier --write .` | Reformat everything — check `git diff` after                              |
| `npm test`        | `playwright test`    | Runs all specs in Chromium, Firefox, WebKit                               |

## Tests

Playwright projects are desktop Chromium, Firefox, and WebKit
(`playwright.config.ts`). In CI: retries 2, one worker, HTML report uploaded
as an artifact for 30 days. Locally the dev server is reused if already
running.

| Spec                             | Asserts                                                                                                                                |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/e2e.spec.ts`              | Title, visible `h1.title`, two social links by aria-label, heading/links fit at 8 viewport widths (320–1440px, no horizontal overflow) |
| `tests/seo.spec.ts`              | Exact OG/Twitter meta values; exact favicon/manifest link hrefs                                                                        |
| `tests/structured-data.spec.ts`  | JSON-LD parses; `@context`/`@type`/name/jobTitle/url; three `sameAs` URLs present                                                      |
| `tests/font-performance.spec.ts` | Loaded Cormorant Garamond face has `font-display: swap`                                                                                |

First local run needs browser binaries: `npx playwright install` (CI uses
`--with-deps`).

## Viewport checks (mandatory)

Every layout/CSS/HTML change must be checked at all size classes, not just
desktop: 320, 360, 375, 390 (phones), 768 (tablet portrait), 1024 (tablet
landscape/small laptop), 1280, 1440 (desktops). This is encoded in
`tests/e2e.spec.ts` — “heading and links fit every viewport width” asserts
the H1 and both social links are visible and there is no horizontal
overflow at each width. When layout changes, also capture and eyeball
screenshots at representative widths (360, 768, 1440) against a dev or
preview server, e.g.:

```sh
npx playwright screenshot --browser chromium \
  --viewport-size=360,740 http://localhost:4173/ shot-360.png
```

This rule is also recorded in `AGENTS.md` so future agents pick it up.

## CI (`.github/workflows/ci.yml`)

On push/PR to `master` or `main`: Node 20 → `npm ci` → Prettier check →
build → install Playwright browsers with deps → `npm test` → upload
`playwright-report/`. Any failure fails the workflow; tests gate merges only
if branch protection is configured outside this repo (not visible here).

## Deploy (`.github/workflows/deploy.yml`)

Manual only: the workflow triggers on `workflow_dispatch`, never on push.
Steps: Node 20 → `npm ci` → `npm run build` → publish `./dist` to the
`gh-pages` branch with `peaceiris/actions-gh-pages` using the built-in
`GITHUB_TOKEN`. `public/CNAME` rides along into `dist/` and keeps the
custom domain `rahulja.in` attached. There is no staging environment and no
rollback step in the workflow; rollback is re-running a previous build.

## Troubleshooting

- Port 5173 busy: Playwright reuses a running dev server locally
  (`reuseExistingServer: !CI`); stop the other process or change the port in
  both the command and `playwright.config.ts`.
- `npm run lint` fails on new docs: run `npx prettier --write` on the new
  Markdown files, then re-check scope with `git diff --stat`.
- Fonts/tests disagree locally but pass in CI: check the browser binaries
  match Playwright 1.58 (`npx playwright install` after `npm ci`).
