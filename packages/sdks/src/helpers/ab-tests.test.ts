import { afterEach, describe, expect, it, vi } from 'vitest';
import { handleABTesting, handleABTestingSync } from './ab-tests.js';

const item = {
  id: 'content1',
  data: { title: 'default' },
  variations: {
    v1: { id: 'v1', testRatio: 0.5, data: { title: 'variation 1' } },
  },
};

const stubBrowser = ({
  cookie,
  search,
}: {
  cookie: string;
  search: string;
}) => {
  const location = {
    search,
    protocol: 'https:',
    hostname: 'example.com',
  };
  const written: string[] = [];
  const document = {
    get cookie() {
      return cookie;
    },
    set cookie(value: string) {
      written.push(value);
    },
  };
  vi.stubGlobal('location', location);
  vi.stubGlobal('document', document);
  vi.stubGlobal('window', { location, document });
  return written;
};

describe('A/B test variation selection', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('prefers the URL variation over a conflicting cookie and stores it', async () => {
    const written = stubBrowser({
      cookie: 'builder.tests.content1=content1',
      search: '?builder.tests.content1=v1',
    });

    const result = await handleABTesting({ item, canTrack: true });

    expect(result.testVariationId).toBe('v1');
    expect(result.data).toEqual({ title: 'variation 1' });
    expect(written[0]).toContain('builder.tests.content1=v1');
  });

  it('prefers the URL variation in the sync version', () => {
    stubBrowser({
      cookie: 'builder.tests.content1=content1',
      search: '?builder.tests.content1=v1',
    });

    const result = handleABTestingSync({ item, canTrack: true });

    expect(result?.testVariationId).toBe('v1');
  });

  it('ignores a URL variation that does not exist and falls back to the cookie', async () => {
    stubBrowser({
      cookie: 'builder.tests.content1=content1',
      search: '?builder.tests.content1=unknown',
    });

    const result = await handleABTesting({ item, canTrack: true });

    expect(result.testVariationId).toBe('content1');
  });

  it('ignores inherited object keys in the URL', async () => {
    const written = stubBrowser({
      cookie: 'builder.tests.content1=content1',
      search: '?builder.tests.content1=constructor',
    });

    const result = await handleABTesting({ item, canTrack: true });

    expect(result.testVariationId).toBe('content1');
    expect(result.data).toEqual({ title: 'default' });
    expect(written).toHaveLength(0);
  });
});

describe('variation data from draft/preview responses', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('parses `blocksString` into `blocks` for the chosen variation', async () => {
    stubBrowser({ cookie: 'builder.tests.content1=v1', search: '' });
    const blocks = [{ '@type': '@builder.io/sdk:Element', id: 'b1' }];

    const result = await handleABTesting({
      item: {
        ...item,
        variations: {
          v1: {
            id: 'v1',
            testRatio: 0.5,
            data: {
              title: 'variation 1',
              blocksString: JSON.stringify(blocks),
            },
          },
        },
      },
      canTrack: true,
    });

    expect(result.data).toEqual({ title: 'variation 1', blocks });
  });
});
