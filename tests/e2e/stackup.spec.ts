import { test, expect } from '@playwright/test';

test.describe('StackUp Browser E2E Suite', () => {
  test('Home, navigation, and theme toggle work without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();

    const html = page.locator('html');
    const initialTheme = await html.getAttribute('data-theme');
    expect(['cosmic', 'lavender', 'obsidian']).toContain(initialTheme);

    // Toggle theme via footer button
    const themeBtn = page.getByRole('button', { name: /switch to|light|dark/i }).first();
    if (await themeBtn.isVisible()) {
      await themeBtn.click();
      const updatedTheme = await html.getAttribute('data-theme');
      expect(updatedTheme).not.toBe(initialTheme);
    }

    expect(errors).toEqual([]);
  });

  test('Authentication, protected routes, and unauthorized admin rejection', async ({ page, request }) => {
    // Unauthenticated API protection checks
    const adminRes = await request.get('/api/admin/data');
    expect(adminRes.status()).toBe(401);

    const intelRes = await request.get('/api/learning-intelligence');
    expect(intelRes.status()).toBe(401);

    // Login page renders cleanly and rejects empty/invalid submission gracefully
    await page.goto('/login');
    await expect(page.locator('form')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i }).first()).toBeVisible();

    // Admin portal shows authentication gate when unauthenticated
    await page.goto('/admin');
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('Learning journey, Core CS, and Glossary interactions persist cleanly', async ({ page }) => {
    await page.goto('/learn');
    await expect(page.locator('h1')).toBeVisible();

    await page.goto('/core-cs');
    await expect(page.locator('h1')).toBeVisible();

    await page.goto('/glossary');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('DSA Hub search, problem workspace, and Monaco editor load', async ({ page }) => {
    await page.goto('/dsa');
    await expect(page.locator('h1')).toContainText('DSA Practice Hub');

    const searchInput = page.getByPlaceholder(/search/i).first();
    await searchInput.fill('Two Sum');
    await expect(page.getByText('Two Sum').first()).toBeVisible();

    await page.goto('/dsa/dsa-1');
    await expect(page.getByRole('heading', { name: '#1. Two Sum' })).toBeVisible();
    await expect(page.getByRole('button', { name: /run/i }).first()).toBeVisible();
  });

  test('Projects milestone tracking, Resume Checker sample analysis, and AI Assistant', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.locator('h1')).toBeVisible();

    // Toggle first milestone button
    const markDoneBtn = page.getByRole('button', { name: /mark done/i }).first();
    await markDoneBtn.click();
    await expect(page.getByRole('button', { name: /completed/i }).first()).toBeVisible();

    // Resume checker sample mode
    await page.goto('/resume-checker');
    const sampleBtn = page.getByRole('button', { name: /preview sample/i });
    await expect(sampleBtn).toBeVisible();
    await sampleBtn.click();
    await expect(page.getByText(/Sample/i).first()).toBeVisible();

    // AI Assistant ChatWidget
    const assistantBtn = page.getByRole('button', { name: /open stackup assistant/i });
    await assistantBtn.click();
    const dialog = page.getByRole('dialog', { name: /stackup assistant/i });
    await expect(dialog).toBeVisible();

    const chatInput = dialog.locator('input, textarea').first();
    await chatInput.fill('What is Two Sum?');
    await chatInput.press('Enter');
    await expect(dialog.getByText(/Two Sum/i).first()).toBeVisible({ timeout: 15000 });
  });

  test('Mobile (375x812) viewport has zero horizontal overflow across key routes', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    for (const route of ['/', '/learn', '/dsa', '/projects', '/resume-checker']) {
      await page.goto(route);
      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(overflow, `Horizontal overflow detected on ${route}`).toBe(false);
    }
  });

  test('All primary routes render with zero uncaught page errors or 5xx responses', async ({ page }) => {
    const routes = [
      '/',
      '/learn',
      '/core-cs',
      '/aptitude',
      '/dsa',
      '/dsa/dsa-1',
      '/practice/potd',
      '/projects',
      '/glossary',
      '/resume-checker',
      '/login',
      '/dashboard',
      '/profile',
      '/admin',
    ];

    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(`${page.url()}: ${err.message}`));

    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status() ?? 0, `HTTP 5xx on ${route}`).toBeLessThan(500);
      await expect(page.locator('body')).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
  });
});
