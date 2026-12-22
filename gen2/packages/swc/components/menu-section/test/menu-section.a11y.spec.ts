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

import { expect, test } from '@playwright/test';
import { gotoStory } from '@swc-test-helpers/playwright';

const STORY_ID = 'components-menu-menu-section--accessibility';

test.describe('swc-menu-section — accessibility', () => {
  test('exposes group roles, headerless aria-label, and separator inside menu ARIA tree', async ({
    page,
  }) => {
    await gotoStory(page, STORY_ID, 'swc-button');
    const trigger = page.getByRole('button', { name: 'Publish' });
    const menu = page.locator('swc-menu');

    await trigger.click();
    await expect(menu, 'clicking trigger should open menu').toHaveJSProperty(
      'open',
      true
    );

    await expect(
      page.getByRole('group', { name: 'Account actions' }),
      'headerless section should be exposed as a named group'
    ).toBeVisible();
    await expect(
      page.getByRole('menu'),
      'menu ARIA tree should expose both groups and separator'
    ).toMatchAriaSnapshot(`
      - menu:
        - group:
          - text: Export Save to your device
          - menuitem "Image"
          - menuitem "Video"
        - separator
        - group "Account actions":
          - menuitem "Settings"
          - menuitem "Sign out"
    `);
  });

  test('navigates across sections with keyboard without stopping on headers', async ({
    page,
  }) => {
    await gotoStory(page, STORY_ID, 'swc-button');
    const trigger = page.getByRole('button', { name: 'Publish' });
    const menu = page.locator('swc-menu');
    const items = page.locator('swc-menu-item');

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(
      menu,
      'pressing Enter on trigger should open menu'
    ).toHaveJSProperty('open', true);
    await expect(
      items.nth(0),
      'first item in Export section should receive focus on open'
    ).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(
      items.nth(1),
      'ArrowDown should move to second item in Export section'
    ).toBeFocused();

    // Cross separator and headerless section into Account actions.
    await page.keyboard.press('ArrowDown');
    await expect(
      items.nth(2),
      'ArrowDown should cross separator into Account actions section'
    ).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(
      items.nth(3),
      'ArrowDown should move to last item in Account actions section'
    ).toBeFocused();

    // Wrap back to the first item in the Export section.
    await page.keyboard.press('ArrowDown');
    await expect(
      items.nth(0),
      'ArrowDown on last item should wrap back to first item'
    ).toBeFocused();

    // Enter activates command row, closes menu, and restores trigger focus.
    await page.keyboard.press('Enter');
    await expect(
      menu,
      'pressing Enter on command row should close menu'
    ).toHaveJSProperty('open', false);
    await expect(
      trigger,
      'closing menu via Enter should restore focus to trigger'
    ).toBeFocused();
  });
});
