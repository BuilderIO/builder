import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { DEFAULT_TEXT_SYMBOL, FRENCH_TEXT_SYMBOL } from '../specs/symbol-with-locale.js';
import {
  CONTENT as SYMBOLS_CONTENT,
  FIRST_SYMBOL_CONTENT,
  SECOND_SYMBOL_CONTENT,
  GLOBAL_SYMBOL_OWNER_ID,
} from '../specs/symbols.js';
import {
  cloneContent,
  launchEmbedderAndWaitForSdk,
  sendContentUpdateMessage,
} from '../helpers/visual-editor.js';
import {
  excludeGen2,
  checkIsGen1React,
  checkIsRN,
  test,
  mapSdkName,
  getSdkGeneration,
  isSSRFramework,
} from '../helpers/index.js';
import type { ServerName } from '../helpers/sdk.js';

/**
 * These packages fetch symbol content on the server, so we cannot test them.
 */
const SSR_FETCHING_PACKAGES: (ServerName | 'DEFAULT')[] = ['nextjs-sdk-next-app', 'qwik-city'];

const testSymbols = async (page: Page) => {
  await expect(page.getByText('special test description').locator('visible=true')).toBeVisible();

  await expect(
    page
      .locator(
        '[src="https://cdn.builder.io/api/v1/image/assets%2Ff1a790f8c3204b3b8c5c1795aeac4660%2F32b835cd8f62400085961dcf3f3b37a2"]'
      )
      .locator('visible=true')
  ).toBeVisible();

  await expect(page.getByText('default description').locator('visible=true')).toBeVisible();

  await expect(
    page
      .locator(
        '[src="https://cdn.builder.io/api/v1/image/assets%2Ff1a790f8c3204b3b8c5c1795aeac4660%2F4bce19c3d8f040b3a95e91000a98283e"]'
      )
      .locator('visible=true')
  ).toBeVisible();

  const firstSymbolText = await page.locator('text="Description of image:"').first();

  // these are desktop and tablet styles, and will never show up in react native
  if (!checkIsRN) {
    // check desktop styles
    await expect(firstSymbolText).toHaveCSS('color', 'rgb(255, 0, 0)');

    // resize to tablet
    await page.setViewportSize({ width: 930, height: 1000 });
    await expect(firstSymbolText).toHaveCSS('color', 'rgb(0, 255, 6)');

    // resize to mobile
    await page.setViewportSize({ width: 400, height: 1000 });
  }

  // TO-DO: fix react native style inheritance for symbols->Text (using HTML renderer component), so we can unblock this.
  if (!checkIsRN) {
    // check mobile styles
    await expect(firstSymbolText).toHaveCSS('color', 'rgb(0, 255, 255)');
  }
};

/** Style types the Angular SDK deduplicates across instances. */
const SHARED_STYLES_SELECTOR =
  'style[data-id="builderio-block"], style[data-id="builderio-columns"]';

const getInlinedStyles = (page: Page) =>
  page
    .locator(SHARED_STYLES_SELECTOR)
    .evaluateAll(els => els.map(el => `${el.getAttribute('data-id')}|${el.textContent}`));

test.describe('Symbols', () => {
  test('render correctly', async ({ page }) => {
    await page.goto('/symbols');

    await testSymbols(page);
  });

  test.describe('deduplicates identical inline styles across symbol instances', () => {
    test('when JavaScript is disabled (SSR output)', async ({ browser, sdk, packageName }) => {
      test.skip(sdk !== 'angular');
      test.skip(!isSSRFramework(packageName));

      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto('/symbols');

      const styles = await getInlinedStyles(page);
      expect(styles.length).toBeGreaterThan(0);
      expect(new Set(styles).size).toBe(styles.length);

      await testSymbols(page);
    });

    test('after hydration / client render', async ({ page, sdk }) => {
      test.skip(sdk !== 'angular');

      // The impression is tracked from the client once the content has mounted,
      // so after it the page is hydrated (or client rendered), not just the
      // server output that `testSymbols` already passes on.
      const impressionTracked = page.waitForRequest(
        req => req.url().includes('cdn.builder.io/api/v1/track') && req.method() === 'POST',
        { timeout: 10000 }
      );
      await page.goto('/symbols');
      await impressionTracked;
      await testSymbols(page);

      const styles = await getInlinedStyles(page);
      expect(styles.length).toBeGreaterThan(0);
      expect(new Set(styles).size).toBe(styles.length);
    });

    test('keeps shared styles when the instance holding them is removed', async ({
      page,
      basePort,
      sdk,
    }) => {
      test.skip(sdk !== 'angular');

      await launchEmbedderAndWaitForSdk({ path: '/symbols', basePort, page, sdk });
      const frame = page.frameLocator('iframe');
      // A text block inside the symbol; its `margin-top: 20px` comes from CSS
      // shared by both symbol instances.
      const innerBlock = frame.locator('.builder-b81cb922c844445a83e03913503c9273');
      await expect(innerBlock).toHaveCount(2);
      await expect(innerBlock.nth(1)).toHaveCSS('margin-top', '20px');

      // Remove the first symbol instance, which holds the shared <style>s.
      const newContent = cloneContent(SYMBOLS_CONTENT);
      newContent.data.blocks.splice(1, 1);
      await sendContentUpdateMessage({ page, newContent, model: 'page' });

      await expect(innerBlock).toHaveCount(1);
      await expect(innerBlock.first()).toHaveCSS('margin-top', '20px');

      const styles = await frame
        .locator(SHARED_STYLES_SELECTOR)
        .evaluateAll(els => els.map(el => `${el.getAttribute('data-id')}|${el.textContent}`));
      expect(new Set(styles).size).toBe(styles.length);
    });

    test('moves shared styles to an instance inserted before the holder', async ({
      page,
      basePort,
      sdk,
    }) => {
      test.skip(sdk !== 'angular');

      await launchEmbedderAndWaitForSdk({ path: '/symbols', basePort, page, sdk });
      const frame = page.frameLocator('iframe');
      const innerBlock = frame.locator('.builder-b81cb922c844445a83e03913503c9273');
      await expect(innerBlock).toHaveCount(2);

      // Insert a copy of the second symbol instance above all the others.
      const newContent = cloneContent(SYMBOLS_CONTENT);
      const inserted = cloneContent(newContent.data.blocks[2]);
      inserted.id = 'builder-inserted-symbol-instance';
      newContent.data.blocks.splice(0, 0, inserted);
      await sendContentUpdateMessage({ page, newContent, model: 'page' });

      await expect(innerBlock).toHaveCount(3);
      for (let i = 0; i < 3; i++) {
        await expect(innerBlock.nth(i)).toHaveCSS('margin-top', '20px');
      }

      const { duplicates, sharedStyleInFirstInstance } = await frame
        .locator('body')
        .evaluate((_, selector) => {
          const styles = Array.from(document.querySelectorAll(selector));
          const keys = styles.map(el => `${el.getAttribute('data-id')}|${el.textContent}`);
          const shared = styles.filter(el =>
            el.textContent?.includes('.builder-b81cb922c844445a83e03913503c9273')
          );
          const firstInstance = document.querySelector('.builder-inserted-symbol-instance');
          return {
            duplicates: keys.length - new Set(keys).size,
            sharedStyleInFirstInstance:
              shared.length === 1 && Boolean(firstInstance?.contains(shared[0])),
          };
        }, SHARED_STYLES_SELECTOR);
      expect(duplicates).toBe(0);
      expect(sharedStyleInFirstInstance).toBe(true);
    });
  });
  test('fetch content if not provided', async ({ page, packageName, sdk }) => {
    test.fail(SSR_FETCHING_PACKAGES.includes(packageName));

    let x = 0;
    let headers;

    const urlMatch =
      sdk === 'oldReact'
        ? 'https://cdn.builder.io/api/v3/query/abcd/symbol*'
        : /https:\/\/cdn\.builder\.io\/api\/v3\/content\/symbol\.*/;

    await page.route(urlMatch, route => {
      x++;
      headers = route.request().headers();

      const url = new URL(route.request().url());

      const keyName =
        sdk === 'oldReact' ? decodeURIComponent(url.pathname).split('/').reverse()[0] : 'results';

      return route.fulfill({
        status: 200,
        json: {
          [keyName]: [x === 0 ? FIRST_SYMBOL_CONTENT : SECOND_SYMBOL_CONTENT],
        },
      });
    });

    await page.goto('/symbols-without-content');

    await testSymbols(page);

    await expect(x).toBeGreaterThanOrEqual(2);

    // Check for new SDK headers
    expect(headers?.['x-builder-sdk']).toBe(mapSdkName(sdk));
    expect(headers?.['x-builder-sdk-gen']).toBe(getSdkGeneration(sdk));
    expect(headers?.['x-builder-sdk-version']).toMatch(/\d+\.\d+\.\d+/); // Check for semver format
  });

  test('refresh on locale change', async ({ page, sdk }) => {
    // have to use `.skip()` because this test sometimes works in gen2 but flaky
    test.skip(excludeGen2(sdk));

    let x = 0;
    let headers;

    const urlMatch =
      sdk === 'oldReact'
        ? 'https://cdn.builder.io/api/v3/query/abcd/symbol*'
        : /https:\/\/cdn\.builder\.io\/api\/v3\/content\/symbol\.*/;

    await page.route(urlMatch, route => {
      x++;
      headers = route.request().headers();

      const url = new URL(route.request().url());

      const keyName =
        sdk === 'oldReact' ? decodeURIComponent(url.pathname).split('/').reverse()[0] : 'results';

      return route.fulfill({
        status: 200,
        json: {
          [keyName]: [x === 1 ? DEFAULT_TEXT_SYMBOL : FRENCH_TEXT_SYMBOL],
        },
      });
    });

    await page.goto('/symbol-with-locale');

    await expect(page.locator('text=Default text')).toBeVisible();

    await page.click('text=click');

    await expect(page.locator('text=French text')).toBeVisible();

    await expect(x).toBeGreaterThanOrEqual(2);

    // Check for new SDK headers
    expect(headers?.['x-builder-sdk']).toBe(mapSdkName(sdk));
    expect(headers?.['x-builder-sdk-gen']).toBe(getSdkGeneration(sdk));
    expect(headers?.['x-builder-sdk-version']).toMatch(/\d+\.\d+\.\d+/); // Check for semver format
  });

  test.describe('apiVersion', () => {
    test('apiVersion is not set', async ({ page, packageName, sdk }) => {
      test.fail(SSR_FETCHING_PACKAGES.includes(packageName));

      let x = 0;
      let headers;

      const urlMatch = checkIsGen1React(sdk)
        ? 'https://cdn.builder.io/api/v3/query/abcd/symbol*'
        : /.*cdn\.builder\.io\/api\/v3\/content\/symbol.*/;

      await page.route(urlMatch, route => {
        x++;
        headers = route.request().headers();

        const url = new URL(route.request().url());

        const keyName = checkIsGen1React(sdk)
          ? decodeURIComponent(url.pathname).split('/').reverse()[0]
          : 'results';

        return route.fulfill({
          status: 200,
          json: {
            [keyName]: [x === 0 ? FIRST_SYMBOL_CONTENT : SECOND_SYMBOL_CONTENT],
          },
        });
      });

      await page.goto('/api-version-default');

      await testSymbols(page);

      await expect(x).toBeGreaterThanOrEqual(2);

      // Check for new SDK headers
      expect(headers?.['x-builder-sdk']).toBe(mapSdkName(sdk));
      expect(headers?.['x-builder-sdk-gen']).toBe(getSdkGeneration(sdk));
      expect(headers?.['x-builder-sdk-version']).toMatch(/\d+\.\d+\.\d+/); // Check for semver format
    });

    test('apiVersion is set to v3', async ({ page, packageName, sdk }) => {
      test.fail(SSR_FETCHING_PACKAGES.includes(packageName));
      let x = 0;
      let headers;

      const urlMatch = checkIsGen1React(sdk)
        ? 'https://cdn.builder.io/api/v3/query/abcd/symbol*'
        : /.*cdn\.builder\.io\/api\/v3\/content\/symbol.*/;

      await page.route(urlMatch, route => {
        x++;
        headers = route.request().headers();

        const url = new URL(route.request().url());

        const keyName = checkIsGen1React(sdk)
          ? decodeURIComponent(url.pathname).split('/').reverse()[0]
          : 'results';

        return route.fulfill({
          status: 200,
          json: {
            [keyName]: [x === 0 ? FIRST_SYMBOL_CONTENT : SECOND_SYMBOL_CONTENT],
          },
        });
      });

      await page.goto('/api-version-v3');

      await testSymbols(page);

      await expect(x).toBeGreaterThanOrEqual(2);

      // Check for new SDK headers
      expect(headers?.['x-builder-sdk']).toBe(mapSdkName(sdk));
      expect(headers?.['x-builder-sdk-gen']).toBe(getSdkGeneration(sdk));
      expect(headers?.['x-builder-sdk-version']).toMatch(/\d+\.\d+\.\d+/); // Check for semver format
    });
  });

  test('works in nested symbols with inherit', async ({ packageName, page, sdk }) => {
    await page.goto('/nested-symbols');

    // gen1-remix and gen1-next are also skipped because React.useContext is not recognized
    test.fail(['gen1-remix'].includes(packageName));

    let selector = '[builder-model="symbol"]';
    if (checkIsRN(sdk)) {
      selector = '[data-class="builder-symbol"]';
    }
    const symbols = page.locator(selector);
    await expect(symbols).toHaveCount(2);
  });

  test.describe('global symbols', () => {
    const symbolUrlMatch = /https:\/\/cdn\.builder\.io\/api\/v3\/content\/symbol\.*/;

    /**
     * When a symbol block has `global: true` and `ownerId` set to a different space,
     * the SDK must use `ownerId` as the apiKey in the CDN fetch — not the current space's apiKey.
     *
     * Uses `/symbols-with-global` which has block[1] marked as global with GLOBAL_SYMBOL_OWNER_ID.
     */
    test('uses ownerId as apiKey when fetching a global symbol', async ({
      page,
      packageName,
      sdk,
    }) => {
      test.skip(checkIsGen1React(sdk));
      test.fail(SSR_FETCHING_PACKAGES.includes(packageName));

      const capturedApiKeys: string[] = [];

      await page.route(symbolUrlMatch, route => {
        const url = new URL(route.request().url());
        capturedApiKeys.push(url.searchParams.get('apiKey') || '');

        return route.fulfill({
          status: 200,
          json: { results: [FIRST_SYMBOL_CONTENT] },
        });
      });

      await page.goto('/symbols-with-global');

      // Wait for symbols to render (ensures the CDN fetch has completed)
      await expect(page.getByText('default description').locator('visible=true')).toBeVisible();

      // At least one fetch must have used the global symbol owner's apiKey
      expect(capturedApiKeys).toContain(GLOBAL_SYMBOL_OWNER_ID);
    });

    /**
     * When a symbol block does not have the `global` attribute, the SDK must always use the current
     * space's apiKey — even if `ownerId` is present on the symbol data.
     *
     * Uses `/symbols-without-content` which has no global symbols (no `global: true`).
     * All fetches must use the same apiKey (the current space key).
     */
    test('non-global symbol does not use ownerId as apiKey', async ({ page, packageName, sdk }) => {
      test.skip(checkIsGen1React(sdk));
      test.fail(SSR_FETCHING_PACKAGES.includes(packageName));

      const capturedApiKeys: string[] = [];

      await page.route(symbolUrlMatch, route => {
        const url = new URL(route.request().url());
        capturedApiKeys.push(url.searchParams.get('apiKey') || '');

        return route.fulfill({
          status: 200,
          json: { results: [FIRST_SYMBOL_CONTENT] },
        });
      });

      await page.goto('/symbols-without-content');

      // Wait for symbols to render (ensures the CDN fetch has completed)
      await expect(page.getByText('default description').locator('visible=true')).toBeVisible();

      await expect(capturedApiKeys.length).toBeGreaterThanOrEqual(1);

      // All fetches must use the same apiKey — no cross-space key should appear
      const uniqueKeys = Array.from(new Set(capturedApiKeys));
      expect(uniqueKeys.length).toBe(1);
      expect(uniqueKeys[0]).not.toBe(GLOBAL_SYMBOL_OWNER_ID);
    });
  });
});
