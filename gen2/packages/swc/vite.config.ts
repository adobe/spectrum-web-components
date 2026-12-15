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
import { readFile, writeFile } from 'fs/promises';
import { glob } from 'glob';
import { basename, resolve } from 'path';
import postcss from 'postcss';
import postcssPresetEnv from 'postcss-preset-env';
import type { Plugin, PluginOption, UserConfig } from 'vite';
import { defineConfig } from 'vite';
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

export default defineConfig(async ({ command }) => {
  const isBuild = command === 'build';
  const buildOnlyPlugins: PluginOption[] = [];

  if (isBuild) {
    const { default: dts } = await import('vite-plugin-dts');
    buildOnlyPlugins.push(
      processStylesheets(),
      dts({
        include: ['**/*.ts'],
        exclude: [
          '**/*.test.ts',
          '**/*.spec.ts',
          '**/*.stories.ts',
          '**/*.vrt.ts',
        ],
        outDir: 'dist',
        beforeWriteFile: (filePath, content) => {
          return {
            filePath,
            content: content
              // @todo: figure out why this is needed (type imports are becoming
              // relative instead of targeting the @adobe/spectrum-wc-core package)
              // this fixes it e.g. ../../../core/... or ../core/... -> @adobe/spectrum-wc-core/...
              .replace(/(\.\.\/)+core\//g, '@adobe/spectrum-wc-core/'),
          };
        },
      })
    );
  }

  const config: UserConfig = {
    plugins: [
      globalElementCSS({
        elements: [
          { component: 'button', textElements: ['label'] },
          { component: 'action-button', textElements: ['label'] },
        ],
      }),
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
                ...glob.sync(resolve(__dirname, 'components/*/index.ts')),
                ...glob.sync(resolve(__dirname, 'components/*/swc-*.ts')),
                ...glob.sync(resolve(__dirname, 'patterns/*/*/index.ts')),
                ...glob.sync(resolve(__dirname, 'patterns/*/*/swc-*.ts')),
                ...glob.sync(resolve(__dirname, 'patterns/*/*/*/index.ts')),
                ...glob.sync(resolve(__dirname, 'patterns/*/*/*/swc-*.ts')),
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
              ? '[name].css.js'
              : '[name].js',
          chunkFileNames: '[name].js',
        },
      },
      target: 'es2018',
      cssMinify: 'esbuild',
      sourcemap: true,
      emptyOutDir: true,
      outDir: 'dist',
    },
    resolve: {
      // Needed for Storybook to work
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
          find: '@adobe/spectrum-wc-core',
          replacement: resolve(__dirname, '../core'),
        },
        // Workflow icon imports (e.g. `@adobe/spectrum-wc-icons/swc-icon-checkmark.js`)
        // resolve to the icons package source, mirroring its published `./*.js`
        // export (`./dist/*.js`) without requiring a prior build. Kept above the
        // `@adobe/spectrum-wc` short-form alias; the alias matcher requires a `/`
        // boundary, so `-icons` never collides with `@adobe/spectrum-wc`.
        {
          find: '@adobe/spectrum-wc-icons',
          replacement: resolve(__dirname, '../icons/src'),
        },
        // Long-form imports (e.g. `@adobe/spectrum-wc/components/badge/swc-badge.js`)
        // resolve directly to the source under `./components`. This must come before
        // the short-form alias below so the more specific prefix wins.
        {
          find: '@adobe/spectrum-wc/components',
          replacement: resolve(__dirname, 'components'),
        },
        // Pattern imports (e.g. `@adobe/spectrum-wc/patterns/ai-toolkit/response-status`)
        // resolve to `./patterns`, mirroring the published `./patterns/*` export.
        {
          find: '@adobe/spectrum-wc/patterns',
          replacement: resolve(__dirname, 'patterns'),
        },
        // The scoped registry entry (`@adobe/spectrum-wc/registry`) lives outside
        // `./components`, mirroring the published `./registry` export.
        {
          find: '@adobe/spectrum-wc/registry',
          replacement: resolve(__dirname, 'registry'),
        },
        // Short-form imports (e.g. `@adobe/spectrum-wc/badge`) point at the source
        // package layout under `./components`, mirroring the published package's
        // `./*` export which resolves to `./dist/components/*/index.js`.
        {
          find: '@adobe/spectrum-wc',
          replacement: resolve(__dirname, 'components'),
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
