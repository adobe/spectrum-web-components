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

const STORY_ID = 'components-menu-menu-item-radio--accessibility';

test.describe('swc-menu-item-radio — accessibility', () => {
  test('exposes menuitemradio ARIA tree when open', async ({ page }) => {
    await gotoStory(page, STORY_ID, 'swc-button');
    const trigger = page.getByRole('button', { name: 'Sort by' });
    const menu = page.locator('swc-menu');

    await trigger.click();
    await expect(menu, 'menu opens on trigger click').toHaveJSProperty(
      'open',
      true
    );

    // Playwright's ARIA snapshot does not resolve IDL-only
    // `internals.ariaLabelledByElements`, so it falls back to name-from-contents
    // for rows with a description slot.
    await expect(
      page.getByRole('menu'),
      'open menu exposes menuitemradio ARIA tree'
    ).toMatchAriaSnapshot(`
      - menu:
        - menuitemradio "Name" [checked]
        - menuitemradio "Date Most recently modified"
        - menuitemradio "Size" [disabled]
    `);
  });

  test('trusted Space selects and keeps open; Enter selects and closes; Escape preserves state', async ({
    page,
  }) => {
    await gotoStory(page, STORY_ID, 'swc-button');
    const trigger = page.getByRole('button', { name: 'Sort by' });
    const menu = page.locator('swc-menu');
    const nameItem = page.locator('swc-menu-item-radio').nth(0);
    const dateItem = page.locator('swc-menu-item-radio').nth(1);

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(menu, 'Enter on trigger opens menu').toHaveJSProperty(
      'open',
      true
    );
    await expect(nameItem, 'initial focus lands on checked row').toBeFocused();

    // Move to Date and select with Space: checks Date, unchecks Name, stays open, keeps focus.
    await page.keyboard.press('ArrowDown');
    await expect(dateItem, 'ArrowDown moves focus to Date').toBeFocused();
    await page.keyboard.press('Space');

    await expect(dateItem, 'Space checks Date').toHaveAttribute(
      'aria-checked',
      'true'
    );
    await expect(nameItem, 'Space unchecks Name').toHaveAttribute(
      'aria-checked',
      'false'
    );
    await expect(menu, 'Space keeps menu open').toHaveJSProperty('open', true);
    await expect(dateItem, 'Space retains focus on Date').toBeFocused();

    // Space again on Date does not uncheck it.
    await page.keyboard.press('Space');
    await expect(
      dateItem,
      'Space on checked Date leaves it checked'
    ).toHaveAttribute('aria-checked', 'true');
    await expect(menu, 'menu stays open after second Space').toHaveJSProperty(
      'open',
      true
    );

    // Escape dismisses without clearing selection and restores trigger focus.
    await page.keyboard.press('Escape');
    await expect(menu, 'Escape closes menu').toHaveJSProperty('open', false);
    await expect(trigger, 'Escape restores focus to trigger').toBeFocused();

    // Reopen: checked selection persists and Date receives initial focus.
    await page.keyboard.press('Enter');
    await expect(menu, 'Enter reopens menu').toHaveJSProperty('open', true);
    await expect(
      dateItem,
      'reopening focuses the checked Date row'
    ).toBeFocused();
    await expect(dateItem, 'Date remains checked after reopen').toHaveAttribute(
      'aria-checked',
      'true'
    );
    await expect(
      nameItem,
      'Name remains unchecked after reopen'
    ).toHaveAttribute('aria-checked', 'false');

    // Move to Name and press Enter: checks Name, unchecks Date, closes menu, restores trigger focus.
    await page.keyboard.press('ArrowUp');
    await expect(nameItem, 'ArrowUp moves focus to Name').toBeFocused();
    await page.keyboard.press('Enter');
    await expect(nameItem, 'Enter checks Name').toHaveAttribute(
      'aria-checked',
      'true'
    );
    await expect(dateItem, 'Enter unchecks Date').toHaveAttribute(
      'aria-checked',
      'false'
    );
    await expect(menu, 'Enter closes menu').toHaveJSProperty('open', false);
    await expect(trigger, 'Enter restores focus to trigger').toBeFocused();
  });
});
