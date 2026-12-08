import { Platform } from 'react-native';

function capitalizeFirstLetter(string: string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

/**
 * On native, React Native components only run tap handlers passed as `onPress` (`onClick` is ignored), so click actions
 * are named `onPress` there. On web, React Native Web handles `onClick`.
 */
export const getEventHandlerName = (key: string) =>
  Platform.OS !== 'web' && key === 'click'
    ? 'onPress'
    : `on${capitalizeFirstLetter(key)}`;
