import { describe, expect, it } from '@jest/globals';
import { trimHtml } from './utils'; // Update this import to match your file structure

describe('trimHtml', () => {
  const baseHtml = `
    <div class="builder-personalization-container" style="display: block;">
      <template data-variant-id="builder-123-0">
        <div>Variant 1 Content</div>
      </template>
      <template data-variant-id="builder-123-1">
        <div>Variant 2 Content</div>
      </template>
      <script id="variants-script-builder-123">
        (function() {
          var variants = [
            {"query":[{"property":"itemInCart","operator":"is","value":"item1"}]},
            {"query":[{"property":"itemInCart","operator":"is","value":"item2"}]}
          ];
          // ... rest of the script ...
        })();
      </script>
      <div>Default Content</div>
    </div>
  `;

  it('should return winning variant content when a variant matches', () => {
    const userAttributes = { itemInCart: 'item1' };
    const result = trimHtml(baseHtml, { userAttributes }).html;
    expect(result).toContain(
      '<div class="builder-personalization-container" style="display: block;">'
    );
    expect(result).toContain('<div>Variant 1 Content</div>');
    expect(result).not.toContain('<template');
    expect(result).not.toContain('<script');
    expect(result).not.toContain('Default Content');
  });

  it('should return default content when no variant matches', () => {
    const userAttributes = { itemInCart: 'item3' };
    const result = trimHtml(baseHtml, { userAttributes }).html;
    expect(result).toContain(
      '<div class="builder-personalization-container" style="display: block;">'
    );
    expect(result).toContain('<div>Default Content</div>');
    expect(result).not.toContain('<template');
    expect(result).not.toContain('<script');
    expect(result).not.toContain('Variant 1 Content');
    expect(result).not.toContain('Variant 2 Content');
  });

  it('should apply the page locale from the script over the user attribute locale', () => {
    const html = `
      <div class="builder-personalization-container">
        <template data-variant-id="builder-123-0"></template>
        <script id="variants-script-builder-123">
          (function() { var attributes = {}; attributes.locale = "en-US"; var variants = [{"query":[{"property":"locale","operator":"is","value":"fr-FR"}]}]; })();
        </script>
        <div>Default Content</div>
      </div>
    `;
    const result = trimHtml(html, { userAttributes: { locale: 'fr-FR' } }).html;
    expect(result).toContain('<div>Default Content</div>');
    expect(result).not.toContain('<template');
  });

  it('should handle multiple personalization containers', () => {
    const multipleContainersHtml = `
      ${baseHtml}
      <div class="other-content">Some other content</div>
      ${baseHtml.replace('builder-123', 'builder-456')}
    `;
    const userAttributes = { itemInCart: 'item2' };
    const result = trimHtml(multipleContainersHtml, { userAttributes }).html;
    const occurrences = (result.match(/Variant 2 Content/g) || []).length;
    expect(occurrences).toBe(2);
    expect(result).toContain('<div class="other-content">Some other content</div>');
    expect(result).not.toContain('Default Content');
  });

  it('should preserve additional attributes on the container div', () => {
    const htmlWithExtraAttributes = baseHtml.replace(
      'class="builder-personalization-container"',
      'class="builder-personalization-container extra-class" data-test="value"'
    );
    const userAttributes = { itemInCart: 'item1' };
    const result = trimHtml(htmlWithExtraAttributes, { userAttributes }).html;
    expect(result).toContain('class="builder-personalization-container extra-class"');
    expect(result).toContain('data-test="value"');
  });

  it('should not modify content when no personalization container is present', () => {
    const htmlWithoutContainer = '<div>Regular content</div>';
    const userAttributes = { itemInCart: 'item1' };
    const result = trimHtml(htmlWithoutContainer, { userAttributes }).html;
    expect(result).toBe(htmlWithoutContainer);
  });

  it('should handle empty variants array', () => {
    const htmlWithEmptyVariants = baseHtml.replace(
      `var variants = [
            {"query":[{"property":"itemInCart","operator":"is","value":"item1"}]},
            {"query":[{"property":"itemInCart","operator":"is","value":"item2"}]}
          ];
`,
      'var variants = [];'
    );
    const userAttributes = { itemInCart: 'item1' };
    const result = trimHtml(htmlWithEmptyVariants, { userAttributes }).html;
    expect(result).toContain('<div>Default Content</div>');
  });

  it('should handle malformed JSON in variants', () => {
    const htmlWithMalformedJson = baseHtml.replace('"query":[{', '"query":[{malformed');
    const userAttributes = { itemInCart: 'item1' };
    const result = trimHtml(htmlWithMalformedJson, { userAttributes }).html;
    expect(result).toContain('<div>Default Content</div>');
  });

  const baseHtmlWithDates = `
  <div class="builder-personalization-container" style="display: block;">
    <template data-variant-id="builder-123-0">
      <div>Current Variant</div>
    </template>
    <template data-variant-id="builder-123-1">
      <div>Future Variant</div>
    </template>
    <template data-variant-id="builder-123-2">
      <div>Past Variant</div>
    </template>
    <script id="variants-script-builder-123">
      (function() {
        var variants = [
          {"query":[],"startDate":"2023-01-01T00:00:00Z","endDate":"2025-12-31T23:59:59Z"},
          {"query":[],"startDate":"2026-01-01T00:00:00Z","endDate":"2027-12-31T23:59:59Z"},
          {"query":[],"startDate":"2020-01-01T00:00:00Z","endDate":"2022-12-31T23:59:59Z"}
        ];
        // ... rest of the script ...
      })();
    </script>
    <div>Default Content</div>
  </div>
`;

  it('should return the current variant when within date range', () => {
    const userAttributes = { date: '2024-06-15T12:00:00Z' };
    const result = trimHtml(baseHtmlWithDates, { userAttributes }).html;
    expect(result).toContain('<div>Current Variant</div>');
    expect(result).not.toContain('Future Variant');
    expect(result).not.toContain('Past Variant');
    expect(result).not.toContain('Default Content');
  });

  it('should return default content when current date is before all variant start dates', () => {
    const userAttributes = { date: '2019-06-15T12:00:00Z' };
    const result = trimHtml(baseHtmlWithDates, { userAttributes }).html;
    expect(result).toContain('<div>Default Content</div>');
    expect(result).not.toContain('Current Variant');
    expect(result).not.toContain('Future Variant');
    expect(result).not.toContain('Past Variant');
  });

  it('should return default content when current date is after all variant end dates', () => {
    const userAttributes = { date: '2028-06-15T12:00:00Z' };
    const result = trimHtml(baseHtmlWithDates, { userAttributes }).html;
    expect(result).toContain('<div>Default Content</div>');
    expect(result).not.toContain('Current Variant');
    expect(result).not.toContain('Future Variant');
    expect(result).not.toContain('Past Variant');
  });

  it('should handle variants with only start date', () => {
    const htmlWithOnlyStartDate = baseHtmlWithDates.replace(
      '"startDate":"2023-01-01T00:00:00Z","endDate":"2025-12-31T23:59:59Z"',
      '"startDate":"2023-01-01T00:00:00Z"'
    );
    const userAttributes = { date: '2024-06-15T12:00:00Z' };
    const result = trimHtml(htmlWithOnlyStartDate, { userAttributes }).html;
    expect(result).toContain('<div>Current Variant</div>');
  });

  it('should handle variants with only end date', () => {
    const htmlWithOnlyEndDate = baseHtmlWithDates.replace(
      '"startDate":"2023-01-01T00:00:00Z","endDate":"2025-12-31T23:59:59Z"',
      '"endDate":"2025-12-31T23:59:59Z"'
    );
    const userAttributes = { date: '2024-06-15T12:00:00Z' };
    const result = trimHtml(htmlWithOnlyEndDate, { abTests: {} }).html;
    expect(result).toContain('<div>Current Variant</div>');
  });

  const baseHtmlWithAbTest = `
  <div class="builder-component builder-component-test-content-1" data-name="page" data-source="Rendered by Builder.io">
    <template data-template-variant-id="variant-1">
      <div class="builder-content" builder-content-id="test-content-1" builder-model="page">
        Variant 1 Content
      </div>
    </template>
    <template data-template-variant-id="variant-2">
      <div class="builder-content" builder-content-id="test-content-1" builder-model="page">
        Variant 2 Content
      </div>
    </template>
    <script id="variants-script-test-content-1">
      // A/B test script content
    </script>
    <div class="builder-content" builder-content-id="test-content-1" builder-model="page">
      Default Content
    </div>
  </div>
`;

  it('should select the winning A/B test variant', () => {
    const options = {
      userAttributes: {},
      abTests: { 'test-content-1': 'variant-1' },
    };
    const result = trimHtml(baseHtmlWithAbTest, options).html;
    expect(result).toContain('Variant 1 Content');
    expect(result).not.toContain('Variant 2 Content');
    expect(result).not.toContain('Default Content');
    expect(result).not.toContain('<template');
    expect(result).not.toContain('<script');
  });

  it('should keep default content if winning variant is not found', () => {
    const options = {
      userAttributes: {},
      abTests: { 'test-content-1': 'non-existent-variant' },
    };
    const result = trimHtml(baseHtmlWithAbTest, options).html;
    expect(result).toContain('Default Content');
    expect(result).not.toContain('Variant 1 Content');
    expect(result).not.toContain('Variant 2 Content');
    expect(result).not.toContain('<template');
    expect(result).not.toContain('<script');
  });

  it('should handle multiple A/B tests', () => {
    const htmlWithMultipleTests = `
    ${baseHtmlWithAbTest}
    <div class="builder-component-test-content-2" data-name="page">
      <template data-template-variant-id="variant-a">
        <div class="builder-content" builder-content-id="test-content-2" builder-model="page">
          Variant A Content
        </div>
      </template>
      <template data-template-variant-id="variant-b">
        <div class="builder-content" builder-content-id="test-content-2" builder-model="page">
          Variant B Content
        </div>
      </template>
      <script id="variants-script-test-content-2">
        // A/B test script content
      </script>
      <div class="builder-content" builder-content-id="test-content-2" builder-model="page">
        Default Content 2
      </div>
    </div>
  `;
    const options = {
      userAttributes: {},
      abTests: {
        'test-content-1': 'variant-2',
        'test-content-2': 'variant-a',
      },
    };
    const result = trimHtml(htmlWithMultipleTests, options).html;
    expect(result).toContain('Variant 2 Content');
    expect(result).toContain('Variant A Content');
    expect(result).not.toContain('Variant 1 Content');
    expect(result).not.toContain('Variant B Content');
    expect(result).not.toContain('Default Content');
    expect(result).not.toContain('Default Content 2');
    expect(result).not.toContain('<template');
    expect(result).not.toContain('<script');
  });

  it('should process A/B tests before personalization containers', () => {
    const htmlWithAbTestAndPersonalization = `
  <div class="builder-component builder-component-test-content-1" data-name="page" data-source="Rendered by Builder.io">
    <template data-template-variant-id="variant-1">
      <div class="builder-content" builder-content-id="test-content-1" builder-model="page">
        Variant 1 Content
      </div>
    </template>
    <template data-template-variant-id="variant-2">
      <div class="builder-content" builder-content-id="test-content-1" builder-model="page">
        <div>Variant 2 Content</div>
          <div class="builder-personalization-container" style="display: block;">
      <template data-variant-id="builder-123-0">
        <div>Personalized 1 Content</div>
      </template>
      <template data-variant-id="builder-123-1">
        <div>Personalized 2 Content</div>
      </template>
      <script id="variants-script-builder-123">
        (function() {
          var variants = [
            {"query":[{"property":"itemInCart","operator":"is","value":"item1"}]},
            {"query":[{"property":"itemInCart","operator":"is","value":"item2"}]}
          ];
          // ... rest of the script ...
        })();
      </script>
      <div>Default Content</div>
    </div>
      </div>
    </template>
    <script id="variants-script-test-content-1">
      // A/B test script content
    </script>
    <div class="builder-content" builder-content-id="test-content-1" builder-model="page">
      Default Content
    </div>
  </div>
  `;
    const options = {
      userAttributes: { itemInCart: 'item1' },
      abTests: { 'test-content-1': 'variant-2' },
    };
    const result = trimHtml(htmlWithAbTestAndPersonalization, options).html;
    expect(result).toContain('Variant 2 Content');
    expect(result).not.toContain('Variant 1 Content');
    expect(result).not.toContain('Default Content');
    // The actual personalized content will depend on the userAttributes and filterWithCustomTargeting implementation
    expect(result).toContain('Personalized 1 Content');
    expect(result).not.toContain('<template');
    expect(result).not.toContain('<script');
  });

  it('should not modify content when no A/B test matches', () => {
    const options = {
      userAttributes: {},
      abTests: { 'non-existent-content': 'some-variant' },
    };
    const result = trimHtml(baseHtmlWithAbTest, options).html;
    expect(result).toContain('Default Content');
    expect(result).toContain('<template');
    expect(result).toContain('<script');
  });
});

describe('trimHtml with Gen 2 React SSR markup', () => {
  const bootstrap =
    '<script data-id="builderio-init-variants-fns" nonce="page-nonce"></script>' +
    '<script data-id="builderio-init-personalization-variants-fns" nonce="page-nonce"></script>';
  const targeting = JSON.stringify([
    { query: [{ property: 'locale', operator: 'is', value: 'fr-FR' }] },
    { endDate: '2020-01-01' },
    { query: [{ property: 'tier', operator: 'is', value: 'vip' }] },
  ]);
  const select = `window.builderIoPersonalization(${targeting}, "builder-container", true, "en-US")`;
  const wrapperStyle = '<style>.props-blocks-wrapper-test { display: flex; }</style>';
  const sharedStyle = '<style>.shared { color: red; }</style>';
  const variant = (index: number | 'default', text: string) => {
    const path = index === 'default' ? 'children' : `component.options.variants.${index}.blocks`;
    const hidden = index === 'default' ? '' : ' hidden="" aria-hidden="true"';
    return `<div class="builder-blocks props-blocks-wrapper-test shared" builder-path="${path}" builder-parent-id="builder-container" data-variant-id="builder-container-${index}"${hidden}><script data-id="variants-script-builder-container-${index}" nonce="page-nonce">${select}</script><div builder-id="builder-text-${index}">${text}</div></div>`;
  };
  const container = `<div class="builder-personalization-container" builder-id="builder-container">
    <style data-id="variants-styles-builder-container">div[hidden] { display: none !important; }</style>
    <script data-id="variants-visibility-script-builder-container">window.updateVisibilityStylesScript(${targeting}, "builder-container", true, "en-US")</script>
    ${sharedStyle}${variant(1, 'Expired copy')}${wrapperStyle}${variant(2, 'VIP copy')}${wrapperStyle}${variant('default', 'Default copy')}
  </div>`;

  it.each([
    ['vip', '2', 'VIP copy', 'component.options.variants.2.blocks'],
    ['guest', 'default', 'Default copy', 'children'],
  ])('trims Gen 2 React SSR for %s while preserving tracking markup', (tier, index, copy, path) => {
    const html = bootstrap + container;
    const result = trimHtml(html, {
      userAttributes: { tier, locale: 'fr-FR' },
      abTests: {},
    }).html;
    expect(result).toContain(bootstrap);
    expect(result).toContain(sharedStyle);
    expect(result.split(wrapperStyle)).toHaveLength(2);
    expect(result).toContain(`builder-path="${path}" builder-parent-id="builder-container"`);
    expect(result).toContain(`data-variant-id="builder-container-${index}"`);
    expect(result).toContain(`data-id="variants-script-builder-container-${index}" nonce="page-nonce"`);
    expect(result).toContain(`<div builder-id="builder-text-${index}">${copy}</div>`);
    expect(result.match(/data-variant-id=/g)).toHaveLength(1);
    expect(result).not.toMatch(/Expired copy|\shidden=|aria-hidden|variants-styles-|variants-visibility-script-/);
  });

  it('trims a nested React container inside the winning variant', () => {
    const nested = container.replace(/builder-container/g, 'builder-nested');
    const html = bootstrap + container.replace('VIP copy</div>', `VIP copy</div>${nested}`);
    const result = trimHtml(html, { userAttributes: { tier: 'vip' } }).html;
    expect(result).toContain('data-variant-id="builder-container-2"');
    expect(result).toContain('data-variant-id="builder-nested-2"');
    expect(result.match(/data-variant-id=/g)).toHaveLength(2);
  });

  it('leaves a default-only container without tracking scripts intact', () => {
    const html = bootstrap + '<div class="builder-personalization-container" builder-id="builder-container">' +
      '<div data-variant-id="builder-container-default">Default copy</div></div>';
    expect(trimHtml(html, { userAttributes: { tier: 'vip' } }).html).toBe(html);
  });

  it('leaves the container intact when the winning wrapper is missing', () => {
    const html = bootstrap + container.replace(variant(2, 'VIP copy'), '');
    expect(trimHtml(html, { userAttributes: { tier: 'vip' } }).html).toBe(html);
  });

  it('leaves markup from non-hydrating SDKs intact', () => {
    const html = bootstrap + container.replace(/, true, "en-US"/g, ', false, "en-US"');
    expect(trimHtml(html, { userAttributes: { tier: 'vip' } }).html).toBe(html);
  });

  it('still returns only the body for a full document', () => {
    const body = '<div>Regular content</div>';
    const html = `<!doctype html><html><head>${bootstrap}</head><body>${body}</body></html>`;
    expect(trimHtml(html, { userAttributes: {} }).html).toBe(body);
  });
});
