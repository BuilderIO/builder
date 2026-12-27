import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import {
  esbuildOutputGenerator,
  getSdkEnv,
  getSdkOutputPath,
} from '@builder.io/sdks/output-generation/index.js';
import { transformAsync } from '@solidjs/compiler';
import { defineConfig, type Options } from 'tsup';

type EsbuildPlugin = NonNullable<Options['esbuildPlugins']>[number];

/**
 * Ensures default-exported Solid contexts have an uppercase binding name so
 * esbuild preserves an uppercase JSX tag (`<BuilderContext>`) when bundling
 * `.jsx` source files instead of synthesizing lowercase `*_context_default`.
 */
function uppercaseContextExportsPlugin(): EsbuildPlugin {
  return {
    name: 'uppercase-context-exports',
    setup(build) {
      build.onLoad({ filter: /\.context\.ts$/ }, async (args) => {
        const source = await readFile(args.path, 'utf8');
        if (!source.includes('export default createContext')) {
          return undefined;
        }
        const pascalName =
          basename(args.path, '.context.ts')
            .split(/[^a-zA-Z0-9]+/)
            .filter(Boolean)
            .map((part) => part[0].toUpperCase() + part.slice(1))
            .join('') + 'Context';

        const transformed =
          source.replace(
            'export default createContext',
            `const ${pascalName} = createContext`
          ) + `\nexport default ${pascalName};\n`;

        return { contents: transformed, loader: 'ts' };
      });
    },
  };
}

/**
 * Compiles `.tsx`/`.jsx` modules using Solid 2.0's `@solidjs/compiler` for
 * the compiled DOM fallback entries (`index.js` and `dev.js`).
 */
function solid2CompilerPlugin(dev: boolean): EsbuildPlugin {
  return {
    name: 'solid-2-compiler',
    setup(build) {
      build.onLoad({ filter: /\.[jt]sx$/ }, async (args) => {
        const source = await readFile(args.path, 'utf8');
        const result = await transformAsync(source, {
          filename: args.path,
          generate: 'dom',
          dev,
          moduleName: '@solidjs/web',
        });
        return {
          contents: result.code,
          loader: args.path.endsWith('.tsx') ? 'ts' : 'js',
        };
      });
    },
  };
}

const EXTERNAL = ['solid-js', '@solidjs/web', 'isolated-vm'];

function createBuildEntry(opts: {
  name: 'index' | 'dev';
  jsx: boolean;
  dev: boolean;
}): Options {
  const sdkEnv = getSdkEnv();
  const outDir = getSdkOutputPath();
  const isNode = sdkEnv === 'node';

  return {
    entry: { [opts.name]: 'solid-index.tsx' },
    format: ['esm'],
    outDir,
    target: 'esnext',
    clean: false,
    splitting: false,
    sourcemap: false,
    dts: false,
    external: EXTERNAL,
    outExtension: () => ({ js: opts.jsx ? '.jsx' : '.js' }),
    esbuildPlugins: [
      uppercaseContextExportsPlugin(),
      esbuildOutputGenerator({
        pointTo: 'full-input',
        format: 'js',
      }) as EsbuildPlugin,
      ...(opts.jsx ? [] : [solid2CompilerPlugin(opts.dev)]),
    ],
    esbuildOptions(esbuildOptions) {
      esbuildOptions.platform = isNode ? 'node' : 'browser';
      esbuildOptions.jsx = 'preserve';
      esbuildOptions.define = {
        ...esbuildOptions.define,
        'process.env.NODE_ENV': JSON.stringify(
          opts.dev ? 'development' : 'production'
        ),
      };
      if (!opts.dev) {
        esbuildOptions.drop = ['console', 'debugger'];
      }
    },
  };
}

export default defineConfig(() => {
  const sdkEnv = getSdkEnv();
  const configs: Options[] = [
    createBuildEntry({ name: 'index', jsx: true, dev: false }),
    createBuildEntry({ name: 'dev', jsx: true, dev: true }),
    createBuildEntry({ name: 'index', jsx: false, dev: false }),
    createBuildEntry({ name: 'dev', jsx: false, dev: true }),
  ];

  // Emit shared TypeScript declarations once (avoid parallel race across node/edge/browser builds)
  if (sdkEnv === 'browser') {
    configs.push({
      entry: { index: 'solid-index.tsx' },
      outDir: 'dist',
      format: ['esm'],
      dts: { only: true },
      external: EXTERNAL,
    });
  }

  return configs;
});
