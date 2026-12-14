import { expect } from '@playwright/test';
import { test } from '../helpers/index.js';

/**
 * Angular only replays clicks from before hydration for listeners bound in a template. Blocks and Buttons
 * used to attach theirs with `renderer.listen`, so those clicks were lost.
 *
 * Only runs when the app opted in with `provideBuilderHydration()` (`ng build --configuration production,hydration`):
 * without it Content skips hydration and re-renders, so early clicks are lost by design.
 */
test.describe('Angular hydration: early click replay', () => {
  test('replays clicks on a block and a Button fired before hydration', async ({
    page,
    packageName,
  }) => {
    // angular-17-ssr: Angular 17 has no event replay. angular-21-ssr: at the moment opt-in Content re-renders
    // its whole DOM there (also without this change), so there is no server DOM left to replay on.
    test.skip(packageName !== 'angular-19-ssr');

    const html = await (await page.request.get('/element-events')).text();
    test.skip(
      /<content-component[^>]*ngskiphydration/i.test(html),
      'the app did not opt in to hydration'
    );

    const logs: string[] = [];
    page.on('console', msg => logs.push(msg.text()));

    // Hold every script back, so the page stays server-rendered while we click.
    let releaseScripts!: () => void;
    const scriptsReleased = new Promise<void>(resolve => (releaseScripts = resolve));
    await page.route(/\.m?js(\?.*)?$/, async route => {
      await scriptsReleased;
      await route.continue();
    });

    await page.goto('/element-events', { waitUntil: 'commit' });
    const box = page.locator('[builder-id="builder-4fcbdb02dfde41c88d9facc08d0bb154"]');
    const button = page.getByRole('button', { name: 'Click me!' });
    // Click the box itself: a click on one of its children is not replayed on the box.
    await box.click({ position: { x: 2, y: 2 } });
    await button.click();
    expect(logs).not.toContain('clicked box');
    expect(logs).not.toContain('clicked button');

    releaseScripts();

    await expect.poll(() => logs.filter(l => l === 'clicked box').length).toBe(1);
    await expect.poll(() => logs.filter(l => l === 'clicked button').length).toBe(1);
  });
});
