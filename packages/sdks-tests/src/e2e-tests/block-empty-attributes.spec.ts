import { expect } from '@playwright/test';
import { test } from '../helpers/index.js';

test.describe('Generated blocks attributes', () => {
  test.beforeEach(({ packageName }) => {
    test.skip(packageName === 'react-native-74' || packageName === 'react-native-76-fabric');
  });

  test('symbol, columns and Raw:Img without a link render no href=""', async ({ page }) => {
    await page.goto('/block-empty-attributes');

    await expect(page.getByText('inside symbol')).toBeVisible();
    await expect(page.getByText('inside column one')).toBeVisible();

    await expect(page.locator('[href=""]')).toHaveCount(0);
  });
});
