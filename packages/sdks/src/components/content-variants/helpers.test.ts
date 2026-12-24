import { describe, expect, it } from 'vitest';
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
});
