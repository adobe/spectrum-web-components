/**
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import postcssToken from '@adobe/postcss-token';
import { globalElementCSS } from '@adobe/vite-global-elements-css';
import autoprefixer from 'autoprefixer';
import { existsSync } from 'fs';
import { readFile, writeFile } from 'fs/promises';
import { glob } from 'glob';
import { basename, resolve } from 'path';
import postcss from 'postcss';
import postcssPresetEnv from 'postcss-preset-env';
import type { Plugin, PluginOption, UserConfig } from 'vite';
import { defaultClientConditions, defineConfig } from 'vite';
import litCss from 'vite-plugin-lit-css';

const postcssPlugins = [
  postcssToken({ prefix: 'swc' }),
  autoprefixer(),
  postcssPresetEnv({
    stage: 2,
    features: {
      'nesting-rules': false,
      'custom-properties': false,
      'light-dark-function': false,
      'logical-properties-and-values': false,
      'is-pseudo-class': false,
      'cascade-layers': false,
      'dir-pseudo-class': false,
    },
  }),
];

/**
 * Processes stylesheets/ CSS through PostCSS and writes them to dist/.
 * Skips `stylesheets/_lit-styles/**` — those files are imported into component
 * `static styles` arrays via `vite-plugin-lit-css` and should not also
 * ship as standalone CSS in `dist/`.
 */
function processStylesheets(): Plugin {
  return {
    name: 'process-stylesheets',
    apply: 'build',
    async closeBundle() {
      const processor = postcss(postcssPlugins);
      for (const file of glob.sync(resolve(__dirname, 'stylesheets/**/*.css'), {
        ignore: [resolve(__dirname, 'stylesheets/_lit-styles/**/*.css')],
      })) {
        const dest = resolve(__dirname, 'dist', basename(file));
        const result = await processor.process(await readFile(file, 'utf-8'), {
          from: file,
          to: dest,
        });
        // Stylesheets are flattened into dist/ root, so a source `@import`
        // written relative to its subfolder (e.g. global/../link.css) must be
        // rewritten to a sibling reference. Skip absolute and remote URLs.
        const css = result.css.replace(
          /@import\s+url\((['"]?)([^'")]+)\1\)/g,
          (match, quote, url) =>
            /^(?:[a-z]+:)?\/\//i.test(url) || url.startsWith('/')
              ? match
              : `@import url(${quote}./${basename(url)}${quote})`
        );
        await writeFile(dest, css);
        await writeFile(`${dest}.d.ts`, 'export {};\n');
      }
    },
  };
}

// Match case-sensitively on every platform; glob ignores case on macOS by
// default, so `[A-Z]*.ts` would also pick up lowercase helper modules there.
const sourceFiles = (pattern: string, options: { ignore?: string[] } = {}) =>
  glob.sync(resolve(__dirname, pattern), { nocase: false, ...options });

// Barrels are `<name>.ts` files that sit next to a `<name>/` directory and
// re-export its public API (for example `components/badge.ts`).
const barrels = (pattern: string) =>
  sourceFiles(pattern).filter((file) => existsSync(file.replace(/\.ts$/, '')));

// `yarn build` runs two library builds into `dist/`, as core does. The default
// (production) build replaces `process.env.NODE_ENV` with "production", so
// dev-mode warning calls and their messages are removed and the output never
// references `process`. `--mode development` then adds `*.dev.js` files that
// keep them, and the `development` export condition selects them. Storybook
// (its CLI sets `STORYBOOK`) and Vitest keep `process.env.NODE_ENV` as is.
export default defineConfig(async ({ command, mode }) => {
  const isBuild = command === 'build';
  const libBuild = isBuild && !process.env.STORYBOOK;
  const development = libBuild && mode === 'development';
  const suffix = development ? '.dev' : '';
  const buildOnlyPlugins: PluginOption[] = [];

  // The development build only adds `*.dev.js` files; the stylesheets,
  // declarations, and global element CSS come from the production build.
  if (isBuild && !development) {
    const { default: dts } = await import('vite-plugin-dts');
    buildOnlyPlugins.push(
      processStylesheets(),
      dts({
        // Only the published entry folders; not Storybook, tests, or config.
        include: [
          'components/**/*.ts',
          'patterns/**/*.ts',
          'registry/**/*.ts',
          // Declares the `*.css` modules; not emitted.
          'vite-env.d.ts',
        ],
        exclude: [
          '**/*.test.ts',
          '**/*.spec.ts',
          '**/*.stories.ts',
          '**/*.vrt.ts',
          '**/stories/**',
          '**/test/**',
        ],
        outDir: 'dist',
      })
    );
  }

  const config: UserConfig = {
    ...(libBuild
      ? {
          define: {
            'process.env.NODE_ENV': JSON.stringify(
              development ? 'development' : 'production'
            ),
          },
        }
      : {}),
    plugins: [
      ...(development
        ? []
        : [
            globalElementCSS({
              elements: [
                { component: 'button', textElements: ['label'] },
                { component: 'action-button', textElements: ['label'] },
              ],
            }),
          ]),
      litCss({
        exclude: [
          './stylesheets/*.css',
          './stylesheets/global/**/*.css',
          './stylesheets/typography/**/*.css',
          // Storybook imports these for their side effects, as global stylesheets.
          './.storybook/**/*.css',
        ],
      }),
      ...buildOnlyPlugins,
    ],
    // Storybook's `staticDirs: ['../public', ...]` (.storybook/main.ts) already copies
    // this package's public/ directory into the Storybook build output. Vite's own
    // built-in publicDir copy is redundant with that and, run right after it against the
    // same output directory, throws EEXIST on the pre-existing nested directories. It
    // also has no reason to bundle public/ (Storybook-only static assets) into the
    // library's published dist/.
    publicDir: false,
    css: {
      transformer: 'postcss',
      postcss: {
        plugins: postcssPlugins,
      },
    },
    build: {
      ...(isBuild
        ? {
            lib: {
              entry: [
                ...sourceFiles('components/*/[A-Z]*.ts'),
                ...sourceFiles('components/*/*/[A-Z]*.ts', {
                  ignore: ['**/stories/**', '**/test/**'],
                }),
                ...sourceFiles('patterns/*/*/[A-Z]*.ts'),
                ...sourceFiles('patterns/*/*/*/[A-Z]*.ts', {
                  ignore: ['**/stories/**', '**/test/**'],
                }),
                ...barrels('components/*.ts'),
                ...sourceFiles('components/*/swc-*.ts'),
                ...barrels('patterns/*/*.ts'),
                ...sourceFiles('patterns/*/*/swc-*.ts'),
                ...barrels('patterns/*/*/*.ts'),
                ...sourceFiles('patterns/*/*/*/swc-*.ts'),
                resolve(__dirname, 'registry/index.ts'),
              ].reduce(
                (entries, file) => {
                  const name = file
                    .replace(resolve(__dirname) + '/', '')
                    .replace('.ts', '');
                  (entries as Record<string, string>)[name] = file;
                  return entries;
                },
                {} as Record<string, string>
              ),
              formats: ['es'],
            },
          }
        : {}),
      rollupOptions: {
        external: (id) => {
          return (
            id === 'lit' ||
            id.startsWith('lit/') ||
            id.startsWith('@lit/') ||
            id.startsWith('@lit-labs/') ||
            id.startsWith('@adobe/spectrum-wc-core/') ||
            // Icons are a dependency, not part of this bundle: inlining them
            // would register `swc-icon-*` elements a second time when a page
            // also loads `@adobe/spectrum-wc-icons`.
            id.startsWith('@adobe/spectrum-wc-icons/')
          );
        },
        output: {
          preserveModules: true,
          preserveModulesRoot: '.',
          // Emit CSS modules as `<name>.css.js` so they don't collide with the
          // same-named `.ts` module (which would yield `<name>2.js`).
          entryFileNames: ({ facadeModuleId }) =>
            facadeModuleId?.split('?')[0].endsWith('.css')
              ? `[name].css${suffix}.js`
              : `[name]${suffix}.js`,
          chunkFileNames: `[name]${suffix}.js`,
        },
      },
      target: 'es2018',
      cssMinify: 'esbuild',
      sourcemap: true,
      // The development build runs second and adds to the production output.
      emptyOutDir: !development,
      outDir: 'dist',
    },
    resolve: {
      // The gen2 packages resolve through their `exports` maps. The `source`
      // condition points them at TypeScript source, so the library build,
      // Storybook, and Vitest need no prior build of core or icons, and an
      // import that isn't exported fails here as it would for consumers.
      conditions: ['source', ...defaultClientConditions],
      alias: [
        {
          find: /^@swc-test-helpers\/dom$/,
          replacement: resolve(__dirname, '../../test/helpers/dom/index.ts'),
        },
        {
          find: /^@swc-test-helpers\/playwright$/,
          replacement: resolve(
            __dirname,
            '../../test/helpers/playwright/index.ts'
          ),
        },
        {
          find: '@adobe/postcss-token',
          replacement: resolve(__dirname, '../tools/postcss-token'),
        },
        {
          find: '@adobe/swc-tokens',
          replacement: resolve(__dirname, '../tools/swc-tokens'),
        },
        {
          find: '@adobe/vite-global-elements-css',
          replacement: resolve(__dirname, '../tools/vite-global-elements-css'),
        },
      ],
    },
    server: {
      fs: {
        // Allow Vite to serve dependencies hoisted to workspace and repo roots.
        allow: [
          resolve(__dirname, '..'),
          resolve(__dirname, '../..'),
          resolve(__dirname, '../../..'),
        ],
      },
    },
    esbuild: {
      target: 'es2018',
    },
  };

  return config;
});
