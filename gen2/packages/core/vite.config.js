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
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

import { getEntries } from './tools/entries.js';

// Two builds share `dist/`. The default (production) build replaces
// `process.env.NODE_ENV` with "production", so dev-mode code is removed and the
// output never references `process`. `--mode development` writes `*.dev.js`
// files that keep dev-mode warnings, and the `development` export condition
// selects them (see `tools/entries.js` and the dev mode warnings guide).
export default defineConfig(({ mode }) => {
  const development = mode === 'development';
  const suffix = development ? '.dev' : '';
  return {
    define: {
      'process.env.NODE_ENV': JSON.stringify(
        development ? 'development' : 'production'
      ),
    },
    plugins: development
      ? []
      : [
          dts({
            include: ['**/*.ts'],
            exclude: ['**/*.test.ts', '**/*.stories.ts'],
            outDir: 'dist',
            insertTypesEntry: true,
          }),
        ],
    build: {
      lib: {
        entry: getEntries(),
        formats: ['es'],
      },
      rollupOptions: {
        external: (id) => {
          return (
            id === 'lit' ||
            id.startsWith('lit/') ||
            id.startsWith('@lit/') ||
            id.startsWith('@lit-labs/') ||
            id.startsWith('@floating-ui/') ||
            id === 'colorjs.io' ||
            id.startsWith('colorjs.io/') ||
            id.startsWith('@adobe/spectrum-wc-core/')
          );
        },
        output: {
          preserveModules: true,
          preserveModulesRoot: '.',
          entryFileNames: `[name]${suffix}.js`,
          chunkFileNames: `[name]${suffix}.js`,
        },
      },
      target: 'es2018',
      sourcemap: true,
      // The development build runs second and adds to the production output.
      emptyOutDir: !development,
      outDir: 'dist',
    },
    esbuild: {
      target: 'es2018',
    },
  };
});
