import { describe, expect, it } from 'vitest';
import { hasPersonalizationContainer } from '../../blocks/personalization-container/helpers.js';
import { getVariants } from './helpers.js';

describe('getVariants', () => {
  it('parses `blocksString` into `blocks` for each variation', () => {
    const blocks = [{ '@type': '@builder.io/sdk:Element', id: 'b1' }];

    const [variant] = getVariants({
      id: 'content1',
      variations: {
        v1: {
          id: 'v1',
          testRatio: 0.5,
          data: { title: 'variation 1', blocksString: JSON.stringify(blocks) },
        },
      },
    });

    expect(variant.data).toEqual({ title: 'variation 1', blocks });
    expect(variant.testVariationId).toBe('v1');
    expect(variant.id).toBe('content1');
  });

  it('exposes a PersonalizationContainer that only exists in a draft variation', () => {
    const content = {
      id: 'content1',
      data: { blocks: [] },
      variations: {
        v1: {
          id: 'v1',
          testRatio: 0.5,
          data: {
            blocksString: JSON.stringify([
              {
                '@type': '@builder.io/sdk:Element',
                id: 'b1',
                component: { name: 'PersonalizationContainer', options: {} },
              },
            ]),
          },
        },
      },
    };

    expect(hasPersonalizationContainer(content)).toBe(false);
    expect(
      getVariants(content).some((v) => hasPersonalizationContainer(v))
    ).toBe(true);
  });
});
