import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  UPDATE_COOKIES_AND_STYLES_SCRIPT,
  UPDATE_VARIANT_VISIBILITY_SCRIPT,
} from './inlined-fns.js';

type FakeEl = {
  classes: string[];
  attrs: Record<string, string>;
  removed: boolean;
  removeAttribute(name: string): void;
  setAttribute(name: string, value: string): void;
  remove(): void;
};

const fakeEl = (classes: string[] = []): FakeEl => ({
  classes,
  attrs: {},
  removed: false,
  removeAttribute(name) {
    delete this.attrs[name];
  },
  setAttribute(name, value) {
    this.attrs[name] = value;
  },
  remove() {
    this.removed = true;
  },
});

/**
 * Runs the stringified script the way the browser does, with the script element
 * nested under `ancestors` (closest first, wrapper last).
 */
const runScript = ({
  cookie,
  args,
  ancestors,
}: {
  cookie: string;
  args: [string, string, boolean];
  ancestors: FakeEl[];
}) => {
  const script = {
    closest: (selector: string) =>
      ancestors.find((el) => el.classes.some((c) => `.${c}` === selector)) ??
      null,
    parentElement: ancestors[0],
  };
  vi.stubGlobal('navigator', { cookieEnabled: true });
  vi.stubGlobal('document', { cookie, currentScript: script });
  const fn = new Function(`return ${UPDATE_VARIANT_VISIBILITY_SCRIPT}`)();
  fn(...args);
};

describe('UPDATE_VARIANT_VISIBILITY_SCRIPT', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Angular wraps the script in an <inlined-script> host inside the variant wrapper.
  const angularAncestors = (wrapper: FakeEl) => [fakeEl(), wrapper];

  it('shows the winning non-default variant when it is nested inside its wrapper', () => {
    const wrapper = fakeEl(['variant-v1']);
    wrapper.attrs.hidden = 'true';
    wrapper.attrs['aria-hidden'] = 'true';

    runScript({
      cookie: 'builder.tests.content1=v1',
      args: ['v1', 'content1', false],
      ancestors: angularAncestors(wrapper),
    });

    expect(wrapper.attrs).toEqual({});
  });

  it('hides the default content when another variant wins', () => {
    const wrapper = fakeEl(['variant-content1']);

    runScript({
      cookie: 'builder.tests.content1=v1',
      args: ['content1', 'content1', false],
      ancestors: angularAncestors(wrapper),
    });

    expect(wrapper.attrs).toEqual({ hidden: 'true', 'aria-hidden': 'true' });
  });

  it('does not touch the wrapper of a variant that did not win', () => {
    const wrapper = fakeEl(['variant-v2']);
    wrapper.attrs.hidden = 'true';

    runScript({
      cookie: 'builder.tests.content1=v1',
      args: ['v2', 'content1', false],
      ancestors: angularAncestors(wrapper),
    });

    expect(wrapper.attrs).toEqual({ hidden: 'true' });
  });

  it('falls back to the direct parent when contentWrapperProps replaces the variant class', () => {
    const wrapper = fakeEl(['custom-content']);
    wrapper.attrs.hidden = 'true';

    runScript({
      cookie: 'builder.tests.content1=v1',
      args: ['v1', 'content1', false],
      ancestors: [wrapper],
    });

    expect(wrapper.attrs).toEqual({});
  });
});

describe('UPDATE_COOKIES_AND_STYLES_SCRIPT', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const runCookiesScript = ({
    cookie,
    search,
  }: {
    cookie: string;
    search: string;
  }) => {
    const styleEl = { innerHTML: '' };
    const written: string[] = [];
    vi.stubGlobal('location', { search });
    vi.stubGlobal('document', {
      get cookie() {
        return cookie;
      },
      set cookie(value: string) {
        written.push(value);
      },
      currentScript: { previousElementSibling: styleEl },
    });
    const fn = new Function(`return ${UPDATE_COOKIES_AND_STYLES_SCRIPT}`)();
    fn('content1', [{ id: 'v1', testRatio: 0.5 }], false, false);
    return { styleEl, written };
  };

  it('prefers the URL variation over a conflicting cookie', () => {
    const { styleEl, written } = runCookiesScript({
      cookie: 'builder.tests.content1=content1',
      search: '?builder.tests.content1=v1',
    });

    expect(written[0]).toContain('builder.tests.content1=v1');
    expect(styleEl.innerHTML).toContain('.variant-content1');
    expect(styleEl.innerHTML).not.toContain('.variant-v1');
  });

  it('ignores an unknown URL variation and keeps the cookie variation', () => {
    const { styleEl, written } = runCookiesScript({
      cookie: 'builder.tests.content1=content1',
      search: '?builder.tests.content1=unknown',
    });

    expect(written).toHaveLength(0);
    expect(styleEl.innerHTML).toContain('.variant-v1');
    expect(styleEl.innerHTML).not.toContain('.variant-content1');
  });
});
