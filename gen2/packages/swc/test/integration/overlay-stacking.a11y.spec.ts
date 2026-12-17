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
 * Cross-component integration: overlays stacked on other overlays. Each
 * scenario uses trusted keyboard and pointer input and checks the committed
 * `open` state and focus after every step, because the dismissible stack,
 * light dismiss, and focus return are shared between components.
 */

import type { Page } from '@playwright/test';
import { expect, test } from '@swc-test-helpers/playwright';
import { focusedId, gotoStory } from '@swc-test-helpers/playwright';

type Open = Record<string, boolean>;

const openState = (page: Page, ids: string[]): Promise<Open> =>
  page.evaluate((ids) => {
    const state: Record<string, boolean> = {};
    for (const id of ids) {
      const element = document.getElementById(id) as
        | (HTMLElement & { open?: boolean })
        | null;
      state[id] = element?.open === true;
    }
    return state;
  }, ids);

const expectOpen = async (page: Page, expected: Open, step: string) =>
  expect
    .poll(() => openState(page, Object.keys(expected)), {
      message: `open state ${step}`,
    })
    .toEqual(expected);

const expectFocus = async (page: Page, id: string | null, step: string) =>
  expect.poll(() => focusedId(page), { message: `focus ${step}` }).toBe(id);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test.describe('Tooltip above a popover', () => {
  test('Escape closes only the tooltip, then the popover, and focus returns to the popover trigger', async ({
    page,
  }) => {
    await gotoStory(
      page,
      'integration-compositions--tooltip-and-popover',
      'swc-button'
    );
    await page.locator('#popover-trigger').click();
    await expectOpen(page, { popover: true }, 'after opening the popover');
    // Opening moves focus into the popover.
    await expectFocus(page, 'popover', 'after opening the popover');

    // Keyboard focus on a trigger inside the popover opens its tooltip above
    // the popover.
    await page.keyboard.press('Tab');
    await expectFocus(page, 'inner-trigger', 'on the inner trigger');
    await expectOpen(
      page,
      { popover: true, 'inner-tooltip': true },
      'after focusing the inner trigger'
    );

    await page.keyboard.press('Escape');
    await expectOpen(
      page,
      { popover: true, 'inner-tooltip': false },
      'after the first Escape'
    );
    await expectFocus(page, 'inner-trigger', 'after the first Escape');

    await page.keyboard.press('Escape');
    await expectOpen(
      page,
      { popover: false, 'inner-tooltip': false },
      'after the second Escape'
    );
    await expectFocus(page, 'popover-trigger', 'after the second Escape');
  });

  test('a popover opened while a tooltip is open closes first on Escape', async ({
    page,
  }) => {
    await gotoStory(
      page,
      'integration-compositions--tooltip-and-popover',
      'swc-button'
    );
    await page.evaluate(() => {
      (
        document.getElementById('tooltip') as HTMLElement & {
          open: boolean;
        }
      ).open = true;
    });
    await expectOpen(page, { tooltip: true }, 'after opening the tooltip');
    await page.locator('#popover-trigger').click();
    await expectOpen(
      page,
      { tooltip: true, popover: true },
      'after opening the popover'
    );

    await page.keyboard.press('Escape');
    await expectOpen(
      page,
      { tooltip: true, popover: false },
      'after the first Escape'
    );
    await page.keyboard.press('Escape');
    await expectOpen(
      page,
      { tooltip: false, popover: false },
      'after the second Escape'
    );
  });
});

test.describe('Menu inside a popover', () => {
  const openBoth = async (page: Page) => {
    await gotoStory(
      page,
      'integration-compositions--menu-in-popover',
      'swc-button'
    );
    await page.locator('#settings-trigger').click();
    await expectOpen(page, { settings: true }, 'after opening the popover');
    // Opening moves focus into the popover.
    await expectFocus(page, 'settings', 'after opening the popover');
    await page.keyboard.press('Tab');
    await expectFocus(page, 'menu-trigger', 'after Tab');
    await page.keyboard.press('Enter');
    await expectOpen(
      page,
      { settings: true, menu: true },
      'after opening the menu'
    );
    await expectFocus(page, 'cut', 'after opening the menu');
  };

  test('Escape closes the menu, returns focus to its trigger, and leaves the popover open', async ({
    page,
  }) => {
    await openBoth(page);
    await page.keyboard.press('Escape');
    await expectOpen(
      page,
      { settings: true, menu: false },
      'after the first Escape'
    );
    await expectFocus(page, 'menu-trigger', 'after the first Escape');

    await page.keyboard.press('Escape');
    await expectOpen(
      page,
      { settings: false, menu: false },
      'after the second Escape'
    );
    await expectFocus(page, 'settings-trigger', 'after the second Escape');
  });

  test('a click inside the popover closes only the menu', async ({ page }) => {
    await openBoth(page);
    await page.locator('#settings-text').click();
    await expectOpen(
      page,
      { settings: true, menu: false },
      'after clicking inside the popover'
    );
  });

  test('a click outside both closes both', async ({ page }) => {
    await openBoth(page);
    await page.mouse.click(5, 5);
    await expectOpen(
      page,
      { settings: false, menu: false },
      'after clicking outside'
    );
  });

  test('choosing a row closes the menu, returns focus to its trigger, and leaves the popover open', async ({
    page,
  }) => {
    await openBoth(page);
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'copy', 'after ArrowDown');
    await page.keyboard.press('Enter');
    await expectOpen(
      page,
      { settings: true, menu: false },
      'after choosing a row'
    );
    await expectFocus(page, 'menu-trigger', 'after choosing a row');
  });
});
