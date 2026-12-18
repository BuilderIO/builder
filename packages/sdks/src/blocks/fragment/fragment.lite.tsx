import { useMetadata, useTarget } from '@builder.io/mitosis';
import { splitOnClick } from '../helpers.js';
import type { FragmentProps } from './fragment.types.js';

useMetadata({
  rsc: {
    componentType: 'client',
  },
});

export default function FragmentComponent(props: FragmentProps) {
  // TODO: flag for if target supports fragments / doesn't need root/host elements
  // and use a normal fragment, otherwise use span
  return (
    <span
      {...useTarget({
        angular: splitOnClick(props.attributes).rest,
        default: {},
      })}
    >
      {props.children}
    </span>
  );
}
