# Asset inventory — `public/`

Vite copies `public/` verbatim into `dist/`. This revision (December 2026
size pass) deleted every unreferenced file, so what is listed here is what
ships and is used. Sizes are exact byte counts at revision time.

## Fonts — `public/assets/cormorant-garamond/`

| File                               | Bytes | Referenced                                                                                                                                                                                                |
| ---------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CormorantGaramond-SemiBold.woff2` | 1,808 | Yes — `@font-face` in `src/style.css` and `<link rel="preload">`. Subsetted to the only glyphs the page renders (A H I J L N R U + space) from the full SemiBold; full-size sources removed from the repo |
| `OFL.txt`                          | 4,387 | Font licence (SIL OFL 1.1), shipped alongside the font                                                                                                                                                    |

Previously shipped here and now removed: the full `.ttf` (685,732 bytes,
referenced nowhere) and the unsubsetted `.woff2` (21,012 bytes).

## Images

| File                           | Bytes  | Referenced                                                                                                                                  |
| ------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `assets/images/rahul-jain.jpg` | 51,342 | Yes — `og:image`/`twitter:image` and JSON-LD `image`; no `<img>` use. 512×512, recompressed q72 from the original 1024×1024 (192,307 bytes) |

## Favicons — `public/assets/favicons/` (27 files, all referenced)

Referenced by path from `index.html`, `public/manifest.json`, and
`browserconfig.xml` (union recomputed at revision time; unreferenced
remainder is now empty): `android-chrome-192x192.png`, `apple-touch-icon.png`,
`browserconfig.xml`, `favicon-128.png`, `favicon-16x16.png`,
`favicon-32x32.png`, `favicon-96x96.png`, `favicon.ico`,
`mstile-144x144.png`, `mstile-150x150.png`, `mstile-310x150.png`,
`mstile-310x310.png`, `mstile-70x70.png`, `safari-pinned-tab.svg`, plus
manifest-only icons: `android-chrome-36x36.png`, `android-chrome-48x48.png`,
`android-chrome-144x144.png`, `android-chrome-256x256.png`,
`android-chrome-384x384.png`, `apple-touch-icon-57x57.png`,
`apple-touch-icon-60x60.png`, `apple-touch-icon-72x72.png`,
`apple-touch-icon-76x76.png`, `apple-touch-icon-114x114.png`,
`apple-touch-icon-120x120.png`, `apple-touch-icon-192x192.png`,
`apple-touch-icon-512x512.png`.

Removed in the size pass: 16 unreferenced icons (all `-precomposed`
variants, `android-chrome-512x512/72x72/96x96.png`,
`apple-touch-icon-144x144/152x152/180x180.png`), the duplicate root
`public/favicon.ico` (34,494 bytes; the linked
`assets/favicons/favicon.ico`, 7,406 bytes, is now the only `.ico`), and
all 31 tracked `*:Zone.Identifier` sidecars (0 bytes each; the
`.gitignore` pattern `*:Zone.Identifier` prevents recurrence). Note
`apple-touch-icon-180x180.png` was removed in favour of the same-sized
`apple-touch-icon.png` that the page actually links.

## Text and config files in `public/`

| File                                            | Purpose                                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `CNAME` (10 bytes)                              | Custom domain `rahulja.in` for GitHub Pages                                                 |
| `manifest.json` (2,441 bytes)                   | Web app manifest, 18 icons                                                                  |
| `robots.txt` (46 bytes)                         | Allow all crawlers                                                                          |
| `sitemap.xml`                                   | Single URL; `lastmod` element removed in the size pass so the file cannot go stale silently |
| `assets/favicons/browserconfig.xml` (481 bytes) | Microsoft tile config                                                                       |

## Inline icons (not files)

The four social icons are inline SVG paths inside `index.html`
(viewBoxes `0 0 384 512`, `0 0 448 512`, `0 0 496 512` ×2), with one
consolidated Font Awesome Free 6.5.2 licence comment above the icon row.
No icon font or JS library is loaded.
