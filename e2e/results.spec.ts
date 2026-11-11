import { test, expect } from '@playwright/test';
import { MISSIONS } from '../src/features/biology/content';

// Opt in with local account credentials in .env. Never target a deployed app.
test('local accounts persist a completed lesson and keep results private', async ({ browser, baseURL }) => {
  test.skip(!process.env.LOCAL_STUDENT_EMAIL || !process.env.LOCAL_STUDENT_PASSWORD ||
    !process.env.LOCAL_STUDENT2_EMAIL || !process.env.LOCAL_STUDENT2_PASSWORD ||
    !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD,
    'Requires the local admin and two local student accounts described in README.md');
  expect(['127.0.0.1', 'localhost', '[::1]']).toContain(new URL(baseURL!).hostname);
  test.setTimeout(90_000);

  const student = await browser.newContext({ baseURL });
  student.setDefaultTimeout(15_000);
  const page = await student.newPage();
  await page.goto('/signin?callbackUrl=/learn/biology');
  await page.locator('#email').fill(process.env.LOCAL_STUDENT_EMAIL!);
  await page.locator('#password').fill(process.env.LOCAL_STUDENT_PASSWORD!);
  await page.locator('form:has(input[name="email"]) button[type="submit"]').click();
  await expect(page).toHaveURL(/\/learn\/biology$/);
  await expect(page.locator('.geo-missions')).toBeVisible();
  await page.goto('/progress');
  const previousLinks = await page.locator('a[href^="/progress/"]').evaluateAll(links => links.map(a => a.getAttribute('href')));
  await page.goto('/learn/biology');
  const mission = MISSIONS[0];
  await page.getByRole('button', { name: new RegExp(mission.title.replace('?', '\\?')) }).click();
  await page.getByRole('button', { name: 'Rozpocznij test' }).click();
  for (const [index, question] of mission.questions.entries()) {
    await page.locator('.geo-options button').nth(question.correct).click();
    await page.getByRole('button', { name: 'Sprawdź odpowiedź' }).click();
    await page.getByRole('button', { name: index === mission.questions.length - 1 ? 'Zobacz wynik' : 'Następne pytanie' }).click();
  }
  await expect(page.locator('.geo-result-stats')).toContainText('6/6');
  await expect(page.getByText('Wynik zapisany', { exact: false })).toBeVisible();
  await page.goto('/progress');
  await expect(page.getByTestId('progress-row')).toHaveCount(previousLinks.length + 1);
  const newLinks = await page.locator('a[href^="/progress/"]').evaluateAll(links => links.map(a => a.getAttribute('href')));
  const savedPath = newLinks.find(link => !previousLinks.includes(link))!;
  expect(savedPath).toBeTruthy();
  await student.close();

  // A fresh browser has no cookies or localStorage: progress must come from PostgreSQL.
  const fresh = await browser.newContext({ baseURL });
  const freshPage = await fresh.newPage();
  await freshPage.goto('/signin?callbackUrl=/learn/biology');
  await freshPage.locator('#email').fill(process.env.LOCAL_STUDENT_EMAIL!);
  await freshPage.locator('#password').fill(process.env.LOCAL_STUDENT_PASSWORD!);
  await freshPage.locator('form:has(input[name="email"]) button[type="submit"]').click();
  await expect(freshPage).toHaveURL(/\/learn\/biology$/);
  await expect(freshPage.getByLabel(/Łącznie \d+ punktów/)).toBeVisible();
  await expect(freshPage.getByLabel(/Łącznie \d+ punktów/)).not.toHaveAttribute('aria-label', 'Łącznie 0 punktów');
  await freshPage.goto(savedPath);
  await expect(freshPage.locator('main').first()).toContainText('6/6');
  await fresh.close();

  const other = await browser.newContext({ baseURL });
  const otherPage = await other.newPage();
  await otherPage.goto('/signin?callbackUrl=/progress');
  await otherPage.locator('#email').fill(process.env.LOCAL_STUDENT2_EMAIL!);
  await otherPage.locator('#password').fill(process.env.LOCAL_STUDENT2_PASSWORD!);
  await otherPage.locator('form:has(input[name="email"]) button[type="submit"]').click();
  await expect(otherPage).toHaveURL(/\/progress$/);
  await expect(otherPage.locator('h2').first()).toBeVisible();
  await expect(otherPage.locator(`a[href="${savedPath}"]`)).toHaveCount(0);
  const denied = await otherPage.goto(savedPath);
  expect(denied?.status()).toBe(404);
  await otherPage.goto('/admin/users');
  await expect(otherPage).not.toHaveURL(/\/admin\/users/);
  await other.close();

  const admin = await browser.newContext({ baseURL });
  const adminPage = await admin.newPage();
  await adminPage.goto('/signin?callbackUrl=/admin/users');
  await adminPage.locator('#email').fill(process.env.ADMIN_EMAIL!);
  await adminPage.locator('#password').fill(process.env.ADMIN_PASSWORD!);
  await adminPage.locator('form:has(input[name="email"]) button[type="submit"]').click();
  await expect(adminPage).toHaveURL(/\/admin\/users$/);
  await expect(adminPage.getByRole('cell', { name: process.env.LOCAL_STUDENT_EMAIL!, exact: true })).toBeVisible();
  await admin.close();
});
