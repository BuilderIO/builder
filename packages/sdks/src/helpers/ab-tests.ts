import { TARGET } from '../constants/target.js';
import { isBrowser } from '../functions/is-browser.js';
import { checkIsDefined } from '../helpers/nullable.js';
import type {
  BuilderContent,
  BuilderContentVariation,
} from '../types/builder-content.js';
import type { CanTrack } from '../types/can-track.js';
import type { Nullable, Overwrite } from '../types/typescript.js';
import { getCookie, getCookieSync, setCookie } from './cookie.js';
import { logger } from './logger.js';

const BUILDER_STORE_PREFIX = 'builder.tests';

const getContentTestKey = (id: string) => `${BUILDER_STORE_PREFIX}.${id}`;

const getContentVariationCookie = ({ contentId }: { contentId: string }) =>
  getCookie({ name: getContentTestKey(contentId), canTrack: true });

const getContentVariationCookieSync = ({ contentId }: { contentId: string }) =>
  getCookieSync({ name: getContentTestKey(contentId), canTrack: true });

const setContentVariationCookie = ({
  contentId,
  value,
}: {
  contentId: string;
  value: string;
}) => {
  const expires = new Date();
  expires.setDate(expires.getDate() + 30);
  return setCookie({
    name: getContentTestKey(contentId),
    value,
    expires,
    canTrack: true,
  });
};

// Matches Gen1's `setTestsFromUrl`: a `builder.tests.<id>` URL param overrides the stored variation.
const getVariationIdFromUrl = (
  item: BuilderContentWithVariations
): string | undefined => {
  if (!isBrowser()) return undefined;
  const variationId = new URLSearchParams(window.location.search).get(
    getContentTestKey(item.id)
  );
  if (!variationId) return undefined;
  if (
    variationId !== item.id &&
    !Object.prototype.hasOwnProperty.call(item.variations, variationId)
  ) {
    return undefined;
  }
  setContentVariationCookie({ contentId: item.id, value: variationId }).catch(
    (err) => {
      logger.error('could not store A/B test variation: ', err);
    }
  );
  return variationId;
};

type BuilderContentWithVariations = Overwrite<
  BuilderContent,
  Required<Pick<BuilderContent, 'variations' | 'id'>>
>;

const checkIsBuilderContentWithVariations = (
  item: BuilderContent
): item is BuilderContentWithVariations =>
  checkIsDefined(item.id) &&
  checkIsDefined(item.variations) &&
  Object.keys(item.variations).length > 0;

/**
 * Randomly assign a variation to a user
 */
const getRandomVariationId = ({
  id,
  variations,
}: BuilderContentWithVariations) => {
  let n = 0;
  const random = Math.random();

  // loop over variations test ratios, incrementing a counter,
  // until we find the variation that this user should be assigned to
  for (const id in variations) {
    const testRatio = variations[id]?.testRatio;
    n += testRatio!;

    if (random < n) {
      return id;
    }
  }

  // the variations array does not include the default variation.
  // if we arrive here, then it means that the random number fits in the default variation bucket.
  return id;
};

const getAndSetVariantId = (args: BuilderContentWithVariations) => {
  // if variation not found in storage, assign a random variation to this user
  const randomVariationId = getRandomVariationId(args);

  // store variation in cookies/storage
  setContentVariationCookie({
    contentId: args.id,
    value: randomVariationId,
  }).catch((err) => {
    logger.error('could not store A/B test variation: ', err);
  });

  return randomVariationId;
};

// Draft/preview API responses send variation blocks as a JSON `blocksString` (Gen1 parses it the same way).
export const getVariationData = (
  data: BuilderContentVariation['data']
): BuilderContentVariation['data'] => {
  if (typeof data?.blocksString !== 'string') return data;
  const { blocksString, ...rest } = data;
  return { ...rest, blocks: data.blocks || JSON.parse(blocksString) };
};

type TestFields = {
  data?: BuilderContentVariation['data'];
  testVariationId?: string;
  testVariationName: string;
};

const getTestFields = ({
  item,
  testGroupId,
}: {
  item: BuilderContentWithVariations;
  testGroupId: string;
}): TestFields => {
  const variationValue = item.variations[testGroupId];
  if (
    testGroupId === item.id ||
    // handle edge-case where `testGroupId` points to non-existing variation
    !variationValue
  ) {
    return {
      testVariationId: item.id,
      testVariationName: 'Default',
    };
  } else {
    return {
      data: getVariationData(variationValue.data),
      testVariationId: variationValue.id,
      testVariationName:
        variationValue.name || (variationValue.id === item.id ? 'Default' : ''),
    };
  }
};

export const handleABTestingSync = ({
  item,
  canTrack,
}: { item: Nullable<BuilderContent> } & CanTrack): Nullable<BuilderContent> => {
  /**
   * We cannot SSR in React-Native.
   */
  if (TARGET === 'reactNative') return item;

  if (!canTrack) {
    return item;
  }

  if (!item) {
    return undefined;
  }

  if (!checkIsBuilderContentWithVariations(item)) {
    return item;
  }

  const testGroupId =
    getVariationIdFromUrl(item) ||
    getContentVariationCookieSync({
      contentId: item.id,
    }) ||
    getAndSetVariantId({
      variations: item.variations,
      id: item.id,
    });

  const variationValue = getTestFields({ item, testGroupId });
  return {
    ...item,
    ...variationValue,
  };
};

export const handleABTesting = async ({
  item,
  canTrack,
}: { item: BuilderContent } & CanTrack): Promise<BuilderContent> => {
  if (!canTrack) {
    return item;
  }

  if (!checkIsBuilderContentWithVariations(item)) {
    return item;
  }

  const testGroupId =
    getVariationIdFromUrl(item) ||
    (await getContentVariationCookie({
      contentId: item.id,
    })) ||
    getAndSetVariantId({
      variations: item.variations,
      id: item.id,
    });

  const variationValue = getTestFields({ item, testGroupId });
  return {
    ...item,
    ...variationValue,
  };
};
