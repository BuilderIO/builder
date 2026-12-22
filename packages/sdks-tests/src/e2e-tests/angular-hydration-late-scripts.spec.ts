import { expect } from '@playwright/test';
import { test } from '../helpers/index.js';

/**
 * With `provideBuilderHydration()`, Builder content keeps its server-rendered DOM even when the app's
 * scripts arrive after the page rendered. Angular discards the server DOM if the first client render
 * does not contain the same components, e.g. when the route component sets its content in an async
 * `ngOnInit`. The content must be ready on the first client render (route resolver or transfer state).
 *
 * Runs on every Angular SSR e2e app (17, 19, 21), so angular-19 is covered by the same assertion.
 *
 * Only runs when the app opted in with `provideBuilderHydration()` (`ng build --configuration production,hydration`).
 */
test.describe('Angular hydration: late scripts keep the server DOM', () => {
  for (const path of ['/element-events', '/columns']) {
    test(`keeps the content-component DOM on ${path}`, async ({ page, packageName }) => {
      test.skip(!packageName.startsWith('angular'));

      const html = await (await page.request.get(path)).text();
      test.skip(
        /<content-component[^>]*ngskiphydration/i.test(html),
        'the app did not opt in to hydration'
      );

      let releaseScripts!: () => void;
      const scriptsReleased = new Promise<void>(resolve => (releaseScripts = resolve));
      await page.route(/\.m?js(\?.*)?$/, async route => {
        await scriptsReleased;
        await route.continue();
      });

      await page.goto(path, { waitUntil: 'commit' });
      await page.locator('content-component').first().waitFor();
      await page.evaluate(() => {
        // `[innerHTML]` children are replaced without their parent changing, so note them now: once
        // detached, they no longer have a parent to look at.
        (window as any).__serverNodes = Array.from(
          document.querySelectorAll('content-component, content-component *')
        ).map(el => ({ el, inText: !!el.parentElement?.closest('text') }));
      });

      releaseScripts();
      await page.waitForLoadState('load');
      // Hydration runs after the scripts are executed and the app is stable.
      await page.waitForTimeout(3000);

      const result = await page.evaluate(() => {
        const nodes: { el: Element; inText: boolean }[] = (window as any).__serverNodes;
        // `[innerHTML]` bindings cannot be hydrated, so Angular re-renders those children.
        const detached = nodes.filter(n => !n.el.isConnected);
        return {
          total: nodes.length,
          unexpected: detached.filter(n => !n.inText).map(n => n.el.outerHTML.slice(0, 120)),
        };
      });

      expect(result.total).toBeGreaterThan(0);
      expect(result.unexpected).toEqual([]);
    });
  }
});
