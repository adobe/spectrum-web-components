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

/**
 * The window property the axe test-runner sets before Storybook loads. See
 * `prepare` in `.storybook/test-runner.ts`.
 */
const AXE_TEST_RUNNER_FLAG = '__SWC_AXE_TEST_RUNNER__';

/** Whether the Storybook preview runs under the axe test-runner. */
export const isAxeTestRunner = (): boolean =>
  typeof window !== 'undefined' &&
  (window as unknown as Record<string, unknown>)[AXE_TEST_RUNNER_FLAG] === true;
