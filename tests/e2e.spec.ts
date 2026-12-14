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
    expect(page.getByLabel('Linkedin')).toBeVisible(),
    expect(page.getByLabel('Github')).toBeVisible(),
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
    await expect(page.getByLabel('Linkedin')).toBeVisible();
    await expect(page.getByLabel('Github')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow, `horizontal overflow at ${viewport.width}px`).toBe(false);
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
  expect(bg).toBe('rgb(17, 17, 17)');
});
