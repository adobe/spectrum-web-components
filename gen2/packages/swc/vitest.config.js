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
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';

import { replayCommands } from '../../formal/tools/replay-commands.mjs';
import viteConfig from './vite.config.ts';

const coverageThresholds = JSON.parse(
  readFileSync(new URL('./coverage-thresholds.json', import.meta.url), 'utf8')
);

const dirname = path.dirname(fileURLToPath(import.meta.url));
const allowedBrowsers = new Set(['chromium', 'firefox', 'webkit']);
const browserInstances = (process.env.VITEST_BROWSER_INSTANCES ?? 'chromium')
  .split(',')
  .map((browser) => browser.trim().toLowerCase())
  .filter((browser) => allowedBrowsers.has(browser))
  .map((browser) => ({ browser }));
const resolvedBrowserInstances =
  browserInstances.length > 0 ? browserInstances : [{ browser: 'chromium' }];

// Optional Playwright browser channel, for example `chrome`, to run the tests
// in an installed browser instead of Playwright's bundled one.
const browserChannel = process.env.VITEST_BROWSER_CHANNEL;

// Cap parallel browser contexts for memory-heavy browsers. At the default
// (CPU-count) parallelism they exceed CI's 8 GiB and get OOM-killed.
const maxWorkersByBrowser = { webkit: 2, firefox: 4 };
const singleBrowser =
  resolvedBrowserInstances.length === 1
    ? resolvedBrowserInstances[0].browser
    : undefined;
const browserMemoryLimits = maxWorkersByBrowser[singleBrowser]
  ? { maxWorkers: maxWorkersByBrowser[singleBrowser], minWorkers: 1 }
  : {};

export default mergeConfig(
  viteConfig,
  defineConfig({
    optimizeDeps: {
      exclude: ['playwright', 'playwright-core', '@playwright/test'],
    },
    test: {
      // Automatic mock hygiene between tests, per Vitest's official AI-authoring
      // guidance — prevents a class of agent-authored regressions where mocks
      // leak across tests in the same file.
      // https://vitest.dev/guide/learn/writing-tests-with-ai.html
      clearMocks: true,
      restoreMocks: true,
      // See browserMemoryLimits.
      ...browserMemoryLimits,
      // JUnit reporter for CI test results
      reporters: process.env.CI
        ? ['default', ['junit', { outputFile: './test-results/junit.xml' }]]
        : ['default'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html', 'json-summary'],
        allowExternal: true,
        reportOnFailure: true,
        // Vitest finds the files that no test loads by globbing from this
        // package, where `**` doesn't cross `..`, so core needs its relative
        // path too. It then matches each file's absolute path against the
        // whole list, which the `**/packages/core/...` forms match.
        include: [
          'components/**/*.{ts,js}',
          'patterns/**/*.{ts,js}',
          ...[
            'components/**/*.{ts,js}',
            'controllers/**/*.{ts,js}',
            'directives/**/*.{ts,js}',
            'element/*.{ts,js}',
            'mixins/*.{ts,js}',
            'utils/*.{ts,js}',
          ].flatMap((glob) => [`../core/${glob}`, `**/packages/core/${glob}`]),
        ],
        exclude: [
          '**/packages/icons/**',
          '**/*.json',
          '**/test/**',
          '**/stories/**',
          '**/*.test.ts',
          '**/*.stories.ts',
          '**/*.vrt.ts',
          '**/.storybook/**',
          '**/node_modules/**',
          '**/dist/**',
          '**/*.d.ts',
          // Pure kernels and reducers that `yarn test:formal` checks with
          // property tests, Z3 proofs, and oracle comparisons (node:test,
          // which this run doesn't measure).
          '**/packages/core/utils/{assert,branded-numbers,range-normalization,snap-to-step}.ts',
          '**/packages/core/components/popover/popover-lifecycle.ts',
          '**/packages/core/components/menu/menu-keyboard.machine.ts',
        ],
        // Aggregate thresholds per area, with branches. Values live in
        // coverage-thresholds.json, which `scripts/check-coverage.mjs` also
        // reads after the run to check per-file minimums and that every
        // glob matches files. Raise them with
        // `node scripts/check-coverage.mjs --update` after coverage improves.
        thresholds: coverageThresholds.globs,
      },
      projects: [
        {
          extends: true,
          plugins: [
            storybookTest({
              configDir: path.join(dirname, '.storybook'),
              storybookScript: 'yarn storybook --no-open',
            }),
          ],
          resolve: {
            alias: {
              '@swc-test-helpers/playwright': path.resolve(
                dirname,
                '../../test/helpers/playwright/index.ts'
              ),
              '@swc-test-helpers/dom': path.resolve(
                dirname,
                '../../test/helpers/dom/index.ts'
              ),
              // The gen2 packages resolve to source through the `source`
              // export condition set in `vite.config.ts`, not through aliases.
              '@adobe/postcss-token': path.resolve(
                dirname,
                '../tools/postcss-token'
              ),
              '@adobe/swc-tokens': path.resolve(dirname, '../tools/swc-tokens'),
              // Prevent Vite from trying to bundle Node.js built-ins
              crypto: false,
              fs: false,
              path: false,
              os: false,
              util: false,
              stream: false,
              buffer: false,
              events: false,
            },
          },
          optimizeDeps: {
            exclude: [
              'storybook',
              'playwright',
              'playwright-core',
              '@playwright/test',
              'chromium-bidi',
            ],
          },
          test: {
            name: 'storybook',
            // .vrt.ts stories are authored for Chromatic snapshots, which
            // runs their play functions itself; keep them out of Vitest.
            // `**` doesn't match `..`, so sibling packages (icons) need
            // their own pattern.
            exclude: [
              ...configDefaults.exclude,
              '**/*.vrt.ts',
              '../**/*.vrt.ts',
            ],
            globalSetup: ['./utils/fast-check-global-setup.ts'],
            setupFiles: [
              './utils/fast-check-setup.ts',
              './utils/vitest-context-setup.ts',
            ],
            browser: {
              enabled: true,
              provider: playwright(
                browserChannel
                  ? { launchOptions: { channel: browserChannel } }
                  : undefined
              ),
              headless: true,
              instances: resolvedBrowserInstances,
            },
            globals: true,
          },
        },
        // Replays the Quint model traces against the real components
        // (`gen2/formal/replay`). The global setup writes the traces to the
        // gitignored `gen2/formal/traces` first. Run it with
        // `yarn test:formal:replay`; see `gen2/formal/README.md`.
        {
          extends: true,
          test: {
            name: 'formal-replay',
            dir: path.resolve(dirname, '../../formal/replay'),
            globalSetup: [
              path.resolve(dirname, '../../formal/tools/quint.mjs'),
            ],
            include: ['**/*.test.ts'],
            browser: {
              enabled: true,
              provider: playwright(
                browserChannel
                  ? { launchOptions: { channel: browserChannel } }
                  : undefined
              ),
              headless: true,
              // Copies: Vitest names each instance object after its project.
              instances: resolvedBrowserInstances.map((instance) => ({
                ...instance,
              })),
              commands: replayCommands,
            },
          },
        },
        // Node tests for core logic; see vitest.unit.config.js.
        './vitest.unit.config.js',
      ],
    },
    compilerOptions: {
      types: ['@vitest/browser/providers/playwright'],
    },
  })
);
