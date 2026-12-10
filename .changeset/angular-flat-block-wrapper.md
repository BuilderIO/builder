---
'@builder.io/sdk-angular': minor
---

Blocks render with fewer wrapper elements. A block without a custom `tagName` or link now renders its `<div class="builder-block">` directly inside `<block>`, instead of inside `<block-wrapper><dynamic-renderer><dynamic-div>`. The block's attributes, styles and actions are unchanged. On the SDK's test pages this removes about 19% of elements and up to 12 levels of nesting.

Before:

```html
<block>
  <block-wrapper
    ><dynamic-renderer
      ><dynamic-div>
        <div class="builder-block builder-123">…</div>
      </dynamic-div></dynamic-renderer
    ></block-wrapper
  >
</block>
```

After:

```html
<block>
  <div class="builder-block builder-123">…</div>
</block>
```

Check your app if you have CSS or scripts that target the `block-wrapper`, `dynamic-renderer` or `dynamic-div` elements around a block, or that rely on them being between a block and its parent (for example `:nth-child` or `>` selectors). Blocks with a custom `tagName` or a link keep the previous structure.
