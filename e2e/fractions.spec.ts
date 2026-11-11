import { test, expect } from '@playwright/test';

for (const moduleId of ['fractions-expanding', 'fractions-simplifying']) {
  test(`${moduleId} requires sign-in`, async ({ page }) => {
    await page.goto(`/quiz/${moduleId}`);
    await expect(page).toHaveURL(/\/signin/);
  });
}
