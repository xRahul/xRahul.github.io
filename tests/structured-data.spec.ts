import { test, expect } from '@playwright/test';

test('has valid structured data', async ({ page }) => {
  await page.goto('/');

  const scripts = page.locator('script[type="application/ld+json"]');
  await expect(scripts.first()).toBeAttached();

  const blocks: Array<Record<string, unknown>> = [];
  for (let i = 0; i < (await scripts.count()); i++) {
    const text = await scripts.nth(i).textContent();
    expect(text).not.toBeNull();
    blocks.push(JSON.parse(text as string));
  }

  const graphBlock = blocks.find((b) => Array.isArray(b['@graph']));
  expect(graphBlock).toBeTruthy();
  expect(graphBlock?.['@context']).toBe('https://schema.org');

  const graph = graphBlock?.['@graph'] as Array<Record<string, unknown>>;
  const profilePage = graph.find((n) => n['@type'] === 'ProfilePage');
  const person = graph.find((n) => n['@type'] === 'Person');
  expect(profilePage).toBeTruthy();
  expect(person).toBeTruthy();
  expect(person?.['@id']).toBe('https://rahulja.in/#person');
  expect(person?.name).toBe('Rahul Jain');
  expect(person?.url).toBe('https://rahulja.in/');
  // Contested/stale fields intentionally dropped (owner-confirm fast-follow).
  expect(person?.jobTitle).toBeUndefined();
  expect(person?.worksFor).toBeUndefined();
  expect(person?.address).toBeUndefined();
  expect(person?.gender).toBeUndefined();
  expect(person?.email).toBeUndefined();

  expect(Array.isArray(person?.sameAs)).toBe(true);
  expect(person?.sameAs).toEqual([
    'https://www.linkedin.com/in/xrahuljain',
    'https://github.com/xRahul',
  ]);
});

test('project detail has SoftwareSourceCode structured data', async ({
  page,
}) => {
  await page.goto('/projects/');
  const firstCard = page.locator('.card-link').first();
  await expect(firstCard).toBeAttached();
  const href = await firstCard.getAttribute('href');
  expect(href).toMatch(/^\/projects\/[a-z0-9-]+\/$/);

  await page.goto(href as string);
  const scriptTag = page.locator('script[type="application/ld+json"]').first();
  const data = JSON.parse((await scriptTag.textContent()) as string);
  expect(data['@context']).toBe('https://schema.org');
  expect(Array.isArray(data['@graph'])).toBe(true);
  const graph = data['@graph'] as Array<Record<string, any>>;
  const code = graph.find((n) => n['@type'] === 'SoftwareSourceCode');
  expect(code).toBeTruthy();
  expect(code?.codeRepository).toMatch(/^https:\/\/github\.com\/xRahul\//);
  expect(code?.author?.['@id']).toBe('https://rahulja.in/#person');
  const crumb = graph.find((n) => n['@type'] === 'BreadcrumbList');
  expect(crumb).toBeTruthy();
  expect(Array.isArray(crumb?.itemListElement)).toBe(true);
});

test('projects page has ItemList structured data', async ({ page }) => {
  await page.goto('/projects/');
  const scriptTag = page.locator('script[type="application/ld+json"]').first();
  const data = JSON.parse((await scriptTag.textContent()) as string);
  expect(data['@context']).toBe('https://schema.org');
  const graph = data['@graph'] as Array<Record<string, any>>;
  const list = graph.find((n) => n['@type'] === 'ItemList');
  expect(list).toBeTruthy();
  expect(list?.['@id']).toBe('https://rahulja.in/projects/#list');
  expect(Array.isArray(list?.itemListElement)).toBe(true);
  expect(list?.itemListElement.length).toBeGreaterThanOrEqual(1);
  for (const item of list?.itemListElement ?? []) {
    expect(item['@type']).toBe('ListItem');
    expect(item.url).toMatch(/^https:\/\/rahulja\.in\/projects\/[a-z0-9-]+\/$/);
  }
  expect(graph.find((n) => n['@type'] === 'CollectionPage')).toBeTruthy();
  expect(graph.find((n) => n['@type'] === 'BreadcrumbList')).toBeTruthy();
});
