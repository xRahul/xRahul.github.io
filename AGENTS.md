# Agent instructions — rahulja.in

One-page static site (Vite, no runtime JS libraries). Full detail lives
in local `docs/` (gitignored — never commit or push it; see
`docs/README.md` when present locally). Key rules for any future agent:

## Viewport checks are mandatory

Before calling any layout, CSS, or HTML change done, verify the page at
every size class — not just desktop:

| Width  | Class                           |
| ------ | ------------------------------- |
| 320px  | small phone                     |
| 360px  | Android phone                   |
| 375px  | iPhone SE class                 |
| 390px  | modern iPhone class             |
| 768px  | tablet portrait                 |
| 1024px | tablet landscape / small laptop |
| 1280px | desktop                         |
| 1440px | large desktop                   |

Encoded in `tests/e2e.spec.ts` (“heading and links fit every viewport
width”: heading + both social links visible, no horizontal overflow).
Do not weaken or remove it. When a change touches layout, also take
screenshots at representative widths (e.g. 360, 768, 1440) and eyeball
them:

```sh
npx playwright screenshot --browser chromium \
  --viewport-size=360,740 http://localhost:4173/ shot-360.png
```

## Lighthouse checks

Live site: **https://rahulja.in**. Run Lighthouse
(https://github.com/GoogleChrome/lighthouse) via `npx` on demand — do not
add it as a dependency. Use the Playwright Chromium binary as
`CHROME_PATH`:

```sh
CHROME_PATH=$HOME/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome \
npx lighthouse https://rahulja.in \
  --only-categories=performance,accessibility,best-practices,seo \
  --chrome-flags='--headless=new --no-sandbox'
```

Run it (a) against local preview (`npm run preview`) before merge and
(b) against https://rahulja.in after deploy. Record scores in local
`docs/RUNBOOK.md`; investigate any category that drops vs the recorded
baseline instead of shipping it.

## Commands

```sh
npm ci
npm run dev        # http://localhost:5173
npm run lint       # Prettier check (whole repo, docs included)
npm run build      # dist/ — measure shipped bytes after asset changes
npm test           # Playwright; local Chromium-only fast path:
npx playwright test --project=chromium
```

## Rules

- Ship nothing unreferenced: Vite copies `public/` verbatim to `dist/`.
  Check new assets are actually linked before adding them.
- Keep runtime dependency-free; devDeps are build/test only.
- `docs/` is local-only documentation (in `.gitignore`): keep it in sync
  locally when code/assets change, but never commit or push it.
- Deploys: Cloudflare Pages (git `master`, build `npm run build`, output
  `dist`) is canonical for rahulja.in. `.github/workflows/deploy.yml`
  (peaceiris → `gh-pages`) is only the xrahul.github.io mirror.
- Work on a branch, commit per phase, do not push or merge without the
  owner's explicit word.
- Node version is pinned by `.nvmrc` (20).
- Modern-web guidance, distilled (package intentionally not installed —
  needs Node ≥22, site passes its legacy scan with 0 findings): prefer
  `dvh` with `vh` fallback, style `:focus-visible`, keep interactive
  targets ≥44px, fluid type via `clamp()` not bare `vw`.
