import { test, expect } from '@playwright/test';

test.describe('Home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en');
  });

  test('has correct page title', async ({ page }) => {
    await expect(page).toHaveTitle('Home • melivecode');
  });

  test('shows brand logo linking to home', async ({ page }) => {
    const logo = page.getByRole('img', { name: 'Logo' });
    await expect(logo).toBeVisible();
    await expect(page.getByRole('link', { name: 'Brand' }).first()).toHaveAttribute('href', '/en');
  });

  test('shows all main sections', async ({ page }) => {
    for (const name of ['API Endpoints', 'YouTube', 'Articles', 'Showcase', 'Medium Articles']) {
      await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
    }
  });

  test('API section lists Users and Attractions APIs', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'USERS API' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'ATTRACTIONS API' })).toBeVisible();
    await expect(page.locator('a[href="https://www.melivecode.com/api/users"]').first()).toBeAttached();
  });

  test('showcase links point to sub-sites', async ({ page }) => {
    await expect(page.locator('a[href="https://campp.melivecode.com/"]').first()).toBeAttached();
    await expect(page.locator('a[href="https://levelup.melivecode.com/"]').first()).toBeAttached();
    await expect(page.locator('a[href="https://luckydraw.melivecode.com/"]').first()).toBeAttached();
  });

  test('links to the YouTube channel', async ({ page }) => {
    await expect(page.locator('a[href="https://www.youtube.com/@melivecode"]').first()).toBeAttached();
  });

  test('article card opens an article page', async ({ page }) => {
    const card = page.locator('a[href^="/article/"]').first();
    const href = await card.getAttribute('href');
    await card.click();
    await expect(page).toHaveURL(new RegExp(href!.split('/').pop()!));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('footer shows copyright', async ({ page }) => {
    await expect(page.locator('footer')).toContainText(/© \d{4}/);
    await expect(page.locator('footer')).toContainText('Karn Yongsiriwit');
  });
});
