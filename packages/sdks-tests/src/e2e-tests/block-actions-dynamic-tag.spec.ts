import { expect } from '@playwright/test';
import { excludeTestFor, test } from '../helpers/index.js';

test.describe('Block actions on block wrapper tags', () => {
  for (const label of ['default', 'div', 'link', 'span', 'button', 'main']) {
    test(`click action fires on a "${label}" block wrapper`, async ({ page, sdk }) => {
      test.fail(excludeTestFor({ rsc: true }, sdk), 'RSC SDK has no interactivity');
      await page.goto('/block-actions-dynamic-tag/');
      await expect(page.getByText(`${label}: not clicked`, { exact: true })).toBeVisible();

      await page.getByText(`${label} block`, { exact: true }).click();

      await expect(page.getByText(`${label}: clicked`, { exact: true })).toBeVisible();
    });
  }
});
