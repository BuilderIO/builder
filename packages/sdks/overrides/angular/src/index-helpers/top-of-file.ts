import type { Provider } from '@angular/core';
import { createHydrationTwins } from '../components/hydration-twins';
import { BUILDER_HYDRATION } from '../helpers/builder-hydration';

export { BUILDER_HYDRATION };

/**
 * Lets Angular hydrate Builder content instead of re-rendering it in the browser.
 * Provide it in the app config, for both server and browser. Content with A/B variants,
 * personalization, custom wrappers, or opened in the Builder editor or preview is still
 * re-rendered, and so are blocks that render a custom component with child blocks.
 *
 * The content must be ready on the browser's first render (load it in a route resolver, or
 * read it from transfer state). If it is set later, e.g. after an `await` in `ngOnInit`, the
 * first render has no `builder-content`, so Angular discards the server DOM and renders it again.
 */
export function provideBuilderHydration(): Provider {
  return {
    provide: BUILDER_HYDRATION,
    useValue: { twins: createHydrationTwins() },
  };
}
