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

import {
  devices,
  PlaywrightTestProject,
  type PlaywrightTestConfig,
} from '@playwright/test';

const reportOutputFolder = 'gen2/test/playwright-a11y/report';
const junitOutputFile = 'gen2/test/playwright-a11y/results/junit.xml';

export const a11yReporter = (
  isCI: boolean
): PlaywrightTestConfig['reporter'] =>
  isCI
    ? [
        ['html', { outputFolder: reportOutputFolder }],
        ['junit', { outputFile: junitOutputFile }],
        ['list'],
      ]
    : [['html', { outputFolder: reportOutputFolder }], ['list']];

export const a11yUse: PlaywrightTestConfig['use'] = {
  trace: 'on-first-retry',
  screenshot: 'only-on-failure',
};

export const firstGenA11yProject: PlaywrightTestProject = {
  name: '1st-gen',
  testDir: './1st-gen/',
  testMatch: '**/packages/*/test/**/*.a11y.spec.ts',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:8080',
  },
};

export const gen2A11yProject: PlaywrightTestProject = {
  name: 'gen2',
  testDir: './gen2/',
  testMatch: [
    '**/packages/swc/components/*/test/**/*.a11y.spec.ts',
    // Ungrouped patterns, such as Forms.
    '**/packages/swc/patterns/*/test/**/*.a11y.spec.ts',
    // Grouped patterns, such as AI Toolkit.
    '**/packages/swc/patterns/*/*/test/**/*.a11y.spec.ts',
    '**/packages/icons/test/**/*.a11y.spec.ts',
    // Docs page blocks, such as API tables.
    '**/packages/swc/.storybook/blocks/test/**/*.a11y.spec.ts',
  ],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:6006',
  },
};

export const firstGenStorybookServer: PlaywrightTestConfig['webServer'] = {
  command: 'cd 1st-gen && yarn storybook',
  port: 8080,
  reuseExistingServer: !process.env.CI,
  timeout: 120 * 1000,
};

// In CI, serve a prebuilt Storybook so test workers hit static assets instead
// of a Vite dev server. The dev server's lazy compilation + WebSocket reloads
// caused 30s timeouts on `customElements.whenDefined` when 8 workers hit cold
// modules in parallel. CI jobs must run `storybook:build` before invoking
// Playwright (see `.circleci/config.yml`). Locally we keep the dev server for
// fast iteration.
export const gen2ComponentsOnlyStorybookServer: PlaywrightTestConfig['webServer'] =
  {
    command: process.env.CI
      ? 'npx http-server gen2/packages/swc/storybook-static -p 6006 --silent'
      : 'cd gen2/packages/swc && SWC_STORYBOOK_MODE=ci-a11y yarn storybook',
    port: 6006,
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  };
