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
 * Cross-component integration: a toolbar of icon-only action buttons in an
 * action group, each described by a tooltip. The group's roving tab stop and
 * the tooltips' keyboard-focus opening must work together: the focused
 * button's tooltip is the only one open, and Escape closes it without moving
 * focus.
 */

import type { Page } from '@playwright/test';
import { expect, test } from '@swc-test-helpers/playwright';
import { focusedId, gotoStory } from '@swc-test-helpers/playwright';

const TOOLTIPS = ['cut-tooltip', 'copy-tooltip', 'delete-tooltip'];

const openTooltips = (page: Page): Promise<string[]> =>
  page.evaluate(
    (ids) =>
      ids.filter(
        (id) =>
          (document.getElementById(id) as HTMLElement & { open?: boolean })
            ?.open === true
      ),
    TOOLTIPS
  );

const expectState = async (
  page: Page,
  focus: string | null,
  open: string[],
  step: string
) => {
  await expect
    .poll(() => focusedId(page), { message: `focus ${step}` })
    .toBe(focus);
  await expect
    .poll(() => openTooltips(page), { message: `open tooltips ${step}` })
    .toEqual(open);
};

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoStory(
    page,
    'integration-compositions--toolbar-with-tooltips',
    'swc-action-group'
  );
});

test('the toolbar exposes named buttons in a named group', async ({ page }) => {
  await expect(page.locator('#storybook-root')).toMatchAriaSnapshot(`
    - toolbar "Clipboard":
      - group "Clipboard actions":
        - button "Cut"
        - button "Copy"
        - button "Delete"
  `);
});

test('arrows move the tab stop and the open tooltip together', async ({
  page,
}) => {
  await page.keyboard.press('Tab');
  await expectState(page, 'cut', ['cut-tooltip'], 'after Tab');

  await page.keyboard.press('ArrowRight');
  await expectState(page, 'copy', ['copy-tooltip'], 'after ArrowRight');

  await page.keyboard.press('End');
  await expectState(page, 'delete', ['delete-tooltip'], 'after End');

  await page.keyboard.press('ArrowRight');
  await expectState(page, 'cut', ['cut-tooltip'], 'after wrapping');
});

test('Escape closes the tooltip and keeps focus on the button', async ({
  page,
}) => {
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await expectState(page, 'copy', ['copy-tooltip'], 'after ArrowRight');

  await page.keyboard.press('Escape');
  await expectState(page, 'copy', [], 'after Escape');

  // The next move opens the next tooltip again.
  await page.keyboard.press('ArrowRight');
  await expectState(page, 'delete', ['delete-tooltip'], 'after ArrowRight');
});

test('Tab leaves the group, closes the tooltip, and Shift+Tab returns to the last button', async ({
  page,
}) => {
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await expectState(page, 'copy', ['copy-tooltip'], 'after ArrowRight');

  await page.keyboard.press('Tab');
  await expect
    .poll(() => openTooltips(page), { message: 'open tooltips after Tab' })
    .toEqual([]);

  await page.keyboard.press('Shift+Tab');
  await expectState(page, 'copy', ['copy-tooltip'], 'after Shift+Tab');
});
