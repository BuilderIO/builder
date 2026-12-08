import type { Signal } from '@builder.io/mitosis';
import { useMetadata } from '@builder.io/mitosis';
import type { BuilderContextInterface } from '../../../context/types.js';
import { getBlockProperties } from '../../../functions/get-block-properties.js';
import type { BuilderBlock } from '../../../types/builder-block.js';
import DynamicRenderer from '../../dynamic-renderer/dynamic-renderer.lite.jsx';
import { getBlockWrapperActions } from './block-wrapper.helpers.js';

useMetadata({
  options: {
    vue: {
      asyncComponentImports: true,
    },
  },
  rsc: {
    componentType: 'client',
  },
});

type BlockWrapperProps = {
  Wrapper: string;
  block: BuilderBlock;
  context: Signal<BuilderContextInterface>;
  children?: any;
};

/**
 * This component renders a block's wrapper HTML element (from the block's `tagName` property).
 */
export default function BlockWrapper(props: BlockWrapperProps) {
  return (
    <DynamicRenderer
      TagName={props.Wrapper}
      attributes={getBlockProperties({
        block: props.block,
        context: props.context.value,
      })}
      actionAttributes={getBlockWrapperActions({
        block: props.block,
        context: props.context.value,
      })}
    >
      {props.children}
    </DynamicRenderer>
  );
}
