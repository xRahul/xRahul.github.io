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
    expect(page.getByLabel('Stack Overflow')).toBeVisible(),
    expect(page.getByLabel('Linkedin')).toBeVisible(),
    expect(page.getByLabel('Github')).toBeVisible(),
    expect(page.getByLabel('Twitter')).toBeVisible(),
  ]);
});

test('subtitle has five descriptors', async ({ page }) => {
  const items = page.locator('.swap-animation span');
  await expect(items).toHaveCount(5);
  await expect(items).toContainText([
    'Software Engineer',
    'Avid Reader',
    'Tech Enthusiast',
    'Gamer',
    'Amateur Guitarist',
  ]);
});

test('main heading visible at mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.reload();
  await expect(page.locator('h1.title')).toBeVisible();
});
