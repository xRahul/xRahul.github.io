# Asset inventory — `public/`

Vite copies `public/` verbatim into `dist/`, so every file below ships to the
live site whether or not any page references it. Sizes are exact byte counts
at snapshot time. “Referenced” means the path appears in `index.html`,
`public/manifest.json`, or `public/assets/favicons/browserconfig.xml`.

## Fonts — `public/assets/cormorant-garamond/`

| File                               | Bytes   | Referenced                                                       |
| ---------------------------------- | ------- | ---------------------------------------------------------------- |
| `CormorantGaramond-SemiBold.woff2` | 21,012  | Yes — `@font-face` in `src/style.css` and `<link rel="preload">` |
| `CormorantGaramond-SemiBold.ttf`   | 685,732 | **No** — no reference in HTML or CSS; still copied to `dist/`    |

## Images

| File                              | Bytes   | Referenced                                                           |
| --------------------------------- | ------- | -------------------------------------------------------------------- |
| `assets/images/rahul-jain.jpg`    | 192,307 | Yes — `og:image`/`twitter:image` and JSON-LD `image`; no `<img>` use |
| `favicon.ico` (root of `public/`) | 34,494  | Implicitly served at `/favicon.ico`; no explicit link                |
| `assets/favicons/favicon.ico`     | 7,406   | Yes — `<link rel="shortcut icon">`                                   |

The two `favicon.ico` files differ in size and are therefore different
files; only the `assets/favicons/` one is linked from the page.

## Favicons — `public/assets/favicons/` (43 files excluding sidecars)

Referenced by path (27): `android-chrome-192x192.png`, `apple-touch-icon.png`,
`browserconfig.xml`, `favicon-128.png`, `favicon-16x16.png`,
`favicon-32x32.png`, `favicon-96x96.png`, `favicon.ico`,
`mstile-144x144.png`, `mstile-150x150.png`, `mstile-310x150.png`,
`mstile-310x310.png`, `mstile-70x70.png`, `safari-pinned-tab.svg` (from
`index.html`/`browserconfig.xml`), plus manifest-only icons:
`android-chrome-36x36.png`, `android-chrome-48x48.png`,
`android-chrome-144x144.png`, `android-chrome-256x256.png`,
`android-chrome-384x384.png`, `apple-touch-icon-57x57.png`,
`apple-touch-icon-60x60.png`, `apple-touch-icon-72x72.png`,
`apple-touch-icon-76x76.png`, `apple-touch-icon-114x114.png`,
`apple-touch-icon-120x120.png`, `apple-touch-icon-192x192.png`,
`apple-touch-icon-512x512.png`, and `mstile-70x70.png` (already counted).

Shipped but not referenced by any of the three files above (16):
`android-chrome-512x512.png` (6,963), `android-chrome-72x72.png` (1,249),
`android-chrome-96x96.png` (1,592), `apple-touch-icon-144x144.png` (2,265),
`apple-touch-icon-152x152.png` (2,373),
`apple-touch-icon-180x180.png` (2,809 — the page links
`apple-touch-icon.png`, a same-sized sibling, instead), and ten
`-precomposed` variants: `apple-touch-icon-57x57-precomposed.png`,
`-60x60-`, `-72x72-`, `-76x76-`, `-114x114-`, `-120x120-`, `-144x144-`,
`-152x152-`, `-180x180-`, and `apple-touch-icon-precomposed.png`.

## Zone.Identifier sidecars

31 files named `*.png:Zone.Identifier` (and similar) are tracked in git
under `public/assets/favicons/`, e.g.
`android-chrome-192x192.png:Zone.Identifier`. These are Windows download
metadata sidecars. They are part of the tracked tree, so a `.gitignore`
pattern alone cannot remove them from the repository — see
[Known issues](KNOWN-ISSUES.md). One more, `site.webmanifest:Zone.Identifier`,
has no corresponding `.webmanifest` file in the folder.

## Text and config files in `public/`

| File                                      | Purpose                                     |
| ----------------------------------------- | ------------------------------------------- |
| `CNAME` (10 bytes)                        | Custom domain `rahulja.in` for GitHub Pages |
| `manifest.json` (2,441)                   | Web app manifest, 18 icons                  |
| `robots.txt` (46)                         | Allow all crawlers                          |
| `sitemap.xml` (374)                       | Single URL, lastmod 2024-04-27              |
| `assets/favicons/browserconfig.xml` (481) | Microsoft tile config                       |

## Inline icons (not files)

The four social icons are inline SVG paths inside `index.html`
(viewBoxes `0 0 384 512`, `0 0 448 512`, `0 0 496 512` ×2), each preceded by
a Font Awesome Free 6.5.2 licence comment. No icon font or JS library is
loaded.
