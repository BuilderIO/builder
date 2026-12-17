---
'@builder.io/sdk-angular': patch
---

Angular: with `provideBuilderHydration()`, clicks on normal blocks and Buttons before hydration finishes are now replayed. Their click action is bound in the template instead of with `renderer.listen`. Blocks that render without a wrapper (Symbol, Form, Input, Select, Textarea, Submit Button, Img, Fragment, Personalization Container) still bind clicks with `renderer.listen`, so early clicks on them are not replayed.
