# Builder.io React Native SDK Changelog (@builder.io/sdk-react-native)

## 5.4.14

### Patch Changes

- 2d41511: Stop warning when the internal Core:Fragment wrapper isn't registered.

## 5.4.13

### Patch Changes

- 754cd1a: Fix the Visual Editor picker omitting Global Symbols from other Spaces when using a Gen 2 SDK.

## 5.4.12

### Patch Changes

- fe557bf: Fix: on iOS and Android, tapping a block with a click action now runs the action. Click actions were passed as `onClick`, which React Native ignores on native; they are now passed as `onPress`, and blocks with a click action render as a `Pressable` instead of a `View`. This includes Symbols and Personalization Containers, which render their own root instead of a block wrapper. Web is unchanged.
- fe557bf: Support React Native's New Architecture on current React Native versions:

  - allow React 19 (`react` / `react-dom` peer range is now `^18.0.0 || ^19.0.0`), which React Native 0.78+ requires
  - remove the unused `react-native-video@5` dependency (end-of-life, legacy-architecture only). The Video block was already not registered in this SDK.

## 5.4.11

### Patch Changes

- 0040b11: Types: add optional `childRequirements` to component inputs so `uiBlocks` inputs can restrict which blocks are allowed in each slot. The Visual Editor enforces it.

## 5.4.10

### Patch Changes

- 342728c: Fix Accordion `useChildrenForItems` remounting open items on unrelated state changes (visible in Solid) by keeping the computed items stable until their inputs change.

## 5.4.9

### Patch Changes

- 5b012fd: Prevent prototype pollution through `__proto__`, `constructor` and `prototype` in edge runtime state access
- 5461f93: Fix Accordion `useChildrenForItems` so static and repeated child blocks render as accordion items with the correct repeat context, without rendering the raw children a second time.

## 5.4.8

### Patch Changes

- e4ce5a4: Fix: ignore `__proto__`, `constructor` and `prototype` paths in Studio `builder.userAttributes.*` query parameters so a crafted preview URL cannot pollute `Object.prototype`

## 5.4.5

### Patch Changes

- 87d1e02: Fix Image block srcset so the original image URL is only included when it has a width descriptor, preventing browsers from downloading the full-size original image on standard-density screens.

## 5.4.4

### Patch Changes

- 728e2e6: Fix draft previews of localized content so the locale passed to `fetchOneEntry` or `<Content>` takes precedence over `builder.options.locale` in the preview URL.

## 5.4.2

### Patch Changes

- 4e274e1: Fix: persist A/B test assignment cookie (`builder.tests.<contentId>`) for 30 days instead of the session, matching `setTestCookie` in core

## 5.4.1

### Patch Changes

- 8010710: Fix custom code that worked in Gen1:

  - Functions that content `jsCode` adds to `context` (e.g. `context.calcHours = ...`) are now callable from block actions and bindings when no `context` prop is passed to `Content`. Previously `jsCode` wrote them to a throwaway object.
  - React: state writes made by `jsCode` after its first run (from functions it defines, timers, or fetch callbacks) now re-render the content.
  - A binding on `id` sets the element's `id` attribute, as in Gen1, instead of replacing the block's Builder id.

## 5.4.0

### Minor Changes

- a77fd51: Add a `BuilderScripts` component that emits the Variant Container (`window.builderIoPersonalization`, `window.filterWithCustomTargeting`, `window.updateVisibilityStylesScript`) and A/B test (`window.builderIoAbTest`, `window.builderIoRenderContent`) helper scripts once for every `Content` rendered inside it. Wrap pages that render several `Content` components to avoid shipping a copy of these scripts per `Content`. A `BuilderScripts` nested inside another one emits nothing:

  ```tsx
  <BuilderScripts nonce={cspNonce}>{children}</BuilderScripts>
  ```

## 5.3.0

### Minor Changes

- 86019dc: Faster rendering, and rendering no longer mutates the content object:

  - Blocks without bindings are processed once per block and locale instead of on every render; localized values are resolved without modifying the content (fixes the wrong locale showing when the same content object is rendered with a different `locale`).
  - Bindings are applied copy-on-write instead of deep-cloning the block.
  - The component registry is built once per registration instead of on every `Content`/`Symbol` render.
  - Node: `isolated-vm` evaluations reuse a periodically recycled isolate (fresh context per evaluation) with cached scripts, and pure state expressions over plain data (e.g. `!state.open`, `state.$index + 1`) skip the sandbox; expressions that would read getters or class instances still run in it.
  - Browser: binding functions are compiled once per code string.
  - Compiled-expression and path caches are bounded and evict the oldest entry instead of clearing; the processed-block cache keeps only the latest locale per block.
  - Node: `jsCode` that sets state with `Object.assign(state, {...})` no longer throws inside `isolated-vm`, and nested state writes (`state.user.name = ...`) and `delete state.x` update root state at the full path instead of writing a stray top-level key.

  Behavior changes. These fix bugs, but code that relied on the old behavior will see a difference:

  - Content state (`data.state`, input defaults) is copied per render, so state written during a render no longer appears on the content object you passed in, and can no longer leak into a cached content object.
  - Node: writes and deletes on `context`, `builder` and `event` in `jsCode` no longer reach root state.
  - Node: function values assigned to state in `jsCode` are skipped on the server instead of throwing.
  - `set`, `setCopyOnWrite` and `unset` follow only own properties and use the same path rule: `__proto__` is never allowed, and `constructor`/`prototype` only as the final key.
  - The default `.builder-button` reset now has zero specificity (`:where(.builder-button)`), so a button's own block styles win even when a later `Content` on the page emits the reset after them. Global `button` rules in your own CSS now also apply to Builder buttons.

## 5.2.16

### Patch Changes

- 9689cbc: Prevent prototype pollution by ignoring `__proto__`, `constructor` and `prototype` segments in block binding keys

## 5.2.15

### Patch Changes

- b5e5c6e: Prevent content fetch options from overriding the configured API key

## 5.2.13

### Patch Changes

- 2587fea: Fix Variant Containers ignoring Builder Studio targeting overrides, which are passed as `builder.userAttributes.*` query params rather than through the cookie.

## 5.2.11

### Patch Changes

- b0337c6: Add `enrichOptions` to `fetchOneEntry` and to `Content`, so reference enrichment can be constrained (`enrichLevel`, per-model `fields`/`omit`) and the Visual Editor is told which constraints your site fetches with.

## 5.2.10

### Patch Changes

- f09f685: Fix boolean user attributes in Builder Studio targeting requests.

## 5.2.9

### Patch Changes

- c8f3d4a: Types: allow `showIf` callbacks to receive the existing parent arguments and the current editor locale through `context.locale`.

## 5.2.8

### Patch Changes

- d9afb88: Types: add optional `group?: string` to the component metadata type used by `Builder.registerComponent`, so TypeScript integrations can bucket custom components into their own accordions in the editor's insert menu without excess-property errors.

## 5.2.7

### Patch Changes

- 35d9809: Stop injecting personalization inline scripts on pages that do not use them. The `window.builderIoPersonalization` / `window.filterWithCustomTargeting` / `window.updateVisibilityStylesScript` init script was emitted once per top-level `Content` regardless of whether any Variant Container was present. It is now emitted only by a `Content` whose blocks actually contain one, and the definitions are idempotent — matching the treatment `window.builderIoAbTest` received previously.

## 5.2.5

### Patch Changes

- 95c6a94: Validate visual editor message origins with exact trusted hostnames and reject malformed or non-HTTP origins.

## 5.2.4

### Patch Changes

- 071f939: Stop injecting duplicate inline A/B test scripts on pages with multiple Content components. The `window.builderIoAbTest` / `window.builderIoRenderContent` init script is now only emitted when a Content actually renders A/B variants, and the definition is idempotent and self-removing on hydration targets. This avoids the duplication without the client-side DOM mutation that caused the previous hydration regression.

## 5.2.3

### Patch Changes

- 20e6dad: revert dedupe inline A/B test script fix

## 5.2.2

### Patch Changes

- ee26917: remove duplicate a/b test scripts being inserted in DOM

## 5.2.1

### Patch Changes

- 4b799ef: Fix: remove redundant `<Show>` wrapper around `<For>` in `component-ref` that was wrapping custom component `children` in a `React.Fragment`, breaking `React.Children.count` and iteration.

## 5.2.0

### Minor Changes

- 8322519: Add global symbol support for Gen2 SDKs

## 5.1.1

### Patch Changes

- fffde77: fix trackConversion method for sdks

## 5.1.0

### Minor Changes

- 659cc99: - Eliminates memory leaks in long-running Node.js processes

## 5.0.1

### Patch Changes

- 1b1b76e: chore: add back `description` support for inputs

## 5.0.0

### Major Changes

- ba80951: Bump dependency `isolated-vm` from `5.0.0` to `6.0.0` to add support for Node v24.

  BREAKING CHANGE: Drops support for Node 18 and 20.

## 4.2.4

### Patch Changes

- 3e5133e: docs: document `getBuilderSearchParams` and `isPreviewing`

## 4.2.3

### Patch Changes

- 648653e: FEAT: Updated 'Raw:Img' componentInfo with extra inputs field
- 8089dc5: Fix: corrected the implementation of locale handling for fetchEntries()

## 4.2.2

### Patch Changes

- 7adc4f6: Fix: Corrected the implementaion of http requests with GET method
- 25895a2: Fix: Improved implementation of making Content http-requests with GET method

## 4.2.1

### Patch Changes

- 6ae35cc: feat: add support for register action

## 4.2.0

### Minor Changes

- 3f84ee5: Feature: Added support for POST requests in Content HTTP Requests

## 4.1.3

### Patch Changes

- 9417b4a: fix: parsing of localized values evaluated from data bindings

## 4.1.2

### Patch Changes

- 18fdcb9: fix: removed duplicate menu

## 4.1.0

### Minor Changes

- e060d32: Add srcset to raw Img component, use intersection observers for Video component

## 4.0.10

### Patch Changes

- a1e0f69: Fix: Error handling on form submission

## 4.0.9

### Patch Changes

- 8d5274f: Feat: Add support for passing `BlocksWrapperProps` to `<Blocks />` component. This allows overriding global props set via `<Content />` with specific props for individual Blocks instances. Note that local props completely replace global props unless manually merged.

  Example usage:

  ```tsx
  // Set global props, applies to all <Blocks />
  <Content blocksWrapperProps={{ style: { padding: 10 } }} />

  // Override global props
  <Blocks BlocksWrapperProps={{ style: { backgroundColor: 'red' } }} />

  // Merge global and local props
  <Blocks
    BlocksWrapperProps={{
      ...builderContext.BlocksWrapperProps,
      style: { backgroundColor: 'red' } // applies both bg color and padding
    }}
  />
  ```

## 4.0.8

### Patch Changes

- 5bd303e: Fix: Ensures the correct content loads when the symbol entry changes in the Visual Editor.

## 4.0.7

### Patch Changes

- 5fd34ca: Fix: list-type inputs within symbols were not updating in the preview

## 4.0.6

### Patch Changes

- ff56386: Fix: correctly set default value for `omit` field as `meta.componentsUsed` in Content API calls and preserve empty string

## 4.0.5

### Patch Changes

- 93999c0: Fix: centering items inside columns when columns has a fixed height

## 4.0.2

### Patch Changes

- 1396fb4: Fix: duplicate `/track` call validation handles default and variant scenarios correctly.

## 4.0.1

### Patch Changes

- 80247eb: Fix: Updating input values while in the Content Editor not triggering changes in the iframe.

## 4.0.0

### Major Changes

- 5ed08fc: - BREAKING CHANGE 🧨 : updated `subscribeToEditor` arguments: - arguments are now passed as a named argument object - `apiKey` is now a required field

Example:

- from:

```ts
    subscribeToEditor('page', () => { ... }, options: {trustedHosts:['...']})
```

- to:

```ts
    subscribeToEditor({
        apiKey: '...',
        model: '...',
        trustedHosts: ['...'],
        callback: () => { ... }
    })
```

- 10a5754: BREAKING CHANGE 🧨: `model` and `content` are now required props for `<Content>`.

## 3.0.6

### Patch Changes

- abe5cba: Feat: exports `setClientUserAttributes` helper that can be used to set and update Builder's user attributes cookie. This cookie is used by Builder's Personalization Containers to decide which variant to render.

  Usage example:

  ```ts
  import { setClientUserAttributes } from "@builder.io/sdk-react-native";

  setClientUserAttributes({
    device: "tablet",
  });
  ```

## 3.0.5

### Patch Changes

- 2f73837: Fix: Removed z-index from Video block, which caused it to hide its children elements.

## 3.0.4

### Patch Changes

- 12b35b2: - Enchanced performance: Implemented memoization for the Blocks components
  - Flatlist usage: Configured Flatlist for smoother rendering of block components
    These changes aims to improve UI responsiveness and reduce rendering overhead

## 3.0.3

### Patch Changes

- 306f8d5: Fix: add missing `folded` and `keysHelperText` types to custom component `Input`
- 306f8d5: Types: add `firstPublished` to BuilderContent
- bee361e: Fix: add `key` prop for loop inside Accordion Block.

## 3.0.2

### Patch Changes

- e0dc757: Fix: previewing content within the Studio tab of the Builder Visual Editor.
- b1bd65a: Fix: export types `RegisteredComponents` and `BuilderContextInterface`.
- b1bd65a: Move Text Block's inline bindings (e.g. `Hello {{state.name}}`) evaluation outside of component. This allows customers to use inline bindings in their custom Text Block implementations.
- b1bd65a: Remove noisy console log in edge runtime (for empty code block evaluation)

## 3.0.1

### Patch Changes

- 409aec9: Feat: add `meta` type to custom components
- 23b7594: Feat: extend allowed file types of Image and Video Block
- ee436bf: Fix: `locale` prop to automatically resolve localized fields
- 2fc9fc5: Fix: `onChange` functions passed to builder inputs can now receive async functions

## 3.0.0

### Major Changes

- 78b8e5d: Breaking Change 🧨: `fetchEntries` and `fetchOneEntry` calls will now throw any errors thrown by `fetch`, or any non-success response returned from the Builder API.

  Previously, both functions would swallow all errors and return `null`.

## 2.0.31

### Patch Changes

- 9b11521: fix serializing single arg arrow functions that some compilers emit
- 027a07a: fix: standardize locale handling

## 2.0.30

### Patch Changes

- 5e88efa: Logs every API URL hit from the SDK whenever `process.env.DEBUG` is set to `true` in the project

## 2.0.29

### Patch Changes

- efa4798: Fix: accordion block order of items and visual editing empty blocks

## 2.0.28

### Patch Changes

- c2e7846: Fix: make Column block's state reactive to its `props`

## 2.0.26

### Patch Changes

- 9da4f89: Feature: Adds `apiHost` prop to `Content`. It dictates which API endpoint is used for the content fetching. Defaults to 'https://cdn.builder.io'
- 185ee23: Fix: duplication of content in the Visual Editor when editing a symbol model that renders another symbol

## 2.0.25

### Patch Changes

- bfe9d7e: Misc: send SDK headers in API requests ( https://github.com/BuilderIO/builder/pull/3659 )

## 2.0.24

### Patch Changes

- e4253d6: Fix: accessing Builder Context within `Blocks` (regression from https://github.com/BuilderIO/builder/pull/3658)
- 3146ba3: Fix: optionally chain access to context value in Blocks
- c5dd946: Feature: adds a `className: string` prop to the `Blocks` component used to apply a class to the `div` that wraps each list of blocks.

## 2.0.23

### Patch Changes

- 4660aa6: Feature: optimize simple `state.*` read access bindings by avoiding runtime-specific eval, and instead fetching the value directly from the state

## 2.0.22

### Patch Changes

- 49d0aa3: [Types]: adds a second argument to the `onChange` argument for custom component Inputs called `previousOptions`. It contains the `options` argument in its old state before the current `onChange` event was triggered.

  Before:

  ```ts
  onChange?:
    | ((options: Map<string, any>) => void | Promise<void>)
    | string;
  ```

  After:

  ```ts
    onChange?:
      | ((options: Map<string, any>, previousOptions?: Map<string, any>) => void | Promise<void>)
      | string;
  ```

## 2.0.21

### Patch Changes

- 269db7b: Fix: execute JS code and make http requests on Content initialization (instead of "on mount")
- 269db7b: Various improvements to edge runtime interpreter:

  - Correctly handle code blocks with async/await polyfills (typically `jsCode` blocks)
  - Improve handling of getters and setters on `state` values

## 2.0.16

### Patch Changes

- 348de96: Fix: disable `initializeNodeRuntime()` on arm64 machines running node 20

## 2.0.15

### Patch Changes

- 50778a4: types: export GetContentOptions

## 2.0.13

### Patch Changes

- 51285ea: Fix: repeat items when they are Symbols

## 2.0.12

### Patch Changes

- 1a69210: Chore: improve performance by caching block processing during renders.

## 2.0.11

### Patch Changes

- 077cae9: strict validation fixes for react native

## 2.0.10

### Patch Changes

- 561e375: Fix: Drag and drop blocks into the correct place and add blocks using the "+Add Block" button

## 2.0.9

### Patch Changes

- 69859d4: serialize functions for registering plugins so you can have showIf on fields as functions
- f1527ee: Allow gap, rowGap, columnGap in react native strict mode styles

## 2.0.8

### Patch Changes

- e8b80b3: Fix: scoped `isInteractive` prop for RSC SDK only so that it fixes Inner Layout > "Columns" option during visual editing

## 2.0.7

### Patch Changes

- 6a4c1f5: Feature: add optional `strictStyleMode` prop to `<Content>` that will validate and ignore any style that does not work on React Native. The validation logic is identical to the one in the Visual Editor's "Strict React Native Styling" advanced setting.
- 6a4c1f5: Fix: gracefully handle css sanitization errors.

## 2.0.5

### Patch Changes

- 345086b: Fixes data bindings in Text blocks

## 2.0.4

### Patch Changes

- 5a6cd39: Fix: ignore animations (avoid crashes when they are used).

## 2.0.3

### Patch Changes

- 11e118c: Fix: serialize all functions within registered component info.

## 2.0.2

### Patch Changes

- 4ee499e: Fix: Image block: remove redundant `srcset` for SVG images
- 14da62f: Fix: restrict custom components to the models that get passed in `models`

## 2.0.1

### Patch Changes

- f6add9e: Feature: Add `nonce` prop to `<Content>`: allows SDK to set `nonce` attribute for its inlined `style` and `script` tags.

## 2.0.0

### Major Changes

- 2c6330f: Breaking Change 🧨: updated `shouldReceiveBuilderProps` config of Registered Components, with the following NEW defaults:

  ```ts
  shouldReceiveBuilderProps: {
      builderBlock: false, // used to be `true`
      builderContext: false, // used to be `true`
      builderComponents: false, // unchanged
      builderLinkComponent: false, // unchanged
    },
  ```

  This means that by default, the SDK will no longer provide any Builder props unless its respective config is explicitly set to `true`.

- d031580: Breaking Change 🧨: Columns block now computes percentage widths correctly, by subtracting gutter space proportionally to each percentage.
  Previously, it computed the column's widths by subtracting gutter space equally from each column's width. This previous behavior was incorrect, and most strongly felt when the `space` was a substantially high percentage of the total width of the Columns block.

## 1.1.2

### Patch Changes

- 1defae7: Refactor: move Embed iframe generation to Visual Editor

## 1.1.1

### Patch Changes

- 22de13c: Fix: add missing `override` component config

## 1.1.0

### Minor Changes

- 3594120: Feature: add `shouldReceiveBuilderProps` config to Registered Components, with the following defaults:

  ```ts
  shouldReceiveBuilderProps: {
      builderBlock: true,
      builderContext: true,
      builderComponents: false,
      builderLinkComponent: false,
    },
  ```

  To configure a component to receive only certain Builder props, override the `shouldReceiveBuilderProps` config:

  Example:

  ```ts
  export const componentInfo = {
    name: "Text",

    shouldReceiveBuilderProps: {
      builderBlock: true,
      builderContext: false,
      builderComponents: true,
      builderLinkComponent: false,
    },

    inputs: [
      {
        name: "text",
        type: "html",
        required: true,
        autoFocus: true,
        bubble: true,
        defaultValue: "Enter some text...",
      },
    ],
  };
  ```

## 1.0.35

### Patch Changes

- bb4a5fd: Feature: add `webp` support for Image block file uploads.
- 7b689a8: Fix: Add support for CSS variables that use default values.
- 1f62b28: Fix: Remove `iframely` API key from Embed block logic.

## 1.0.34

### Patch Changes

- c787998: Fix: add `regeneratorRuntime` polyfill
- c787998: Fix: replace `react-native-render-html` with `@builder.io/react-native-render-html` to remove `defaultProps` errors.
  See https://github.com/meliorence/react-native-render-html/issues/661
- c787998: Fix: disable async storage during static rendering (node.js)

## 1.0.33

### Patch Changes

- 6c8db7e: Fix: check `e.origin` of the message to be a URL first

## 1.0.32

### Patch Changes

- a38eae0: Fix: pass Builder props to blocks and custom components only when needed.
- e31ef49: Misc: cleanup error message for edge runtime evaluation.
- 945f26e: Adds the `highPriority` option to the Image block component to ensure eager loading.

## 1.0.31

### Patch Changes

- b4381f5: Fix: `canTrack=false` not respected in Symbols

## 1.0.30

### Patch Changes

- 4aaba38: Fix: bump `isolated-vm` dependency to `5.0.0`, adding support for Node v22.

## 1.0.29

### Patch Changes

- 74d78e1: Fix: error in identifying model being previewed: https://github.com/BuilderIO/builder/pull/3310/files#diff-6293c2a27254fa850a123075284412ef86d270a4518e0ad3aad81132b590ea1cL311

## 1.0.28

### Patch Changes

- f3aab34: Feat: Accordion widget for gen2 sdks

## 1.0.27

### Patch Changes

- 70fccea: Fix: `query` option correctly flattens mongodb queries

## 1.0.26

### Patch Changes

- af84d1e: Fix: make `initializeNodeRuntime` argument optional

## 1.0.25

### Patch Changes

- bd21dcf: Fix: improve NodeJS runtime performance by reusing the same IsolatedVM Isolate instance for all data bindings. Add the ability to provide arguments to configure the isolate in `initializeNodeRuntime` via an `ivmIsolateOptions` parameter.

## 1.0.24

### Patch Changes

- 84cd444: feature: add the Builder Tabs block (ported from gen1 widgets).

## 1.0.23

### Patch Changes

- 78dee25: Fix: remove redundant warning for evaluation of empty code blocks.

## 1.0.22

### Patch Changes

- f3c5ff3: Fix: `isPreviewing` logic on the server, and make usage of `isEditing` unnecessary.
- 46bd611: Feature: add support for hover animations.

## 1.0.21

### Patch Changes

- 7bad8d9: Fix: better error-logging for `isolated-vm` import.
- d8e08ae: Fix: `fetchOneEntry` prop types of `fetch` and `fetchOptions`

## 1.0.19

### Patch Changes

- cde7c61: feat: export `BuilderContext` from sdks

## 1.0.17

### Patch Changes

- 2ed2cb8: Fix: data connections making multiple unnecessary API calls

## 1.0.16

### Patch Changes

- 35fc152: Fix: add `data-id` attributes to all inline `script` and `style` tags

## 1.0.15

### Patch Changes

- 0ffbc58: Feature: add `fetch` and `fetchOptions` arguments to `fetchEntries` and `fetchOneEntry`.

## 1.0.14

### Patch Changes

- 2d5a016: Fix: remove forced re-render of `Content` internals.

## 1.0.13

### Patch Changes

- 2c93c95: Fix: Symbol styles overriding subsequent content styles.

## 1.0.12

### Patch Changes

- c880ef5: Fix: data state reactivity for nested components
- c880ef5: Feature: add Cache layer for dynamic binding evaluator

## 1.0.11

### Patch Changes

- b81e35a: fix: Image block `role='presentation'` set when altText prop is not provided.

## 1.0.8

### Patch Changes

- b659b6f: Fix: usage of `Blocks` in custom components not setting `BlocksWrapper` correctly.

## 1.0.6

### Patch Changes

- 9b873cd: Feature: allow passing `search` param (of type `URLSearchParams | string | object`) to `isPreviewing` and `isEditing` helpers. This allows users to rely on this function in SSR environments to determine whether the current request is a preview or edit request.

## 1.0.5

### Patch Changes

- 2bbe643: Fix: add missing 'width' prop to CSS whitelist
- 2bbe643: Fix: use 'View' as default for Symbol `ContentWrapper` and `BlocksWrapper`

## 1.0.4

### Patch Changes

- 4528969: move `/edge`, `/node` and `/browser` sub-path exports to `/bundle/edge`, `/bundle/node` and `/bundle/browser`

## 1.0.3

### Patch Changes

- a730741: Fix: drop invalid `borderStyle` values
- a730741: fix `userAttributes` types in `GetContentOptions`

## 1.0.2

### Patch Changes

- a4bfcbc: Fix: move dynamicRequire of `isolated-vm` outside of global scope to reduce crashes/issues.

## 1.0.1

### Patch Changes

- 3a0f26f: fix: replace 'a', 'div' and 'button' with BaseText/View components.
- 3a0f26f: fix: image width/height styles
- 3a0f26f: Fix: crash due to undefined style values

## 1.0.0

### Major Changes

- 388c152: - 🧨 Breaking changes: this release removes the following deprecations:

  Exports:

  - `RenderBlocks` -> `Blocks`
  - `RenderContent` -> `Content`
  - `getContent` -> `fetchOneEntry`
  - `getAllContent` -> `fetchEntries`

  Arguments/Props:

  - `Content`'s `includeRefs` prop is removed in favor of `enrich`.
  - `fetchOneEntry`'s `includeRefs` and `noTraverse` arguments are removed in favor of `enrich`.

  Functionality:

  - removed deprecated side-effect `registerComponent()`. Instead, use the `customComponents` prop of `Content`.

## 0.13.4

### Patch Changes

- 3764321: Fix: replace broken default value of Video Block with a working link.

## 0.13.3

### Patch Changes

- f67242f: types: add `meta` property to Input

## 0.13.2

## 0.13.1

### Patch Changes

- f1fa6c8: Feature: add TypeScript types.
- f1fa6c8: Fix: Columns `flexGrow` type.

## 0.13.0

### Minor Changes

- da5d871: 🧨 Breaking Change: remove 'v2' as a viable `apiVersion`. Only 'v3' is now allowed.

## 0.12.8

### Patch Changes

- 6b32014: Add `subscribeToEditor()` export that allows listening to content changes. Helpful for previewing data models.

## 0.12.7

## 0.12.6

### Patch Changes

- 8cc0cb8: Fix: rendering falsy strings in Text block (`false`, `0`, etc.)
- 8cc0cb8: Fix: updates to deeply nested Builder `state` value now propagate across content.

## 0.12.5

### Patch Changes

- e7f6db6: Fix: sigfault crash when using SDK in Node v20 + M1 Macs. Skip usage of `isolated-vm` in those environments.

## 0.12.4

### Patch Changes

- fdb6416: Feature: added `linkComponent` prop to provide a custom component for links.

  This applies to:

  - the Button component when provided a link
  - the "Link URL" field for any block
  - the "Link" field for a column within the Columns block.

## 0.12.3

### Patch Changes

- 8b970b4: Fix: issue with Button `all: 'unset'` overriding all other styles.

## 0.12.2

### Patch Changes

- fa616c9: Added a `trustedHosts` prop to `Content`. It is used to determine whether the SDK can enable editing/previewing mode within a host. Also added stricter default checking of trusted hosts.

## 0.12.1

### Patch Changes

- 9b71eab: Feature: added support for the Builder `Slot` block

## 0.11.5

## 0.11.4

### Patch Changes

- 80cf984: Fix: react to changes in `props.data`

## 0.11.3

### Patch Changes

- 538d559: Fix: use correct export for ContentProps
- 538d559: Export prop types of all exported components in main index file.
- 538d559: Improve documentation of `ContentProps` types.

## 0.11.2

## 0.11.1

### Patch Changes

- 9544220: Fix: duplicate attributes getting applied to both the block and its wrapper element.

## 0.11.0

## 0.10.0

### Minor Changes

- 39149d5: 🧨 Breaking: `fetchAllEntries`/`getAllContent` now returns the array of contents directly, instead of an object with a `results` property.

## 0.9.0

### Patch Changes

- 435c5ee: Fix: style parsing and sanitization
- 435c5ee: Feature: add `contentWrapper`, `contentWrapperProps`, `blocksWrapper`, `blocksWrapperProps` props to Content:

  ```ts
  {
   /**
     * The element that wraps your content. Defaults to `div` ('ScrollView' in React Native).
     */
    contentWrapper?: any;
    /**
     * Additonal props to pass to `contentWrapper`. Defaults to `{}`.
     */
    contentWrapperProps?: any;
    /**
     * The element that wraps your blocks. Defaults to `div` ('ScrollView' in React Native).
     */
    blocksWrapper?: any;
    /**
     * Additonal props to pass to `blocksWrapper`. Defaults to `{}`.
     */
    blocksWrapperProps?: any;
  }
  ```

## 0.8.1

### Patch Changes

- f5ea331: Fix: dynamic import of `isolated-vm` to rely on `createRequire` instead of `eval("require")`

## 0.8.0

## 0.7.6

### Patch Changes

- 992a97e: Fix: Show & Hide If properties when combined with repeated elements

## 0.7.5

### Patch Changes

- ddb31e4: Fix: setting default input values
- ddb31e4: Fix: collection repetition bug for empty/undefined lists

## 0.7.4

## 0.7.3

## 0.7.2

## 0.7.1

### Patch Changes

- 89e5965: Fix URL polyfill in react-native-web environments
- f7e1a5e: Chore: added changesets workflow to automate changelogs and release process
- 89e5965: add `isolated-vm` package to sandbox VM code when running in Node environments
- 89e5965: fix broken content reactivity
- 89e5965: Fix placeholder-runtime import causing runtime crash on devices.

## 0.7.0

- Setting `noTraverse` option's default to `true` when fetching multiple content entries.

## 0.6.4

- No Change.

## 0.6.3

- Fix issue with block styles not updating when editing them.

## 0.6.2

- No Changes.

## 0.6.1

- No Changes.

## 0.6.0

- Update build pipeline to generate 3 separate bundles for each environment: browser, node and edge runtimes.
- Use https://github.com/callstack/react-native-builder-bob to build SDK instead of `tsc`

## 0.5.9

No Changes.

## 0.5.8

- Fix: properly serialize messages sent to visual editor.

## 0.5.7

- Fix: Drag'n'Drop in Visual Editor (rendered elements were missing `builder-id` attribute)

## 0.5.6

- Fix: use `ScrollView` instead of `View` for the `RenderContent` wrapper, to allow for scrolling the Builder content.
- Fix: use `View` instead of HTML tagnames for Block wrappers, preventing crashes when rendering content.

## 0.5.5

- Fix: remove `lru-cache` import and usage.

## 0.5.4

- Fix build issues caused by extraneous `acorn` import.
- Put Edge runtime evaluator behind dynamic import.

## 0.5.2

- Fix: remove old `evaluate` logic that accidentally stayed in the bundle.

## 0.5.1

- Fix: make `RenderBlocks` properties `context` and `registeredComponents` optional for external use.

## 0.5.0

- Feature: Added support for rudimentary data-bindings in Non-Node.js (edge, serverless, etc.) server runtimes.

## 0.4.5

- Fix: show dynamic symbols correctly in Preview mode.
- Feature: SSR A/B test Symbols nested inside page content.

## 0.4.4

- Fix: tracking URL from `builder.io/api/v1/track` to `cdn.builder.io/api/v1/track` for improved reliability.

## 0.4.3

- Fix: SSR A/B test environment check (`isHydrationTarget`) now accurately checks current environment.

## 0.4.2

- No external changes.

## 0.4.1

- Fix: bring back `getBuilderSearchParams` export that was accidentally removed.

## 0.4.0

- No changes.

## 0.3.1

- Feature: Added SDK version to data sent to visual editor for improved debugging.
- Fix: Columns block: removed redundant margin-left in first column.

## 0.3.0

- No Changes.

## 0.2.3

- No Changes.

## 0.2.2

- Fix: dynamic bindings for Link URLs.
- Fix: previewing content that includes a symbol whose `model` property is a `page`.
- Fix: "Show If"/"Hide If" bindings when the initial value is `undefined`.

## 0.2.1

- No Changes.

## 0.2.0

- Sets the default `apiVersion` to `v3`.

In case you feel the need to use our older API Version `v2`, reach out to us at support@builder.io first. But you can override the default by setting `apiVersion` explicitly to `v2` as follows:

```jsx
<RenderContent apiVersion="v2" />
```

```js
getContent({ apiVersion: "v2" });
```

More details on the Builder API Versions visit [this link](https://www.builder.io/c/docs/content-api-versions).

## 0.1.16

- No changes.

## 0.1.15

- Fix: Removed Columns `width` style causing crash due to `calc()` CSS value.

## 0.1.14

- Fix: Columns styles causing crash due to `number` values being written as `string`s.

## 0.1.13

- Fix: Columns block styling & `stackColumnsAt` prop

## 0.1.12

- Fix: `RenderContent` not re-rendering when its `content` updates. This fixes Symbol rendering in the visual editor.
- Feature: `RenderContent` and `getContent` now have an `apiVersion` field that can be set to `v2` or `v3` to target specific Builder API versions. Current default is `v2`
- Fix: Visual Editor drag'n'drop experience

## 0.1.11

- Fix: Builder blocks no longer add a redundant `Text` wrapper around their `children`.

## 0.1.10

- Fix: Builder Content blocks are now wrapped in `ScrollView` instead of `View` to allow scrolling.

## 0.1.9

- Fix: Section component

## 0.1.8

- Added support for "Show If" & "Hide If" dynamic bindings to elements.

## 0.1.7

- No changes.

## 0.1.6

- Types: removed redundant `builtIn` field in `customComponents` prop types

## 0.1.5

No Changes.

## 0.1.4

No Changes.

## 0.1.3

- Support Heatmaps
- Support Insights data filtering by URL & Device

## 0.1.2

- Fix: respect when `canTrack` is set to `false`
- Fix: issues sending session and visitor IDs with tracking events

## 0.1.1

🧨 Breaking change: we no longer provide a `node-fetch` polyfill. See [the docs](./README.md#fetch) for more information.

## 0.0.1-56

🐛 Fix: image block `srcSet` was incorrectly set as `srcset`

## 0.0.1-55

🐛 Fix: custom components were not rendering correctly
🐛 Fix: Image component's `srcSet` was not being set correctly

## 0.0.1-52

🧨 Breaking change: the format of the `customComponents` prop has changed from `[{ component, info }]` to `[{ component, ...info }]`.
See [builder-registered-components.ts](/packages/sdks/src/constants/builder-registered-components.ts) for examples of how to do so, or see the example provided for this SDK.

## 0.0.1-51

⚠️ Deprecation notice: Registering components via `registerComponent(component, info)` is now deprecated.
To register your custom components in Builder, you must now provide a `customComponents` array to the `RenderContent` component containing `[{ component, info }]`.
See [builder-registered-components.ts](/packages/sdks/src/constants/builder-registered-components.ts) for examples of how to do so, or see the example provided for this SDK.

## 0.0.1-50

- feat: 🎸 export `isPreviewing()` (https://github.com/BuilderIO/builder/pull/951)
- feat: 🎸 Add support for Symbols (https://github.com/BuilderIO/builder/pull/951)
- feat: 🎸 Add support for Data Bindings https://github.com/BuilderIO/builder/pull/970

- BREAKING CHANGE: 🧨 RenderContent must now be provided the `apiKey` as a prop (https://github.com/BuilderIO/builder/pull/951)

## 0.0.1-49

- Fix: show the "+ add block" button on empty pages https://github.com/BuilderIO/builder/pull/934
- Add `getBuilderSearchParams` helper export to easily view current drafts on your production site. https://github.com/BuilderIO/builder/pull/883

## 0.0.1-44

Changes:

- Fixes `getAllContent` to traverse all nested data from symbols/references https://github.com/BuilderIO/builder/pull/718
- Fixes `getContent` (broken due to missing URL polyfill) https://github.com/BuilderIO/builder/pull/880
- Strips invalid `this.` left from Mitosis compilation https://github.com/BuilderIO/builder/pull/717/commits/b1947c86db769f74a7408965dac70f22dfcc538d
- Fix identification of react-native environment https://github.com/BuilderIO/builder/pull/717/commits/9d2a207ceca39bf83d5bbdc4bd67351e86105d78
- Fix Aspect Ratio handling (this adds support for Pixel Tracking) https://github.com/BuilderIO/builder/pull/749, preceeded by https://github.com/BuilderIO/builder/pull/687
