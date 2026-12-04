# React Native 0.88 (New Architecture) – native harness

Native-only harness for `@builder.io/sdk-react-native` on Expo SDK 58 / React Native 0.88 / React 19.3.
React Native 0.82+ cannot opt out of the New Architecture, so this always runs on Fabric + bridgeless.
Unlike `react-native-74` and `react-native-76-fabric`, it is not exported to web or wired into the Playwright CI matrix.

The app renders mock content from `@sdk/tests` for the path picked in the top bar, or from a deep link
(`rn88fabric://columns`). The first line shows `fabric=… bridgeless=… hermes=…` as read from the JS runtime.

## Run on the iOS simulator

```bash
yarn g:nx build @builder.io/sdk-react-native && yarn workspace @sdk/tests build
cd packages/sdks/e2e/react-native-88-fabric
LANG=en_US.UTF-8 npx expo prebuild --platform ios --clean
npx expo run:ios
```

Notes:

- `react-native.config.js` disables native autolinking for `@builder.io/react-native-render-html`: its podspec
  uses the scoped package name as the pod name, which CocoaPods rejects, and Expo SDK 54+ autolinks transitive
  dependencies.
- React Native ignores `href` on iOS and Android, so link buttons need a `linkComponent`. `App.tsx` passes one that
  opens other mock pages in the harness.
- Checked with Xcode 27.2. Expo SDK 56+ does not build with Xcode 26.0 (`expo-modules-jsi` uses Swift features
  newer than Swift 6.2.0).
