---
'@builder.io/sdk-angular': patch
---

Fix block actions (e.g. `click`) not firing when the block's wrapper is a string tag such as `a`, `button`, `span` or `div`.
