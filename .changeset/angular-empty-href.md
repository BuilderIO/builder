---
'@builder.io/sdk-angular': patch
---

Stop rendering an empty `href` attribute on Angular blocks. Blocks without a link no longer get `href=""`, which made `<a>` blocks navigate to the current page when clicked.
