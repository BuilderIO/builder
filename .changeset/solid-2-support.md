---
'@builder.io/sdk-solid': major
---

Upgrade `@builder.io/sdk-solid` to support Solid 2.0 (`solid-js@^2.0.0` and `@solidjs/web@^2.0.0`).

Breaking changes:
- Require `solid-js@^2.0.0` and `@solidjs/web@^2.0.0` as peer dependencies (drops Solid 1.x support).
- Migrate generated Solid output from Solid 1.x APIs (`solid-js/web`, `onMount`, `createEffect(on(...))`, `<Context.Provider>`, and function-valued `createSignal` wrappers) to Solid 2.0 idioms (`@solidjs/web`, `onSettled`, two-argument `createEffect`, direct `<Context>` components, and accessor wrappers).
- Compile the non-JSX fallback bundle with `@solidjs/compiler` and remove the unused `solid-styled-components` dependency.
