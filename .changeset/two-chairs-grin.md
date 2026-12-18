---
"@builder.io/react": patch
---

Fix Builder block styles disappearing in Instagram's in-app browser. When React 18 rebuilds the document after a hydration error, Emotion's styles now move to the live `<head>` instead of staying in the detached one, so responsive rules like hiding desktop-only images apply again.
