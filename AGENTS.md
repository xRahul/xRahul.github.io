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
- Work on a branch, commit per phase, do not push or merge without the
  owner's explicit word.
- Node version is pinned by `.nvmrc` (20).
