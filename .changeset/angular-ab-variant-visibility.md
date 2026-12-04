---
'@builder.io/sdk-angular': patch
'@builder.io/sdk-react': patch
'@builder.io/sdk-react-nextjs': patch
'@builder.io/sdk-solid': patch
'@builder.io/sdk-svelte': patch
'@builder.io/sdk-qwik': patch
'@builder.io/sdk-vue': patch
---

Fix SSR A/B test variants staying hidden on Angular until the app re-rendered. The variant visibility script now finds its variant wrapper by class instead of `parentElement`, which in Angular is the `<inlined-script>` host.
