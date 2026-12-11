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

/**
 * Accessibility tests for the Menu item component
 *
 * ARIA snapshot tests validate the accessibility tree structure.
 * aXe WCAG compliance and color contrast validation are run via
 * test-storybook (see .storybook/test-runner.ts).
 */

test.describe('Menu item - ARIA Snapshots', () => {
  test('size examples have distinct accessible trigger names', async ({
    page,
  }) => {
    await gotoStory(page, 'components-menu-menu-item--sizes', 'swc-button');

    for (const name of ['Small', 'Medium', 'Large', 'Extra large']) {
      await expect(
        page.getByRole('button', { name, exact: true })
      ).toBeVisible();
    }
  });

  test('a row with every slot filled is a single menu item', async ({
    page,
  }) => {
    await gotoStory(
      page,
      'components-menu-menu-item--anatomy',
      'swc-menu-item'
    );
    const menu = page.locator('swc-menu');

    // The visual, description and secondary slots are part of one row, not
    // separate tree nodes.
    await expect(menu.getByRole('menuitem')).toHaveCount(1);

    // The accessible name is deliberately not asserted here. The row names
    // itself with `internals.ariaLabelledByElements`, and element references
    // set through `ElementInternals` are invisible to a name computed from
    // the DOM, which is what aria snapshots do: this row snapshots as
    // "Copy Copy the selected text ⌘C". `ItemAriaTextWiringTest` covers the
    // references themselves.
  });

  test('every row carries role="menuitem"', async ({ page }) => {
    await gotoStory(
      page,
      'components-menu-menu-item--overview',
      'swc-menu-item'
    );
    const menu = page.locator('swc-menu');

    await expect(menu.getByRole('menuitem')).toHaveCount(3);
    await expect(menu).toMatchAriaSnapshot(`
      - menu:
        - menuitem "Cut"
        - menuitem "Copy"
        - menuitem "Paste"
    `);
  });

  test('a disabled row stays in the tree and is marked disabled', async ({
    page,
  }) => {
    await gotoStory(page, 'components-menu-menu-item--states', 'swc-menu-item');
    const menu = page.locator('swc-menu');

    // `aria-disabled`, not the native attribute, so the row keeps its place
    // and a screen reader can still announce that the option exists.
    await expect(menu.getByRole('menuitem')).toHaveCount(2);
    await expect(menu.locator('swc-menu-item[disabled]')).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });
});
