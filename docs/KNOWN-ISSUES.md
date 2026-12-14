# Known issues — audit register (no fixes in scope)

This page records observations from the documentation pass. Nothing here was
fixed by that pass; each item states evidence and impact so a future,
separately approved change can act on it.

## Tests that assert too little

- `tests/benchmark.spec.ts` computes FPS over 5 seconds, then discards the
  result — no `expect` on the value. A rendering regression that tanks FPS
  passes silently.
- `tests/animation-verification.spec.ts` only checks that the
  `.swap-animation` container is visible. It does not check that descriptors
  rotate, that spans exist, or that timing windows are correct.
- `tests/font-performance.spec.ts` logs `font-display` with `console.log`;
  the assertion that follows is real, the log is leftover noise.

## Accessibility gaps

- No `prefers-reduced-motion` media query in `src/style.css`: the 6s flip
  and swap loops run for every visitor, including those who asked their OS
  for reduced motion.
- The five descriptor spans and the letter-spanned H1 are exposed to
  assistive tech as constructed. Evaluators consistently flag
  one-letter-at-a-time spans and grid-stacked simultaneous text as at-risk;
  no test covers screen-reader output. (Documented risk, not verified with
  assistive technology in this pass.)

## Shipped but unreferenced assets

- `public/assets/cormorant-garamond/CormorantGaramond-SemiBold.ttf`
  (685,732 bytes) is referenced nowhere; Vite still copies it into `dist/`.
- 16 of 43 favicon files are referenced by no HTML/manifest/browserconfig
  path (full list in [ASSETS](ASSETS.md)), including all `-precomposed`
  variants and `android-chrome-512x512.png`.
- Two different `favicon.ico` files ship: `public/favicon.ico` (34,494 B,
  implicit) and `public/assets/favicons/favicon.ico` (7,406 B, linked).
- 31 tracked `*:Zone.Identifier` Windows sidecars live in
  `public/assets/favicons/`, plus an orphan
  `site.webmanifest:Zone.Identifier` with no matching manifest file.
  `.gitignore` cannot untrack them; removal needs an explicit `git rm`.

## Metadata drift

- JSON-LD `sameAs` Stack Overflow URL
  (`http://stackoverflow.com/users/1435626/rahul`) differs from the visible
  icon link (`https://stackoverflow.com/users/1435626/xrahul`); the JSON-LD
  copy uses `http://`.
- JSON-LD `alumniOf` uses `http://cecmohali.org` URLs and a logo URL on the
  same host; `tests/structured-data.spec.ts` pins the Stack Overflow variant,
  so fixing the drift requires updating the test in the same change.
- `sitemap.xml` lastmod is 2024-04-27 while `master` moved through
  2026-04-27; crawlers may treat the date as stale.
- `package.json` `homepage`/`repository` point at
  `github.com/xRahul/xRahul.github.io` while the served domain is
  `rahulja.in` (`public/CNAME`). Not wrong for GitHub Pages, but the two
  identities are easy to confuse.
- `"license": "ISC"` in `package.json` has no LICENSE file in the repo.
  The Cormorant Garamond font licence is likewise not recorded in-repo.

## Repository hygiene

- `.gitignore` still carries Jekyll-era lines (`/_site/`,
  `/.jekyll-cache/`, `*.sass-cache`, `yarn-error.log`) from the pre-Vite
  site. Harmless if kept; dead weight either way.
- No `engines` field or `.nvmrc`: Node 20 is known only from the two
  workflow files. A contributor on Node 18+ gets no signal until CI.
- Remote branches include long-stale names (`old-site`, `new-site`,
  `master-chalk`, many `snyk-fix-*`). They do not affect the live site.

## Test matrix limits

- Playwright projects are desktop Chromium/Firefox/WebKit only. The CSS has
  a 540px mobile breakpoint, but no mobile device project exercises it.
- `playwright.config.ts` sets no `expect` timeout overrides and relies on
  defaults; acceptable now, worth revisiting if specs grow timing asserts.
