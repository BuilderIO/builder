---
'@builder.io/sdk-react-native': patch
---

Support React Native's New Architecture on current React Native versions:

- allow React 19 (`react` / `react-dom` peer range is now `^18.0.0 || ^19.0.0`), which React Native 0.78+ requires
- remove the unused `react-native-video@5` dependency (end-of-life, legacy-architecture only). The Video block was already not registered in this SDK.
