# Documentation index

Snapshot of this repository as coded. Every statement is traceable to a
source file; file paths are given as anchors. This index was produced by
reading the code, not from external sources, and it changes no code.

## Reading order

| #   | Document                        | What it answers                                        |
| --- | ------------------------------- | ------------------------------------------------------ |
| 1   | [PRD](PRD.md)                   | What the site is, who it is for, what content exists.  |
| 2   | [Technical design](TD.md)       | Stack, architecture, build, deploy, browser support.   |
| 3   | [SEO and PWA](SEO-PWA.md)       | Meta tags, structured data, manifest, sitemap, icons.  |
| 4   | [Assets](ASSETS.md)             | Every file under `public/`: referenced or not, sizes.  |
| 5   | [Runbook](RUNBOOK.md)           | Install, run, lint, test, CI, manual deploy.           |
| 6   | [Known issues](KNOWN-ISSUES.md) | Audit register. Observations only — no fixes in scope. |

## Rules used for this snapshot

- Personal facts are reported **as coded** in `index.html` (meta tags and
  JSON-LD). They are not verified against reality.
- Sizes are byte counts of the files as tracked, from `git ls-files` and
  the filesystem at snapshot time.
- Branch, workflow, and test behaviour is described from
  `.github/workflows/` and `tests/` as they exist on `master`.

## Repository layout

```
index.html                  Single page (entry point)
src/style.css               All styling and animation
public/                     Copied verbatim to dist/ by Vite
  CNAME                     Custom domain for GitHub Pages
  manifest.json             Web app manifest
  robots.txt, sitemap.xml   Crawler files
  favicon.ico               Root favicon (duplicate, see ASSETS.md)
  assets/
    cormorant-garamond/     Display font (woff2 used, ttf unreferenced)
    favicons/               Icon set incl. Zone.Identifier sidecars
    images/rahul-jain.jpg   Social-preview image (OG/Twitter)
tests/                      Six Playwright spec files
playwright.config.ts        Test projects and dev-server wiring
.github/workflows/          ci.yml (test), deploy.yml (manual deploy)
docs/                       This documentation set
```

Root `README.md` is the short entry point. This folder is the detail.
