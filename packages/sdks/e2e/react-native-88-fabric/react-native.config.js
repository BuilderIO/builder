/**
 * `@builder.io/react-native-render-html` is pure JS but ships a podspec whose pod name is taken from the
 * scoped package name (`@builder.io/...`), which CocoaPods rejects. Expo SDK 54+ autolinks transitive
 * dependencies, so `pod install` fails unless native linking is disabled for it.
 * TO-DO: remove once the podspec is dropped from the published fork.
 */
module.exports = {
  dependencies: {
    '@builder.io/react-native-render-html': {
      platforms: { ios: null, android: null },
    },
  },
};
