import type { BuilderContextInterface } from '../../../context/types.js';
import { getBlockActions } from '../../../functions/get-block-actions.js';
import type { BuilderBlock } from '../../../types/builder-block.js';

export const getBlockWrapperActions = ({
  block,
  context,
}: {
  block: BuilderBlock;
  context: BuilderContextInterface;
}) =>
  getBlockActions({
    block,
    rootState: context.rootState,
    rootSetState: context.rootSetState,
    localState: context.localState,
    context: context.context,
    stripPrefix: true,
    trackingContext: {
      apiKey: context.apiKey,
      canTrack: context.canTrack ?? true,
      contentId: context.content?.id,
      variationId: context.content?.testVariationId,
    },
  });
