# Known issues — audit register

Remaining observations after the December 2026 size/fix pass. Items fixed
in that pass are listed at the end for traceability. Nothing here is
scheduled work; each item needs its own approval.

## Remaining

- **Alumni URLs may be dead.** JSON-LD `alumniOf` uses
  `http://cecmohali.org` (logo, sameAs, email). An HTTPS probe on
  2026-12-14 returned no response (curl code 000), so the URLs were left
  as coded rather than rewritten unverified. Needs a current canonical
  alumni URL from the owner.
- **JSON-LD `sameAs` includes Facebook**, which has no visible icon link.
  Intentional or leftover is undecided in-repo.
- **Stale remote branches** (`old-site`, `new-site`, `master-chalk`, many
  `snyk-fix-*`) still exist on the remote. They do not affect the site.
- **Mobile coverage is visibility/overflow-only.** The viewport matrix
  (320–1440px in `e2e.spec.ts`) asserts heading/links visible and no
  horizontal overflow, but there is no device emulation, OS text-scaling,
  or screenshot-diff coverage; visual regressions beyond overflow rely on
  the manual screenshot checks in the Runbook.
- **Image floor not reached.** The OG image (51,342 bytes at 512×512 q72)
  could go smaller (400×400 q70 ≈ 33kB measured) at visible quality cost;
  deferred as a judgement call, not a defect.

## Fixed in the December 2026 pass

- Assertion-less `benchmark.spec.ts` and presence-only
  `animation-verification.spec.ts` deleted; a mobile-viewport assertion
  was folded into `e2e.spec.ts` and later expanded to the 320–1440px
  viewport matrix (see Runbook). Leftover `console.log` removed
  from `font-performance.spec.ts`.
- `prefers-reduced-motion` support added in `src/style.css`.
- H1 screen-reader name fixed (aria-label, aria-hidden spans).
- Subtitle rotation line (`h2.subtitle.swap-animation` + swap CSS) and
  the Stack Overflow and Twitter icon links removed entirely, including
  their JSON-LD `sameAs` entries; tests and docs synced.
- Unreferenced `.ttf` (685,732 B), 16 unreferenced favicons, duplicate
  root `favicon.ico`, and 31 tracked `Zone.Identifier` files removed;
  font subsetted to 1,808 B; OG image recompressed to 51,342 B.
- LICENSE (ISC) and font OFL text added; `package.json` homepage set to
  `https://rahulja.in`; `.nvmrc` pins Node 20 and both workflows use it;
  `sitemap.xml` `lastmod` removed; Jekyll-era `.gitignore` lines removed.
