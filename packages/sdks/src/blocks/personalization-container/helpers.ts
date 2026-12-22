import { TARGET } from '../../constants/target.js';
import { isBrowser } from '../../functions/is-browser.js';
import { isEditing } from '../../functions/is-editing.js';
import type { BuilderBlock } from '../../types/builder-block.js';
import type { BuilderContent } from '../../types/builder-content.js';
import type { Target } from '../../types/targets.js';
import {
  FILTER_WITH_CUSTOM_TARGETING_SCRIPT,
  PERSONALIZATION_SCRIPT,
  STUDIO_USER_ATTRIBUTES_SCRIPT,
  UPDATE_VISIBILITY_STYLES_SCRIPT,
  filterWithCustomTargeting,
} from './helpers/inlined-fns.js';
import type { PersonalizationContainerProps } from './personalization-container.types.js';

export const DEFAULT_INDEX = 'default';

const FILTER_WITH_CUSTOM_TARGETING_SCRIPT_FN_NAME = 'filterWithCustomTargeting';
const BUILDER_IO_PERSONALIZATION_SCRIPT_FN_NAME = 'builderIoPersonalization';
const UPDATE_VARIANT_VISIBILITY_SCRIPT_FN_NAME = 'updateVisibilityStylesScript';
const STUDIO_USER_ATTRIBUTES_SCRIPT_FN_NAME = 'builderIoStudioUserAttributes';

const PERSONALIZATION_CONTAINER_COMPONENT_NAME = 'PersonalizationContainer';

export type UserAttributes = {
  date?: string | Date;
  urlPath?: string;
  [key: string]: any;
};

type QueryOperator =
  | 'is'
  | 'isNot'
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'greaterThan'
  | 'lessThan'
  | 'greaterThanOrEqualTo'
  | 'lessThanOrEqualTo';

type QueryValue = string | number | boolean | Array<string | number | boolean>;

export type Query = {
  property: string;
  operator: QueryOperator;
  value: QueryValue;
};

type BlocksToRenderReturnType = {
  blocks: BuilderBlock[];
  path: string;
  index: number | typeof DEFAULT_INDEX;
};

/**
 * SDKs that support Variant Containers
 */
export const SDKS_SUPPORTING_PERSONALIZATION = [
  'react',
  'vue',
  'svelte',
  'qwik',
] as Target[];

/**
 * After hydration, we reset the tree
 * These SDKs handle Personalization Container in a special way:
 * - first, the inlined script will help us add `display: none`, `aria-hidden: true` and `hidden: true` to the non-winning variants
 * - then, on mount / when the component is hydrated - we reset the tree with only the winning variant and deleting the entire tree
 *
 * This helps us to avoid flicker and show the correct / winning variant initially and then once we've hydrated we show the winning variant
 * and keep a track of the cookies to update to the correct variant dynamically when the cookie updates.
 */
export const SDKS_REQUIRING_RESET_APPROACH = [
  'vue',
  'svelte',
  'qwik',
] as Target[];

export function checkShouldRenderVariants(
  variants: PersonalizationContainerProps['variants'],
  canTrack: boolean
) {
  const hasVariants = variants && variants.length > 0;

  if (TARGET === 'reactNative') return false;

  if (!hasVariants) return false;
  if (!canTrack) return false;

  if (SDKS_REQUIRING_RESET_APPROACH.includes(TARGET)) return true;

  if (isBrowser()) return false;

  return true;
}

export function getBlocksToRender({
  variants,
  previewingIndex,
  isHydrated,
  filteredVariants,
  fallbackBlocks,
}: {
  variants: PersonalizationContainerProps['variants'];
  previewingIndex?: number | null;
  isHydrated: boolean;
  filteredVariants: PersonalizationContainerProps['variants'];
  fallbackBlocks?: BuilderBlock[];
}): BlocksToRenderReturnType {
  const fallback: BlocksToRenderReturnType = {
    blocks: fallbackBlocks ?? [],
    path: 'this.children',
    index: DEFAULT_INDEX,
  };

  if (isHydrated && isEditing()) {
    // If editing a specific variant
    if (
      typeof previewingIndex === 'number' &&
      previewingIndex < (variants?.length ?? 0)
    ) {
      const variant = variants?.[previewingIndex];
      if (variant) {
        return {
          blocks: variant.blocks,
          path: `variants.${previewingIndex}.blocks`,
          index: previewingIndex,
        };
      }
    }
    // Otherwise we're editing the default variant
    return fallback;
  }

  // If we're on the browser, check if there's a winning variant
  if (isBrowser()) {
    const winningVariant = filteredVariants?.[0];
    if (winningVariant && variants) {
      const variantIndex = variants.indexOf(winningVariant);
      if (variantIndex !== -1) {
        return {
          blocks: winningVariant.blocks,
          path: `variants.${variantIndex}.blocks`,
          index: variantIndex,
        };
      }
    }
  }

  // If no winning variant or we are on the server, return the default variant
  return fallback;
}

/**
 * Walks the whole content rather than a known set of paths. A/B variation blocks live on
 * `variations[*].data.blocks`, a sibling of `data.blocks`, and containers can sit inside columns,
 * tabs, slots or inlined symbols. A missed container leaves the inlined fns undefined at parse
 * time, so every variant renders at once.
 */
const containsPersonalizationContainer = (
  value: object,
  onlyWithVariants = false
): boolean => {
  // Indexed and `for...in` loops: `Object.values(...).some(...)` allocates an array per object,
  // which dominated this walk on pages with large component options.
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const item = value[i];
      if (
        item &&
        typeof item === 'object' &&
        containsPersonalizationContainer(item, onlyWithVariants)
      ) {
        return true;
      }
    }
    return false;
  }

  const component = (value as BuilderBlock).component;
  if (
    component?.name === PERSONALIZATION_CONTAINER_COMPONENT_NAME &&
    (!onlyWithVariants || component.options?.variants?.length > 0)
  ) {
    return true;
  }

  for (const key in value) {
    const item = (value as Record<string, unknown>)[key];
    if (
      item &&
      typeof item === 'object' &&
      containsPersonalizationContainer(item, onlyWithVariants)
    ) {
      return true;
    }
  }
  return false;
};

export const hasPersonalizationContainer = (
  content: BuilderContent | null | undefined
) => !!content && containsPersonalizationContainer(content);

/**
 * A container without variants renders its default blocks, the same on the server and in the browser.
 */
export const hasPersonalizationVariants = (
  content: BuilderContent | null | undefined
) => !!content && containsPersonalizationContainer(content, true);

export const getInitPersonalizationVariantsFnsScriptString = () => {
  return `
  (function() {
    if (!window.${STUDIO_USER_ATTRIBUTES_SCRIPT_FN_NAME}) {
      window.${STUDIO_USER_ATTRIBUTES_SCRIPT_FN_NAME} = ${STUDIO_USER_ATTRIBUTES_SCRIPT};
    }
    if (!window.${FILTER_WITH_CUSTOM_TARGETING_SCRIPT_FN_NAME}) {
      window.${FILTER_WITH_CUSTOM_TARGETING_SCRIPT_FN_NAME} = ${FILTER_WITH_CUSTOM_TARGETING_SCRIPT};
    }
    if (!window.${BUILDER_IO_PERSONALIZATION_SCRIPT_FN_NAME}) {
      window.${BUILDER_IO_PERSONALIZATION_SCRIPT_FN_NAME} = ${PERSONALIZATION_SCRIPT};
    }
    if (!window.${UPDATE_VARIANT_VISIBILITY_SCRIPT_FN_NAME}) {
      window.${UPDATE_VARIANT_VISIBILITY_SCRIPT_FN_NAME} = ${UPDATE_VISIBILITY_STYLES_SCRIPT};
    }
  })();
  `;
};

const isHydrationTarget = TARGET === 'react';

/**
 * The inline scripts force the page locale over user attributes, so a variant
 * targeting another locale can never win and must not ship in the HTML.
 */
export function isVariantForLocale(
  query: Query[] | undefined,
  locale?: string
) {
  if (!locale) return true;
  return filterWithCustomTargeting(
    { locale },
    (query || []).filter((q) => q.property === 'locale')
  );
}

const getTargetingOnly = (
  variants: PersonalizationContainerProps['variants']
) =>
  JSON.stringify(
    (variants || []).map((v) => ({
      query: v.query,
      startDate: v.startDate,
      endDate: v.endDate,
    }))
  );

export const getPersonalizationScript = (
  variants: PersonalizationContainerProps['variants'],
  blockId: string,
  locale?: string
) => {
  return `window.${BUILDER_IO_PERSONALIZATION_SCRIPT_FN_NAME}(${getTargetingOnly(variants)}, "${blockId}", ${isHydrationTarget}${locale ? `, "${locale}"` : ''})`;
};

export const getUpdateVisibilityStylesScript = (
  variants: PersonalizationContainerProps['variants'],
  blockId: string,
  locale?: string
) => {
  return `window.${UPDATE_VARIANT_VISIBILITY_SCRIPT_FN_NAME}(${getTargetingOnly(variants)}, "${blockId}", ${isHydrationTarget}${locale ? `, "${locale}"` : ''})`;
};

export { filterWithCustomTargeting } from './helpers/inlined-fns.js';
