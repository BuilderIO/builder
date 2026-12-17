import { expect } from '@playwright/test';
import { test } from '../helpers/index.js';

test.describe('Block href', () => {
  test.beforeEach(({ packageName }) => {
    test.skip(packageName === 'react-native-74' || packageName === 'react-native-76-fabric');
  });

  test('anchor without a link renders no href and clicking it does not navigate', async ({
    page,
  }) => {
    await page.goto('/block-empty-href');

    const link = page.locator('[builder-id="builder-empty-href-anchor"]');
    await expect(link).toBeVisible();
    await expect(link).not.toHaveAttribute('href');

    let navigations = 0;
    page.on('framenavigated', frame => {
      if (frame === page.mainFrame()) navigations++;
    });
    await link.click();
    await page.waitForTimeout(500);
    expect(navigations).toBe(0);
  });

  test('anchor with a link keeps its href', async ({ page }) => {
    await page.goto('/block-empty-href');

    const link = page.locator('[builder-id="builder-real-href-anchor"]');
    await expect(link).toHaveAttribute('href', '/static-url');
  });

  test('plain div renders no href attribute', async ({ page }) => {
    await page.goto('/block-empty-href');

    const div = page.locator('[builder-id="builder-plain-div"]');
    await expect(div).toBeVisible();
    await expect(div).not.toHaveAttribute('href');
  });
});
