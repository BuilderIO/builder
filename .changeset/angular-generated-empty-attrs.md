---
'@builder.io/sdk-angular': patch
---

Remove attributes with a null or undefined value from Angular blocks instead of rendering them as empty strings, so Symbol and Raw:Img wrappers no longer get `href=""`.
