# Product requirements — as built

## What this is

A one-page personal website for Rahul Jain, served at `https://rahulja.in`
(custom domain file: `public/CNAME`). It is a static page: one HTML file and
one stylesheet, no JavaScript, no backend, no forms, no analytics code in
the repository (`index.html`, `src/style.css`).

## Audience

1. A human visitor who lands from a search result or a shared link and wants
   to know who this is and where else to find him.
2. Search engines and social platforms, which read the meta tags and
   structured data described in [SEO-PWA](SEO-PWA.md).

## Goals (as implemented)

- Present name and identity immediately: flip-animated `RAHUL JAIN` heading.
- Rotate five short descriptors: Software Engineer, Avid Reader, Tech
  Enthusiast, Gamer, Amateur Guitarist (`index.html`, `h2.subtitle` spans).
- Offer exactly four outbound social links: Stack Overflow, LinkedIn,
  GitHub, Twitter. Each link is an inline SVG icon with an `aria-label`
  (`index.html`, `span.subnote`).
- Be findable and shareable: Open Graph/Twitter metadata, JSON-LD `Person`,
  sitemap, robots file (see [SEO-PWA](SEO-PWA.md)).
- Load fast and stay legible on small screens: self-hosted font with
  `font-display: swap`, responsive type below 540px (`src/style.css`).

## Non-goals (as built)

- No blog, portfolio listing, résumé download, or contact form. History
  shows such pages existed in the 2015 Jekyll era; the current page has
  none.
- No navigation, routing, or second page. The sitemap lists one URL.
- No tracking scripts, cookies, or user data collection in this codebase.
- No content management: editing content means editing `index.html`.

## Content inventory

| Element          | Value                                                                              | Source anchor                          |
| ---------------- | ---------------------------------------------------------------------------------- | -------------------------------------- |
| Page title       | `Rahul Jain`                                                                       | `index.html` `<title>`                 |
| H1               | `RAHUL JAIN`, one span per letter with `--i` stagger                               | `index.html` `h1.title.flip-animation` |
| H2 rotation      | The five descriptors above, CSS `swap-1`…`swap-5`                                  | `index.html`, `src/style.css`          |
| Stack Overflow   | `https://stackoverflow.com/users/1435626/xrahul`                                   | `index.html` link                      |
| LinkedIn         | `https://www.linkedin.com/in/xrahuljain/`                                          | `index.html` link                      |
| GitHub           | `https://github.com/xRahul`                                                        | `index.html` link                      |
| Twitter          | `https://twitter.com/xRahulJain`                                                   | `index.html` link                      |
| Meta description | “Rahul Jain is a senior software engineer and tech enthusiast living in Singapore” | `index.html` meta tags                 |

## Personal facts — reported as coded, not verified

The JSON-LD block in `index.html` asserts: name Rahul Jain; job title
Senior Software Engineer; works for Shopee (Sea Limited); home location
Singapore; nationality India; email `me@rahulja.in`; alumni organization
Chandigarh Engineering College, Mohali, Punjab, India. Whether these still
match reality is a manual confirmation item for the site owner before any
future edit relies on them. `docs/KNOWN-ISSUES.md` records the `http://`
URLs and the Stack Overflow URL mismatch inside that same block.

## Success criteria (observable in repo terms)

- `npm run build` produces a static `dist/` deployable to GitHub Pages.
- Playwright suites in `tests/` pass in CI (`.github/workflows/ci.yml`).
- The page renders correctly with no JavaScript and in Chromium, Firefox,
  and WebKit test projects (`playwright.config.ts`).
