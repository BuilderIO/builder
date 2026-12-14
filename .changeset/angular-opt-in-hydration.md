---
'@builder.io/sdk-angular': minor
---

Add opt-in Angular hydration for Builder content. Add `provideBuilderHydration()` to your app config (server and browser) to keep the server-rendered DOM instead of re-rendering it, and to replay clicks on Builder actions that happen before hydration. Content with A/B variants, personalization containers or custom wrappers, and the Builder editor and preview, still skip hydration. Apps that don't add the provider see no change.
