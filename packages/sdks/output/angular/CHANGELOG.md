# @builder.io/sdk-angular

## 0.28.0

### Minor Changes

- a4132cf: Add opt-in Angular hydration for Builder content. Add `provideBuilderHydration()` to your app config (server and browser) to keep the server-rendered DOM instead of re-rendering it, and to replay clicks on Builder actions that happen before hydration. Content with A/B variants, personalization containers or custom wrappers, and the Builder editor and preview, still skip hydration. Apps that don't add the provider see no change.

### Patch Changes

- a4132cf: Angular: with `provideBuilderHydration()`, clicks on normal blocks and Buttons before hydration finishes are now replayed. Their click action is bound in the template instead of with `renderer.listen`. Blocks that render without a wrapper (Symbol, Form, Input, Select, Textarea, Submit Button, Img, Fragment, Personalization Container) still bind clicks with `renderer.listen`, so early clicks on them are not replayed.

## 0.27.1

### Patch Changes

- df65d21: Stop rendering an empty `href` attribute on Angular blocks. Blocks without a link no longer get `href=""`, which made `<a>` blocks navigate to the current page when clicked.
- df65d21: Remove attributes with a null or undefined value from Angular blocks instead of rendering them as empty strings, so Symbol and Raw:Img wrappers no longer get `href=""`.

## 0.27.0

### Minor Changes

- f823248: Blocks render with fewer wrapper elements. A block without a custom `tagName` or link now renders its `<div class="builder-block">` directly inside `<block>`, instead of inside `<block-wrapper><dynamic-renderer><dynamic-div>`. The block's attributes, styles and actions are unchanged. On the SDK's test pages this removes about 19% of elements and up to 12 levels of nesting.

  Before:

  ```html
  <block>
    <block-wrapper
      ><dynamic-renderer
        ><dynamic-div>
          <div class="builder-block builder-123">…</div>
        </dynamic-div></dynamic-renderer
      ></block-wrapper
    >
  </block>
  ```

  After:

  ```html
  <block>
    <div class="builder-block builder-123">…</div>
  </block>
  ```

  Check your app if you have CSS or scripts that target the `block-wrapper`, `dynamic-renderer` or `dynamic-div` elements around a block, or that rely on them being between a block and its parent (for example `:nth-child` or `>` selectors). Blocks with a custom `tagName` or a link keep the previous structure.

## 0.26.14

### Patch Changes

- 2d41511: Stop warning when the internal Core:Fragment wrapper isn't registered.

## 0.26.13

### Patch Changes

- f141763: Fix block actions (e.g. `click`) not firing when the block's wrapper is a string tag such as `a`, `button`, `span` or `div`.
- af3f369: Stop rendering an empty `href` attribute on Angular blocks. Blocks without a link no longer get `href=""`, which made `<a>` blocks navigate to the current page when clicked.
- 754cd1a: Fix the Visual Editor picker omitting Global Symbols from other Spaces when using a Gen 2 SDK.

## 0.26.12

### Patch Changes

- 13a743a: Render alt="" on Raw:Img when no alt text is provided

## 0.26.11

### Patch Changes

- 81748a2: Fix SSR A/B test variants staying hidden on Angular until the app re-rendered. The variant visibility script now finds its variant wrapper by class instead of `parentElement`, which in Angular is the `<inlined-script>` host.
- 0040b11: Types: add optional `childRequirements` to component inputs so `uiBlocks` inputs can restrict which blocks are allowed in each slot. The Visual Editor enforces it.

## 0.26.10

### Patch Changes

- e90b9da: Faster check for personalization containers on each `<Content>`: the content walk no longer allocates an array for every object, which was about 2.5× slower on pages with large component options.
- 0cf4d45: Deduplicate identical inline `<style>` tags across Symbol instances and repeated blocks. Each unique block of CSS is now emitted once and shared, reducing server-rendered HTML size on pages that reuse Symbols.

## 0.26.9

### Patch Changes

- 5b012fd: Prevent prototype pollution through `__proto__`, `constructor` and `prototype` in edge runtime state access
- 5461f93: Fix Accordion `useChildrenForItems` so static and repeated child blocks render as accordion items with the correct repeat context, without rendering the raw children a second time.

## 0.26.8

### Patch Changes

- e4ce5a4: Fix: ignore `__proto__`, `constructor` and `prototype` paths in Studio `builder.userAttributes.*` query parameters so a crafted preview URL cannot pollute `Object.prototype`

## 0.26.7

### Patch Changes

- db04bf9: Fix duplicate text after SSR hydration when paragraph wrappers contain built-in Text blocks, including nested Text blocks. Preserve valid paragraph wrappers and custom Text overrides.

## 0.26.5

### Patch Changes

- 87d1e02: Fix Image block srcset so the original image URL is only included when it has a width descriptor, preventing browsers from downloading the full-size original image on standard-density screens.

## 0.26.4

### Patch Changes

- 728e2e6: Fix draft previews of localized content so the locale passed to `fetchOneEntry` or `<Content>` takes precedence over `builder.options.locale` in the preview URL.

## 0.26.2

### Patch Changes

- 4e274e1: Fix: persist A/B test assignment cookie (`builder.tests.<contentId>`) for 30 days instead of the session, matching `setTestCookie` in core

## 0.26.1

### Patch Changes

- 8010710: Fix custom code that worked in Gen1:

  - Functions that content `jsCode` adds to `context` (e.g. `context.calcHours = ...`) are now callable from block actions and bindings when no `context` prop is passed to `Content`. Previously `jsCode` wrote them to a throwaway object.
  - React: state writes made by `jsCode` after its first run (from functions it defines, timers, or fetch callbacks) now re-render the content.
  - A binding on `id` sets the element's `id` attribute, as in Gen1, instead of replacing the block's Builder id.

## 0.26.0

### Minor Changes

- a77fd51: Add a `BuilderScripts` component that emits the Variant Container (`window.builderIoPersonalization`, `window.filterWithCustomTargeting`, `window.updateVisibilityStylesScript`) and A/B test (`window.builderIoAbTest`, `window.builderIoRenderContent`) helper scripts once for every `Content` rendered inside it. Wrap pages that render several `Content` components to avoid shipping a copy of these scripts per `Content`. A `BuilderScripts` nested inside another one emits nothing:

  ```tsx
  <BuilderScripts nonce={cspNonce}>{children}</BuilderScripts>
  ```

## 0.25.19

### Patch Changes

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

## 0.25.18

### Patch Changes

- 9689cbc: Prevent prototype pollution by ignoring `__proto__`, `constructor` and `prototype` segments in block binding keys

## 0.25.17

### Patch Changes

- b5e5c6e: Prevent content fetch options from overriding the configured API key

## 0.25.16

### Patch Changes

- 72f2bc8: Remove the redundant presentation role from Image blocks with empty alt text.

## 0.25.15

### Patch Changes

- 2587fea: Fix Variant Containers ignoring Builder Studio targeting overrides, which are passed as `builder.userAttributes.*` query params rather than through the cookie.

## 0.25.14

### Patch Changes

- 6b45a4f: Allow Image blocks to honor breakpoint-specific image positions while preserving the configured image position as a fallback.

## 0.25.13

### Patch Changes

- b0337c6: Add `enrichOptions` to `fetchOneEntry` and to `Content`, so reference enrichment can be constrained (`enrichLevel`, per-model `fields`/`omit`) and the Visual Editor is told which constraints your site fetches with.

## 0.25.12

### Patch Changes

- f09f685: Fix boolean user attributes in Builder Studio targeting requests.

## 0.25.11

### Patch Changes

- c8f3d4a: Types: allow `showIf` callbacks to receive the existing parent arguments and the current editor locale through `context.locale`.

## 0.25.10

### Patch Changes

- d9afb88: Types: add optional `group?: string` to the component metadata type used by `Builder.registerComponent`, so TypeScript integrations can bucket custom components into their own accordions in the editor's insert menu without excess-property errors.
- 771e834: Fixed Image components to render an explicit empty `alt` attribute when alt text is blank or missing

## 0.25.9

### Patch Changes

- 35d9809: Stop injecting personalization inline scripts on pages that do not use them. The `window.builderIoPersonalization` / `window.filterWithCustomTargeting` / `window.updateVisibilityStylesScript` init script was emitted once per top-level `Content` regardless of whether any Variant Container was present. It is now emitted only by a `Content` whose blocks actually contain one, and the definitions are idempotent — matching the treatment `window.builderIoAbTest` received previously.

## 0.25.8

### Patch Changes

- bbcd9d7: Exposed the existing Image `sizes` field and fixed responsive source selection in Gen 2 SDKs.

## 0.25.7

### Patch Changes

- d38e980: Fix: edits made in the Visual Editor no longer revert to the initially rendered content.

  The `props.content` update hook is compiled to an Angular `effect()` that tracks every
  signal read in its body instead of the declared dependency list. Any unrelated context
  update therefore re-ran the hook and re-merged the original page-load `props.content`
  over content received from the editor. Guard the merge with a `prevContent` check, the
  same pattern already used by the neighbouring `props.data` and `props.locale` hooks.

## 0.25.6

### Patch Changes

- 95c6a94: Validate visual editor message origins with exact trusted hostnames and reject malformed or non-HTTP origins.

## 0.25.5

### Patch Changes

- 071f939: Stop injecting duplicate inline A/B test scripts on pages with multiple Content components. The `window.builderIoAbTest` / `window.builderIoRenderContent` init script is now only emitted when a Content actually renders A/B variants, and the definition is idempotent and self-removing on hydration targets. This avoids the duplication without the client-side DOM mutation that caused the previous hydration regression.

## 0.25.4

### Patch Changes

- 8b7fc90: Angular signals: gate the deprecated `allowSignalWrites` effect option on the runtime Angular version (`VERSION.major < 19`) instead of dropping it. This silences the deprecation warning on Angular 19+ while keeping backwards compatibility with lower versions.

## 0.25.3

### Patch Changes

- 20e6dad: revert dedupe inline A/B test script fix

## 0.25.2

### Patch Changes

- ee26917: remove duplicate a/b test scripts being inserted in DOM

## 0.25.0

### Minor Changes

- 8322519: Add global symbol support for Gen2 SDKs

## 0.24.2

### Patch Changes

- a3d063a: update the version of tar-fs dependency

## 0.24.1

### Patch Changes

- 5f25224: update package.json file so that npm provenance validation passes
- fffde77: fix trackConversion method for sdks

## 0.24.0

### Minor Changes

- 659cc99: - Eliminates memory leaks in long-running Node.js processes

## 0.23.2

### Patch Changes

- 1b1b76e: chore: add back `description` support for inputs

## 0.23.1

### Patch Changes

- 5971c7a: fix: hydration issue when routing from ssr rendered page

## 0.23.0

### Minor Changes

- ba80951: Bump dependency `isolated-vm` from `5.0.0` to `6.0.0` to add support for Node v24.

  BREAKING CHANGE: Drops support for Node 18 and 20.

## 0.22.3

### Patch Changes

- f4584fa: fix: only use the edge runtime when the edge build is imported

## 0.22.2

### Patch Changes

- 3e5133e: docs: document `getBuilderSearchParams` and `isPreviewing`

## 0.22.1

### Patch Changes

- 648653e: FEAT: Updated 'Raw:Img' componentInfo with extra inputs field
- 8089dc5: Fix: corrected the implementation of locale handling for fetchEntries()

## 0.21.1

### Patch Changes

- 7adc4f6: Fix: Corrected the implementaion of http requests with GET method
- 25895a2: Fix: Improved implementation of making Content http-requests with GET method

## 0.21.0

### Minor Changes

- 774b180: 🚨 Breaking Change
  Refactor Angular SDK to leverage Angular v17+ features (signals, computed, inputs, declarative statements, etc.).

  - Performance revamp: Recomputations now occur only when a dependent signal updates, instead of on every change detection cycle.
  - Components with children no longer re-render on each change, eliminating sluggish interactions in the Visual Editor.

  The SDK will only work for apps with Angular v17.3.0 and above

## 0.20.1

### Patch Changes

- 6ae35cc: feat: add support for register action
- 7a0d981: fix: Form submission should use the radio button value rather than name

## 0.20.0

### Minor Changes

- 3f84ee5: Feature: Added support for POST requests in Content HTTP Requests

## 0.19.4

### Patch Changes

- 103248e: feat: Add edge exports to angular SDK

## 0.19.3

### Patch Changes

- 9417b4a: fix: parsing of localized values evaluated from data bindings

## 0.19.2

### Patch Changes

- 18fdcb9: fix: removed duplicate menu

## 0.19.1

### Patch Changes

- 59cf58a: Add loading=lazy to RawImg component for better perf

## 0.19.0

### Minor Changes

- e060d32: Add srcset to raw Img component, use intersection observers for Video component

## 0.18.15

### Patch Changes

- a1e0f69: Fix: Error handling on form submission

## 0.18.13

### Patch Changes

- 8d5274f: Feat: Add support for passing `BlocksWrapperProps` to `<blocks>` component. This allows overriding global props set via `<builder-content>` with specific props for individual blocks instances. Note that local props completely replace global props unless manually merged.

  Example usage:

  ```html
  <!-- Set global props, applies to all blocks -->
  <builder-content
    [blocksWrapperProps]="{ style: { padding: '10px' } }"
  ></builder-content>

  <!-- Override global props -->
  <blocks [BlocksWrapperProps]="{ style: { backgroundColor: 'red' } }"></blocks>

  <!-- Merge global and local props -->
  <blocks
    [BlocksWrapperProps]="{
      ...builderContext.BlocksWrapperProps,
      style: { backgroundColor: 'red' } // applies both bg color and padding
    }"
  ></blocks>
  ```

## 0.18.12

### Patch Changes

- 5bd303e: Fix: Ensures the correct content loads when the symbol entry changes in the Visual Editor.

## 0.18.11

### Patch Changes

- e12cff4: Fix: stop passing `builderContext` to Text block
- 5fd34ca: Fix: list-type inputs within symbols were not updating in the preview

## 0.18.10

### Patch Changes

- ff56386: Fix: correctly set default value for `omit` field as `meta.componentsUsed` in Content API calls and preserve empty string

## 0.18.9

### Patch Changes

- 8c0d646: Fix: New child blocks getting added at the top while visual editing. This issue occurred with components that use children for rendering, for example - Section.
- 93999c0: Fix: centering items inside columns when columns has a fixed height

## 0.18.8

### Patch Changes

- 372746e: Feat: add title option for images

## 0.18.7

### Patch Changes

- 4eaad61: Refactor: code changes for the new blocks getting added on the top fix, adds thorough comments and uses mitosis's compileContext to introduce the `ngAfterContentChecked` hook
- b38c8fb: Fix: show the correct A/B test variant content while visual editing or toggling between variants

## 0.18.6

### Patch Changes

- f4ff27d: Fix: crashes when visually editing blocks (encountered when SDK dynamically switched HTML elements)
- 6eb90b3: Fix: new blocks getting added at the top while visual editing

## 0.18.5

### Patch Changes

- 02fab2b: Fix: handle the rendering of unknown HTML elements.

## 0.18.4

### Patch Changes

- 887c6e0: Fix: visual editing Custom Code block reflects code updates in real time
- 887c6e0: Fix: `nativeElement` not found issue in Custom Code and Embed Blocks

## 0.18.3

### Patch Changes

- 527c115: Feat: A/B tests support

## 0.18.2

### Patch Changes

- 1396fb4: Fix: duplicate `/track` call validation handles default and variant scenarios correctly.

## 0.18.1

### Patch Changes

- 80247eb: Fix: Updating input values while in the Content Editor not triggering changes in the iframe.

## 0.18.0

### Minor Changes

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

## 0.17.9

### Patch Changes

- 58ee59e: Fix: added lazy loading to video element

## 0.17.8

### Patch Changes

- 7d01119: feat: Add support for `xsmall` additional breakpoint.

## 0.17.7

### Patch Changes

- abe5cba: Feat: exports `setClientUserAttributes` helper that can be used to set and update Builder's user attributes cookie. This cookie is used by Builder's Personalization Containers to decide which variant to render.

  Usage example:

  ```ts
  import { setClientUserAttributes } from "@builder.io/sdk-angular";

  setClientUserAttributes({
    device: "tablet",
  });
  ```

## 0.17.6

### Patch Changes

- 91a7117: Fix: vertically aligning child block of columns block
- 2f73837: Fix: Removed z-index from Video block, which caused it to hide its children elements.

## 0.17.5

### Patch Changes

- 648c37f: Fix: support Builder's block animations.
- 3eb5b99: Fix: add `display: contents` to InlinedScript and InlinedStyles components so that they don't affect flex styles
- eb3d1af: Fix: Form block rendering children multiple times

## 0.17.4

### Patch Changes

- 84b6986: Fix: `@Input` not annotated errors in console
- e07fcf0: Fix: hydration errors in angular ssr v17+ apps by skipping hydration from Content level for now as Angular doesn't support hydrating elements created dynamically

## 0.17.3

### Patch Changes

- e9d9953: Fix: mark text as safe to remove the Angular stripping/warning message
- e9d9953: Fix: Embed and Custom Code block to support embedding iframes
- 306f8d5: Fix: add missing `folded` and `keysHelperText` types to custom component `Input`
- 306f8d5: Types: add `firstPublished` to BuilderContent
- bee361e: Fix: add `key` prop for loop inside Accordion Block.

## 0.17.2

### Patch Changes

- e0dc757: Fix: previewing content within the Studio tab of the Builder Visual Editor.
- b1bd65a: Fix: export types `RegisteredComponents` and `BuilderContextInterface`.
- b1bd65a: Move Text Block's inline bindings (e.g. `Hello {{state.name}}`) evaluation outside of component. This allows customers to use inline bindings in their custom Text Block implementations.
- b1bd65a: Remove noisy console log in edge runtime (for empty code block evaluation)

## 0.17.1

### Patch Changes

- 409aec9: Feat: add `meta` type to custom components
- 23b7594: Feat: extend allowed file types of Image and Video Block
- ee436bf: Fix: `locale` prop to automatically resolve localized fields
- 2fc9fc5: Fix: `onChange` functions passed to builder inputs can now receive async functions

## 0.17.0

### Minor Changes

- 78b8e5d: Breaking Change 🧨: `fetchEntries` and `fetchOneEntry` calls will now throw any errors thrown by `fetch`, or any non-success response returned from the Builder API.

  Previously, both functions would swallow all errors and return `null`.

## 0.2.27

### Patch Changes

- 9b11521: fix serializing single arg arrow functions that some compilers emit
- 027a07a: fix: standardize locale handling

## 0.2.26

### Patch Changes

- 5e88efa: Logs every API URL hit from the SDK whenever `process.env.DEBUG` is set to `true` in the project

## 0.2.25

### Patch Changes

- efa4798: Fix: accordion block order of items and visual editing empty blocks

## 0.2.24

### Patch Changes

- 067423d: Fix: builder children blocks not being ssred
- c2e7846: Fix: make Column block's state reactive to its `props`
- 067423d: Feat: supports `noWrap` for custom components

## 0.2.23

### Patch Changes

- 9da4f89: Feature: Adds `apiHost` prop to `Content`. It dictates which API endpoint is used for the content fetching. Defaults to 'https://cdn.builder.io'
- 185ee23: Fix: duplication of content in the Visual Editor when editing a symbol model that renders another symbol

## 0.2.22

### Patch Changes

- bfe9d7e: Misc: send SDK headers in API requests ( https://github.com/BuilderIO/builder/pull/3659 )

## 0.2.21

### Patch Changes

- e4253d6: Fix: accessing Builder Context within `Blocks` (regression from https://github.com/BuilderIO/builder/pull/3658)
- 3146ba3: Fix: optionally chain access to context value in Blocks
- c5dd946: Feature: adds a `className: string` prop to the `Blocks` component used to apply a class to the `div` that wraps each list of blocks.

## 0.2.20

### Patch Changes

- 4660aa6: Feature: optimize simple `state.*` read access bindings by avoiding runtime-specific eval, and instead fetching the value directly from the state

## 0.2.19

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

## 0.2.18

### Patch Changes

- 269db7b: Fix: execute JS code and make http requests on Content initialization (instead of "on mount")
- 269db7b: Various improvements to edge runtime interpreter:

  - Correctly handle code blocks with async/await polyfills (typically `jsCode` blocks)
  - Improve handling of getters and setters on `state` values

## 0.2.17

### Patch Changes

- 348de96: Fix: disable `initializeNodeRuntime()` on arm64 machines running node 20

## 0.2.16

### Patch Changes

- 4c43240: Fix: children placement in dynamic components

## 0.2.15

### Patch Changes

- 50778a4: types: export GetContentOptions

## 0.2.14

### Patch Changes

- 8bfd467: Fix: update exported selector to `builder-content` to fix usage of Content component in Angular v18

## 0.2.13

### Patch Changes

- a44d73b: Fix: add `types` `exports` key to fix TS types support for projects in `bundler` mode.

## 0.2.12

### Patch Changes

- 51285ea: Fix: repeat items when they are Symbols

## 0.2.11

### Patch Changes

- 6003607: Fix: support destructuring out objects in Angular. Fixes slot, nested symbols and element event binding in blocks other than button

## 0.2.10

### Patch Changes

- cb68f66: Fix: update exported `content-variants` selector to `content`

## 0.2.9

### Patch Changes

- 69859d4: serialize functions for registering plugins so you can have showIf on fields as functions

## 0.2.8

### Patch Changes

- e8b80b3: Fix: scoped `isInteractive` prop for RSC SDK only so that it fixes Inner Layout > "Columns" option during visual editing

## 0.2.7

### Patch Changes

- 345086b: Fixes data bindings in Text blocks

## 0.2.6

### Patch Changes

- 22a3865: Fix: Symbol infinite re-render and editor overlay not showing up.
- a6c453f: Fix: support Visual Editing for Interactive Elements

## 0.2.5

### Patch Changes

- 53d3cf9: Fix: State inits in Angular which fixes repeat elements, show-if and hide-if and Columns
- 11e118c: Fix: serialize all functions within registered component info.

## 0.2.4

### Patch Changes

- 48ee285: Feat: optimise DOM updates with `trackBy` in angular

## 0.2.3

### Patch Changes

- 4ee499e: Fix: Image block: remove redundant `srcset` for SVG images
- 14da62f: Fix: restrict custom components to the models that get passed in `models`

## 0.2.2

### Patch Changes

- bdd3762: Fix: `onInit` hook to run initialisations (converted to `ngOnInit`) on both server and client and move `onMount` and `onUpdate` hooks to only run on browser (converted to `ngOnInit` and `ngOnChanges` respectively with browser check)

## 0.2.1

### Patch Changes

- f6add9e: Feature: Add `nonce` prop to `<Content>`: allows SDK to set `nonce` attribute for its inlined `style` and `script` tags.

## 0.2.0

### Minor Changes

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

## 0.1.2

### Patch Changes

- 1defae7: Refactor: move Embed iframe generation to Visual Editor

## 0.1.1

### Patch Changes

- 22de13c: Fix: add missing `override` component config

## 0.1.0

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

### Patch Changes

- 27c2175: Feat: add multi bundle support for angular sdk (node and browser)
- 5fb20a8: Fix: SSR for ab-tests and Symbols

## 0.0.10

### Patch Changes

- 6187c39: Fix: `required` option for TextArea and Select blocks
- 6187c39: Feat: Add support for TextArea block

## 0.0.9

### Patch Changes

- bb4a5fd: Feature: add `webp` support for Image block file uploads.
- 1f62b28: Fix: Remove `iframely` API key from Embed block logic.

## 0.0.8

### Patch Changes

- 6c8db7e: Fix: check `e.origin` of the message to be a URL first

## 0.0.7

### Patch Changes

- a38eae0: Fix: pass Builder props to blocks and custom components only when needed.
- e31ef49: Misc: cleanup error message for edge runtime evaluation.
- 945f26e: Adds the `highPriority` option to the Image block component to ensure eager loading.

## 0.0.6

### Patch Changes

- b4381f5: Fix: `canTrack=false` not respected in Symbols

## 0.0.5

### Patch Changes

- 4aaba38: Fix: bump `isolated-vm` dependency to `5.0.0`, adding support for Node v22.

## 0.0.4

### Patch Changes

- 74d78e1: Fix: error in identifying model being previewed: https://github.com/BuilderIO/builder/pull/3310/files#diff-6293c2a27254fa850a123075284412ef86d270a4518e0ad3aad81132b590ea1cL311
- de5d272: Fix: expand Angular peer dependency from `^16.2.0` to `>=16.2.0`

## 0.0.3

### Patch Changes

- 1e78ffe: Feat: class properties state approach, removes plugins for complex inline JS bindings for angular, fixes reactivity, bindings & symbol

## 0.0.2

### Patch Changes

- c2539c9: Fix: overall block styles

## 0.0.1

### Patch Changes

- fef9ba0: Initial alpha release.
