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
    await expect(menu).toHaveJSProperty('open', true);

    // Playwright's ARIA snapshot does not resolve IDL-only
    // `internals.ariaLabelledByElements`, so it falls back to name-from-contents
    // for rows with a description slot.
    await expect(page.getByRole('menu')).toMatchAriaSnapshot(`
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
    await expect(menu).toHaveJSProperty('open', true);
    await expect(nameItem).toBeFocused();

    // Move to Date and select with Space: checks Date, unchecks Name, stays open, keeps focus.
    await page.keyboard.press('ArrowDown');
    await expect(dateItem).toBeFocused();
    await page.keyboard.press('Space');

    await expect(dateItem).toHaveAttribute('aria-checked', 'true');
    await expect(nameItem).toHaveAttribute('aria-checked', 'false');
    await expect(menu).toHaveJSProperty('open', true);
    await expect(dateItem).toBeFocused();

    // Space again on Date does not uncheck it.
    await page.keyboard.press('Space');
    await expect(dateItem).toHaveAttribute('aria-checked', 'true');
    await expect(menu).toHaveJSProperty('open', true);

    // Escape dismisses without clearing selection and restores trigger focus.
    await page.keyboard.press('Escape');
    await expect(menu).toHaveJSProperty('open', false);
    await expect(trigger).toBeFocused();

    // Reopen: checked selection persists and Date receives initial focus.
    await page.keyboard.press('Enter');
    await expect(menu).toHaveJSProperty('open', true);
    await expect(dateItem).toBeFocused();
    await expect(dateItem).toHaveAttribute('aria-checked', 'true');
    await expect(nameItem).toHaveAttribute('aria-checked', 'false');

    // Move to Name and press Enter: checks Name, unchecks Date, closes menu, restores trigger focus.
    await page.keyboard.press('ArrowUp');
    await expect(nameItem).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(nameItem).toHaveAttribute('aria-checked', 'true');
    await expect(dateItem).toHaveAttribute('aria-checked', 'false');
    await expect(menu).toHaveJSProperty('open', false);
    await expect(trigger).toBeFocused();
  });
});
