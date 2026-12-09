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

import { expect, test as base } from '@playwright/test';

type StoryChecksWindow = {
  __swcStoryChecks?: {
    take(expectedWarnings?: readonly string[]): Promise<string[]>;
  };
};

/**
 * Playwright `test` for gen2 specs. After each test that opened a story, it
 * fails on dev-mode warnings the story didn't declare and on broken dev-mode
 * invariants, the same checks Vitest runs (see
 * `gen2/packages/swc/.storybook/helpers/story-checks.ts`). Import `test` and
 * `expect` from `@swc-test-helpers/playwright`, not from `@playwright/test`.
 *
 * A spec whose fixture markup triggers a warning on purpose declares its code
 * with `test.use({ expectedWarnings: ['SWC-…'] })`, like a story's
 * `parameters.expectedWarnings`. The checks wait for a timer task, so a spec
 * that pauses `page.clock` resumes it before it ends.
 */
export const test = base.extend<{
  expectedWarnings: string[];
  storyChecks: void;
}>({
  expectedWarnings: [[], { option: true }],
  storyChecks: [
    async ({ page, expectedWarnings }, use) => {
      await use();
      if (!page.url().includes('/iframe.html')) {
        return;
      }
      const problems = await page.evaluate((expected) => {
        const checks = (window as unknown as StoryChecksWindow)
          .__swcStoryChecks;
        return checks ? checks.take(expected) : null;
      }, expectedWarnings);
      expect(
        problems,
        'The story checks are missing: serve Storybook with dev mode on (not a NODE_ENV=production build).'
      ).not.toBeNull();
      expect(problems, (problems ?? []).join('\n')).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
