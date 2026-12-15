import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('has title', async ({ page }) => {
  // Expect a title "to contain" a substring.
  await expect(page).toHaveTitle(/Rahul Jain/);
});

test('has main heading', async ({ page }) => {
  // Expect the main heading to be visible
  await expect(page.locator('h1.title')).toBeVisible();
});

test('has social links', async ({ page }) => {
  // Check for social links
  await Promise.all([
    expect(page.getByLabel('Linkedin').first()).toBeVisible(),
    expect(page.getByLabel('Github').first()).toBeVisible(),
  ]);
});

// Viewport matrix: check every size class before calling layout done.
// See AGENTS.md "Viewport checks are mandatory".
const VIEWPORTS = [
  { width: 320, height: 568 }, // small phone
  { width: 360, height: 740 }, // Android phone
  { width: 375, height: 667 }, // iPhone SE class
  { width: 390, height: 844 }, // modern iPhone class
  { width: 768, height: 1024 }, // tablet portrait
  { width: 1024, height: 768 }, // tablet landscape / small laptop
  { width: 1280, height: 800 }, // desktop
  { width: 1440, height: 900 }, // large desktop
];

test('heading and links fit every viewport width', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.reload();
    await expect(page.locator('h1.title')).toBeVisible();
    await expect(page.getByLabel('Linkedin').first()).toBeVisible();
    await expect(page.getByLabel('Github').first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow, `horizontal overflow at ${viewport.width}px`).toBe(false);
  }
});

test('homepage fits one viewport without scrolling', async ({ page }) => {
  for (const viewport of [
    { width: 360, height: 740 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.reload();
    const scrolls = await page.evaluate(
      () => document.documentElement.scrollHeight > window.innerHeight + 1
    );
    expect(
      scrolls,
      `home scrolls at ${viewport.width}x${viewport.height}`
    ).toBe(false);
  }
});

test('home links to projects page', async ({ page }) => {
  await expect(page.locator('.projects-cta a')).toHaveAttribute(
    'href',
    '/projects/'
  );
});

test('projects page lists cards linking to detail pages', async ({ page }) => {
  await page.goto('/projects/');
  await expect(page.locator('#projects-heading')).toBeVisible();
  const cards = page.locator('.card');
  expect(await cards.count()).toBeGreaterThanOrEqual(1);
  const href = await page.locator('.card-link').first().getAttribute('href');
  expect(href).toMatch(/^\/projects\/[a-z0-9-]+\/$/);
});

test('project detail page renders with hero image', async ({ page }) => {
  await page.goto('/projects/');
  const href = await page.locator('.card-link').first().getAttribute('href');
  expect(href).toBeTruthy();
  await page.goto(href as string);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    new RegExp(`${href.replace('/', '\\/')}$`)
  );
  await expect(page.locator('.back-link')).toBeVisible();
  const hero = page.locator('.project-hero img');
  await hero.scrollIntoViewIfNeeded();
  const naturalWidth = await hero.evaluate(
    (img: HTMLImageElement) => img.naturalWidth
  );
  expect(naturalWidth).toBeGreaterThan(0);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  );
  expect(overflow).toBe(false);
});

test('project detail fits every viewport width', async ({ page }) => {
  await page.goto('/projects/');
  const href = await page.locator('.card-link').first().getAttribute('href');
  expect(href).toBeTruthy();
  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto(href as string);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.back-link')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow, `detail overflow at ${viewport.width}px`).toBe(false);
  }
});

test('dark mode color scheme applies', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  const scheme = await page.evaluate(
    () => getComputedStyle(document.documentElement).colorScheme
  );
  expect(scheme).toContain('dark');
  const bg = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor
  );
  expect(bg).toBe('rgb(15, 15, 14)');
});

test('every project diagram fits its nodes at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/projects/');
  const hrefs = await page
    .locator('.card-link')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThanOrEqual(1);
  for (const href of hrefs) {
    await page.goto(href as string);
    const svg = page.locator('.diagram svg').first();
    await expect(svg).toBeAttached();
    const info = await svg.evaluate((el) => {
      const sr = el.getBoundingClientRect();
      const vb = (el as SVGSVGElement).viewBox.baseVal;
      const scale = sr.width / vb.width;
      const texts = [...el.querySelectorAll('text')];
      const nodeOverflow = [...el.querySelectorAll('g')].flatMap((g) => {
        const rect = g.querySelector('rect');
        if (!rect) return [];
        const rr = rect.getBoundingClientRect();
        return [...g.querySelectorAll('text')]
          .filter((t) => {
            const r = t.getBoundingClientRect();
            return (
              r.left < rr.left + 1 ||
              r.right > rr.right - 1 ||
              r.top < rr.top ||
              r.bottom > rr.bottom
            );
          })
          .map((t) => t.textContent);
      });
      return {
        minFont: Math.min(
          ...texts.map((t) => parseFloat(getComputedStyle(t).fontSize) * scale)
        ),
        outside: texts
          .filter((t) => {
            const r = t.getBoundingClientRect();
            return (
              r.left < sr.left - 1 ||
              r.right > sr.right + 1 ||
              r.top < sr.top - 1 ||
              r.bottom > sr.bottom + 1
            );
          })
          .map((t) => t.textContent),
        nodeOverflow,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    });
    expect(
      info.minFont,
      `${href} diagram font too small`
    ).toBeGreaterThanOrEqual(12);
    expect(info.outside, `${href} text outside svg`).toEqual([]);
    expect(info.nodeOverflow, `${href} text overflows node`).toEqual([]);
    expect(info.overflow, `${href} horizontal overflow`).toBe(false);
  }
});
