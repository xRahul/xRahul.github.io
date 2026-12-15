import { test, expect } from '@playwright/test';

test('verify font-display property', async ({ page }) => {
  await page.goto('/');

  const result = await page.evaluate(async () => {
    const rules: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules)) rules.push(rule.cssText);
      } catch {
        /* cross-origin sheet */
      }
    }
    const cormorant = rules.find((r) => r.includes('Cormorant Garamond'));
    await document.fonts.ready;
    return {
      display: cormorant?.includes('font-display: swap') ?? false,
      loaded: document.fonts.check('600 24px "Cormorant Garamond"'),
    };
  });

  expect(result.display, 'Cormorant Garamond @font-face uses swap').toBe(true);
  expect(result.loaded, 'Cormorant Garamond loads').toBe(true);
});
