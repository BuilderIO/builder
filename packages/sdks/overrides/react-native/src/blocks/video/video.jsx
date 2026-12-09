// The Video block is not registered or exported by the React Native SDK (see `index-helpers/blocks-exports.ts`).
// It previously depended on `react-native-video@5`, which is end-of-life and only supports the legacy
// architecture. This stub keeps the file in place (it is still compiled) without that native dependency.
// TO-DO: re-implement on top of a New Architecture compatible video library (e.g. `react-native-video@6+` or `expo-video`)
// as an optional peer dependency.

/**
 * @param {import('./video.types').VideoProps} _props
 */
export default function Video(_props) {
  return null;
}
