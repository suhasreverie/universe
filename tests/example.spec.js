import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Solar System/);
});

test('canvas exists and no console errors', async ({ page }) => {
    // Listen for console errors
    const errors = [];
    page.on('console', msg => {
        if (msg.type() === 'error') {
            errors.push(msg.text());
        }
    });

    // Also listen for uncaught exceptions
    const exceptions = [];
    page.on('pageerror', exception => {
        exceptions.push(exception.message);
    });

    await page.goto('/');

    // Check if the canvas element exists
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();

    // Wait a bit to ensure async code runs
    await page.waitForTimeout(1000);

    if (errors.length > 0) {
        console.error('Console errors:', errors);
    }
    if (exceptions.length > 0) {
        console.error('Page exceptions:', exceptions);
    }

    expect(errors.length).toBe(0);
    expect(exceptions.length).toBe(0);
});
