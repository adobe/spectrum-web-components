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

const coverageThresholds = JSON.parse(
  fs.readFileSync(
    new URL('./coverage-thresholds.json', import.meta.url),
    'utf8'
  )
);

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
              './.storybook/vitest.setup.ts',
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
        // Node tests for core logic; see vitest.unit.config.js.
        './vitest.unit.config.js',
      ],
    },
    compilerOptions: {
      types: ['@vitest/browser/providers/playwright'],
    },
  })
);
