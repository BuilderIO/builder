---
'@builder.io/sdk-react-native': patch
---

Fix: on iOS and Android, tapping a block with a click action now runs the action. Click actions were passed as `onClick`, which React Native ignores on native; they are now passed as `onPress`, and blocks with a click action render as a `Pressable` instead of a `View`. This includes Symbols and Personalization Containers, which render their own root instead of a block wrapper. Web is unchanged.
