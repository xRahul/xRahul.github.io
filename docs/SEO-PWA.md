# SEO, structured data, and PWA — as built

All tags below live in the `<head>` of `index.html` unless noted. Tests pin
several of them exactly (`tests/seo.spec.ts`, `tests/structured-data.spec.ts`).

## Meta tags

| Tag                                                | Value                                                                                  |
| -------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `charset`                                          | `UTF-8`                                                                                |
| `viewport`                                         | `width=device-width, initial-scale=1.0`                                                |
| `theme-color`                                      | `#ffffff`                                                                              |
| `description`                                      | Rahul Jain is a senior software engineer and tech enthusiast living in Singapore       |
| `msvalidate.01`                                    | Bing Webmaster verification token present in markup                                    |
| `msapplication-TileColor` / `TileImage` / `config` | `#00a300`, `/assets/favicons/mstile-144x144.png`, `/assets/favicons/browserconfig.xml` |

## Open Graph and Twitter

| Property                                    | Value                                             |
| ------------------------------------------- | ------------------------------------------------- |
| `og:title`, `og:site_name`, `twitter:title` | `Rahul Jain`                                      |
| `og:type`                                   | `website`                                         |
| `og:url`, `twitter:url`                     | `https://rahulja.in`                              |
| `og:image`, `twitter:image`                 | `https://rahulja.in/assets/images/rahul-jain.jpg` |
| `og:description`, `twitter:description`     | Same text as meta description                     |
| `profile:first_name` / `last_name`          | `Rahul` / `Jain`                                  |
| `twitter:card`                              | `summary`                                         |
| `twitter:creator`                           | `@xRahulJain`                                     |

## Structured data (JSON-LD)

One `application/ld+json` block: `@context http://schema.org`, `@type Person`.

| Field                             | Coded value                                                                                                                                                                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`, `givenName`, `familyName` | Rahul Jain / Rahul / Jain                                                                                                                                                                                                     |
| `jobTitle`                        | Senior Software Engineer                                                                                                                                                                                                      |
| `worksFor`                        | Organization “Shopee” (legal name Sea Limited), `areaServed` Singapore, logo on Wikimedia, `sameAs` Shopee/Garena/Shopee.sg                                                                                                   |
| `address`, `homeLocation`         | PostalAddress region+country Singapore, `sameAs` Wikipedia Singapore                                                                                                                                                          |
| `alumniOf`                        | Chandigarh Engineering College, Mohali, Punjab, India (140307, Landran); `sameAs`, logo, email on `cecmohali.org` over `http://`                                                                                              |
| `email`                           | `me@rahulja.in`                                                                                                                                                                                                               |
| `gender`, `nationality`           | `Male`, India (`sameAs` Wikipedia India)                                                                                                                                                                                      |
| `image`, `url`                    | `https://rahulja.in/assets/images/rahul-jain.jpg`, `https://rahulja.in`                                                                                                                                                       |
| `sameAs` (person)                 | LinkedIn, GitHub, Facebook, Twitter, Stack Overflow — note the Stack Overflow URL here (`http://stackoverflow.com/users/1435626/rahul`) differs from the visible icon link (`https://stackoverflow.com/users/1435626/xrahul`) |

`tests/structured-data.spec.ts` asserts `@context`, `@type`, name, jobTitle,
url, and that all five `sameAs` URLs are present.

## Crawler and domain files (`public/`)

| File          | Content                                                            |
| ------------- | ------------------------------------------------------------------ |
| `CNAME`       | `rahulja.in` — GitHub Pages custom domain, copied into `dist/`     |
| `robots.txt`  | `User-agent: *` allow-all, no sitemap directive                    |
| `sitemap.xml` | One URL `https://rahulja.in/`, `lastmod 2024-04-27T11:01:48+08:00` |

## Web app manifest (`public/manifest.json`)

`name`/`short_name` Rahul Jain/RJ, description “Personal website of Rahul
Jain”, `display: standalone`, `start_url: /`, white theme/background,
`lang en-US`, 18 icons mixing root-absolute (`/assets/...`) and relative
(`assets/...`) `src` paths. Referenced from `index.html` as
`<link rel="manifest" href="/manifest.json">`.

## Icons

`index.html` links: apple-touch-icon 180, PNG icons 16/32/96/128/192,
Safari mask-icon, shortcut `favicon.ico`, plus the Microsoft tile metas and
`browserconfig.xml` (70/150/310 tiles, `#00a300`). The full referenced vs
unreferenced inventory, with sizes, is in [ASSETS](ASSETS.md).
`tests/seo.spec.ts` pins each of these link tags by exact href.
