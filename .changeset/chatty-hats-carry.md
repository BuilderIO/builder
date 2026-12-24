---
"@builder.io/sdk-angular": patch
"@builder.io/sdk-react-nextjs": patch
"@builder.io/sdk-qwik": patch
"@builder.io/sdk-react": patch
"@builder.io/sdk-react-native": patch
"@builder.io/sdk-solid": patch
"@builder.io/sdk-svelte": patch
"@builder.io/sdk-vue": patch
---

Fix A/B test variation selection ignoring the `builder.tests.<contentId>` URL param. When the URL picks a variation, it now overrides the stored A/B test cookie and is saved to it, matching the Gen1 SDK. Before this, a draft preview opened for Variation 1 rendered the default content if the cookie was set to Default.
