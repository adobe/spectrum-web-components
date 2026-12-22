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

// Ports are configurable so parallel checkouts on one machine don't reuse each
// other's Storybook (`reuseExistingServer` is on outside CI). The gen1 port
// applies to the static server only.
export const gen2StorybookPort = Number(
  process.env.SWC_GEN2_STORYBOOK_PORT ?? 6006
);
export const firstGenStorybookPort = Number(
  process.env.SWC_GEN1_STORYBOOK_PORT ?? 8080
);
export const gen2StorybookUrl = `http://localhost:${gen2StorybookPort}`;
export const firstGenStorybookUrl = `http://localhost:${firstGenStorybookPort}`;

// Serve prebuilt Storybooks in CI, or locally with SWC_STORYBOOK_STATIC=1
// after building them (see the accessibility testing guide).
const serveStatic = !!process.env.CI || !!process.env.SWC_STORYBOOK_STATIC;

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
    baseURL: firstGenStorybookUrl,
  },
};

const gen2TestMatch = [
  '**/packages/swc/components/*/test/**/*.a11y.spec.ts',
  // Ungrouped patterns, such as Forms.
  '**/packages/swc/patterns/*/test/**/*.a11y.spec.ts',
  // Grouped patterns, such as AI Toolkit.
  '**/packages/swc/patterns/*/*/test/**/*.a11y.spec.ts',
  '**/packages/icons/test/**/*.a11y.spec.ts',
  // Cross-component integration and conformance suites.
  '**/packages/swc/test/**/*.a11y.spec.ts',
];

export const gen2A11yProject: PlaywrightTestProject = {
  name: 'gen2',
  testDir: './gen2/',
  testMatch: gen2TestMatch,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: gen2StorybookUrl,
  },
};

// Trusted-input suites also run in Firefox and WebKit: keyboard contracts
// (`*.keyboard.a11y.spec.ts`) and the cross-component suites under
// `swc/test/`. Focus, key handling, and RTL differ between engines; ARIA
// snapshots don't, so the snapshot specs stay Chromium-only.
const crossBrowserTestMatch = [
  '**/packages/swc/components/*/test/**/*.keyboard.a11y.spec.ts',
  '**/packages/swc/test/**/*.a11y.spec.ts',
];

export const gen2FirefoxProject: PlaywrightTestProject = {
  name: 'gen2-firefox',
  testDir: './gen2/',
  testMatch: crossBrowserTestMatch,
  use: {
    ...devices['Desktop Firefox'],
    baseURL: gen2StorybookUrl,
  },
};

export const gen2WebkitProject: PlaywrightTestProject = {
  name: 'gen2-webkit',
  testDir: './gen2/',
  testMatch: crossBrowserTestMatch,
  use: {
    ...devices['Desktop Safari'],
    baseURL: gen2StorybookUrl,
  },
};

// gen1 ↔ gen2 parity: each test visits both Storybooks, so the project
// needs both servers (see `playwright.a11y.parity.config.ts`).
export const parityProject: PlaywrightTestProject<{
  gen1StorybookURL: string;
}> = {
  name: 'parity',
  testDir: './gen2/',
  testMatch: '**/packages/swc/test/parity/*.parity.spec.ts',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: gen2StorybookUrl,
    gen1StorybookURL: firstGenStorybookUrl,
  },
};

export const firstGenStorybookServer: PlaywrightTestConfig['webServer'] = {
  command: serveStatic
    ? `npx http-server 1st-gen/projects/documentation/dist/storybook -p ${firstGenStorybookPort} --silent`
    : // The gen1 dev server always uses port 8080.
      'cd 1st-gen && yarn storybook',
  port: firstGenStorybookPort,
  reuseExistingServer: !process.env.CI,
  timeout: 120 * 1000,
};

// In CI, serve a prebuilt Storybook so test workers hit static assets instead
// of a Vite dev server. The dev server's lazy compilation + WebSocket reloads
// caused 30s timeouts on `customElements.whenDefined` when 8 workers hit cold
// modules in parallel. CI jobs must run `storybook:build` before invoking
// Playwright (see `.circleci/continue_config.yml`). Locally we keep the dev
// server for fast iteration.
export const gen2ComponentsOnlyStorybookServer: PlaywrightTestConfig['webServer'] =
  {
    command: serveStatic
      ? `npx http-server gen2/packages/swc/storybook-static -p ${gen2StorybookPort} --silent`
      : `cd gen2/packages/swc && SWC_STORYBOOK_MODE=ci-a11y yarn storybook --port ${gen2StorybookPort}`,
    port: gen2StorybookPort,
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  };
