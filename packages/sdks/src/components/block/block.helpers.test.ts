import { afterEach, describe, expect, test, vi } from 'vitest';
import { getComponent } from './block.helpers.js';

const lookup = (
  name: string,
  registeredComponents: Parameters<
    typeof getComponent
  >[0]['registeredComponents'] = {}
) =>
  getComponent({
    block: { '@type': '@builder.io/sdk:Element', component: { name } },
    registeredComponents,
    model: 'page',
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getComponent', () => {
  test('silently uses the normal fallback for an unregistered Core:Fragment', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(lookup('Core:Fragment')).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });

  test.each(['CustomerComponent', 'Core:Unknown'])(
    'warns when %s is not registered',
    (name) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      expect(lookup(name)).toBeUndefined();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(`"${name}"`));
    }
  );

  test('preserves an explicit Core:Fragment registration', () => {
    const registration = { name: 'Core:Fragment', component: () => null };

    expect(
      lookup(registration.name, { [registration.name]: registration })
    ).toBe(registration);
  });
});
