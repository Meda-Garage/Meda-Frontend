import { test, expect } from '@playwright/test';

test('redirects a signed-out visitor to login', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('shows validation errors for invalid input', async ({ page }) => {
  await page.goto('/login');
  await page.getByPlaceholder('Email').fill('a@b.co');
  await page.getByPlaceholder('Password').fill('short');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Password must be at least 8 characters')).toBeVisible();
});
