import { test, expect, type Page } from '@playwright/test';

const AUTH = { username: process.env.LOGIN_GOOGLE_USER ?? '', password: process.env.LOGIN_GOOGLE_PASSWORD ?? '' };

const login = async (page: Page, username: string, password: string) => {
  const dialog = page.waitForEvent('dialog');
  await page.locator('#login-form input[name="username"]').fill(username);
  await page.locator('#login-form input[name="password"]').fill(password);
  await page.locator('#login-form button[type="submit"]').click();
  const d = await dialog;
  const msg = d.message();
  await d.accept();
  return msg;
};

test.describe('Login demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/login');
  });

  test('login form renders username and password fields', async ({ page }) => {
    const username = page.locator('#login-form input[name="username"]');
    const password = page.locator('#login-form input[name="password"]');

    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
    await expect(username).toBeVisible();
    await expect(username).toHaveAttribute('required', '');
    await expect(password).toBeVisible();
    await expect(password).toHaveAttribute('type', 'password');
    await expect(password).toHaveAttribute('required', '');
    await expect(page.locator('#login-form button[type="submit"]')).toBeVisible();
    await expect(page.locator('#user-section')).toBeHidden();
  });

  test('empty submit is blocked by required validation', async ({ page }) => {
    let called = false;
    page.on('request', (r) => r.url().endsWith('/api/login') && (called = true));
    await page.locator('#login-form input[name="username"]').fill('');
    await page.locator('#login-form input[name="password"]').fill('');
    await page.locator('#login-form button[type="submit"]').click();
    const msg = await page.locator('#login-form input[name="username"]').evaluate((e: HTMLInputElement) => e.validationMessage);
    expect(msg).not.toBe('');
    expect(called).toBe(false);
  });

  test('wrong credentials show "Login failed"', async ({ page }) => {
    expect(await login(page, 'no-such-user', 'wrong-password')).toBe('Login failed');
    await expect(page.locator('#user-section')).toBeHidden();
    await expect(page.locator('#login-section')).toBeVisible();
  });

  test.describe('with account from .env', () => {
    test.skip(!AUTH.username || !AUTH.password, 'Set LOGIN_USER and LOGIN_PASSWORD in .env');

    test('valid credentials show user info', async ({ page }) => {
      expect(await login(page, AUTH.username, AUTH.password)).toBe('Logged in');
      await expect(page.locator('#user-username')).toHaveText(`@${AUTH.username}`);
      await expect(page.locator('#user-fullname')).not.toBeEmpty();
      await expect(page.locator('#user-email')).toContainText('@');
      await expect(page.locator('#login-section')).toBeHidden();
    });

    test('token is stored after login', async ({ page }) => {
      await login(page, AUTH.username, AUTH.password);
      await expect(page.locator('#user-section')).toBeVisible();
      const token = await page.evaluate(() => localStorage.getItem('TOKEN_KEY'));
      expect(token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/); // JWT
    });

    test('session survives page reload', async ({ page }) => {
      await login(page, AUTH.username, AUTH.password);
      await expect(page.locator('#user-section')).toBeVisible();
      await page.reload();
      await expect(page.locator('#user-username')).toHaveText(`@${AUTH.username}`);
    });

    test('logout clears session', async ({ page }) => {
      await login(page, AUTH.username, AUTH.password);
      await page.locator('#logout-btn').click();
      await expect(page.locator('#login-section')).toBeVisible();
      await expect(page.locator('#user-section')).toBeHidden();
      expect(await page.evaluate(() => localStorage.getItem('TOKEN_KEY'))).toBeNull();
    });
  });

  test('favourites page asks guest to log in', async ({ page }) => {
    await page.goto('/favorites');
    await expect(page.getByText('Log in to see your favourites.')).toBeVisible();
  });

  test('stats page is forbidden for guests', async ({ page }) => {
    const res = await page.goto('/stats');
    expect(res?.status()).toBe(403);
    await expect(page.getByText('Not authorized')).toBeVisible();
  });
});
