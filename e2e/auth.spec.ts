import { expect, test } from '@playwright/test';
import { API, apiError, fakeUser, ok, reply, signedOut } from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await signedOut(page);
});

test('redirects a signed-out visitor to sign in', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('shows validation errors for invalid input', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Phone number').fill('12345');
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Enter a valid phone number')).toBeVisible();
  await expect(page.getByText('Enter at least 8 characters')).toBeVisible();
});

test('shows one message for a wrong phone or password', async ({ page }) => {
  await page.route(`${API}/auth/login/password`, (route) =>
    reply(route, 401, apiError(401, 'INVALID_CREDENTIALS'))
  );
  await page.goto('/login');
  await page.getByLabel('Phone number').fill('0912345678');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Wrong phone number or password.');
});

test('signs in, keeps no token in browser storage, and signs out', async ({ page }) => {
  let signedIn = false;
  await page.route(`${API}/auth/login/password`, async (route) => {
    signedIn = true;
    await reply(route, 200, ok({ user: fakeUser }));
  });
  await page.route(`${API}/users/me`, (route) =>
    signedIn ? reply(route, 200, ok(fakeUser)) : reply(route, 401, apiError(401, 'UNAUTHENTICATED'))
  );
  await page.route(`${API}/auth/logout`, async (route) => {
    signedIn = false;
    await reply(route, 200, ok(null));
  });

  await page.goto('/login');
  await page.getByLabel('Phone number').fill('0912345678');
  await page.getByLabel('Password').fill('correct-horse');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('banner').getByText(fakeUser.fullName)).toBeVisible();

  const stored = await page.evaluate(() => ({
    local: Object.keys(window.localStorage),
    session: Object.keys(window.sessionStorage),
  }));
  expect(stored).toEqual({ local: [], session: [] });

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('is never indexed', async ({ page, request }) => {
  await page.goto('/login');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toContain('Disallow: /');
});
