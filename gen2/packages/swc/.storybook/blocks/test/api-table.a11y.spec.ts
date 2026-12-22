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

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Keyboard access for wide API tables on docs pages. A pattern page is used
 * because the CI accessibility Storybook leaves out component docs pages.
 */
const DOCS_PAGE =
  '/iframe.html?id=patterns-ai-toolkit-prompt-field--docs&viewMode=docs';

test.describe('API table - keyboard access', () => {
  test('a table wider than the page can be reached, scrolled, and left', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 400, height: 800 });
    await page.goto(DOCS_PAGE);

    const table = page.getByRole('region', { name: 'Properties table' });
    await expect(table).toHaveAttribute('tabindex', '0');
    await expect(table.getByRole('table')).toBeVisible();

    const results = await new AxeBuilder({ page })
      .include('.swc-DocsTable')
      .withRules(['scrollable-region-focusable'])
      .analyze();
    expect(results.violations).toEqual([]);

    await table.focus();
    // Leave and come back with Tab, so the focus ring is the keyboard one and
    // neither direction is a trap.
    await page.keyboard.press('Tab');
    await expect(table).not.toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(table).toBeFocused();
    await expect(table).not.toHaveCSS('outline-style', 'none');

    // Hold the key: WebKit ignores an instant press when it scrolls.
    await page.keyboard.press('ArrowRight', { delay: 100 });
    await expect
      .poll(() => table.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);

    await page.keyboard.press('Shift+Tab');
    await expect(table).not.toBeFocused();
  });
});
