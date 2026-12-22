const STYLES = {
  large: {
    display: 'block',
    position: 'relative',
    boxSizing: 'border-box',
    minHeight: '40px',
    minWidth: '100px',
    paddingTop: '10px',
    paddingLeft: '10px',
    marginTop: '20px',
  },
};

const text = (id: string, label: string) => ({
  '@type': '@builder.io/sdk:Element',
  '@version': 2,
  id,
  component: { name: 'Text', options: { text: `<p>${label}</p>` } },
});

const clickable = (name: string, component: Record<string, any>) => ({
  '@type': '@builder.io/sdk:Element',
  '@version': 2,
  id: `builder-click-${name}`,
  actions: { click: `console.log("clicked ${name}")` },
  responsiveStyles: STYLES,
  component,
});

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export const CLICK_BLOCK_NAMES = [
  'symbol',
  'form',
  'input',
  'select',
  'textarea',
  'submit',
  'img',
  'fragment',
  'personalization',
];

export const CONTENT = {
  query: [
    {
      operator: 'is',
      value: '/angular-click-blocks',
      property: 'urlPath',
      '@type': '@builder.io/core:Query',
    },
  ],
  folders: [],
  data: {
    title: 'angular-click-blocks',
    themeId: false,
    inputs: [],
    blocks: [
      clickable('symbol', {
        name: 'Symbol',
        options: {
          symbol: {
            content: {
              data: { blocks: [text('builder-click-symbol-child', 'Symbol')] },
            },
          },
        },
      }),
      clickable('form', {
        name: 'Form:Form',
        options: { sendSubmissionsTo: 'email', sendWithJs: true },
      }),
      clickable('input', {
        name: 'Form:Input',
        options: { name: 'a', placeholder: 'input' },
      }),
      clickable('select', {
        name: 'Form:Select',
        options: { name: 'b', options: [{ name: 'one', value: '1' }] },
      }),
      clickable('textarea', {
        name: 'Form:TextArea',
        options: { name: 'c', placeholder: 'textarea' },
      }),
      clickable('submit', { name: 'Form:SubmitButton', options: { text: 'Submit' } }),
      clickable('img', {
        name: 'Raw:Img',
        options: { image: PIXEL, backgroundSize: 'cover' },
      }),
      {
        ...clickable('fragment', { name: 'Fragment', options: {} }),
        children: [text('builder-click-fragment-child', 'Fragment')],
      },
      clickable('personalization', {
        name: 'PersonalizationContainer',
        options: {
          variants: [],
          blocks: [text('builder-click-personalization-child', 'Personalization')],
        },
      }),
    ],
  },
};
