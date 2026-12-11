import { test, expect } from '@playwright/test';

const navItem = (page, name: string) =>
  page.getByRole('button', { name: 'Nav menu item' }).filter({ hasText: name });

test.describe('Header navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en');
  });

  test('shows all top-level menu items', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Nav menu item' })).toHaveText([
      'API',
      'SHORTLINK',
      'SHARE MD',
      'ARTICLE',
      'ABOUT ME',
    ]);
  });

  test('API menu opens submenu, then API ENDPOINTS goes to docs', async ({ page }) => {
    const link = page.locator('header-component a[href="/en/api"]').first();
    await expect(link).toBeHidden();
    await navItem(page, 'API').click();
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL('/en/api');
    await expect(page).toHaveTitle(/API Documentation/);
  });

  test('ARTICLE submenu goes to article list', async ({ page }) => {
    await navItem(page, 'ARTICLE').click();
    await page.locator('header-component a[href="/en/article"]').first().click();
    await expect(page).toHaveURL('/en/article');
  });

  test('ABOUT ME menu goes to about page', async ({ page }) => {
    await navItem(page, 'ABOUT ME').click();
    await expect(page).toHaveURL('/en/about');
    await expect(page).toHaveTitle(/About Me/);
  });

  test('API submenu contains all demo links', async ({ page }) => {
    const hrefs = ['/en/api', '/en/crud', '/en/login', '/en/pagination', '/en/pets'];
    for (const href of hrefs) {
      await expect(page.locator(`header-component a[href="${href}"]`).first()).toBeAttached();
    }
  });

  test('ARTICLE submenu contains article links', async ({ page }) => {
    for (const href of ['/en/article', '/en/article/restful-api-basic', '/en/article/vibe-coding']) {
      await expect(page.locator(`header-component a[href="${href}"]`).first()).toBeAttached();
    }
  });

  test('brand link returns to home from another page', async ({ page }) => {
    await page.goto('/en/crud');
    await page.getByRole('link', { name: 'Brand' }).last().click();
    await expect(page).toHaveURL('/en');
  });

  test('unknown page shows 404', async ({ page }) => {
    const res = await page.goto('/en/this-page-does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByText('This Page Does Not Exist')).toBeVisible();
  });

  test('404 page "Back to home" returns home', async ({ page }) => {
    await page.goto('/en/this-page-does-not-exist');
    await page.getByText('Back to home').click();
    await expect(page).toHaveURL(/melivecode\.com\/(en|th)?$/);
  });
});
