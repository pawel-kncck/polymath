import { test, expect } from '@playwright/test';

test('quiz links preserve the sign-in destination', async ({ page }) => {
  await page.goto('/quiz/english-plurals');
  await expect(page).toHaveURL(/\/signin/);
  await expect(page.locator('input[name="callbackUrl"]')).toHaveValue(/\/quiz\/english-plurals/);
});

test('sign-in remains usable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/signin');
  await expect(page.locator('form:has(input[name="email"]) button[type="submit"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
