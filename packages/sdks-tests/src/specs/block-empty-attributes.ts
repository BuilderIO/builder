const textBlock = (id: string, text: string) => ({
  '@type': '@builder.io/sdk:Element',
  '@version': 2,
  id,
  component: {
    name: 'Text',
    options: {
      text: `<p>${text}</p>`,
    },
  },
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
});

export const CONTENT = {
  data: {
    title: 'block-empty-attributes',
    themeId: false,
    blocks: [
      // A symbol, a columns block and a Raw:Img have no link, so no attribute should be rendered as href="".
      {
        '@type': '@builder.io/sdk:Element',
        '@version': 2,
        id: 'builder-empty-attributes-symbol',
        component: {
          name: 'Symbol',
          options: {
            dataOnly: false,
            inheritState: false,
            renderToLiquid: false,
            symbol: {
              model: 'symbol',
              entry: 'empty-attributes-symbol-entry',
              data: {},
              content: {
                data: {
                  blocks: [textBlock('builder-empty-attributes-symbol-text', 'inside symbol')],
                },
              },
            },
          },
        },
      },
      {
        '@type': '@builder.io/sdk:Element',
        '@version': 2,
        id: 'builder-empty-attributes-columns',
        component: {
          name: 'Columns',
          options: {
            columns: [
              {
                blocks: [textBlock('builder-empty-attributes-column-1', 'inside column one')],
                width: 50,
              },
              {
                blocks: [textBlock('builder-empty-attributes-column-2', 'inside column two')],
                width: 50,
              },
            ],
          },
        },
      },
      {
        '@type': '@builder.io/sdk:Element',
        '@version': 2,
        id: 'builder-empty-attributes-raw-img',
        component: {
          name: 'Raw:Img',
          options: {
            image:
              'https://cdn.builder.io/api/v1/image/assets%2Ff1a790f8c3204b3b8c5c1795aeac4660%2F7054b4049c3745a4a18a537eff0fe74b?width=200',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            aspectRatio: 1,
          },
        },
      },
    ],
    url: '/block-empty-attributes',
    state: { deviceSize: 'large', location: { path: '', query: {} } },
  },
  modelId: '240a12053d674735ac2a384dcdc561b5',
  query: [
    {
      '@type': '@builder.io/core:Query',
      property: 'urlPath',
      value: '/block-empty-attributes',
      operator: 'is',
    },
  ],
  published: 'published',
  firstPublished: 1682442349809,
  testRatio: 1,
  lastUpdated: 1682538658564,
  name: 'block-empty-attributes',
};
