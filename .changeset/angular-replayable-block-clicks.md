---
'@builder.io/sdk-angular': patch
---

Angular: with `provideBuilderHydration()`, clicks on blocks and Buttons before hydration finishes are now replayed. Their click action is bound in the template instead of with `renderer.listen`.
