import * as React from 'react';
import { Platform, Pressable, View } from 'react-native';

type PressableViewProps = React.ComponentProps<typeof View> & {
  onPress?: (event: any) => void;
};

/**
 * Root element of `noWrap` blocks that spread the block's attributes on their own root (Symbol, Personalization
 * Container), so they never get the `Pressable` that `getBlockTag` gives wrapped blocks.
 *
 * On native, `View` ignores `onPress`, so this renders a `Pressable` when a click action is passed. Otherwise, and on
 * web (where `View` handles `onClick` itself), it is a plain `View`. The Mitosis config swaps it in for the root
 * `View` of those blocks.
 */
const PressableView = React.forwardRef<View, PressableViewProps>(
  function PressableView(props, ref) {
    const Tag: any = Platform.OS !== 'web' && props.onPress ? Pressable : View;
    return React.createElement(Tag, { ...props, ref });
  }
);

export default PressableView;
