import { Platform, Pressable, View } from 'react-native';
import type { BuilderBlock } from '../types/builder-block.js';

/**
 * `tagName` is always an HTML element name, so all blocks render as a `View`.
 *
 * On native, `View` doesn't respond to taps, so a block with a click action renders as a `Pressable`, which runs the
 * action from its `onPress` (click actions are named `onPress` on native, see `event-handler-name.ts`).
 * On web, `View` handles `onClick` itself.
 */
export function getBlockTag(
  block: BuilderBlock
): typeof View | typeof Pressable {
  if (Platform.OS !== 'web' && block.actions?.click) {
    return Pressable;
  }
  return View;
}
