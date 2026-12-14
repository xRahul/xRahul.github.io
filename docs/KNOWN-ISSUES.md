# Known issues — audit register

Remaining observations after the December 2026 size/fix pass. Items fixed
in that pass are listed at the end for traceability. Nothing here is
scheduled work; each item needs its own approval.

## Remaining

- **Subtitle rotation and assistive tech.** The H1 is fixed (aria-label +
  aria-hidden letter spans), but the five descriptor spans in
  `h2.swap-animation` are all in the DOM, grid-stacked, shown/hidden by
  CSS opacity/visibility. Screen-reader behaviour was not verified with
  assistive technology. A robust fix (e.g. aria-hidden toggling) cannot be
  pure CSS and was deliberately not improvised.
- **Alumni URLs may be dead.** JSON-LD `alumniOf` uses
  `http://cecmohali.org` (logo, sameAs, email). An HTTPS probe on
  2026-12-14 returned no response (curl code 000), so the URLs were left
  as coded rather than rewritten unverified. Needs a current canonical
  alumni URL from the owner.
- **JSON-LD `sameAs` includes Facebook**, which has no visible icon link.
  Intentional or leftover is undecided in-repo.
- **Stale remote branches** (`old-site`, `new-site`, `master-chalk`, many
  `snyk-fix-*`) still exist on the remote. They do not affect the site.
- **Mobile coverage is presence-only.** A 375px viewport test asserts the
  H1 is visible; there is still no mobile device/emulation project, so
  layout quality at small widths is covered only to that depth.
- **Image floor not reached.** The OG image (51,342 bytes at 512×512 q72)
  could go smaller (400×400 q70 ≈ 33kB measured) at visible quality cost;
  deferred as a judgement call, not a defect.

## Fixed in the December 2026 pass

- Assertion-less `benchmark.spec.ts` and presence-only
  `animation-verification.spec.ts` deleted; descriptor and mobile-viewport
  assertions folded into `e2e.spec.ts`. Leftover `console.log` removed
  from `font-performance.spec.ts`.
- `prefers-reduced-motion` support added in `src/style.css`.
- H1 screen-reader name fixed (aria-label, aria-hidden spans).
- JSON-LD Stack Overflow `sameAs` aligned to the visible
  `https://stackoverflow.com/users/1435626/xrahul` (test updated in sync).
- Unreferenced `.ttf` (685,732 B), 16 unreferenced favicons, duplicate
  root `favicon.ico`, and 31 tracked `Zone.Identifier` files removed;
  font subsetted to 1,808 B; OG image recompressed to 51,342 B.
- LICENSE (ISC) and font OFL text added; `package.json` homepage set to
  `https://rahulja.in`; `.nvmrc` pins Node 20 and both workflows use it;
  `sitemap.xml` `lastmod` removed; Jekyll-era `.gitignore` lines removed.
