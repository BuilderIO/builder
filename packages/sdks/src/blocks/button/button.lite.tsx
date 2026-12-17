import { useMetadata, useStore, useTarget } from '@builder.io/mitosis';
import DynamicRenderer from '../../components/dynamic-renderer/dynamic-renderer.lite.jsx';
import { getClassPropName } from '../../functions/get-class-prop-name.js';
import { filterAttrs, splitOnClick } from '../helpers.js';
import type { ButtonProps } from './button.types.js';

useMetadata({
  rsc: {
    componentType: 'client',
  },
  angular: {
    selector: 'builder-button',
  },
});

export default function Button(props: ButtonProps) {
  const state = useStore({
    attrs() {
      return {
        ...useTarget({
          vue: filterAttrs(props.attributes, 'v-on:', false),
          svelte: filterAttrs(props.attributes, 'on:', false),
          angular:
            props.link && props.builderLinkComponent
              ? props.attributes
              : splitOnClick(props.attributes).rest,
          default: props.attributes,
        }),
        [getClassPropName()]: `${props.link ? '' : 'builder-button'} ${
          props.attributes[getClassPropName()] || ''
        }`,
        ...(props.link
          ? {
              href: props.link,
              target: props.openLinkInNewTab ? '_blank' : undefined,
              role: 'link',
            }
          : { role: 'button' }),
      };
    },
  });
  return (
    <DynamicRenderer
      TagName={useTarget({
        reactNative: props.link
          ? // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore
            props.builderLinkComponent || BaseText
          : // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore
            BaseText,
        default: props.link ? props.builderLinkComponent || 'a' : 'button',
      })}
      attributes={state.attrs()}
      actionAttributes={useTarget({
        vue: filterAttrs(props.attributes, 'v-on:', true),
        svelte: filterAttrs(props.attributes, 'on:', true),
        angular:
          props.link && props.builderLinkComponent
            ? {}
            : splitOnClick(props.attributes).actions,
        default: {},
      })}
    >
      {props.text}
    </DynamicRenderer>
  );
}
