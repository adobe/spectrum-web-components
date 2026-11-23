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
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import { BaseSequencer } from 'vitest/node';

import viteConfig from './vite.config.ts';

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Distributes test files across Vitest `--shard` buckets using greedy
 * longest-processing-time-first (LPT) bin-packing weighted by file size.
 *
 * Vitest's default sequencer hashes paths with SHA-1 and slices contiguous
 * ranges, which can cluster multiple large test suites (e.g. prompt-field,
 * tabs, radio-group) onto a single WebKit shard. Weighting by file size keeps
 * every shard deterministically balanced with zero external timing state.
 */
class SizeBalancedSequencer extends BaseSequencer {
  async shard(files) {
    const { config } = this.ctx;
    const { index, count } = config.shard;

    const weighted = files.map((spec) => {
      let size = 1;
      try {
        size = fs.statSync(spec.moduleId).size || 1;
      } catch {
        // Virtual or generated modules fall back to unit weight.
      }
      const key = `${spec.project.name}:${path.relative(config.root, spec.moduleId).replace(/\\/g, '/')}`;
      return { spec, size, key };
    });

    weighted.sort((a, b) => b.size - a.size || a.key.localeCompare(b.key));

    const buckets = Array.from({ length: count }, () => ({
      total: 0,
      items: [],
    }));

    for (const entry of weighted) {
      let lightest = buckets[0];
      for (let i = 1; i < buckets.length; i++) {
        if (buckets[i].total < lightest.total) {
          lightest = buckets[i];
        }
      }
      lightest.items.push(entry.spec);
      lightest.total += entry.size;
    }

    return buckets[index - 1].items;
  }
}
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

// .vrt.ts stories are authored for Chromatic snapshots, which
// runs their play functions itself; keep them out of Vitest.
// `**` doesn't match `..`, so sibling packages (icons) need
// their own pattern.
const storybookExcludes = [
  ...configDefaults.exclude,
  '**/*.vrt.ts',
  '../**/*.vrt.ts',
  // Linux WebKit CI runs toast in a separate headless command. The headed
  // command sets this so those files are not collected twice.
  ...(process.env.VITEST_SKIP_TOAST === '1' ? ['components/toast/**'] : []),
];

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

const resolvedViteConfig = await viteConfig({
  command: 'serve',
  mode: process.env.MODE ?? 'test',
});

export default mergeConfig(
  resolvedViteConfig,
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
      sequence: {
        sequencer: SizeBalancedSequencer,
      },
      // See browserMemoryLimits.
      ...browserMemoryLimits,
      // JUnit reporter for CI test results
      reporters: process.env.CI
        ? [
            'default',
            [
              'junit',
              {
                outputFile:
                  process.env.VITEST_JUNIT_OUTPUT ?? './test-results/junit.xml',
              },
            ],
          ]
        : ['default'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html'],
        allowExternal: true,
        reportOnFailure: true,
        include: [
          'components/**/*.{ts,js}',
          '**/packages/core/components/**/*.{ts,js}',
          '**/packages/core/controllers/**/*.{ts,js}',
          '**/packages/core/element/*.{ts,js}',
          '**/packages/core/mixins/*.{ts,js}',
          '**/packages/core/utils/*.{ts,js}',
        ],
        exclude: [
          '**/test/helpers/**',
          '**/*.test.ts',
          '**/*.stories.ts',
          '**/*.vrt.ts',
          '**/test/vrt/**',
          '**/.storybook/**',
          '**/utils/**',
          '**/node_modules/**',
          '**/dist/**',
          '**/*.d.ts',
        ],
        thresholds: {
          // Automatically ratchet thresholds upward when coverage improves.
          // Uses Math.floor to avoid noisy decimal diffs in the config.
          autoUpdate: (value) => Math.floor(value),

          // SWC component implementations
          'components/**/*.{ts,js}': {
            lines: 99,
            functions: 99,
            statements: 99,
          },

          // Threshold globs match paths relative to this package's root, so
          // core files resolve as `../core/...`. A `**/packages/core/...` glob
          // matches nothing and passes silently.

          // Core component logic
          '../core/components/**/*.{ts,js}': {
            lines: 95,
            functions: 94,
            statements: 95,
          },

          // Shared controllers, element, mixins, and utils
          '../core/controllers/**/*.{ts,js}': {
            lines: 87,
            functions: 85,
            statements: 87,
          },
          '../core/element/*.{ts,js}': {
            lines: 94,
            functions: 100,
            statements: 94,
          },
          '../core/mixins/*.{ts,js}': {
            lines: 95,
            functions: 97,
            statements: 95,
          },
          '../core/utils/*.{ts,js}': {
            lines: 70,
            functions: 70,
            statements: 70,
          },
        },
      },
      projects: [
        {
          extends: true,
          plugins: [
            storybookTest({
              configDir: path.join(dirname, '.storybook'),
              storybookScript: 'yarn storybook',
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
              // Keep the Vite aliases from `vite.config.ts` for Storybook/Vitest.
              // Without these, imports can resolve to built output and/or be excluded from coverage.
              '@adobe/spectrum-wc-core': path.resolve(dirname, '../core'),
              '@adobe/spectrum-wc-icons': path.resolve(dirname, '../icons/src'),
              '@adobe/spectrum-wc/components': path.resolve(
                dirname,
                './components'
              ),
              '@adobe/spectrum-wc/patterns': path.resolve(
                dirname,
                './patterns'
              ),
              '@adobe/spectrum-wc/registry': path.resolve(
                dirname,
                './registry'
              ),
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
            setupFiles: ['./.storybook/vitest.setup.ts'],
            exclude: storybookExcludes,
            browser: {
              enabled: true,
              provider: playwright(
                browserChannel
                  ? { launchOptions: { channel: browserChannel } }
                  : undefined
              ),
              headless: true,
              instances: resolvedBrowserInstances,
              commands: {
                // Lets `.storybook/vitest.setup.ts` run each axe scan with
                // reduced motion and every play function without it.
                emulateReducedMotion: async ({ page }, reduce) => {
                  await page.emulateMedia({
                    reducedMotion: reduce ? 'reduce' : 'no-preference',
                  });
                },
              },
            },
            globals: true,
          },
        },
        // Below is what AI recommended but I noticed all of our tools also use
        // a node environment for their tests. So I wanted to leave this here to
        // modify so all our tools and utils can use a node environment for their tests.
        //
        // Slot for pure-logic Node tests in `@adobe/spectrum-wc-core`
        // (controllers, mixins, utils) that do not need a browser. These are
        // ~100x cheaper to run than the storybook project and are the right
        // home for any test that does not render Lit elements or dispatch DOM
        // events. The `include` glob is intentionally narrow so the project
        // is inert until a `__unit__/` directory exists alongside the source
        // being tested.
        //
        // Run a subset with: `vitest --project core-unit`
        //
        // To activate, drop a test at e.g.
        //   gen2/packages/core/utils/test/__unit__/language-resolution.test.ts
        // and uncomment this block.
        //
        // {
        //   extends: true,
        //   test: {
        //     name: 'core-unit',
        //     environment: 'node',
        //     include: ['../core/**/test/__unit__/*.test.ts'],
        //     browser: { enabled: false },
        //   },
        // },
      ],
    },
    compilerOptions: {
      types: ['@vitest/browser/providers/playwright'],
    },
  })
);
