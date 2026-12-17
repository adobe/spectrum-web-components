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

interface SkippableContext {
  skip(note?: string): never;
}

/**
 * Stops the current play test and reports it as **skipped** with `reason`
 * when `condition` is true. Use it instead of an early `return`, which
 * reports a test that checked nothing as passed.
 *
 * Under Vitest it calls the running test's `skip()` (the storybook project's
 * `vitest-context-setup.ts` exposes the context). In the dev Storybook it
 * throws, so the story shows why it didn't run.
 *
 * @param condition - Skip when true, for example a missing platform feature.
 * @param reason - Why the test can't run, shown in the test report.
 */
export function skipTestIf(condition: boolean, reason: string): void {
  if (!condition) {
    return;
  }
  const context = (globalThis as Record<symbol, unknown>)[
    Symbol.for('swc.vitest.testContext')
  ] as SkippableContext | undefined;
  context?.skip(reason);
  throw new Error(`Skipped: ${reason}`);
}
