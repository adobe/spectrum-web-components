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

import type { Page } from '@playwright/test';

import { expect, test } from './fixtures.js';
import {
  type Dir,
  FIXTURE_ID,
  focusedId,
  mountFixture,
  readProperties,
  settleFixture,
} from './mount-fixture.js';

/** Public property values by element `id`, for example `{ tabs: { selected: '2' } }`. */
export type StateExpectation = Record<string, Record<string, unknown>>;

export type ContractStep = {
  /**
   * A Playwright key, such as `ArrowRight`, `Shift+Tab`, or `Home`. Write
   * steps for left-to-right text. The right-to-left run swaps `ArrowLeft` and
   * `ArrowRight`, because inline-axis arrows follow the reading direction.
   */
  press: string;
  /** The `id` of the element that has focus after the key, or `null` for none. */
  focus: string | null;
  /** Public properties that hold after the key. Assert committed state, not events. */
  state?: StateExpectation;
};

export type ContractCase = {
  name: string;

  /**
   * Fixture markup. The harness wraps it in a `#before` and an `#after`
   * button, so Tab and Shift+Tab have somewhere to go.
   */
  html: string;

  /**
   * Changes the fixture after the first render, for example to add, remove,
   * disable, or hide an item. Runs in the browser, so it can't use variables
   * from the test file.
   */
  mutate?: (fixture: HTMLElement) => void;
  /** The `id` of the element to focus before the first step. Defaults to `before`. */
  start?: string;
  /** State that holds before the first key. */
  initial?: StateExpectation;
  steps: ContractStep[];
  /** The directions to run. Defaults to both. */
  dirs?: Dir[];

  /**
   * Marks a known failure. Name the finding, for example
   * `Known bug F2, see agent-reliability audit`. The test fails if the case
   * starts passing, so the mark can't go stale.
   */
  knownFailure?: string;
};

export type KeyboardContract = {
  /** The component name, used in test titles. */
  component: string;
  /** A story that imports every element the fixtures use. */
  storyId: string;
  /** An element that story renders, used to detect that it loaded. */
  readySelector: string;
  cases: ContractCase[];
};

const DIRS: Dir[] = ['ltr', 'rtl'];

/**
 * Returns the key to press in `dir` for a step written for left-to-right
 * text: `ArrowLeft` and `ArrowRight` swap in right-to-left text, including
 * with modifiers (`Shift+ArrowLeft`).
 */
export function mirrorKey(key: string, dir: Dir): string {
  if (dir === 'ltr') {
    return key;
  }
  return key.replace(/Arrow(Left|Right)/, (_, side: string) =>
    side === 'Left' ? 'ArrowRight' : 'ArrowLeft'
  );
}

async function expectState(
  page: Page,
  state: StateExpectation,
  message: string
): Promise<void> {
  const names: Record<string, string[]> = {};
  for (const [id, values] of Object.entries(state)) {
    names[id] = Object.keys(values);
  }
  await expect
    .poll(() => readProperties(page, names), { message })
    .toEqual(state);
}

/**
 * Runs one contract case: mounts the fixture in `dir`, applies `mutate`, then
 * presses each key with trusted input and checks the focused element and the
 * committed state after every key.
 */
export async function runContractCase(
  page: Page,
  contract: Pick<KeyboardContract, 'storyId' | 'readySelector'>,
  contractCase: ContractCase,
  dir: Dir
): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mountFixture(
    page,
    contract.storyId,
    contract.readySelector,
    `<button id="before">Before</button>${contractCase.html}<button id="after">After</button>`,
    { dir }
  );
  if (contractCase.mutate) {
    await page.locator(`#${FIXTURE_ID}`).evaluate(contractCase.mutate);
    await settleFixture(page);
  }
  if (contractCase.initial) {
    await expectState(page, contractCase.initial, 'initial state');
  }
  await page.locator(`#${contractCase.start ?? 'before'}`).focus();

  const trace: string[] = [];
  for (const step of contractCase.steps) {
    const key = mirrorKey(step.press, dir);
    trace.push(key);
    await page.keyboard.press(key);
    const at = `after ${trace.join(', ')} (${dir})`;
    await expect
      .poll(() => focusedId(page), { message: `focused element ${at}` })
      .toBe(step.focus);
    if (step.state) {
      await expectState(page, step.state, `state ${at}`);
    }
  }
}

/**
 * Declares one Playwright test per case and direction. See "Keyboard
 * contracts" in `CONTRIBUTOR-DOCS/01_contributor-guides/09_accessibility-testing.md`
 * for how to write a table.
 *
 * @example
 * ```ts
 * describeKeyboardContract({
 *   component: 'Tabs',
 *   storyId: 'components-tabs--overview',
 *   readySelector: 'swc-tabs',
 *   cases: [{ name: 'arrows move and select', html, steps }],
 * });
 * ```
 */
export function describeKeyboardContract(contract: KeyboardContract): void {
  test.describe(`${contract.component} keyboard contract`, () => {
    for (const contractCase of contract.cases) {
      for (const dir of contractCase.dirs ?? DIRS) {
        test(`${contractCase.name} [${dir}]`, async ({ page }) => {
          if (contractCase.knownFailure) {
            test.fail(true, contractCase.knownFailure);
          }
          await runContractCase(page, contract, contractCase, dir);
        });
      }
    }
  });
}
