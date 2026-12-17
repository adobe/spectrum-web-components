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

const STORY_ID = 'components-menu-menu-item-checkbox--selection';

test.describe('swc-menu-item-checkbox — accessibility', () => {
  test('exposes menuitemcheckbox ARIA tree when open', async ({ page }) => {
    await gotoStory(page, STORY_ID, 'swc-button');
    const trigger = page.getByRole('button', { name: 'View' });
    const menu = page.locator('swc-menu');

    await trigger.click();
    await expect(menu).toHaveJSProperty('open', true);

    // Playwright's ARIA snapshot does not resolve IDL-only
    // `internals.ariaLabelledByElements`, so it falls back to name-from-contents
    // for rows with a description slot.
    await expect(page.getByRole('menu')).toMatchAriaSnapshot(`
      - menu:
        - menuitemcheckbox "Show rulers" [checked]
        - menuitemcheckbox "Show grid Displays a 16px alignment grid"
        - menuitemcheckbox "Show guides" [disabled]
    `);
  });

  test('trusted Space toggles and keeps open; Enter toggles and closes; Escape preserves state', async ({
    page,
  }) => {
    await gotoStory(page, STORY_ID, 'swc-button');
    const trigger = page.getByRole('button', { name: 'View' });
    const menu = page.locator('swc-menu');
    const rulers = page.locator('swc-menu-item-checkbox').nth(0);
    const grid = page.locator('swc-menu-item-checkbox').nth(1);

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toHaveJSProperty('open', true);
    await expect(rulers).toBeFocused();

    // Move to Show grid and toggle with Space: stays open, keeps focus.
    await page.keyboard.press('ArrowDown');
    await expect(grid).toBeFocused();
    await page.keyboard.press('Space');

    await expect(grid).toHaveAttribute('aria-checked', 'true');
    await expect(rulers).toHaveAttribute('aria-checked', 'true');
    await expect(menu).toHaveJSProperty('open', true);
    await expect(grid).toBeFocused();

    // Escape dismisses without clearing checked states and restores trigger focus.
    await page.keyboard.press('Escape');
    await expect(menu).toHaveJSProperty('open', false);
    await expect(trigger).toBeFocused();

    // Reopen: both checked states persist.
    await page.keyboard.press('Enter');
    await expect(menu).toHaveJSProperty('open', true);
    await expect(rulers).toBeFocused();
    await expect(rulers).toHaveAttribute('aria-checked', 'true');
    await expect(grid).toHaveAttribute('aria-checked', 'true');

    // Enter toggles Show rulers off, closes the menu, and restores trigger focus.
    await page.keyboard.press('Enter');
    await expect(rulers).toHaveAttribute('aria-checked', 'false');
    await expect(menu).toHaveJSProperty('open', false);
    await expect(trigger).toBeFocused();
  });
});
