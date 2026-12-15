import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  countNodes,
  decodeEntities,
  escapeHtml,
  metaDescription,
  rewriteReadme,
  scanSanitization,
  selectShown,
  slugify,
  svgTitleValid,
  titleHasVisibleText,
  validateShowcase,
} from './showcase.mjs';

test('slugify camelCase and overrides', () => {
  assert.equal(slugify('NotifyAvailability'), 'notify-availability');
  assert.equal(slugify('GroupingMessages'), 'grouping-messages');
  assert.equal(slugify('vision202020'), 'vision202020');
  assert.equal(slugify('Pi-setup'), 'pi-setup');
  assert.equal(slugify('Programming-Quiz-System'), 'programming-quiz-system');
  assert.equal(slugify('materialisheep', 'material-hn'), 'material-hn');
});

test('selectShown respects SHOW order, ready, hide, exclusions', () => {
  const snap = {
    entries: [
      { repo: 'Pi-optimize', slug: 'pi-optimize', ready: true },
      { repo: 'GroupingMessages', slug: 'grouping-messages', ready: true },
      { repo: 'NotifyAvailability', slug: 'notify-availability', ready: false },
      { repo: 'vision202020', slug: 'vision202020', ready: true, hide: true },
      { repo: 'materialisheep', slug: 'material-hn', ready: true },
    ],
  };
  assert.deepEqual(
    selectShown(snap).map((e) => e.slug),
    ['material-hn', 'grouping-messages']
  );
});

test('validateShowcase ship-gate fields', () => {
  const ok = {
    title: 'X',
    shortTitle: 'X',
    tagline: 'One line',
    summary: 'Summary.',
    features: ['a', 'b', 'c'],
    stack: ['Kotlin', 'Android'],
    kind: 'android-app',
    imageAlt: 'X screenshot',
    image: { src: 'a.png', width: 10, height: 10 },
    diagram: { src: 'd.svg', alt: 'Diagram' },
    diagramAlt: 'Diagram',
    architecture: 'Text.',
  };
  assert.deepEqual(validateShowcase(ok, ok.kind), []);
  const bad = { ...ok };
  delete bad.tagline;
  assert.ok(validateShowcase(bad, bad.kind).some((e) => e.includes('tagline')));
  assert.ok(
    validateShowcase({ ...ok, diagram: undefined }, 'android-app').some((e) =>
      e.includes('diagram')
    )
  );
});

test('node count: implicit chains and keyword-shaped ids held', () => {
  const chain13 =
    'flowchart TD\n' +
    Array.from({ length: 13 }, (_, i) => `n${i + 1}`).join(' --> ') +
    '\n';
  assert.equal(countNodes(chain13), 13);
  const kwChain =
    'flowchart TD; a --> TD --> actor --> participant --> b --> LR --> state --> c --> TB --> entity --> service --> RL --> BT';
  assert.equal(countNodes(kwChain), 13);
  const styled =
    'flowchart TD\nn1-->n2-->n3-->n4-->n5-->n6-->n7-->n8-->n9-->n10\nstyle n11 fill:#f9f\nstyle n12 fill:#f9f\nstyle n13 fill:#f9f';
  assert.equal(countNodes(styled), 13);
  const small = 'flowchart TD\nA[one] --> B[two]\nstyle A fill:#fff';
  assert.equal(countNodes(small), 2);
});

test('sanitization scan catches IPs, hostnames, URLs', () => {
  assert.deepEqual(scanSanitization('connect to 10.8.1.48'), ['ipv4']);
  assert.ok(scanSanitization('see https://example.com/x').includes('url'));
  assert.ok(
    scanSanitization('host gw.pi.rahulja.in').includes('internal-hostname')
  );
  assert.deepEqual(scanSanitization('clean diagram labels only'), []);
});

test('svg title validation: real titles pass, tricks held', () => {
  assert.equal(
    svgTitleValid(
      '<svg xmlns="http://www.w3.org/2000/svg"><title>Pi setup diagram</title></svg>'
    ),
    true
  );
  assert.equal(
    svgTitleValid('<svg><g><svg><title>x</title></svg></g></svg>'),
    false
  );
  assert.equal(svgTitleValid('<svg><title>&#8203;</title></svg>'), false);
  assert.equal(svgTitleValid('<svg><title>&#xFE0F;</title></svg>'), false);
  assert.equal(svgTitleValid('<svg><title>&#x2063;</title></svg>'), false);
  assert.equal(svgTitleValid('<svg><title>&#x180B;</title></svg>'), false);
  assert.equal(svgTitleValid('<svg><!-- <title>x</title> --></svg>'), false);
  assert.equal(svgTitleValid('<svg><tit<!--x-->le>Real</title></svg>'), false);
  assert.equal(
    svgTitleValid(
      '<!DOCTYPE svg SYSTEM "x><svg><title>fake</title>"><svg></svg>'
    ),
    false
  );
  assert.equal(
    svgTitleValid('<svg data-x="a>b"><title>Real title</title></svg>'),
    true
  );
});

test('entities decode and invisible-only titles are empty', () => {
  assert.equal(decodeEntities('&nbsp;&#65;&#x42;'), ' AB');
  assert.equal(titleHasVisibleText('&#8203;'.replace('&#8203;', '​')), false);
  assert.equal(titleHasVisibleText('Hello'), true);
});

test('readme rewrite: demote, blob links, raw imgs, anchors/mailto untouched', () => {
  const html =
    '<h1>Title</h1><a href="docs/x.md">doc</a><a href="#section">a</a>' +
    '<a href="mailto:x@y.z">m</a><img src="img/a.png"><img src="https://img.shields.io/badge/x">';
  const locals = [];
  const out = rewriteReadme(html, 'abc123', (clean) => {
    locals.push(clean);
    return `/showcase-assets/x/${clean}`;
  }).replaceAll('/REPO/', '/MyRepo/');
  assert.ok(!out.includes('<h3>Title</h3>')); // first heading stripped (dup of page h1)
  assert.ok(!out.includes('>Title<'));
  assert.ok(
    out.includes('https://github.com/xRahul/MyRepo/blob/abc123/docs/x.md')
  );
  assert.ok(out.includes('href="#section"'));
  assert.ok(out.includes('href="mailto:x@y.z"'));
  assert.ok(out.includes('/showcase-assets/x/img/a.png'));
  assert.ok(out.includes('https://img.shields.io/badge/x'));
  assert.deepEqual(locals, ['img/a.png']);
});

test('validator rejects bogus kind, non-array features, wrong ranges', () => {
  const base = {
    title: 'X',
    shortTitle: 'X',
    tagline: 'One line',
    summary: 'Summary.',
    features: ['a', 'b', 'c'],
    stack: ['Kotlin', 'Android'],
    kind: 'android-app',
    imageAlt: 'shot',
    image: { src: 'a.png' },
    diagram: { src: 'd.svg', alt: 'd' },
    diagramAlt: 'd',
    architecture: 'Text.',
  };
  assert.deepEqual(validateShowcase(base, base.kind), []);
  assert.ok(
    validateShowcase({ ...base, kind: 'bogus' }, 'bogus').some((e) =>
      e.includes('bad kind')
    )
  );
  assert.ok(
    validateShowcase({ ...base, features: 'nope' }, base.kind).some((e) =>
      e.includes('string[]')
    )
  );
  assert.ok(
    validateShowcase({ ...base, features: ['only', 'two'] }, base.kind).some(
      (e) => e.includes('3-5')
    )
  );
  assert.ok(
    validateShowcase({ ...base, summary: 'word '.repeat(70) }, base.kind).some(
      (e) => e.includes('60 words')
    )
  );
});

test('slug collision throws in selectShown', () => {
  const snap = {
    entries: [
      { repo: 'GroupingMessages', slug: 'same', ready: true },
      { repo: 'vision202020', slug: 'same', ready: true },
    ],
  };
  assert.throws(() => selectShown(snap), /slug collision/);
});

test('readme rewrite handles srcset and absolute-path hrefs', () => {
  const html =
    '<img src="a.png" srcset="a.png 480w, b.png 960w"><a href="/rooted">r</a><a href="tel:+123">t</a>';
  const out = rewriteReadme(html, 'abc123', null).replaceAll(
    '/REPO/',
    '/MyRepo/'
  );
  assert.ok(
    out.includes('raw.githubusercontent.com/xRahul/MyRepo/abc123/a.png 480w')
  );
  assert.ok(out.includes('href="/rooted"'));
  assert.ok(out.includes('href="tel:+123"'));
});

test('detailHtml dollar-patterns in text stay literal', async () => {
  const { detailHtml } = await import('./showcase.mjs');
  const html = detailHtml(
    {
      repo: 'X',
      slug: 'x',
      title: 'T $& $1',
      shortTitle: 'T',
      tagline: 'Costs $& stuff',
      summary: "Price $' and $` patterns",
      features: ['$& bullet'],
      stack: ['Kotlin', 'Android'],
      kind: 'android-app',
      kindLabel: 'android app',
      imageAlt: 'shot',
      heroFile: null,
      pushedAt: '2026-12-01T00:00:00Z',
      stars: 0,
      links: {},
    },
    []
  );
  assert.ok(html.includes('Costs $&amp; stuff'));
  assert.ok(html.includes('bullet'));
  assert.ok(!html.includes('{{TITLE}}'));
});

test('escapeHtml and metaDescription', () => {
  assert.equal(
    escapeHtml('<a href="x">&'),
    '&lt;a href=&quot;x&quot;&gt;&amp;'
  );
  assert.equal(metaDescription('short'), 'short');
  assert.ok(metaDescription('word '.repeat(60)).length <= 155);
});
