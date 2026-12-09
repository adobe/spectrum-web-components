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

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Pure-logic tests for `@adobe/spectrum-wc-core` that don't need a browser:
// kernels, reducers, and controllers driven through fake hosts (happy-dom)
// and a manual clock. They run in Node, about 100x faster than the storybook
// project, so property and model-based tests can try thousands of cases, and
// StrykerJS can mutate the code they cover (its Vitest runner doesn't support
// browser mode, so `stryker.config.mjs` uses this config).
//
// Put tests in a `test/unit/` folder next to the code. Storybook's test glob
// (`.storybook/main.ts`) only reads `test/` and `stories/` folders, so these
// files never load as stories.
//
// Run with: `yarn workspace @adobe/spectrum-wc test:unit`
export default defineConfig({
  resolve: {
    alias: {
      '@swc-test-helpers/dom': path.resolve(
        dirname,
        '../../test/helpers/dom/index.ts'
      ),
      '@swc-test-helpers/unit': path.resolve(
        dirname,
        '../../test/helpers/unit/index.ts'
      ),
    },
  },
  // Node runs resolve with the server conditions; add `source` so the gen2
  // packages resolve to TypeScript source, as in the browser project.
  ssr: {
    resolve: { conditions: ['source', ...defaultServerConditions] },
  },
  test: {
    name: 'core-unit',
    root: dirname,
    environment: 'node',
    include: ['../core/**/test/unit/*.test.ts'],
    globalSetup: ['./utils/fast-check-global-setup.ts'],
    setupFiles: ['./utils/fast-check-setup.ts'],
    clearMocks: true,
    restoreMocks: true,
  },
});
