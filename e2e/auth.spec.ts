import { test, expect } from '@playwright/test';

for (const path of ['/quiz/english-plurals', '/progress', '/admin/users']) {
  test(`requires sign-in for ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/signin/);
  });
}

test('offers email and password sign-in', async ({ page }) => {
  await page.goto('/signin');
  await expect(page.getByRole('heading', { name: 'Polymath' })).toBeVisible();
  await expect(page.locator('input[name="email"]')).toBeVisible();
  await expect(page.locator('input[name="password"]')).toBeVisible();
  await page.locator('input[name="email"]').fill('missing@polymath.test');
  await page.locator('input[name="password"]').fill('incorrect-password');
  await page.locator('form:has(input[name="email"]) button[type="submit"]').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/signin/);
});

test('home page offers sign-in without exposing lesson cards', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Polymath' })).toBeVisible();
  await expect(page.locator('a[href="/signin"]')).toBeVisible();
  await expect(page.locator('a[href^="/quiz/"]')).toHaveCount(0);
});
