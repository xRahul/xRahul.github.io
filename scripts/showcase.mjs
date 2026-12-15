// Projects showcase: build-time snapshot -> generated pages.
// Modes: --refresh (GitHub API + sharp, writes snapshot+assets) |
//        --from-snapshot (offline generation for dev/build/CI)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const OWNER = 'xRahul';
export const SHOW = [
  'vision202020',
  'materialisheep',
  'Pi-setup',
  'Programming-Quiz-System',
  'GroupingMessages',
  'NotifyAvailability',
];
export const RESERVE = ['Pi-optimize'];
export const EXCLUDE = new Set([
  'xRahul.github.io',
  'pennywiseai-dashboard',
  'Java---Color-Picker',
  'Android-Logs',
  'FicsaveMiddleware',
]);
const ALL = [...SHOW, ...RESERVE];
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SNAPSHOT = path.join(ROOT, 'src/projects.snapshot.json');
const ASSETS_SRC = path.join(ROOT, 'src/showcase-assets');
const SITE = 'https://rahulja.in';

// ---------- pure helpers (unit-tested) ----------
export function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function slugify(repoName, override) {
  if (override) return override;
  const spaced = String(repoName)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return spaced.toLowerCase();
}

export function validSlug(s) {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s ?? '') && s.length <= 40;
}

export function selectShown(snapshot) {
  const byRepo = new Map((snapshot?.entries ?? []).map((e) => [e.repo, e]));
  const seen = new Set();
  const out = [];
  for (const repo of SHOW) {
    if (EXCLUDE.has(repo)) continue;
    const e = byRepo.get(repo);
    if (!e || !e.ready || e.hide) continue;
    if (seen.has(e.slug)) throw new Error(`slug collision: ${e.slug}`);
    seen.add(e.slug);
    out.push(e);
  }
  return out;
}

const REQUIRED = [
  'title',
  'shortTitle',
  'tagline',
  'summary',
  'features',
  'stack',
  'kind',
  'imageAlt',
];
export function validateShowcase(sc, kind) {
  const errors = [];
  if (!sc || typeof sc !== 'object')
    return ['showcase.json missing or not an object'];
  for (const f of REQUIRED) {
    if (sc[f] === undefined || sc[f] === '' || sc[f] === null)
      errors.push(`missing ${f}`);
  }
  if (sc.shortTitle && String(sc.shortTitle).length > 60)
    errors.push('shortTitle >60ch');
  if (sc.tagline && String(sc.tagline).length > 90)
    errors.push('tagline >90ch');
  if (!['android-app', 'web-app', 'script', 'server'].includes(sc.kind))
    errors.push(`bad kind ${sc.kind}`);
  if (
    !Array.isArray(sc.features) ||
    sc.features.some((f) => typeof f !== 'string')
  )
    errors.push('features must be string[]');
  else if (sc.features.length < 3 || sc.features.length > 5)
    errors.push('features must have 3-5 entries');
  if (!Array.isArray(sc.stack) || sc.stack.some((s) => typeof s !== 'string'))
    errors.push('stack must be string[]');
  else if (sc.stack.length < 2) errors.push('stack must have >=2 entries');
  if (sc.summary && String(sc.summary).trim().split(/\s+/).length > 60)
    errors.push('summary >60 words');
  if (sc.imageAlt && String(sc.imageAlt).length > 125)
    errors.push('imageAlt >125ch');
  if (sc.slug && !validSlug(sc.slug)) errors.push(`bad slug ${sc.slug}`);
  const needsImage = kind === 'android-app' || kind === 'web-app';
  if (needsImage && !sc.image?.src)
    errors.push('image.src required for this kind');
  if (needsImage && !sc.diagram?.src)
    errors.push('diagram.src required for this kind');
  if (sc.diagram && !sc.diagramAlt)
    errors.push('diagramAlt required with diagram');
  if (sc.diagram && !sc.architecture)
    errors.push('architecture text required with diagram');
  if (
    sc.decisions !== undefined &&
    (!Array.isArray(sc.decisions) ||
      sc.decisions.some((d) => typeof d !== 'string'))
  )
    errors.push('decisions must be string[]');
  if (
    sc.faqs !== undefined &&
    (!Array.isArray(sc.faqs) ||
      sc.faqs.some(
        (f) =>
          !f ||
          typeof f.q !== 'string' ||
          typeof f.a !== 'string' ||
          !f.q.trim() ||
          !f.a.trim()
      ))
  )
    errors.push('faqs must be {q,a}[]');
  if (sc.license !== undefined && typeof sc.license !== 'string')
    errors.push('license must be string');
  if (sc.facts !== undefined) {
    if (!Array.isArray(sc.facts) || sc.facts.some((f) => typeof f !== 'string'))
      errors.push('facts must be string[]');
    else if (sc.facts.length > 4) errors.push('facts max 4 entries');
  }
  if (sc.seoTitle !== undefined && String(sc.seoTitle).length > 70)
    errors.push('seoTitle >70ch');
  if (sc.seoDescription !== undefined && String(sc.seoDescription).length > 160)
    errors.push('seoDescription >160ch');
  if (sc.faqs !== undefined && sc.faqs.length > 5)
    errors.push('faqs max 5 entries');
  if (
    sc.programmingLanguage !== undefined &&
    typeof sc.programmingLanguage !== 'string'
  )
    errors.push('programmingLanguage must be string');
  return errors;
}

export function scanSanitization(text) {
  const hits = [];
  text = String(text);
  if (/<svg[\s>]/.test(text)) {
    // Scan visible text only (labels), not markup chrome (namespaces, styles, attrs).
    text = text
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ');
  }
  text = decodeEntities(text)
    .replace(/xmlns(?::\w+)?\s*=\s*"[^"]*"/gi, '')
    .replace(/https?:\/\/www\.w3\.org\/[^"'<\s]*/gi, '')
    .replace(/https?:\/\/scripts\.sil\.org\/OFL/gi, '');
  if (/\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(text)) hits.push('ipv4');
  if (/[0-9a-fA-F]*:[0-9a-fA-F]{0,4}(:[0-9a-fA-F]{0,4}){2,}/.test(text))
    hits.push('ipv6-like');
  if (/[\w-]+\.(?:rahulja\.in|local|lan|home|internal)\b/i.test(text))
    hits.push('internal-hostname');
  if (
    /\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|in|local|lan|home|internal|corp|localdomain)\b/i.test(
      text
    )
  )
    hits.push('domain');
  if (/\b(?:[a-z0-9-]+\.){2,}[a-z]{2,}\b/i.test(text))
    hits.push('domain-3part');
  if (/https?:\/\//i.test(text)) hits.push('url');
  return hits;
}

const HEADER_WORDS = new Set([
  'graph',
  'flowchart',
  'sequencediagram',
  'classdiagram',
  'statediagram',
  'statediagram-v2',
  'erdiagram',
  'gantt',
  'pie',
  'TD',
  'TB',
  'BT',
  'LR',
  'RL',
]);
const DECL_WORDS = new Set([
  'participant',
  'actor',
  'state',
  'entity',
  'service',
  'class',
]);
const DIRECTIVE_OPERAND = new Set(['style', 'class', 'click', 'subgraph']);

export function countNodes(mmd) {
  const stripped = String(mmd)
    .replace(/%%[^\n]*/g, '')
    .replace(/"[^"]*"|'[^']*'/g, '""')
    .replace(/\[[^\]]*\]|\{[^}]*\}|\([^()]*\)/g, '');
  const statements = stripped
    .split(/[;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const ids = new Set();
  statements.forEach((stmt, idx) => {
    const tokens = stmt.match(/[A-Za-z_][A-Za-z0-9_-]*/g) ?? [];
    if (tokens.length === 0) return;
    const [first] = tokens;
    const low = first.toLowerCase();
    if (low === 'classdef' || low === 'linkstyle') return;
    if (low === 'end') return;
    if (DIRECTIVE_OPERAND.has(low)) {
      // operand IDs: style/click/subgraph -> tok[1]; class -> all but last token
      const ops = low === 'class' ? tokens.slice(1, -1) : tokens.slice(1, 2);
      for (const t of ops) ids.add(t);
      return;
    }
    let headerRun = idx === 0;
    tokens.forEach((t, i) => {
      if (headerRun && HEADER_WORDS.has(t)) return;
      headerRun = false;
      if (i === 0 && DECL_WORDS.has(t.toLowerCase())) return;
      ids.add(t);
    });
  });
  return ids.size;
}

const IGNORABLE = new Set();
for (const [a, b] of [
  [0xfe00, 0xfe0f],
  [0xe0100, 0xe01ef],
  [0x180b, 0x180d],
  [0x200b, 0x200f],
  [0x202a, 0x202e],
  [0x2060, 0x2064],
  [0x2066, 0x206f],
  [0x115f, 0x1160],
  [0x17b4, 0x17b5],
  [0xfff0, 0xfff8],
]) {
  for (let c = a; c <= b; c++) IGNORABLE.add(c);
}
for (const c of [
  0xfeff, 0x00ad, 0x180e, 0x034f, 0x2061, 0x2062, 0x2063, 0x2064, 0x3164,
  0xffa0, 0xe0001,
])
  IGNORABLE.add(c);

export function decodeEntities(s) {
  const named = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  return String(s).replace(
    /&(#x[0-9a-fA-F]+|#\d+|nbsp|amp|lt|gt|quot|apos);/g,
    (m, e) => {
      if (e[0] === '#') {
        const cp =
          e[1] === 'x' || e[1] === 'X'
            ? parseInt(e.slice(2), 16)
            : parseInt(e.slice(1), 10);
        try {
          return String.fromCodePoint(cp);
        } catch {
          return m;
        }
      }
      return named[e] ?? m;
    }
  );
}

export function titleHasVisibleText(rawText) {
  const decoded = decodeEntities(rawText);
  for (const ch of decoded) {
    const cp = ch.codePointAt(0);
    if (IGNORABLE.has(cp)) continue;
    if (/\p{White_Space}/u.test(ch)) continue;
    if (/\p{Cf}/u.test(ch)) continue;
    return true;
  }
  return false;
}

// Quote-aware scan: skip prolog/comments, scan <svg ...> then <title ...>, capture text.
export function extractRootTitle(svg) {
  const s = String(svg);
  let i = 0;
  const skipWsComments = () => {
    let progressed = true;
    while (progressed) {
      progressed = false;
      while (i < s.length && /\s/.test(s[i])) {
        i++;
        progressed = true;
      }
      if (s.startsWith('<!--', i)) {
        const end = s.indexOf('-->', i + 4);
        if (end === -1) return;
        i = end + 3;
        progressed = true;
      }
    }
  };
  const scanTagEnd = (from) => {
    let q = null;
    for (let j = from; j < s.length; j++) {
      const c = s[j];
      if (q) {
        if (c === q) q = null;
      } else if (c === '"' || c === "'") q = c;
      else if (c === '>') return j;
    }
    return -1;
  };
  skipWsComments();
  if (s.startsWith('<?', i)) {
    const end = scanTagEnd(i + 2);
    if (end === -1) return null;
    i = end + 1;
    skipWsComments();
  }
  if (s.startsWith('<!DOCTYPE', i)) {
    let q = null;
    let bracket = 0;
    let j = i + 9;
    for (; j < s.length; j++) {
      const c = s[j];
      if (q) {
        if (c === q) q = null;
      } else if (c === '"' || c === "'") q = c;
      else if (c === '[') bracket++;
      else if (c === ']') bracket--;
      else if (c === '>' && bracket === 0) break;
    }
    if (j >= s.length) return null;
    i = j + 1;
    skipWsComments();
  }
  if (!/^<svg[\s>]/.test(s.slice(i))) return null;
  const svgEnd = scanTagEnd(i + 4);
  if (svgEnd === -1 || s[svgEnd - 1] === '/') return null;
  i = svgEnd + 1;
  skipWsComments();
  if (!/^<title[\s>]/.test(s.slice(i))) return null;
  const tEnd = scanTagEnd(i + 6);
  if (tEnd === -1) return null;
  const close = s.indexOf('</title>', tEnd + 1);
  if (close === -1) return null;
  return s.slice(tEnd + 1, close);
}

export function svgTitleValid(svg) {
  const raw = extractRootTitle(svg);
  return raw !== null && titleHasVisibleText(raw);
}

export function rewriteReadme(html, sha, localize) {
  let out = String(html);
  // strip the README's own first heading (duplicates page h1), demote rest +3 (cap h6)
  out = out.replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/i, '');
  out = out.replace(/<\/?h([1-6])(\s|>)/gi, (m, n, tail) =>
    m
      .replace(`h${n}`, `h${Math.min(6, Number(n) + 3)}`)
      .replace(`H${n}`, `H${Math.min(6, Number(n) + 3)}`)
  );
  let localized = 0;
  out = out.replace(/<img\b([^>]*)>/gi, (m, attrs) => {
    const srcM =
      attrs.match(/\bsrc\s*=\s*"([^"]*)"/i) ??
      attrs.match(/\bsrc\s*=\s*'([^']*)'/i);
    if (!srcM) return m;
    const src = srcM[1];
    const srcAbsolute = /^(https?:)?\/\//i.test(src) || src.startsWith('data:');
    if (srcAbsolute && !/\bsrcset\s*=/i.test(attrs)) return m; // badges/absolute untouched
    const clean = src.replace(/^\.\//, '').replace(/^(\.\.\/)+/, '');
    let result = m;
    if (!srcAbsolute && localized < 2 && localize) {
      const local = localize(clean);
      if (local) {
        localized++;
        result = result
          .replace(srcM[1], () => local)
          .replace(/<img/i, '<img loading="lazy" decoding="async"');
      }
    }
    if (result === m && !srcAbsolute) {
      result = m.replace(
        srcM[1],
        () =>
          `https://raw.githubusercontent.com/${OWNER}/REPO/${sha}/${encodeURI(clean)}`
      );
    }
    // Rewrite any relative srcset URLs to raw@sha (not localized); skip data-URI srcsets.
    if (/data:/i.test(result.match(/\bsrcset\s*=\s*"([^"]*)"/i)?.[1] ?? ''))
      return result;
    result = result.replace(/\bsrcset\s*=\s*"([^"]*)"/i, (sm, v) => {
      const rw = v
        .split(',')
        .map((part) => {
          const tok = part.trim().split(/\s+/);
          const u = tok[0];
          if (!u || /^(https?:)?\/\//i.test(u) || u.startsWith('data:'))
            return part;
          tok[0] = `https://raw.githubusercontent.com/${OWNER}/REPO/${sha}/${encodeURI(u.replace(/^\.\//, '').replace(/^(\.\.\/)+/, ''))}`;
          return tok.join(' ');
        })
        .join(', ');
      return `srcset="${rw}"`;
    });
    return result;
  });
  out = out.replace(/<a\b([^>]*)>/gi, (m, attrs) => {
    const hrefM =
      attrs.match(/\bhref\s*=\s*"([^"]*)"/i) ??
      attrs.match(/\bhref\s*=\s*'([^']*)'/i);
    if (!hrefM) return m;
    const href = hrefM[1];
    if (
      /^(https?:|mailto:|tel:|data:|#|\/\/)/i.test(href) ||
      href.startsWith('/')
    )
      return m;
    const clean = href.replace(/^\.\//, '').replace(/^(\.\.\/)+/, '');
    return m.replace(
      hrefM[1],
      () => `https://github.com/${OWNER}/REPO/blob/${sha}/${encodeURI(clean)}`
    );
  });
  return out;
}

export function metaDescription(summary) {
  const s = String(summary ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length <= 155) return s;
  const cut = s.slice(0, 154);
  const idx = cut.lastIndexOf(' ');
  return `${cut.slice(0, idx > 80 ? idx : 154).replace(/[\s,;:.–—-]+$/, '')}…`;
}

export function ledgerOk(entry) {
  const total =
    (entry.heroBytes ?? 0) +
    (entry.diagramBytes ?? 0) +
    (entry.readmeImgBytes ?? []).reduce((a, b) => a + b, 0) +
    (entry.readmeBytes ?? 0);
  return total <= 110_000;
}

// ---------- snapshot loading ----------
export function loadSnapshot() {
  if (!fs.existsSync(SNAPSHOT)) return { generatedAt: null, entries: [] };
  return JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
}

// ---------- generation mode ----------
function rmGenerated(rel) {
  fs.rmSync(path.join(ROOT, rel), { recursive: true, force: true });
}

function buildCardsHtml(shown) {
  if (shown.length === 0) return '';
  const cards = shown
    .map((e, i) => {
      const meta = (e.stack ?? []).join(' \u00b7 ');
      const eager =
        i === 0 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
      const heroRatio =
        e.heroWidth && e.heroHeight ? e.heroWidth / e.heroHeight : 1;
      const cardSrc = e.cardFile ?? e.heroFile;
      const media = cardSrc
        ? `<div class="card-media"><img src="/showcase-assets/${e.slug}/${cardSrc}" alt="${escapeHtml(e.imageAlt ?? e.title)}" width="${e.cardWidth ?? e.heroWidth ?? 720}" height="${e.cardHeight ?? e.heroHeight ?? 900}" ${eager} decoding="async"></div>`
        : `<div class="card-media card-media--tile" aria-hidden="true"><span>${escapeHtml(e.title.slice(0, 2))}</span></div>`;
      return `<article class="card">${media}<div class="card-body"><h2><a class="card-link" aria-label="View ${escapeHtml(e.title)} project details" href="/projects/${e.slug}/">${escapeHtml(e.title)}</a></h2><p class="card-tagline">${escapeHtml(e.tagline)}</p><p class="card-meta">${escapeHtml(meta)}</p></div></article>`;
    })
    .join('\n');
  return `<div class="cards">${cards}</div>`;
}

export function itemListJsonLd(shown) {
  const graph = [
    {
      '@type': 'CollectionPage',
      '@id': `${SITE}/projects/`,
      url: `${SITE}/projects/`,
      inLanguage: 'en',
      breadcrumb: { '@id': `${SITE}/projects/#breadcrumb` },
      name: 'Projects — Rahul Jain',
      description:
        'Open-source Android apps, web tools, and a Raspberry Pi home lab by Rahul Jain.',
      isPartOf: { '@id': `${SITE}/#website` },
      author: { '@id': `${SITE}/#person` },
      mainEntity: { '@id': `${SITE}/projects/#list` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${SITE}/projects/#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Projects',
          item: `${SITE}/projects/`,
        },
      ],
    },
    {
      '@type': 'ItemList',
      '@id': `${SITE}/projects/#list`,
      numberOfItems: shown.length,
      itemListOrder: 'https://schema.org/ItemListUnordered',
      itemListElement: shown.map((e, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE}/projects/${e.slug}/`,
        name: e.title,
      })),
    },
  ];
  const data = { '@context': 'https://schema.org', '@graph': graph };
  return `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
}

export function detailHtml(e, shown) {
  const tpl = fs.readFileSync(
    path.join(ROOT, 'src/project-template.html'),
    'utf8'
  );
  const metaDesc = e.seoDescription ?? metaDescription(e.summary);
  const metaParts = [...(e.facts ?? [])];
  if (!metaParts.length) {
    if (e.license) metaParts.push(e.license);
    if (e.stars > 0) metaParts.push(`\u2605 ${e.stars}`);
  }
  const meta = metaParts.join(' \u00b7 ');
  const features = (e.features ?? [])
    .map((f) => `<li>${escapeHtml(f)}</li>`)
    .join('');
  const primary =
    (e.links?.store && {
      href: e.links.store,
      label: 'Get the app',
    }) ||
    (e.links?.releases && {
      href: e.links.releases,
      label:
        e.kind === 'android-app'
          ? 'Download APK'
          : e.kind === 'web-app'
            ? 'Releases'
            : 'Releases',
    }) ||
    (e.links?.site && { href: e.links.site, label: 'Live site' }) ||
    null;
  const links = [
    ...(primary
      ? [
          `<a class="chip-primary" href="${escapeHtml(primary.href)}" target="_blank" rel="noopener">${escapeHtml(primary.label)}</a>`,
        ]
      : []),
    ...(e.links?.demo
      ? [
          `<a href="${escapeHtml(e.links.demo)}" target="_blank" rel="noopener">Demo</a>`,
        ]
      : []),
    `<a href="https://github.com/${OWNER}/${e.repo}" target="_blank" rel="noopener">Source on GitHub</a>`,
    `<a class="chip-text" href="#architecture">How it works <span aria-hidden="true">\u2193</span></a>`,
  ].join('');
  const archLay =
    e.architectureLay ??
    String(e.architecture ?? '')
      .split(/\.\s+/)[0]
      ?.replace(/\.$/, '') ??
    '';
  const archTech = e.architectureLay
    ? (e.architecture ?? '')
    : String(e.architecture ?? '')
        .split(/\.\s+/)
        .slice(1)
        .join('. ');
  const heroRatio =
    e.heroWidth && e.heroHeight ? e.heroWidth / e.heroHeight : 1;
  const heroClass =
    heroRatio < 0.8
      ? 'project-hero project-hero--portrait'
      : heroRatio > 1.6
        ? 'project-hero project-hero--wide'
        : 'project-hero';
  const diagramRatio =
    e.diagramWidth && e.diagramHeight ? e.diagramWidth / e.diagramHeight : 1;
  const diagramSrc = e.diagramFile ?? (e.heroIsDiagram ? e.heroFile : null);
  let diagramBlock = '';
  if (diagramSrc && diagramSrc.toLowerCase().endsWith('.svg')) {
    const svgPath = path.join(ASSETS_SRC, e.slug, diagramSrc);
    if (fs.existsSync(svgPath)) {
      const svgMarkup = fs
        .readFileSync(svgPath, 'utf8')
        .replace(/^<\?xml[^>]*\?>\s*/i, '');
      diagramBlock = `<figure class="diagram">${svgMarkup}<figcaption>${escapeHtml(e.diagramAlt ?? '')}</figcaption></figure>`;
    }
  } else if (diagramSrc) {
    const diagramRatio =
      e.diagramWidth && e.diagramHeight ? e.diagramWidth / e.diagramHeight : 1;
    diagramBlock =
      diagramRatio > 2
        ? `<div class="diagram-scroll"><figure class="diagram"><img src="/showcase-assets/${e.slug}/${diagramSrc}" alt="" width="${e.diagramWidth ?? e.heroWidth ?? 720}" height="${e.diagramHeight ?? e.heroHeight ?? 480}" loading="lazy" decoding="async"><figcaption>${escapeHtml(e.diagramAlt ?? '')}</figcaption></figure></div>`
        : `<figure class="diagram${diagramRatio > 1.6 ? ' diagram--wide' : ''}"><img src="/showcase-assets/${e.slug}/${diagramSrc}" alt="" width="${e.diagramWidth ?? e.heroWidth ?? 720}" height="${e.diagramHeight ?? e.heroHeight ?? 480}" loading="lazy" decoding="async"><figcaption>${escapeHtml(e.diagramAlt ?? '')}</figcaption></figure>`;
  }
  const readmeBlock = `<p class="readme-link"><a href="${escapeHtml(e.links?.readme ?? `https://github.com/${OWNER}/${e.repo}#readme`)}" target="_blank" rel="noopener">Read the full README on GitHub \u2197</a></p>`;
  const decisions = e.decisions?.length
    ? `<h3>Decisions &amp; trade-offs</h3><ul>${e.decisions.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>`
    : '';
  const more = shown
    .filter((o) => o.slug !== e.slug)
    .map(
      (o) =>
        `<li><a href="/projects/${o.slug}/">${escapeHtml(o.title)}</a><span>${escapeHtml(o.tagline ?? '')}</span></li>`
    )
    .join('');
  const canonical = `${SITE}/projects/${e.slug}/`;
  const ogImage = e.ogFile
    ? `${SITE}/showcase-assets/${e.slug}/${e.ogFile}`
    : `${SITE}/assets/images/rahul-jain.jpg`;
  const graph = [
    {
      '@type': 'WebPage',
      '@id': canonical,
      url: canonical,
      name: e.seoTitle ?? `${e.shortTitle ?? e.title} — Rahul Jain`,
      description: metaDesc,
      isPartOf: { '@id': `${SITE}/#website` },
      author: { '@id': `${SITE}/#person` },
      primaryImageOfPage: { '@type': 'ImageObject', url: ogImage },
      dateModified: e.commitDate ?? undefined,
    },
    {
      '@type': 'SoftwareSourceCode',
      '@id': `${canonical}#code`,
      name: e.title,
      description: e.summary,
      codeRepository: `https://github.com/${OWNER}/${e.repo}`,
      author: { '@id': `${SITE}/#person` },
      ...(e.license ? { license: e.license } : {}),
      ...((e.programmingLanguageOverride ?? e.programmingLanguage)
        ? {
            programmingLanguage:
              e.programmingLanguageOverride ?? e.programmingLanguage,
          }
        : {}),
      ...(e.stack?.length ? { about: e.stack } : {}),
    },
    ...(e.kind === 'android-app' || e.kind === 'web-app'
      ? [
          {
            '@type':
              e.kind === 'android-app' ? 'MobileApplication' : 'WebApplication',
            '@id': `${canonical}#app`,
            name: e.title,
            description: e.summary,
            applicationCategory: 'UtilitiesApplication',
            ...(e.kind === 'android-app' ? { operatingSystem: 'Android' } : {}),
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' },
            author: { '@id': `${SITE}/#person` },
            ...(primary
              ? { installUrl: primary.href, downloadUrl: primary.href }
              : {}),
          },
        ]
      : []),
    {
      '@type': 'BreadcrumbList',
      '@id': `${canonical}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Projects',
          item: `${SITE}/projects/`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: e.title,
          item: canonical,
        },
      ],
    },
    ...(e.faqs?.length
      ? [
          {
            '@type': 'FAQPage',
            '@id': `${canonical}#faq`,
            mainEntity: e.faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ]
      : []),
  ];
  const jsonLd = { '@context': 'https://schema.org', '@graph': graph };
  const problemBlock = e.problem
    ? `<p class="problem">${escapeHtml(e.problem)}</p>`
    : '';
  const faqBlock = e.faqs?.length
    ? `<section class="faq" aria-labelledby="faq-heading"><h2 id="faq-heading">Common questions</h2>${e.faqs
        .map(
          (f) =>
            `<div class="faq-item"><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></div>`
        )
        .join('')}</section>`
    : '';
  const hasInlineDiagram = diagramBlock.startsWith('<figure class="diagram">');
  const hero = e.heroIsDiagram
    ? hasInlineDiagram
      ? diagramBlock
      : diagramBlock
    : e.heroFile
      ? `<figure class="${heroClass}"><img src="/showcase-assets/${e.slug}/${e.heroFile}" alt="${escapeHtml(e.imageAlt ?? '')}" width="${e.heroWidth ?? 720}" height="${e.heroHeight ?? 480}" fetchpriority="high"></figure>`
      : '';
  const titleHtml =
    e.title && !e.title.includes(' ') && e.title.length > 14
      ? escapeHtml(e.title).replace(/([a-z])([A-Z])/g, '$1<wbr>$2')
      : escapeHtml(e.title);
  const replacements = {
    '{{TITLE}}': escapeHtml(e.title),
    '{{TITLE_HTML}}': titleHtml,
    '{{SEO_TITLE}}': escapeHtml(
      e.seoTitle ?? `${e.shortTitle ?? e.title} — Rahul Jain`
    ),
    '{{EYEBROW}}': escapeHtml(e.kindLabel ?? 'Project'),
    '{{PROBLEM_BLOCK}}': problemBlock,
    '{{FAQ_BLOCK}}': faqBlock,
    '{{OG_IMAGE}}': ogImage,
    '{{OG_IMAGE_ALT}}': escapeHtml(
      e.imageAlt
        ? e.imageAlt.startsWith(e.title)
          ? e.imageAlt
          : `${e.title} — ${e.imageAlt}`
        : `${e.title} preview`
    ),
    '{{SHORT_TITLE}}': escapeHtml(e.shortTitle ?? e.title),
    '{{TAGLINE}}': escapeHtml(e.tagline),
    '{{SUMMARY}}': escapeHtml(e.summary),
    '{{FEATURES}}': features,
    '{{META_LINE}}': escapeHtml(meta),
    '{{LINKS_ROW}}': links,
    '{{HERO}}': hero,
    '{{ARCHITECTURE}}': escapeHtml(archTech),
    '{{ARCH_LAY}}': escapeHtml(archLay),
    '{{DIAGRAM_BLOCK}}': e.heroIsDiagram ? '' : diagramBlock,
    '{{STACK_LINE}}': escapeHtml((e.stack ?? []).join(' \u00b7 ')),
    '{{DECISIONS_BLOCK}}': decisions,
    '{{README_BLOCK}}': readmeBlock,
    '{{MORE_PROJECTS}}': more,
    '{{CANONICAL}}': `${SITE}/projects/${e.slug}/`,
    '{{DESCRIPTION}}': escapeHtml(metaDesc),
    '{{JSONLD}}': `<script type="application/ld+json">${JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}</script>`,
    '{{SLUG}}': e.slug,
  };
  let html = tpl;
  for (const [k, v] of Object.entries(replacements))
    html = html.replaceAll(k, () => v);
  return html;
}

export function generateFromSnapshot() {
  const snapshot = loadSnapshot();
  const shown = selectShown(snapshot);
  rmGenerated('projects');
  rmGenerated('public/showcase-assets');
  rmGenerated('public/sitemap.xml');
  rmGenerated('public/_redirects');
  fs.mkdirSync(path.join(ROOT, 'public/showcase-assets'), { recursive: true });
  for (const e of shown) {
    const srcDir = path.join(ASSETS_SRC, e.slug);
    const dstDir = path.join(ROOT, 'public/showcase-assets', e.slug);
    fs.mkdirSync(dstDir, { recursive: true });
    if (fs.existsSync(srcDir)) {
      for (const f of fs.readdirSync(srcDir)) {
        if (f === 'readme.html') continue;
        fs.copyFileSync(path.join(srcDir, f), path.join(dstDir, f));
      }
    }
    const pageDir = path.join(ROOT, 'projects', e.slug);
    fs.mkdirSync(pageDir, { recursive: true });
    fs.writeFileSync(path.join(pageDir, 'index.html'), detailHtml(e, shown));
  }
  const indexTpl = fs.readFileSync(
    path.join(ROOT, 'src/projects-index.html'),
    'utf8'
  );
  const indexHtml = indexTpl
    .replaceAll('{{CARDS}}', () => buildCardsHtml(shown))
    .replaceAll('{{JSONLD}}', () => itemListJsonLd(shown));
  fs.mkdirSync(path.join(ROOT, 'projects'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'projects/index.html'), indexHtml);
  const urls = [
    { loc: `${SITE}/`, lastmod: null },
    {
      loc: `${SITE}/projects/`,
      lastmod: snapshot.generatedAt?.slice(0, 10) ?? null,
    },
    ...shown.map((e) => ({
      loc: `${SITE}/projects/${e.slug}/`,
      lastmod: e.commitDate?.slice(0, 10),
      image: e.ogFile
        ? `${SITE}/showcase-assets/${e.slug}/${e.ogFile}`
        : e.heroFile
          ? `${SITE}/showcase-assets/${e.slug}/${e.heroFile}`
          : null,
    })),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls
    .map((u) => {
      const img = u.image
        ? `<image:image><image:loc>${u.image}</image:loc></image:image>`
        : '';
      return `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}${img}</url>`;
    })
    .join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(ROOT, 'public/sitemap.xml'), sitemap);
  const redirects = [
    '/projects /projects/ 301',
    ...shown.map((e) => `/projects/${e.slug} /projects/${e.slug}/ 301`),
  ].join('\n');
  fs.writeFileSync(
    path.join(ROOT, 'public/_redirects'),
    redirects ? `${redirects}\n` : ''
  );
  return shown;
}

// ---------- refresh mode ----------
async function ghFetch(token, urlPath, accept) {
  const res = await fetch(`https://api.github.com${urlPath}`, {
    signal: AbortSignal.timeout(15_000),
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: accept ?? 'application/vnd.github+json',
      'User-Agent': 'rahulja-showcase-refresh',
    },
  });
  return res;
}

function getToken() {
  if (process.env.GH_TOKEN || process.env.GITHUB_TOKEN)
    return process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  try {
    return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

async function refresh() {
  const token = getToken();
  if (!token) {
    console.error(
      'No GitHub token available (GH_TOKEN/GITHUB_TOKEN/gh auth). Snapshot unchanged.'
    );
    process.exit(1);
  }
  const sharp = (await import('sharp')).default;
  const entries = [];
  const report = [];
  for (const repo of [...SHOW, ...RESERVE]) {
    const name = repo;
    try {
      const repoRes = await ghFetch(token, `/repos/${OWNER}/${name}`);
      if (!repoRes.ok) throw new Error(`repo GET ${repoRes.status}`);
      const repoJson = await repoRes.json();
      const commitsRes = await ghFetch(
        token,
        `/repos/${OWNER}/${name}/commits?per_page=1`
      );
      if (!commitsRes.ok) throw new Error(`commits GET ${commitsRes.status}`);
      const [head] = await commitsRes.json();
      const sha = head.sha;
      const commitDate = head.commit.committer.date;
      const scRes = await ghFetch(
        token,
        `/repos/${OWNER}/${name}/contents/showcase.json?ref=${sha}`,
        'application/vnd.github.raw+json'
      );
      if (scRes.status === 404) {
        report.push(
          `${name}: showcase.json missing at ${sha.slice(0, 7)} — held`
        );
        entries.push({
          repo: name,
          slug: slugify(name),
          ready: false,
          hide: false,
        });
        continue;
      }
      if (!scRes.ok) throw new Error(`showcase GET ${scRes.status}`);
      const sc = await scRes.json();
      const errors = validateShowcase(sc, sc.kind);
      const slug = slugify(name, sc.slug);
      if (!validSlug(slug)) errors.push(`bad slug ${slug}`);
      if (errors.length) {
        report.push(
          `${name}: invalid showcase.json (${errors.join('; ')}) — held`
        );
        entries.push({ repo: name, slug, ready: false, hide: !!sc.hide });
        continue;
      }
      // image derivative via sharp ladder
      const entry = {
        repo: name,
        slug,
        ready: true,
        hide: !!sc.hide,
        title: sc.title,
        shortTitle: sc.shortTitle,
        tagline: sc.tagline,
        summary: sc.summary,
        features: sc.features,
        stack: sc.stack,
        kind: sc.kind,
        kindLabel: sc.kind.replaceAll('-', ' '),
        imageAlt: sc.imageAlt,
        diagramAlt: sc.diagramAlt ?? null,
        architecture: sc.architecture ?? null,
        architectureLay: sc.architectureLay ?? null,
        problem: sc.problem ?? null,
        faqs: sc.faqs ?? [],
        license: sc.license ?? null,
        facts: sc.facts ?? [],
        seoTitle: sc.seoTitle ?? null,
        seoDescription: sc.seoDescription ?? null,
        programmingLanguageOverride: sc.programmingLanguage ?? null,
        cardFile: null,
        cardBytes: 0,
        heroIsDiagram: false,
        decisions: sc.decisions ?? [],
        links: sc.links ?? {},
        ogFile: null,
        ogBytes: 0,
        stars: repoJson.stargazers_count ?? 0,
        pushedAt: repoJson.pushed_at,
        commitDate,
        sha,
        programmingLanguage: null,
        heroFile: null,
        heroBytes: 0,
        diagramFile: null,
        diagramBytes: 0,
        readmeFile: null,
        readmeBytes: 0,
        readmeImgBytes: [],
      };
      const slugDir = path.join(ASSETS_SRC, slug);
      fs.rmSync(slugDir, { recursive: true, force: true });
      fs.mkdirSync(slugDir, { recursive: true });
      const notes = [];
      if (sc.image?.src) {
        const metaRes = await ghFetch(
          token,
          `/repos/${OWNER}/${name}/contents/${encodeURIComponent(sc.image.src).replaceAll('%2F', '/')}?ref=${sha}`
        );
        if (!metaRes.ok) throw new Error(`image contents ${metaRes.status}`);
        const meta = await metaRes.json();
        if (meta.size > 5_000_000)
          throw new Error(`image too large ${meta.size}`);
        const imgRes = await fetch(meta.download_url, {
          signal: AbortSignal.timeout(15_000),
        });
        if (!imgRes.ok) throw new Error(`image download ${imgRes.status}`);
        const buf = Buffer.from(await imgRes.arrayBuffer());
        if (buf.subarray(0, 40).toString().includes('git-lfs'))
          throw new Error('LFS pointer');
        let heroBuf = buf;
        if (sc.image.crop) {
          const { x, y, w, h } = sc.image.crop;
          const meta0 = await sharp(buf).metadata();
          heroBuf = await sharp(buf)
            .extract({
              left: Math.round(x * meta0.width),
              top: Math.round(y * meta0.height),
              width: Math.round(w * meta0.width),
              height: Math.round(h * meta0.height),
            })
            .toBuffer();
        }
        const heroMeta = await sharp(heroBuf).metadata();
        const isPortrait = heroMeta.width / heroMeta.height < 0.8;
        const ladder = isPortrait
          ? [
              [720, 80],
              [720, 65],
              [600, 60],
              [600, 50],
            ]
          : [
              [720, 80],
              [720, 65],
              [560, 70],
              [480, 60],
              [420, 55],
              [360, 60],
            ];
        const heroCap = isPortrait ? 60_000 : 45_000;
        let derived = null;
        for (const [w, q2] of ladder) {
          const out = await sharp(heroBuf)
            .resize({ width: w })
            .flatten({ background: { r: 255, g: 255, b: 255 } })
            .webp({ quality: q2 })
            .toBuffer();
          derived = out;
          if (out.length <= 30_000) break;
        }
        if (!derived || derived.length > heroCap) {
          report.push(
            `${name}: hero derivative over ${heroCap / 1000}kB hard cap — held`
          );
          entry.ready = false;
          entries.push(entry);
          continue;
        }
        if (derived.length > 30_000)
          report.push(
            `${name}: hero accepted at ${derived.length}B (over 30kB preferred cap)`
          );
        fs.writeFileSync(path.join(slugDir, 'hero.webp'), derived);
        const m = await sharp(derived).metadata();
        entry.heroFile = 'hero.webp';
        entry.heroBytes = derived.length;
        entry.heroWidth = m.width;
        entry.heroHeight = m.height;
        // Card artwork: 720x900 (4:5). Portrait shots crop to the top; landscape art is centered on transparency.
        try {
          const heroPath = path.join(slugDir, 'hero.webp');
          let cardBuf;
          if (m.width / m.height < 0.8) {
            cardBuf = await sharp(heroPath)
              .resize({
                width: 720,
                height: 900,
                fit: 'cover',
                position: 'top',
              })
              .webp({ quality: 72 })
              .toBuffer();
          } else {
            const fitted = await sharp(heroPath)
              .resize({
                width: 680,
                height: 780,
                fit: 'contain',
                background: { r: 0, g: 0, b: 0, alpha: 0 },
              })
              .png()
              .toBuffer();
            cardBuf = await sharp({
              create: {
                width: 720,
                height: 900,
                channels: 4,
                background: { r: 0, g: 0, b: 0, alpha: 0 },
              },
            })
              .composite([{ input: fitted, left: 20, top: 60 }])
              .webp({ quality: 75, alphaQuality: 80 })
              .toBuffer();
          }
          fs.writeFileSync(path.join(slugDir, 'card.webp'), cardBuf);
          entry.cardFile = 'card.webp';
          entry.cardBytes = cardBuf.length;
          entry.cardWidth = 720;
          entry.cardHeight = 900;
        } catch (e) {
          report.push(`${name}: card art skipped (${e.message})`);
        }
      }
      if (sc.diagram?.src) {
        const dMetaRes = await ghFetch(
          token,
          `/repos/${OWNER}/${name}/contents/${encodeURIComponent(sc.diagram.src).replaceAll('%2F', '/')}?ref=${sha}`
        );
        if (!dMetaRes.ok)
          throw new Error(`diagram contents ${dMetaRes.status}`);
        const dMeta = await dMetaRes.json();
        const dRes = await fetch(dMeta.download_url, {
          signal: AbortSignal.timeout(15_000),
        });
        if (!dRes.ok) throw new Error(`diagram download ${dRes.status}`);
        const svgBuf = Buffer.from(await dRes.arrayBuffer());
        const svgText = svgBuf.toString('utf8');
        const isSvg = sc.diagram.src.toLowerCase().endsWith('.svg');
        const scanHits = isSvg ? scanSanitization(svgText) : [];
        // diagram source check (mmd sibling)
        const mmdPath = sc.diagram.src.replace(/\.(svg|png|webp)$/i, '.mmd');
        const mmdRes = await ghFetch(
          token,
          `/repos/${OWNER}/${name}/contents/${encodeURIComponent(mmdPath).replaceAll('%2F', '/')}?ref=${sha}`,
          'application/vnd.github.raw+json'
        );
        let mmdText = null;
        if (mmdRes.ok) mmdText = await mmdRes.text();
        const nodeCount = mmdText ? countNodes(mmdText) : null;
        const mmdHits = mmdText ? scanSanitization(mmdText) : [];
        if (
          (isSvg && !svgTitleValid(svgText)) ||
          scanHits.length ||
          mmdHits.length ||
          (nodeCount !== null && nodeCount > 12)
        ) {
          report.push(
            `${name}: diagram invalid (title=${isSvg ? svgTitleValid(svgText) : 'n/a'} scan=${[...scanHits, ...mmdHits].join(',')} nodes=${nodeCount}) — held`
          );
          entry.ready = false;
          entries.push(entry);
          continue;
        }
        if (isSvg) {
          fs.writeFileSync(path.join(slugDir, 'diagram.svg'), svgBuf);
          entry.diagramFile = 'diagram.svg';
          entry.diagramSvg = true;
          entry.diagramBytes = svgBuf.length;
          const vb = svgText.match(
            /viewBox\s*=\s*["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)/i
          );
          const dw = vb ? Number(vb[1]) : 800;
          const dh = vb ? Number(vb[2]) : 440;
          entry.diagramWidth = dw;
          entry.diagramHeight = dh;
          const dRatio = dw / dh;
          if (dRatio > 4) {
            report.push(
              `${name}: diagram ratio ${dRatio.toFixed(1)}:1 too wide — held (re-author vertical)`
            );
            entry.ready = false;
            entries.push(entry);
            continue;
          }
        } else {
          let dDerived = null;
          for (const [w, q] of [
            [720, 80],
            [720, 65],
            [560, 70],
          ]) {
            const out = await sharp(svgBuf)
              .resize({ width: w })
              .flatten({ background: { r: 255, g: 255, b: 255 } })
              .webp({ quality: q })
              .toBuffer();
            dDerived = out;
            if (out.length <= 30_000) break;
          }
          if (!dDerived || dDerived.length > 30_000) {
            report.push(`${name}: diagram derivative over 30kB cap — held`);
            entry.ready = false;
            entries.push(entry);
            continue;
          }
          fs.writeFileSync(path.join(slugDir, 'diagram.webp'), dDerived);
          entry.diagramFile = 'diagram.webp';
          entry.diagramBytes = dDerived.length;
          const dm = await sharp(dDerived).metadata();
          entry.diagramWidth = dm.width;
          entry.diagramHeight = dm.height;
        }
      }
      if (
        sc.hero === 'diagram' ||
        (sc.image?.src && sc.diagram?.src && sc.image.src === sc.diagram.src)
      ) {
        // Diagram-as-hero: suppress a duplicate hero figure; inline SVG serves the detail page.
        entry.heroIsDiagram = true;
      }
      // Social share image (1200x630) composed from hero/diagram derivative.
      try {
        const ogSrc = fs.existsSync(path.join(slugDir, 'hero.webp'))
          ? 'hero.webp'
          : fs.existsSync(path.join(slugDir, 'diagram.webp'))
            ? 'diagram.webp'
            : null;
        if (ogSrc) {
          const xmlEsc = (s) =>
            String(s)
              .replaceAll('&', '&amp;')
              .replaceAll('<', '&lt;')
              .replaceAll('>', '&gt;');
          const wrap = (text, maxChars, maxLines) => {
            const words = String(text).split(/\s+/);
            const lines = [];
            let cur = '';
            for (const w of words) {
              if (!cur) cur = w;
              else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
              else {
                lines.push(cur);
                cur = w;
              }
              if (lines.length === maxLines) break;
            }
            if (cur && lines.length < maxLines) lines.push(cur);
            return lines.slice(0, maxLines);
          };
          const titleLines = wrap(sc.title, 22, 2);
          const tagLines = wrap(sc.tagline, 46, 2);
          const titleSvg = titleLines
            .map(
              (line, i) =>
                `<text x="68" y="${titleLines.length > 1 ? 235 + i * 50 : 270}" fill="#f1ede6" font-family="Georgia, 'Times New Roman', serif" font-size="44" font-weight="600">${xmlEsc(line)}</text>`
            )
            .join('');
          const tagSvg = tagLines
            .map(
              (line, i) =>
                `<text x="68" y="${titleLines.length > 1 ? 345 + i * 28 : 335 + i * 28}" fill="#c9c4ba" font-family="Arial, Helvetica, sans-serif" font-size="18">${xmlEsc(line)}</text>`
            )
            .join('');
          const shot = await sharp(path.join(slugDir, ogSrc))
            .resize({
              width: 470,
              height: 500,
              fit: 'contain',
              background: { r: 0, g: 0, b: 0, alpha: 0 },
            })
            .png()
            .toBuffer();
          const bg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="g" cx="80%" cy="15%" r="75%"><stop offset="0%" stop-color="#1d6b55"/><stop offset="100%" stop-color="#0f0f0e"/></radialGradient></defs><rect width="1200" height="630" fill="url(#g)"/>${titleSvg}${tagSvg}<text x="68" y="560" fill="#7fd1b9" font-family="Arial, Helvetica, sans-serif" font-size="22" letter-spacing="1">rahulja.in</text></svg>`;
          const ogBuf = await sharp(Buffer.from(bg))
            .composite([{ input: shot, left: 690, top: 65 }])
            .jpeg({ quality: 68, mozjpeg: true })
            .toBuffer();
          fs.writeFileSync(path.join(slugDir, 'og.jpg'), ogBuf);
          entry.ogFile = 'og.jpg';
          entry.ogBytes = ogBuf.length;
          if (ogBuf.length > 60_000)
            report.push(`${name}: og.jpg ${ogBuf.length}B large`);
        }
      } catch (e) {
        report.push(`${name}: og image skipped (${e.message})`);
      }
      if (!ledgerOk(entry)) {
        report.push(
          `${name}: ledger over cap (hero ${entry.heroBytes}, diagram ${entry.diagramBytes}, readme ${entry.readmeBytes}) — held`
        );
        entry.ready = false;
      }
      entries.push(entry);
      report.push(`${name}: ready=${entry.ready} slug=${slug}`);
    } catch (err) {
      report.push(`${name}: ERROR ${err.message} — held`);
      entries.push({
        repo: name,
        slug: slugify(name),
        ready: false,
        hide: false,
      });
    }
  }
  for (const e of entries) {
    if (e.ready && e.pushedAt) {
      const ageDays = (Date.now() - new Date(e.pushedAt).getTime()) / 864e5;
      if (ageDays > 183)
        report.push(
          `${e.repo}: pushed_at is ${Math.round(ageDays)}d old (>183d freshness warning; still shown)`
        );
    }
  }
  const generatedAt =
    entries
      .map((e) => e.commitDate)
      .filter(Boolean)
      .sort()
      .at(-1) ?? null;
  const snapshot = {
    generatedAt,
    entries: entries.sort((a, b) => a.repo.localeCompare(b.repo)),
  };
  fs.mkdirSync(path.dirname(SNAPSHOT), { recursive: true });
  fs.writeFileSync(SNAPSHOT, `${JSON.stringify(snapshot, null, 2)}\n`);
  const reportMd = `# Showcase refresh report\n\n${report.join('\n')}\n`;
  fs.writeFileSync(path.join(ROOT, 'showcase-report.md'), reportMd);
  if (process.env.GITHUB_STEP_SUMMARY)
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, reportMd);
  console.log(report.join('\n'));
  console.log(
    `Snapshot written: ${entries.filter((e) => e.ready).length} ready`
  );
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  if (process.argv.includes('--refresh')) {
    await refresh();
  } else {
    const shown = generateFromSnapshot();
    console.log(
      `Showcase generation: ${shown.length} shown (${shown.map((e) => e.slug).join(', ') || 'none'})`
    );
  }
}
