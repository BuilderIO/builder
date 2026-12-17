const textOptions = (text: string) => ({
  name: 'Text',
  options: {
    text: `<span style="display: block;" class="builder-paragraph">${text}</span>`,
  },
});

const block = (id: string, tagName: string, text: string, extra = {}) => ({
  '@type': '@builder.io/sdk:Element',
  '@version': 2,
  tagName,
  id,
  component: textOptions(text),
  responsiveStyles: {
    large: {
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      flexShrink: '0',
      boxSizing: 'border-box',
      marginTop: '20px',
      lineHeight: 'normal',
      height: 'auto',
    },
  },
  ...extra,
});

export const CONTENT = {
  data: {
    title: 'block-empty-href',
    themeId: false,
    blocks: [
      // An anchor with no link: must not render an href attribute.
      block('builder-empty-href-anchor', 'a', 'no link'),
      // An anchor with a real link: must keep its href.
      block('builder-real-href-anchor', 'a', 'real link', {
        properties: { href: '/static-url' },
        linkUrl: '/static-url',
      }),
      // A plain div: must not render an href attribute.
      block('builder-plain-div', 'div', 'plain div'),
    ],
    url: '/block-empty-href',
    state: { deviceSize: 'large', location: { path: '', query: {} } },
  },
  modelId: '240a12053d674735ac2a384dcdc561b5',
  query: [
    {
      '@type': '@builder.io/core:Query',
      property: 'urlPath',
      value: '/block-empty-href',
      operator: 'is',
    },
  ],
  published: 'published',
  firstPublished: 1682442349809,
  testRatio: 1,
  lastUpdated: 1682538658564,
  name: 'block-empty-href',
};
