import { expect, type Page } from '@playwright/test';
import { test } from '../helpers/index.js';

const expectFlatBlockWrappers = async (page: Page) => {
  await page.goto('/element-events');

  const clickableBox = page.locator('div.builder-block', { hasText: 'clickable BOX' }).last();
  await expect(clickableBox).toBeVisible();

  const parentTag = await clickableBox.evaluate(el => el.parentElement?.tagName.toLowerCase());
  expect(parentTag).toBe('block');

  const nestedWrappers = await page
    .locator('block-wrapper > dynamic-renderer > dynamic-div > div.builder-block')
    .count();
  expect(nestedWrappers).toBe(0);
};

test.describe('Angular block wrapper', () => {
  test('renders the wrapper div directly inside the block', async ({ page, sdk }) => {
    test.skip(sdk !== 'angular');

    await expectFlatBlockWrappers(page);
  });

  test('server renders the wrapper div directly inside the block', async ({
    browser,
    packageName,
  }) => {
    test.skip(!['angular-19-ssr', 'angular-21-ssr', 'angular-17-ssr'].includes(packageName));

    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await expectFlatBlockWrappers(page);
  });

  test('keeps block actions on the wrapper div', async ({ page, sdk }) => {
    test.skip(sdk !== 'angular');

    await page.goto('/element-events');
    const msgPromise = page.waitForEvent('console', msg => msg.text() === 'clicked box');
    await page.locator('text=clickable BOX').click();
    await msgPromise;
  });
});
