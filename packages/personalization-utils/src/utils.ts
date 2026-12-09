export const getUserAttributes = (attributes: Record<string, string>, cookiePrefix?: string) => {
  let prefix = cookiePrefix || 'builder.userAttributes';
  if (prefix.endsWith('.')) {
    prefix = prefix.slice(0, -1);
  }
  let base = {};
  if (typeof attributes[prefix] === 'string') {
    try {
      base = JSON.parse(attributes[prefix]);
    } catch (e) {
      base = {};
    }
  } else if (typeof attributes[prefix] === 'object') {
    base = attributes[prefix];
  }

  return Object.keys(attributes)
    .filter(key => key.startsWith(prefix))
    .reduce((acc, key) => {
      const value = attributes[key];
      const sanitizedKey = key.split(`${prefix}.`)[1];
      return {
        ...(typeof value !== 'undefined' &&
          typeof sanitizedKey !== 'undefined' && { [sanitizedKey]: value }),
        ...acc,
      };
    }, base);
};

type UserAttributes = {
  date?: string | Date;
  urlPath?: string;
  [key: string]: any;
};

// Query type
type QueryOperator =
  | 'is'
  | 'isNot'
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'greaterThan'
  | 'lessThan'
  | 'greaterThanOrEqualTo'
  | 'lessThanOrEqualTo';

type QueryValue = string | number | boolean | Array<string | number | boolean>;

export type Query = {
  property: string;
  operator: QueryOperator;
  value: QueryValue;
};
import { CheerioAPI, Cheerio, load } from 'cheerio';

type OptionalXOR<T, K extends keyof T> =
  | ({ [P in K]-?: T[P] } & { [P in Exclude<keyof T, K>]?: T[P] })
  | ({ [P in K]?: T[P] } & { [P in Exclude<keyof T, K>]-?: T[P] });

type TrimHtmlOptions = OptionalXOR<
  {
    userAttributes: UserAttributes;
    abTests: Record<string, string>;
  },
  'userAttributes' | 'abTests'
>;

export function trimHtml(html: string, options: TrimHtmlOptions): { html: string } {
  let $ = load(html);
  // Document parsing moves leading SDK scripts into <head>, outside the returned body.
  const isGen2Fragment =
    !/^\s*(?:<!--[\s\S]*?-->\s*)*(?:<!doctype\b|<(?:html|head|body)\b)/i.test(html) &&
    $('head > script[data-id="builderio-init-personalization-variants-fns"]').length > 0;
  if (isGen2Fragment) {
    $ = load(html, null, false);
  }
  if (options.abTests) {
    Object.entries(options.abTests).forEach(([contentId, winningVariantId]) => {
      const $content = $(`.builder-component-${contentId}`);
      if ($content.length) {
        processAbTest($, $content, winningVariantId);
      }
    });
    $ = load($.html(), null, !isGen2Fragment);
  }

  if (options.userAttributes) {
    $('.builder-personalization-container').each((_, element) => {
      processContainer($, $(element), options.userAttributes!);
    });
  }

  return {
    html: isGen2Fragment ? $.html() : $('body').html() || '',
  };
}

function processAbTest($: CheerioAPI, $content: Cheerio<any>, winningVariantId: string) {
  const $templates = $content.find('template[data-template-variant-id]');
  const $script = $content.find('script[id^="variants-script-"]');

  if ($templates.length > 0 && $script.length > 0) {
    const $winningTemplate = $content.find(
      `template[data-template-variant-id="${winningVariantId}"]`
    );

    if ($winningTemplate.length) {
      $content.html($winningTemplate.html() || '');
    } else {
      // If winning template not found, keep default content
      $content.find('template, script').remove();
    }
  }
}

function trimReactVariants($: CheerioAPI, $container: Cheerio<any>, userAttributes: UserAttributes) {
  const blockId = $container.attr('builder-id');
  if (!blockId) return;

  const prefix = `${blockId}-`;
  const $variants = $container.children('div[data-variant-id]').filter((_, element) => {
    const id = $(element).attr('data-variant-id')!;
    return id.startsWith(prefix) && /^(?:\d+|default)$/.test(id.slice(prefix.length));
  });
  const variantById = (id: string) =>
    $variants.filter((_, element) => $(element).attr('data-variant-id') === id);
  const variantScript = ($variant: Cheerio<any>, id: string) =>
    $variant.children('script[data-id]').filter((_, element) =>
      $(element).attr('data-id') === `variants-script-${id}`
    );
  const defaultId = `${prefix}default`;
  const script = variantScript(variantById(defaultId), defaultId).html();
  const match = script?.match(
    /^window\.builderIoPersonalization\((\[[\s\S]*\]),\s*"([^"]+)",\s*true(?:,\s*"([^"]*)")?\);?\s*$/
  );
  if (!match || match[2] !== blockId) return;

  let index: number;
  try {
    index = findWinningVariant(
      JSON.parse(match[1]),
      match[3] ? { ...userAttributes, locale: match[3] } : userAttributes
    );
  } catch {
    return;
  }
  const winnerId = `${prefix}${index === -1 ? 'default' : index}`;
  const $winner = variantById(winnerId);
  if ($winner.length !== 1 || variantScript($winner, winnerId).html() !== script) return;

  const wrapperClass = $winner
    .attr('class')
    ?.match(/(?:^|\s)(props-blocks-wrapper-[\w-]+)(?:\s|$)/)?.[1];
  const winnerCss = $winner.prev('style:not([data-id])').html();
  $variants.not($winner).each((_, element) => {
    const $variant = $(element);
    const $style = $variant.prev('style:not([data-id])');
    if (
      wrapperClass &&
      $variant.hasClass(wrapperClass) &&
      winnerCss?.trimStart().startsWith(`.${wrapperClass} {`) &&
      $style.html() === winnerCss
    ) {
      $style.remove();
    }
    $variant.remove();
  });
  // Keep the winner's script so React can recover if the browser chooses a different variant.
  $winner.removeAttr('hidden').removeAttr('aria-hidden');
  $container
    .children('style[data-id], script[data-id]')
    .filter((_, element) => {
      const id = $(element).attr('data-id');
      return id === `variants-styles-${blockId}` || id === `variants-visibility-script-${blockId}`;
    })
    .remove();
}

function processContainer($: CheerioAPI, $container: Cheerio<any>, userAttributes: UserAttributes) {
  trimReactVariants($, $container, userAttributes);
  const $variants = $container.find('template[data-variant-id]');
  const $script = $container.find('script[id^="variants-script-"]');

  if ($variants.length > 0 && $script.length > 0) {
    const scriptContent = $script.html() || '';
    const variantsMatch = scriptContent.match(/var variants = (\[.*?\]);/s);

    if (variantsMatch) {
      let winningVariantIndex = -1;
      // Mirror the inline script: the page locale wins, and variants for other locales are rendered empty.
      const localeMatch = scriptContent.match(/attributes\.locale = "([^"]*)";/);
      try {
        const variantsData = JSON.parse(variantsMatch[1]);
        winningVariantIndex = findWinningVariant(
          variantsData,
          localeMatch ? { ...userAttributes, locale: localeMatch[1] } : userAttributes
        );
      } catch (e) {
        console.error('Error parsing variants script');
      }

      if (winningVariantIndex !== -1) {
        const $winningVariant = $($variants[winningVariantIndex]);
        $container.html($winningVariant.html() || '');
      } else {
        // Keep the default content
        $container.find('template, script').remove();
      }
    }
  }

  // Process nested personalization containers
  $container.find('.builder-personalization-container').each((_, nestedContainer) => {
    processContainer($, $(nestedContainer), userAttributes);
  });
}

function findWinningVariant(variants: any[], userAttributes: UserAttributes): number {
  return variants.findIndex(variant =>
    filterWithCustomTargeting(userAttributes, variant.query, variant.startDate, variant.endDate)
  );
}

function filterWithCustomTargeting(
  userAttributes: UserAttributes,
  query: Query[],
  startDate?: string,
  endDate?: string
) {
  const item = {
    query,
    startDate,
    endDate,
  };

  const now = (userAttributes.date && new Date(userAttributes.date)) || new Date();

  if (item.startDate && new Date(item.startDate) > now) {
    return false;
  } else if (item.endDate && new Date(item.endDate) < now) {
    return false;
  }

  if (!item.query || !item.query.length) {
    return true;
  }

  return item.query.every((filter: Query) => {
    return objectMatchesQuery(userAttributes, filter);
  });
}

function isString(val: unknown): val is string {
  return typeof val === 'string';
}

function isNumber(val: unknown): val is number {
  return typeof val === 'number';
}

function objectMatchesQuery(userattr: UserAttributes, query: Query): boolean {
  const result = (() => {
    const property = query.property;
    const operator = query.operator;
    let testValue = query.value;

    if (
      query &&
      query.property === 'urlPath' &&
      query.value &&
      typeof query.value === 'string' &&
      query.value !== '/' &&
      query.value.endsWith('/')
    ) {
      testValue = query.value.slice(0, -1);
    }

    // Check is query property is present in userAttributes. Proceed only if it is present.
    if (!(property && operator)) {
      return true;
    }

    if (Array.isArray(testValue)) {
      if (operator === 'isNot') {
        return testValue.every(val =>
          objectMatchesQuery(userattr, { property, operator, value: val })
        );
      }
      return !!testValue.find(val =>
        objectMatchesQuery(userattr, { property, operator, value: val })
      );
    }
    const value = userattr[property];

    if (Array.isArray(value)) {
      return value.includes(testValue);
    }

    switch (operator) {
      case 'is':
        return value === testValue;
      case 'isNot':
        return value !== testValue;
      case 'contains':
        return (isString(value) || Array.isArray(value)) && value.includes(String(testValue));
      case 'startsWith':
        return isString(value) && value.startsWith(String(testValue));
      case 'endsWith':
        return isString(value) && value.endsWith(String(testValue));
      case 'greaterThan':
        return isNumber(value) && isNumber(testValue) && value > testValue;
      case 'lessThan':
        return isNumber(value) && isNumber(testValue) && value < testValue;
      case 'greaterThanOrEqualTo':
        return isNumber(value) && isNumber(testValue) && value >= testValue;
      case 'lessThanOrEqualTo':
        return isNumber(value) && isNumber(testValue) && value <= testValue;
    }
    return false;
  })();

  return result;
}
