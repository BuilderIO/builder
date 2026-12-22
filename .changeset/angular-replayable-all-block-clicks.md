---
'@builder.io/sdk-angular': patch
---

Angular: with `provideBuilderHydration()`, clicks before hydration finishes are now also replayed on Symbol, Form, Input, Select, Textarea, Submit Button, Img, Fragment and Personalization Container blocks. Their click action is bound in the template instead of with `renderer.listen`. Content that has a Personalization Container without variants is no longer excluded from hydration.
