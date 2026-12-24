/**
 * WARNING: This file contains functions that get stringified and inlined into the HTML at build-time.
 * They cannot import anything.
 */

type VariantData = {
  id: string;
  testRatio?: number;
};

/**
 * For more information on how this works,
 * see our [SSR A/B Test Docs](https://github.com/BuilderIO/builder/tree/main/packages/sdks/src/SSR_AB_TEST.md)
 */
function updateCookiesAndStyles(
  contentId: string,
  variants: VariantData[],
  isHydrationTarget: boolean,
  isAngularSDK: boolean
) {
  function getAndSetVariantId(): string {
    function setCookie(name: string, value: string, days?: number) {
      let expires = '';
      if (days) {
        const date = new Date();
        date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
        expires = '; expires=' + date.toUTCString();
      }
      document.cookie =
        name +
        '=' +
        (value || '') +
        expires +
        '; path=/' +
        '; Secure; SameSite=None';
    }
    function getCookie(name: string) {
      const nameEQ = name + '=';
      const ca = document.cookie.split(';');
      for (let i = 0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) === ' ') c = c.substring(1, c.length);
        if (c.indexOf(nameEQ) === 0)
          return c.substring(nameEQ.length, c.length);
      }
      return null;
    }
    const cookieName = `builder.tests.${contentId}`;
    const availableIDs = variants.map((vr) => vr.id).concat(contentId);
    /**
     * a `builder.tests.<id>` URL param overrides the cookie (matches Gen1)
     */
    const variantInUrl = new URLSearchParams(location.search).get(cookieName);
    if (variantInUrl && availableIDs.includes(variantInUrl)) {
      setCookie(cookieName, variantInUrl, 30);
      return variantInUrl;
    }
    const variantInCookie = getCookie(cookieName);
    /**
     * cookie already exists
     */
    if (variantInCookie && availableIDs.includes(variantInCookie)) {
      return variantInCookie;
    }

    /**
     * no cookie exists, find variant
     */
    let n = 0;
    const random = Math.random();
    for (let i = 0; i < variants.length; i++) {
      const variant = variants[i];
      const testRatio = variant.testRatio;
      n += testRatio!;
      if (random < n) {
        setCookie(cookieName, variant.id, 30);
        return variant.id;
      }
    }

    /**
     * no variant found, assign default content
     */
    setCookie(cookieName, contentId, 30);

    return contentId;
  }

  const winningVariantId = getAndSetVariantId();

  let styleEl = document.currentScript
    ?.previousElementSibling as HTMLStyleElement;

  if (isAngularSDK) {
    /**
     * Angular SDK uses a different DOM structure, so we need to find the style element differently
     * styles are inside - <inlined-styles> <style> ... </style></inlined-styles>
     */
    styleEl =
      document.currentScript?.parentElement?.previousElementSibling?.querySelector(
        'style'
      ) as HTMLStyleElement;
  }

  /**
   * For React to work, we need hydration to match SSR, so we completely remove this node and the styles tag.
   */
  if (isHydrationTarget) {
    styleEl.remove();
    const thisScriptEl = document.currentScript;
    thisScriptEl?.remove();
  } else {
    /* update styles to hide all variants except the winning variant */
    const newStyleStr = variants
      .concat({ id: contentId })
      .filter((variant) => variant.id !== winningVariantId)
      .map((value) => {
        return `.variant-${value.id} {  display: none; }
        `;
      })
      .join('');

    styleEl.innerHTML = newStyleStr;
  }
}

/**
 * For more information on how this works,
 * see our [SSR A/B Test Docs](https://github.com/BuilderIO/builder/tree/main/packages/sdks/docs/SSR_AB_TEST.md)
 */
function updateVariantVisibility(
  variantContentId: string,
  defaultContentId: string,
  isHydrationTarget: boolean
) {
  if (!navigator.cookieEnabled) {
    return;
  }

  function getCookie(name: string) {
    const nameEQ = name + '=';
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
    }
    return null;
  }
  const cookieName = `builder.tests.${defaultContentId}`;
  const winningVariant = getCookie(cookieName);

  /**
   * The script is rendered inside the variant wrapper, but not always as its direct child
   * (Angular wraps it in an `<inlined-script>` host), so look the wrapper up by its variant class.
   * `contentWrapperProps.className` can replace that class, so fall back to the direct parent.
   */
  const parentDiv =
    document.currentScript?.closest(`.variant-${variantContentId}`) ||
    document.currentScript?.parentElement;

  const isDefaultContent = variantContentId === defaultContentId;
  const isWinningVariant = winningVariant === variantContentId;

  /**
   * For all frameworks, we need to:
   *  - make the winning (non-default) variant visible.
   *  - hide the non-winning variants.
   *
   * Technically, the second step is redundant in hydration frameworks,
   * as we delete the entire content at the end of this script.
   * However, this vastly simplifies the logic.
   */
  if (isWinningVariant && !isDefaultContent) {
    parentDiv?.removeAttribute('hidden');
    parentDiv?.removeAttribute('aria-hidden');
  } else if (!isWinningVariant && isDefaultContent) {
    parentDiv?.setAttribute('hidden', 'true');
    parentDiv?.setAttribute('aria-hidden', 'true');
  }

  if (isHydrationTarget) {
    /**
     * For Hydration frameworks, we need to remove the node if it's not the winning variant.
     */
    if (!isWinningVariant) {
      parentDiv?.remove();
    }

    /**
     * For Hydration frameworks, we need to remove this script tag as it doesn't render in CSR.
     */
    const thisScriptEl = document.currentScript;
    thisScriptEl?.remove();
  }
  return;
}

export const UPDATE_COOKIES_AND_STYLES_SCRIPT = updateCookiesAndStyles
  .toString()
  .replace(/\s+/g, ' ');
export const UPDATE_VARIANT_VISIBILITY_SCRIPT = updateVariantVisibility
  .toString()
  .replace(/\s+/g, ' ');
