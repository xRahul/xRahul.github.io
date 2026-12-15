// Projects showcase: build-time snapshot -> generated pages.
// Modes: --refresh (GitHub API + sharp, writes snapshot+assets) |
//        --from-snapshot (offline generation for dev/build/CI)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const OWNER = 'xRahul';
export const SHOW = [
  'NotifyAvailability',
  'GroupingMessages',
  'vision202020',
  'materialisheep',
  'Pi-setup',
  'Programming-Quiz-System',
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
  return s.length <= 155 ? s : `${s.slice(0, 152).trimEnd()}…`;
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
      const media =
        e.heroFile && heroRatio < 0.8
          ? `<div class="card-media card-media--portrait"><img src="/showcase-assets/${e.slug}/hero.webp" alt="" width="${e.heroWidth}" height="${e.heroHeight}" ${eager} decoding="async"></div>`
          : e.heroFile
            ? `<div class="card-media card-media--contain"><img src="/showcase-assets/${e.slug}/${e.heroFile}" alt="" width="${e.heroWidth ?? 720}" height="${e.heroHeight ?? 480}" ${eager} decoding="async"></div>`
            : `<div class="card-media card-media--tile" aria-hidden="true"><span>${escapeHtml(e.title.slice(0, 2))}</span></div>`;
      return `<article class="card">${media}<h2><a class="card-link" aria-label="View ${escapeHtml(e.title)} project details" href="/projects/${e.slug}/">${escapeHtml(e.title)}</a></h2><p class="card-tagline">${escapeHtml(e.tagline)}</p><p class="card-meta">${escapeHtml(meta)}</p></article>`;
    })
    .join('\n');
  return `<div class="cards">${cards}</div>`;
}

export function itemListJsonLd(shown) {
  if (shown.length === 0) return '';
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${SITE}/projects/#projects`,
    itemListElement: shown.map((e, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE}/projects/${e.slug}/`,
    })),
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
}

export function detailHtml(e, shown) {
  const tpl = fs.readFileSync(
    path.join(ROOT, 'src/project-template.html'),
    'utf8'
  );
  const metaDesc = metaDescription(e.summary);
  const updated = new Date(e.pushedAt).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const meta = [
    e.kindLabel,
    e.stars > 0 ? `\u2605 ${e.stars}` : null,
    `Updated ${updated}`,
  ]
    .filter(Boolean)
    .join(' \u00b7 ');
  const features = (e.features ?? [])
    .map((f) => `<li>${escapeHtml(f)}</li>`)
    .join('');
  const links = [
    ...(e.links?.store
      ? [
          `<a href="${escapeHtml(e.links.store)}" target="_blank" rel="noopener">Get the app</a>`,
        ]
      : []),
    ...(e.links?.site
      ? [
          `<a href="${escapeHtml(e.links.site)}" target="_blank" rel="noopener">Live site</a>`,
        ]
      : []),
    ...(e.links?.demo
      ? [
          `<a href="${escapeHtml(e.links.demo)}" target="_blank" rel="noopener">Demo</a>`,
        ]
      : []),
    `<a href="https://github.com/${OWNER}/${e.repo}" target="_blank" rel="noopener">GitHub</a>`,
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
  const diagramBlock = diagramSrc
    ? diagramRatio > 2
      ? `<div class="diagram-scroll"><figure class="diagram"><img src="/showcase-assets/${e.slug}/${diagramSrc}" alt="" width="${e.diagramWidth ?? e.heroWidth ?? 720}" height="${e.diagramHeight ?? e.heroHeight ?? 480}" loading="lazy" decoding="async"><figcaption>${escapeHtml(e.diagramAlt ?? '')}</figcaption></figure></div>`
      : `<figure class="diagram${diagramRatio > 1.6 ? ' diagram--wide' : ''}"><img src="/showcase-assets/${e.slug}/${diagramSrc}" alt="" width="${e.diagramWidth ?? e.heroWidth ?? 720}" height="${e.diagramHeight ?? e.heroHeight ?? 480}" loading="lazy" decoding="async"><figcaption>${escapeHtml(e.diagramAlt ?? '')}</figcaption></figure>`
    : '';
  const readmePath = e.readmeFile
    ? path.join(ASSETS_SRC, e.slug, e.readmeFile)
    : null;
  const readmeBlock =
    e.readmeFile &&
    readmePath &&
    fs.existsSync(readmePath) &&
    fs.statSync(readmePath).size <= 20_000
      ? `<details class="readme-wrap"><summary>Full README</summary><div class="readme">${fs.readFileSync(readmePath, 'utf8')}</div></details>`
      : `<p><a href="https://github.com/${OWNER}/${e.repo}#readme" target="_blank" rel="noopener">Read the full README on GitHub \u2197</a></p>`;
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
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    '@id': `${SITE}/projects/${e.slug}/#code`,
    name: e.title,
    description: e.summary,
    codeRepository: `https://github.com/${OWNER}/${e.repo}`,
    author: { '@id': `${SITE}/#person` },
    ...(e.programmingLanguage
      ? { programmingLanguage: e.programmingLanguage }
      : {}),
    ...(e.stack?.length ? { about: e.stack } : {}),
  };
  const hero =
    e.heroFile && !e.heroIsDiagram
      ? `<figure class="${heroClass}"><img src="/showcase-assets/${e.slug}/${e.heroFile}" alt="${escapeHtml(e.imageAlt ?? '')}" width="${e.heroWidth ?? 720}" height="${e.heroHeight ?? 480}" fetchpriority="high"></figure>`
      : '';
  const titleHtml =
    e.title && !e.title.includes(' ') && e.title.length > 14
      ? escapeHtml(e.title).replace(/([a-z])([A-Z])/g, '$1<wbr>$2')
      : escapeHtml(e.title);
  const replacements = {
    '{{TITLE}}': escapeHtml(e.title),
    '{{TITLE_HTML}}': titleHtml,
    '{{SHORT_TITLE}}': escapeHtml(e.shortTitle ?? e.title),
    '{{TAGLINE}}': escapeHtml(e.tagline),
    '{{SUMMARY}}': escapeHtml(e.summary),
    '{{FEATURES}}': features,
    '{{META_LINE}}': escapeHtml(meta),
    '{{LINKS_ROW}}': links,
    '{{HERO}}': hero,
    '{{ARCHITECTURE}}': escapeHtml(archTech),
    '{{ARCH_LAY}}': escapeHtml(archLay),
    '{{DIAGRAM_BLOCK}}': diagramBlock,
    '{{STACK_LINE}}': escapeHtml((e.stack ?? []).join(' \u00b7 ')),
    '{{DECISIONS_BLOCK}}': decisions,
    '{{README_BLOCK}}': readmeBlock,
    '{{MORE_PROJECTS}}': more,
    '{{CANONICAL}}': `${SITE}/projects/${e.slug}/`,
    '{{DESCRIPTION}}': escapeHtml(metaDesc),
    '{{JSONLD}}': JSON.stringify(jsonLd).replaceAll('<', '\\u003c'),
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
    })),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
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
        heroIsDiagram: false,
        decisions: sc.decisions ?? [],
        links: sc.links ?? {},
        stars: repoJson.stargazers_count ?? 0,
        pushedAt: repoJson.pushed_at,
        commitDate,
        sha,
        programmingLanguage: /^[A-Za-z][A-Za-z0-9+#.\- ]{0,29}$/.test(
          repoJson.language ?? ''
        )
          ? repoJson.language
          : null,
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
        // Rasterize/derive diagram to <=30kB WebP (mermaid SVGs are ~200kB raw).
        let dDerived = null;
        for (const [w, q] of [
          [720, 80],
          [720, 65],
          [560, 70],
        ]) {
          const out = await sharp(svgBuf)
            .resize({ width: w })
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
        const dRatio = dm.width / dm.height;
        if (dRatio > 4) {
          report.push(
            `${name}: diagram ratio ${dRatio.toFixed(1)}:1 too wide — held (re-author vertical)`
          );
          entry.ready = false;
          entries.push(entry);
          continue;
        }
        if (dRatio > 2.5)
          report.push(
            `${name}: diagram ratio ${dRatio.toFixed(1)}:1 wide — pan/breakout treatment`
          );
      }
      if (sc.image?.src && sc.diagram?.src && sc.image.src === sc.diagram.src) {
        // Diagram-as-image: single derivative serves card + detail hero.
        entry.diagramFile = null;
        entry.diagramBytes = 0;
        entry.heroIsDiagram = true;
        try {
          fs.unlinkSync(path.join(slugDir, 'diagram.webp'));
        } catch {}
      }
      // README render via GitHub Markdown API
      const readmeRes = await ghFetch(
        token,
        `/repos/${OWNER}/${name}/readme?ref=${sha}`,
        'application/vnd.github.raw+json'
      );
      if (readmeRes.ok) {
        const mdText = await readmeRes.text();
        const mdRes = await fetch('https://api.github.com/markdown', {
          signal: AbortSignal.timeout(15_000),
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'User-Agent': 'rahulja-showcase-refresh',
          },
          body: JSON.stringify({ text: mdText, mode: 'gfm' }),
        });
        if (mdRes.ok) {
          const html = await mdRes.text();
          let rewritten = rewriteReadme(html, sha, null).replaceAll(
            '/REPO/',
            `/${name}/`
          );
          // Localize first 2 raw@sha imgs into ≤12kB derivatives (async pass).
          const imgSrcs = [
            ...rewritten.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi),
          ].map((m) => m[1]);
          let imgCount = 0;
          for (const src of imgSrcs) {
            if (imgCount >= 2) break;
            if (
              !src.startsWith(
                `https://raw.githubusercontent.com/${OWNER}/${name}/${sha}/`
              )
            )
              continue;
            try {
              const ires = await fetch(src, {
                signal: AbortSignal.timeout(15_000),
              });
              if (!ires.ok) continue;
              const ibuf = Buffer.from(await ires.arrayBuffer());
              let derived = null;
              for (const [w, q] of [
                [720, 75],
                [560, 65],
                [480, 60],
              ]) {
                const out = await sharp(ibuf)
                  .resize({ width: w })
                  .webp({ quality: q })
                  .toBuffer();
                derived = out;
                if (out.length <= 12_000) break;
              }
              if (derived && derived.length <= 12_000) {
                const fname = `readme-img${imgCount}.webp`;
                fs.writeFileSync(path.join(slugDir, fname), derived);
                entry.readmeImgBytes.push(derived.length);
                rewritten = rewritten
                  .split(src)
                  .join(`/showcase-assets/${slug}/${fname}`);
                imgCount++;
              }
            } catch {
              /* keep raw src on failure */
            }
          }
          fs.writeFileSync(path.join(slugDir, 'readme.html'), rewritten);
          entry.readmeFile = 'readme.html';
          entry.readmeBytes = Buffer.byteLength(rewritten);
          if (entry.readmeBytes > 40_000) {
            report.push(
              `${name}: readme.html ${entry.readmeBytes}B over 40kB cap - section dropped`
            );
            fs.unlinkSync(path.join(slugDir, 'readme.html'));
            for (const f of fs.readdirSync(slugDir))
              if (/^readme-img\d+\.webp$/.test(f))
                fs.unlinkSync(path.join(slugDir, f));
            entry.readmeImgBytes = [];
            entry.readmeFile = null;
            entry.readmeBytes = 0;
          }
        }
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
