/**
 * @typedef {import('@builder.io/mitosis').MitosisPlugin} Plugin
 */

/**
 * @param {string} code
 * @param {string} componentName
 * @param {RegExp | string} search
 * @param {string | ((...args: string[]) => string)} replacement
 */
const replaceOrThrow = (code, componentName, search, replacement) => {
  const updated = code.replace(search, replacement);
  if (updated === code) {
    throw new Error(
      `ANGULAR_HYDRATION_PLUGIN: could not find ${search} in the generated Angular ${componentName}. Update the plugin to match the new output.`
    );
  }
  return updated;
};

const HELPER_PATH = {
  ContentComponent: '../../helpers',
  ContentVariants: '../../helpers',
  EnableEditor: '../../../helpers',
  BlocksWrapper: '../../helpers',
  ComponentRef: '../../../../helpers',
  InteractiveElement: '../../../helpers',
  Block: '../../helpers',
  Button: '../../helpers',
  Columns: '../../helpers',
};

const HOST_SKIP_HYDRATION = `  host: { '[attr.ngSkipHydration]': 'skipHydration() ? "" : null' },\n`;

/**
 * Angular hydration is opt-in (`provideBuilderHydration()`, see overrides/angular/src/index-helpers/top-of-file.ts).
 * Without the provider nothing changes: Content keeps `ngSkipHydration` and renders block children as projected nodes.
 *
 * Angular cannot hydrate projected nodes (the `content` of `ngComponentOutlet` fails with NG0503). With the provider,
 * wrappers that project children are swapped for their "twin" (see output/angular/scripts/generate-hydration-twins.mjs),
 * which renders the children from a `builderChildren` template. Components that project children and have no twin keep
 * the old rendering and skip hydration. The skip is a host binding: the server renders `ngSkipHydration` in the DOM and
 * the browser reads it from there.
 *
 * @type {Plugin}
 */
const ANGULAR_HYDRATION_PLUGIN = () => ({
  code: {
    post: (code, json) => {
      const name = json.name;
      const helperPath = HELPER_PATH[name];
      if (!helperPath) return code;

      const addMembers = (members) => {
        code = replaceOrThrow(
          code,
          name,
          new RegExp(`(export default class ${name}\\b[^{]*\\{\\n)`),
          `$1${members}\n`
        );
      };
      const addImport = (importLine) => {
        code = replaceOrThrow(
          code,
          name,
          'import { CommonModule } from "@angular/common";\n',
          `import { CommonModule } from "@angular/common";\n${importLine}\n`
        );
      };
      const addHost = () => {
        code = replaceOrThrow(
          code,
          name,
          new RegExp(`\\n\\}\\)\\s*\\n(export default class ${name}\\b)`),
          `\n${HOST_SKIP_HYDRATION}})\n$1`
        );
      };
      const useTwinForOutlet = (wrapper) => {
        code = replaceOrThrow(
          code,
          name,
          new RegExp(
            `${wrapper}\\(\\);\\s*inputs: (dynamicProps_\\w+)\\(\\);\\s*content: myContent\\(\\);`
          ),
          'outlet();\n inputs: $1();\n content: outletContent();'
        );
      };
      const skipUpdateView = (condition) => {
        code = replaceOrThrow(
          code,
          name,
          '  _updateView() {\n',
          `  _updateView() {\n    if (${condition}) return;\n`
        );
      };

      const helpers = {
        ContentComponent: [
          'getChildrenMode',
          'injectTwins',
          'shouldSkipBuilderHydration',
        ],
        ContentVariants: [
          'hasServerRenderedVariants',
          'injectTwins',
          'shouldSkipBuilderHydration',
        ],
      }[name] || ['getChildrenMode', 'injectTwins'];
      addImport(
        `import { ${helpers.join(', ')} } from "${helperPath}/builder-hydration";`
      );

      if (name === 'ContentVariants') {
        addImport(`import { ElementRef, inject } from "@angular/core";`);
        addImport(`import { PlatformLocation } from "@angular/common";`);
        addImport(`import DynamicDiv from "../dynamic-div";`);
        // `getVariants` returns new objects on every call, which must not reach change detection.
        code = replaceOrThrow(
          code,
          name,
          'variant of getVariants(content())',
          'variant of variants()'
        );
        code = replaceOrThrow(
          code,
          name,
          /(checkShouldRenderVariants\(\{[^}]*\}\))/,
          '$1 || this.hydrateVariants()'
        );
        addMembers(`  private twins = injectTwins();
  private host: Element = inject(ElementRef).nativeElement;
  private platformSearch = inject(PlatformLocation).search;
  private hydratingVariants = false;

  variants = computed(() => getVariants(this.content()));

  // The browser has to render what the server did, or Angular hydrates the winner onto the default.
  hydrateVariants() {
    this.hydratingVariants =
      !shouldSkipBuilderHydration({
        optIn: !!this.twins,
        content: this.content(),
        // Symbol passes DynamicDiv, which is the default wrapper.
        customWrapper: [this.contentWrapper(), this.blocksWrapper()].some(
          (wrapper) => wrapper && wrapper !== DynamicDiv
        ),
        search: this.platformSearch,
      }) && hasServerRenderedVariants(this.host);
    return this.hydratingVariants;
  }

  // The inline scripts only ran for the server's entry, so another entry, or a changed variation set, renders just its winner.
  // A new object for the same entry keeps the variants, as Content ignores it too.
  ngOnChanges(changes) {
    const change = changes.content;
    if (!this.hydratingVariants || !change || change.firstChange) return;
    const nextId = change.currentValue?.id;
    const variationIds = (content) =>
      getVariants(content).map((variant) => variant.testVariationId).join();
    if (
      !nextId ||
      (nextId === change.previousValue?.id &&
        variationIds(change.currentValue) ===
          variationIds(change.previousValue))
    )
      return;
    this.hydratingVariants = false;
    this.shouldRenderVariants.set(false);
    const wrapper = this.host.querySelector(
      ':scope > content-component:last-of-type [builder-content-id]'
    );
    wrapper?.removeAttribute('hidden');
    wrapper?.removeAttribute('aria-hidden');
  }
`);
      }

      if (name === 'ContentComponent') {
        addImport(`import { inject } from "@angular/core";`);
        addImport(`import { PlatformLocation } from "@angular/common";`);
        addHost();
        addMembers(`  private twins = injectTwins();
  private platformSearch = inject(PlatformLocation).search;

  skipHydration() {
    return shouldSkipBuilderHydration({
      optIn: !!this.twins,
      content: this.content(),
      // Symbol passes DynamicDiv, which is the default wrapper.
      customWrapper: [this.contentWrapper(), this.blocksWrapper()].some(
        (wrapper) => wrapper && wrapper !== DynamicDiv
      ),
      search: this.platformSearch,
    });
  }
`);
      }

      if (name === 'EnableEditor' || name === 'BlocksWrapper') {
        const isEnableEditor = name === 'EnableEditor';
        const wrapper = isEnableEditor ? 'ContentWrapper' : 'BlocksWrapper';
        const templateRef = isEnableEditor
          ? 'contentwrapperTemplateRef'
          : 'blockswrapperTemplateRef';
        useTwinForOutlet(wrapper);
        skipUpdateView('this.twinOf()');
        code = replaceOrThrow(
          code,
          name,
          isEnableEditor
            ? '      ...this.contentWrapperProps(),\n    };'
            : '      ...this.BlocksWrapperProps(),\n    };',
          (match) =>
            match.replace(
              '\n    };',
              `\n      ...(this.twinOf() ? { builderChildren: this.${templateRef}() } : {}),\n    };`
            )
        );
        addMembers(`  private twins = injectTwins();

  twinOf() {
    return this.twins?.get(this.${wrapper}());
  }

  outlet() {
    return this.twinOf() || this.${wrapper}();
  }

  outletContent() {
    return this.twinOf() ? undefined : this.myContent();
  }
`);
      }

      if (name === 'ComponentRef') {
        useTwinForOutlet('Wrapper');
        skipUpdateView(
          "this.childrenMode() === 'twin' || this.childrenMode() === 'leaf'"
        );
        code = replaceOrThrow(
          code,
          name,
          'contextValue: this.context(),\n      }),\n    };',
          `contextValue: this.context(),\n      }),\n      ...(this.childrenMode() === 'twin' ? { builderChildren: this.wrapperTemplateRef() } : {}),\n    };`
        );
        addMembers(`  private twins = injectTwins();

  childrenMode = computed(() =>
    this.componentRef()
      ? getChildrenMode(this.twins, this.componentRef())
      : undefined
  );

  outlet() {
    return this.childrenMode() === 'twin' && !this.isInteractive()
      ? this.twins.get(this.componentRef())
      : this.Wrapper();
  }

  outletContent() {
    return this.childrenMode() === 'twin' || this.childrenMode() === 'leaf'
      ? undefined
      : this.myContent();
  }
`);
      }

      if (name === 'InteractiveElement') {
        useTwinForOutlet('Wrapper');
        skipUpdateView("this.mode() === 'twin' || this.mode() === 'leaf'");
        code = replaceOrThrow(
          code,
          name,
          '{ attributes: this.attributes() }) };',
          "{ attributes: this.attributes() }), ...(this.mode() === 'twin' ? { builderChildren: this.builderChildren() } : {}) };"
        );
        addMembers(`  builderChildren = input<TemplateRef<any>>();
  private twins = injectTwins();

  mode() {
    return getChildrenMode(this.twins, this.Wrapper());
  }

  outlet() {
    return this.mode() === 'twin'
      ? this.twins.get(this.Wrapper())
      : this.Wrapper();
  }

  outletContent() {
    return !this.twins || this.mode() === 'legacy'
      ? this.myContent()
      : undefined;
  }
`);
      }

      if (name === 'Block') {
        addHost();
        // Skipping has to happen here, and not in ComponentRef or DynamicRenderer: they are the
        // anchors of the views that hold the projected nodes, and those anchors live in this view.
        addMembers(`  private twins = injectTwins();

  // A wrapper or component that projects children but has no twin cannot render them in a hydratable way.
  skipHydration() {
    if (!this.twins) return false;
    const tag = this.Tag();
    return (
      (tag !== DynamicDiv && !this.twins.has(tag)) ||
      getChildrenMode(this.twins, this.componentRefProps().componentRef) === 'legacy'
    );
  }
`);
      }

      if (name === 'Button' || name === 'Columns') {
        addHost();
        addMembers(`  private twins = injectTwins();

  // A custom link component has no twin, so it cannot render the children in a hydratable way.
  skipHydration() {
    const link = this.builderLinkComponent();
    return (
      !!this.twins &&
      !!link &&
      !this.twins.has(link) &&
      ${
        name === 'Button'
          ? '!!this.link()'
          : 'this.cols().some((column) => column.link)'
      }
    );
  }
`);
      }

      return code;
    },
  },
});

module.exports = { ANGULAR_HYDRATION_PLUGIN };
