const CLICKABLE_BLOCK_STYLES = {
  large: {
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    flexShrink: '0',
    boxSizing: 'border-box',
    marginTop: '20px',
  },
};

// Click action on a block with the given wrapper tag (no tagName = default div wrapper).
const clickableBlock = (
  tagName: string | undefined,
  stateKey: string,
  label: string,
  id: string
) => ({
  '@type': '@builder.io/sdk:Element',
  '@version': 2,
  ...(tagName ? { tagName } : {}),
  id,
  actions: { click: `state.${stateKey} = true` },
  component: {
    name: 'Text',
    options: {
      text: `<span style="display: block;" class="builder-paragraph">${label} block</span>`,
    },
  },
  responsiveStyles: CLICKABLE_BLOCK_STYLES,
});

const readoutBlock = (stateKey: string, label: string, id: string) => ({
  '@type': '@builder.io/sdk:Element',
  '@version': 2,
  id,
  bindings: {
    'component.options.text': `var _virtual_index=state.${stateKey}?"${label}: clicked":"${label}: not clicked";return _virtual_index`,
  },
  component: {
    name: 'Text',
    options: {
      text: `<span style="display: block;" class="builder-paragraph">${label}: not clicked</span>`,
    },
  },
  responsiveStyles: CLICKABLE_BLOCK_STYLES,
});

export const CONTENT = {
  query: [
    {
      operator: 'is',
      value: '/block-actions-dynamic-tag',
      property: 'urlPath',
      '@type': '@builder.io/core:Query',
    },
  ],
  folders: [],
  data: {
    title: 'block-actions-dynamic-tag',
    themeId: false,
    inputs: [],
    blocks: [
      // a link block: preventDefault keeps the click from navigating away from the test page
      {
        ...clickableBlock('a', 'linkClicked', 'link', 'builder-dynamic-tag-a'),
        href: '#',
        actions: { click: 'state.linkClicked = true; event.preventDefault()' },
      },
      readoutBlock('linkClicked', 'link', 'builder-dynamic-tag-a-readout'),
      clickableBlock('span', 'spanClicked', 'span', 'builder-dynamic-tag-span'),
      readoutBlock('spanClicked', 'span', 'builder-dynamic-tag-span-readout'),
      clickableBlock('button', 'buttonClicked', 'button', 'builder-dynamic-tag-button'),
      readoutBlock('buttonClicked', 'button', 'builder-dynamic-tag-button-readout'),
      // control: no tagName, the default div wrapper
      clickableBlock(undefined, 'defaultClicked', 'default', 'builder-dynamic-tag-default'),
      readoutBlock('defaultClicked', 'default', 'builder-dynamic-tag-default-readout'),
      clickableBlock('div', 'divClicked', 'div', 'builder-dynamic-tag-div'),
      readoutBlock('divClicked', 'div', 'builder-dynamic-tag-div-readout'),
      // a tag the generated Dynamic<Tag> list does not know about
      clickableBlock('main', 'mainClicked', 'main', 'builder-dynamic-tag-main'),
      readoutBlock('mainClicked', 'main', 'builder-dynamic-tag-main-readout'),
    ],
    url: '/block-actions-dynamic-tag',
    state: {
      deviceSize: 'large',
      location: { path: '', query: {} },
      linkClicked: false,
      spanClicked: false,
      buttonClicked: false,
      defaultClicked: false,
      divClicked: false,
      mainClicked: false,
    },
  },
  id: 'block-actions-dynamic-tag',
  variations: {},
  name: 'block-actions-dynamic-tag',
  meta: { kind: 'page', hasLinks: false, needsHydration: true },
  createdDate: 1675455127622,
  published: 'draft',
  testRatio: 1,
  modelId: '240a12053d674735ac2a384dcdc561b5',
  lastUpdated: 1675461872192,
  createdBy: 'OcOewqA7uqVVlVfqY453F8vgcc33',
  rev: 'block-actions-dynamic-tag',
};
