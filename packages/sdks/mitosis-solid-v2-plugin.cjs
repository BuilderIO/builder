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
      `SOLID_V2_PLUGIN: could not find ${search} in generated Solid ${componentName}. Update mitosis-solid-v2-plugin.cjs to match the new output.`
    );
  }
  return updated;
};

/**
 * Ensures `specifier` is included in `import { ... } from "solid-js"`.
 * @param {string} code
 * @param {string} specifier
 */
const ensureSolidJsImport = (code, specifier) =>
  code.replace(
    /import\s*\{([^}]+)\}\s*from\s*(['"])solid-js\2;?/,
    (_match, specifiers, quote) => {
      const list = specifiers
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!list.includes(specifier)) {
        list.push(specifier);
      }
      return `import { ${list.join(', ')} } from ${quote}solid-js${quote};`;
    }
  );

/**
 * Strips `on` and replaces `onMount` with `onSettled` in `import { ... } from "solid-js"`.
 * @param {string} code
 */
const rewriteSolidJsImports = (code) => {
  code = code.replace(/from\s+(['"])solid-js\/web\1/g, 'from $1@solidjs/web$1');

  code = code.replace(
    /import\s*\{([^}]+)\}\s*from\s*(['"])solid-js\2;?/g,
    (_match, specifiers, quote) => {
      const next = specifiers
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .filter((s) => s !== 'on' && !s.startsWith('on as '))
        .map((s) => {
          if (s === 'onMount') return 'onSettled';
          if (s.startsWith('onMount as ')) {
            return s.replace(/^onMount as /, 'onSettled as ');
          }
          return s;
        });

      const deduped = [...new Set(next)];
      if (deduped.length === 0) return '';
      return `import { ${deduped.join(', ')} } from ${quote}solid-js${quote};`;
    }
  );

  // Replace standalone `onMount(` calls with `onSettled(`
  code = code.replace(/\bonMount\s*\(/g, 'onSettled(');

  return code;
};

/**
 * Splits a top-level comma-separated argument list respecting nested brackets and strings.
 * @param {string} str
 */
const splitTopLevelArgs = (str) => {
  const args = [];
  let depth = 0;
  let inString = null;
  let start = 0;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (inString) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === inString) inString = null;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      inString = ch;
    } else if (ch === '(' || ch === '[' || ch === '{') {
      depth++;
    } else if (ch === ')' || ch === ']' || ch === '}') {
      depth--;
    } else if (ch === ',' && depth === 0) {
      args.push(str.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = str.slice(start).trim();
  if (tail) args.push(tail);
  return args;
};

/**
 * Rewrites Solid 1.x `createEffect(on(depsFn, effectFn))` to Solid 2.0's
 * two-argument `createEffect(depsFn, () => untrack(effectFn))`, preserving
 * Solid 1.x `on()` semantics (deps tracked in compute, callback untracked
 * so Mitosis `onUpdate(fn, [deps])` does not fire `STRICT_READ_UNTRACKED`).
 *
 * @param {string} code
 */
const rewriteCreateEffectOn = (code) => {
  const pattern = /\bcreateEffect\s*\(\s*on\s*\(/g;
  let result = '';
  let lastIndex = 0;
  let match;
  let rewroteAny = false;

  while ((match = pattern.exec(code)) !== null) {
    const start = match.index;
    const onOpenParen = pattern.lastIndex - 1;

    // Find matching closing paren for `on(`
    let depth = 1;
    let i = onOpenParen + 1;
    let inString = null;
    while (i < code.length && depth > 0) {
      const ch = code[i];
      if (inString) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === inString) inString = null;
      } else if (ch === '"' || ch === "'" || ch === '`') {
        inString = ch;
      } else if (ch === '(') {
        depth++;
      } else if (ch === ')') {
        depth--;
      }
      i++;
    }

    if (depth !== 0) {
      throw new Error(
        'SOLID_V2_PLUGIN: unbalanced parentheses in createEffect(on(...)).'
      );
    }

    const onCloseParen = i - 1;
    const innerArgs = code.slice(onOpenParen + 1, onCloseParen);
    const parts = splitTopLevelArgs(innerArgs);
    if (parts.length < 2) {
      throw new Error(
        `SOLID_V2_PLUGIN: expected at least 2 arguments in createEffect(on(...)), got ${parts.length}.`
      );
    }

    const [depsFn, effectFn, ...rest] = parts;
    const extra = rest.length ? `, ${rest.join(', ')}` : '';
    rewroteAny = true;

    result += code.slice(lastIndex, start);
    result += `createEffect(${depsFn}, () => untrack(${effectFn})${extra}`;
    lastIndex = onCloseParen + 1;
    pattern.lastIndex = lastIndex;
  }

  result += code.slice(lastIndex);
  if (rewroteAny) {
    result = ensureSolidJsImport(result, 'untrack');
  }
  return result;
};

/**
 * Rewrites `<SomeContext.Provider ...>...</SomeContext.Provider>` to Solid 2.0
 * `<SomeContext ...>...</SomeContext>` and ensures context JSX tags start with
 * an uppercase identifier so Solid's JSX compiler never treats them as HTML elements.
 *
 * @param {string} code
 */
const rewriteContextProviders = (code) => {
  // Lowercase `builderContext` in EnableEditor must be uppercase when used as `<BuilderContext>`
  if (/\bbuilderContext\.Provider\b/.test(code)) {
    code = code.replace(
      /import\s+builderContext\s+from\s+(['"][^'"]+builder\.context[^'"]*['"])/,
      'import BuilderContext from $1'
    );
    code = code.replace(
      /\bbuilderContext\.Provider\b/g,
      'BuilderContext.Provider'
    );
  }

  code = code.replace(/<(\w+)\.Provider(\s|>)/g, '<$1$2');
  code = code.replace(/<\/(\w+)\.Provider>/g, '</$1>');

  return code;
};

/**
 * Rewrites Mitosis's Solid 1.x `<For>` callback pattern:
 *   `{(item, _index) => { const index = _index(); return ...; }}`
 * In Solid 2.0, calling `_index()` directly in the `<For>` callback body reads
 * a reactive accessor outside a tracking scope (`STRICT_READ_UNTRACKED`).
 *
 * Drops `const index = _index();`, replaces standalone `index` references in
 * the callback body with `_index()`, and omits the unused `_index` parameter
 * when `index` is not referenced. Processes innermost callbacks first so
 * nested `<For>` loops never shadow `_index`.
 *
 * @param {string} code
 */
const rewriteForLoopIndex = (code) => {
  const headerPattern =
    /\(\s*(\w+)\s*,\s*_index\s*\)\s*=>\s*\{\s*const\s+index\s*=\s*_index\(\);\s*/g;

  const matches = [];
  let match;
  while ((match = headerPattern.exec(code)) !== null) {
    matches.push({
      start: match.index,
      end: match.index + match[0].length,
      itemName: match[1],
      openBrace: code.indexOf('{', match.index),
    });
  }

  for (let m = matches.length - 1; m >= 0; m--) {
    const { start, end, itemName, openBrace } = matches[m];

    let depth = 1;
    let i = openBrace + 1;
    let inString = null;
    while (i < code.length && depth > 0) {
      const ch = code[i];
      if (inString) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === inString) inString = null;
      } else if (ch === '"' || ch === "'" || ch === '`') {
        inString = ch;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
      }
      i++;
    }

    if (depth !== 0) {
      throw new Error('SOLID_V2_PLUGIN: unbalanced braces in <For> callback.');
    }

    const closeBrace = i - 1;
    const body = code.slice(end, closeBrace);
    const indexRefPattern = /(?<![.\-$_\w])index(?![$_\w-])/g;
    const usesIndex = indexRefPattern.test(body);

    const nextHeader = usesIndex
      ? `(${itemName}, _index) => {\n`
      : `(${itemName}) => {\n`;
    const nextBody = usesIndex
      ? body.replace(indexRefPattern, '_index()')
      : body;

    code =
      code.slice(0, start) + nextHeader + nextBody + code.slice(closeBrace);
  }

  return code;
};

/**
 * Helper expression that wraps a reactive BuilderContext getter in a Proxy so
 * `<BuilderContext value={...}>` does not read the signal untracked during
 * provider setup and descendants read properties reactively inside their own
 * tracking scopes.
 *
 * @param {string} expr
 */
const reactiveContextProxy = (expr) =>
  `new Proxy({} as any, {
    get: (_t, prop) => Reflect.get(${expr}, prop),
    has: (_t, prop) => Reflect.has(${expr}, prop),
    ownKeys: () => Reflect.ownKeys(${expr}),
    getOwnPropertyDescriptor: (_t, prop) =>
      Reflect.getOwnPropertyDescriptor(${expr}, prop),
  })`;

/**
 * Mitosis plugin that adapts the Solid 1.x generator output to Solid 2.0.
 *
 * @type {Plugin}
 */
const SOLID_V2_PLUGIN = () => ({
  code: {
    post: (code, json) => {
      code = rewriteSolidJsImports(code);
      code = rewriteCreateEffectOn(code);
      code = rewriteContextProviders(code);
      code = rewriteForLoopIndex(code);

      // In Solid 2.0, `createSignal(fn)` treats a function argument as a derived
      // computation and calls `fn()` immediately. `ComponentRef` and `EnableEditor`
      // store component references in state whose setters are never called; turn
      // them into plain getters so component functions are not invoked as computations.
      if (json.name === 'ComponentRef') {
        code = replaceOrThrow(
          code,
          json.name,
          /const \[Wrapper,\s*setWrapper\] = createSignal\(([\s\S]*?)\);/,
          'const Wrapper = () => ($1);'
        );
      }

      if (json.name === 'ContentStyles') {
        // `setInjectedStyles` is never called; derive with `createMemo` so reactive
        // props (`cssCode`, `contentId`, `customFonts`) are tracked without `STRICT_READ_UNTRACKED`.
        code = replaceOrThrow(
          code,
          json.name,
          /const \[injectedStyles,\s*setInjectedStyles\] = createSignal\(([\s\S]*?)\);/,
          'const injectedStyles = createMemo(() => ($1));'
        );
      }

      if (json.name === 'ContentComponent') {
        // Derive initial `scriptStr` via writable derived signal so `props.content` is tracked.
        code = replaceOrThrow(
          code,
          json.name,
          /const \[scriptStr,\s*setScriptStr\] = createSignal\(([\s\S]*?)\n  \);/,
          'const [scriptStr, setScriptStr] = createSignal(() => ($1\n  ));'
        );

        // `setRegisteredComponents` is never called; use `createMemo`.
        code = replaceOrThrow(
          code,
          json.name,
          /const \[registeredComponents,\s*setRegisteredComponents\] = createSignal\(([\s\S]*?)\n  \);/,
          'const registeredComponents = createMemo(() => ($1\n  ));'
        );

        // Derive `builderContextSignal` via a writable derived signal and run initial
        // `jsCode` inside the derivation so `props.content`/`props.data`/`props.locale`
        // are tracked without `STRICT_READ_UNTRACKED` and `jsCode` still runs on SSR.
        code = replaceOrThrow(
          code,
          json.name,
          /const \[builderContextSignal,\s*setBuilderContextSignal\] = createSignal\(\{([\s\S]*?)\n  \}\);/,
          `const [builderContextSignal, setBuilderContextSignal] = createSignal(() => {
    const _ctx = {$1
    };
    const jsCode = _ctx.content?.data?.jsCode;
    if (jsCode) {
      let _initializing = true;
      jsCodeRun().rootState = _ctx.rootState;
      evaluate({
        code: jsCode,
        context: _ctx.context,
        localState: undefined,
        rootState: _ctx.rootState,
        rootSetState: (newState) => {
          if (_initializing) {
            _ctx.rootState = newState;
          } else {
            setBuilderContextSignal((PREVIOUS_VALUE) => ({
              ...PREVIOUS_VALUE,
              rootState: newState,
            }));
          }
        },
        isExpression: false,
      });
      _initializing = false;
      jsCodeRun().done = true;
    }
    return _ctx;
  });`
        );

        // Remove the top-level `jsCode` block now evaluated inside `builderContextSignal`'s derive.
        code = replaceOrThrow(
          code,
          json.name,
          /\/\/ run any dynamic JS code attached to content[\s\S]*?jsCodeRun\(\)\.done = true;\n  \}/,
          ''
        );

        // Expose `registeredComponents` via a getter so `<ComponentsContext>` does not read it untracked.
        code = replaceOrThrow(
          code,
          json.name,
          /registeredComponents:\s*registeredComponents\(\),/,
          'get registeredComponents() { return registeredComponents(); },'
        );
      }

      if (json.name === 'EnableEditor') {
        code = replaceOrThrow(
          code,
          json.name,
          /const \[ContentWrapper,\s*setContentWrapper\] = createSignal\(([\s\S]*?)\);/,
          'const ContentWrapper = () => ($1);'
        );

        // `contextValue` is unused; wrap in derived signal to avoid untracked prop read.
        code = replaceOrThrow(
          code,
          json.name,
          /const \[contextValue,\s*setContextValue\] = createSignal\(\s*props\.builderContextSignal\s*\);/,
          'const [contextValue, setContextValue] = createSignal(() => props.builderContextSignal);'
        );

        // Defer `runHttpRequests()` and `emitStateUpdate()` to `onSettled` (untracked)
        // so component body never reads `props.builderContextSignal` untracked.
        code = replaceOrThrow(
          code,
          json.name,
          /runHttpRequests\(\);\s*emitStateUpdate\(\);\s*onSettled\(\(\) => \{/,
          'onSettled(() => {\n    untrack(() => {\n      runHttpRequests();\n      emitStateUpdate();\n    });'
        );

        // Keep `<BuilderContext>` reactive without reading `props.builderContextSignal` untracked.
        code = replaceOrThrow(
          code,
          json.name,
          /<BuilderContext value=\{props\.builderContextSignal\}>/,
          `<BuilderContext value={${reactiveContextProxy('props.builderContextSignal')}}>`
        );
      }

      if (json.name === 'RepeatedBlock') {
        code = replaceOrThrow(
          code,
          json.name,
          /<BuilderContext value=\{store\(\)\}>/,
          `<BuilderContext value={${reactiveContextProxy('store()')}}>`
        );
      }

      return code;
    },
  },
});

module.exports = {
  SOLID_V2_PLUGIN,
};
