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
 * Story checks: every story and test fails on a dev-mode warning it didn't
 * declare and on a broken dev-mode invariant. The project-level `beforeEach`
 * starts collecting, and `afterEach` throws under Vitest. Playwright specs
 * call `window.__swcStoryChecks.take()` after each test through the shared
 * fixture in `gen2/test/helpers/playwright/fixtures.ts`.
 *
 * Story parameters:
 *
 * - `expectedWarnings`: the warning codes the story emits on purpose, such as
 *   `['SWC-ENUM-INVALID']`. Warnings captured by `withWarningSpy()` or
 *   `setupSwcWarningSpy()` never reach the checks, so a test that asserts on
 *   a warning with a spy doesn't need to declare it.
 * - `invariants.disable`: invariant codes to skip, each with the reason, such
 *   as `{ 'INV-ROVING': 'Demo of an empty menu' }`.
 *
 * Everything here is dev-only; production Storybook builds remove it.
 */

import type { StoryContext } from '@storybook/web-components';

import {
  collectInvariantViolations,
  formatInvariantViolations,
  installInvariantMonitor,
  type InvariantCode,
  type InvariantMonitor,
  type InvariantViolation,
} from '@adobe/spectrum-wc-core/utils/dev-invariants.js';
import type { SWCWarningCode } from '@adobe/spectrum-wc-core/utils/dev-validation.js';

export type StoryChecksParameters = {
  expectedWarnings?: readonly SWCWarningCode[];
  invariants?: {
    disable?: Partial<Record<InvariantCode, string>>;
  };
};

type CollectingState = {
  warnings: SWCWarning[];
  monitor: InvariantMonitor;
  parameters: StoryChecksParameters;
};

export type StoryChecks = {
  /**
   * Waits for pending updates, then returns the problems found since the
   * story rendered (or since the last call) and clears them. Warnings whose
   * code is in `expectedWarnings` or in the story's
   * `parameters.expectedWarnings` aren't problems.
   */
  take(expectedWarnings?: readonly string[]): Promise<string[]>;
};

declare global {
  interface Window {
    __swcStoryChecks?: StoryChecks;
  }
}

let state: CollectingState | undefined;

/**
 * Waits for a task and for every pending component update in the document,
 * so the checks see settled state and batched warnings are flushed.
 */
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  const pending: Promise<unknown>[] = [];
  const visit = (root: Document | ShadowRoot): void => {
    for (const element of root.querySelectorAll('*')) {
      const { updateComplete } = element as { updateComplete?: unknown };
      if (updateComplete instanceof Promise) {
        pending.push(updateComplete);
      }
      if (element.shadowRoot) {
        visit(element.shadowRoot);
      }
    }
  };
  visit(document);
  await Promise.all(pending);
  // Warnings are batched and emitted on the next microtask.
  await Promise.resolve();
}

function describeWarning(warning: SWCWarning): string {
  return `[${warning.code ?? 'no code'}] ${warning.message}`;
}

async function take(
  expectedWarnings: readonly string[] = []
): Promise<string[]> {
  const current = state;
  if (!current) {
    return [];
  }
  await settle();
  await current.monitor.settled();
  const expected = new Set<string>([
    ...(current.parameters.expectedWarnings ?? []),
    ...expectedWarnings,
  ]);
  const unexpected = current.warnings
    .splice(0)
    .filter((warning) => !warning.code || !expected.has(warning.code));
  const disabled = current.parameters.invariants?.disable ?? {};
  const violations: InvariantViolation[] = [
    ...collectInvariantViolations(document),
    ...current.monitor.takeViolations(),
  ].filter((violation) => !(violation.code in disabled));
  const problems: string[] = unexpected.map(
    (warning) =>
      `Unexpected dev warning ${describeWarning(warning)} Declare it with parameters.expectedWarnings or capture it with withWarningSpy().`
  );
  if (violations.length) {
    problems.push(
      `Dev-mode invariant violations (opt out with parameters.invariants.disable and a reason):\n${formatInvariantViolations(violations)}`
    );
  }
  return problems;
}

/**
 * Project-level `beforeEach`: starts collecting warnings and invariant
 * violations for the story, and returns the cleanup that stops.
 */
export function storyChecksBeforeEach(
  context: StoryContext
): (() => void) | undefined {
  if (process.env.NODE_ENV === 'production' || !window.__swc?.onWarning) {
    return undefined;
  }
  // Each story starts with an empty once-per-page dedup, so a warning that an
  // earlier story emitted still reaches this story's checks.
  window.__swc.issuedWarnings = new Set();
  const warnings: SWCWarning[] = [];
  const stopWarnings = window.__swc.onWarning((warning) =>
    warnings.push(warning)
  );
  const monitor = installInvariantMonitor();
  const current: CollectingState = {
    warnings,
    monitor,
    parameters: context.parameters as StoryChecksParameters,
  };
  state = current;
  window.__swcStoryChecks = { take };
  return () => {
    stopWarnings();
    monitor.disconnect();
    if (state === current) {
      state = undefined;
    }
  };
}

/**
 * Project-level `afterEach`: under Vitest, fails the test on any problem. In
 * the Storybook UI the Playwright fixture runs the same checks after the
 * spec's interactions instead, and the UI stays usable for demos.
 */
export async function storyChecksAfterEach(
  context: StoryContext
): Promise<void> {
  if (
    process.env.NODE_ENV === 'production' ||
    !(context.parameters as { __isPortableStory?: boolean }).__isPortableStory
  ) {
    return;
  }
  const problems = await take();
  if (problems.length) {
    throw new Error(`Story checks failed:\n${problems.join('\n')}`);
  }
}
