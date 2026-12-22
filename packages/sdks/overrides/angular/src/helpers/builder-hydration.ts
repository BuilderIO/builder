import { inject, InjectionToken, reflectComponentType } from '@angular/core';
import { hasPersonalizationContainer } from '../blocks/personalization-container/helpers';
import type { BuilderContent } from '../types/builder-content';

export interface BuilderHydration {
  /**
   * Wrapper component (or string tag) to its hydration-friendly twin. A twin takes the
   * block's children as a `builderChildren` template instead of projected DOM nodes.
   */
  twins: Map<any, any>;
}

/**
 * Provided by `provideBuilderHydration()`. Server and browser both need it: the
 * server decides the markup, and the browser must render the same shape to hydrate it.
 */
export const BUILDER_HYDRATION = new InjectionToken<BuilderHydration>(
  'BUILDER_HYDRATION'
);

export const injectTwins = () =>
  inject(BUILDER_HYDRATION, { optional: true })?.twins;

/**
 * How `component` gets its block children when hydrating:
 * - `twin`: through the twin's `builderChildren` template.
 * - `leaf`: it has no slot, so it gets no children.
 * - `legacy`: projected DOM nodes, which Angular cannot hydrate. The caller skips hydration.
 * Without the provider it is always `undefined` (default behavior).
 */
export const getChildrenMode = (
  twins: Map<any, any> | undefined,
  component: any
) =>
  twins && component
    ? twins.has(component)
      ? 'twin'
      : reflectComponentType(component)?.ngContentSelectors.length === 0
        ? 'leaf'
        : 'legacy'
    : undefined;

/**
 * Whether Content keeps `ngSkipHydration`. Content is only hydrated when the app opted in and
 * what the server renders is what the browser renders: no personalization
 * containers (resolved in the browser), no custom wrappers, and not inside the
 * Builder editor or preview.
 */
export const shouldSkipBuilderHydration = (input: {
  optIn: boolean;
  content: BuilderContent | null | undefined;
  customWrapper: boolean;
  search: string;
}): boolean => {
  const content = input.content;
  return (
    !input.optIn ||
    input.customWrapper ||
    !content ||
    hasPersonalizationContainer(content) ||
    /builder\.(preview|frameEditing)=/.test(input.search || '')
  );
};

/**
 * Whether the server rendered A/B variants into this `builder-content` host and they are still
 * there to be hydrated. Client-only renders find nothing and keep rendering just the winner.
 */
export const hasServerRenderedVariants = (host: Element): boolean =>
  typeof window !== 'undefined' &&
  !!host.querySelector?.(
    ':scope > inlined-script > script[data-id="builderio-variants-visibility"]'
  );
