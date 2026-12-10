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
import autoprefixer from 'autoprefixer';
import { glob } from 'glob';
import { resolve } from 'path';
import postcssPresetEnv from 'postcss-preset-env';
import { defaultClientConditions, defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import litCss from 'vite-plugin-lit-css';

// Match swc's stylesheet pipeline so `token()` in src/stylesheets/icon-base.css (a copy of
// swc's _lit-styles/icon-base.css; see scripts/copy-icon-base-styles.mjs) resolves.
// vite-plugin-lit-css wraps Vite's css-post transform, so these run on the lit-css
// import too.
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

const srcRoot = resolve(__dirname, 'src');

export default defineConfig({
  plugins: [
    litCss(),
    dts({
      include: ['src/**/*.ts'],
      exclude: [
        '**/*.test.ts',
        '**/*.spec.ts',
        '**/*.stories.ts',
        '**/*.vrt.ts',
      ],
      entryRoot: 'src',
      outDir: 'dist',
    }),
  ],
  css: {
    transformer: 'postcss',
    postcss: {
      plugins: postcssPlugins,
    },
  },
  build: {
    lib: {
      // Every generated function, element, and the two barrels is an entry so each icon
      // is a standalone module (per-icon tree-shaking).
      entry: glob
        .sync(resolve(srcRoot, '*.ts'))
        .filter((file) => !file.endsWith('.d.ts')),
      formats: ['es'],
    },
    rollupOptions: {
      external: (id) => {
        return (
          id === 'lit' ||
          id.startsWith('lit/') ||
          id.startsWith('@lit/') ||
          id.startsWith('@adobe/spectrum-wc-core/')
        );
      },
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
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
    // Match swc: core resolves through its `exports` map to source (the
    // `source` condition), and the token tooling resolves to source.
    conditions: ['source', ...defaultClientConditions],
    alias: [
      {
        find: '@adobe/postcss-token',
        replacement: resolve(__dirname, '../tools/postcss-token'),
      },
      {
        find: '@adobe/swc-tokens',
        replacement: resolve(__dirname, '../tools/swc-tokens'),
      },
    ],
  },
  esbuild: {
    target: 'es2018',
  },
});
