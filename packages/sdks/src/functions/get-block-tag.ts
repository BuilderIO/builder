import type { BuilderBlock } from '../types/builder-block.js';

/**
 * The React Native component a block's wrapper renders as. Only used by the React Native SDK, which overrides this
 * file (see `overrides/react-native/src/functions/get-block-tag.ts`); other SDKs render `block.tagName`.
 */
export function getBlockTag(_block: BuilderBlock): any {
  return undefined;
}
