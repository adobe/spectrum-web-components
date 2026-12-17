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
 * Playwright accessibility and trusted-input tests for `<swc-menu-item-link>`:
 * verifies single `menuitem` role on the real anchor (no nested `link` role),
 * `aria-current="page"`, `aria-disabled="true"`, trusted keyboard navigation,
 * single native activation on Enter and Space, uncanceled hash navigation,
 * `target="_blank"`, and `download`.
 */

test.describe('MenuItemLink - ARIA snapshots', () => {
  test('open: exposes one menuitem per anchor with current and disabled states', async ({
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-menu-menu-item-link--accessibility',
      'swc-button'
    );
    await page.getByRole('button', { name: 'Help' }).click();
    await expect(page.locator('swc-menu')).toHaveJSProperty('open', true);

    // Playwright's ARIA snapshot does not read `ariaLabelledByElements` IDL
    // (Chromium resolves it to "Adobe" with "Opens in a new tab" as the
    // description; the IDL wiring is asserted in menu-item-link.test.ts).
    await expect(root).toMatchAriaSnapshot(`
      - button "Help" [expanded]
      - menu:
        - menuitem "Documentation"
        - menuitem "Adobe Opens in a new tab"
        - menuitem "Spectrum"
        - menuitem "Release notes" [disabled]
    `);

    await expect(
      root.getByRole('menuitem', { name: 'Documentation' })
    ).toHaveAttribute('aria-current', 'page');

    // Ensure no separate link role is exposed alongside menuitem.
    await expect(root.getByRole('link')).toHaveCount(0);
  });
});

test.describe('MenuItemLink - trusted keyboard navigation and activation', () => {
  test('arrow keys focus internal anchors and Escape dismisses back to trigger', async ({
    page,
  }) => {
    await gotoStory(
      page,
      'components-menu-menu-item-link--accessibility',
      'swc-button'
    );
    const menu = page.locator('swc-menu');
    const trigger = page.getByRole('button', { name: 'Help' });

    await trigger.click();
    await expect(menu).toHaveJSProperty('open', true);

    const activeTag = await page.evaluate(() => {
      let el: Element | null = document.activeElement;
      while (el?.shadowRoot?.activeElement) {
        el = el.shadowRoot.activeElement;
      }
      return {
        tag: el?.tagName,
        role: el?.getAttribute('role'),
        href: el?.getAttribute('href'),
      };
    });
    expect(activeTag).toEqual({
      tag: 'A',
      role: 'menuitem',
      href: '#documentation',
    });

    await page.keyboard.press('End');
    const lastActive = await page.evaluate(() => {
      let el: Element | null = document.activeElement;
      while (el?.shadowRoot?.activeElement) {
        el = el.shadowRoot.activeElement;
      }
      return {
        tag: el?.tagName,
        disabled: el?.getAttribute('aria-disabled'),
        hasHref: el?.hasAttribute('href'),
      };
    });
    expect(lastActive).toEqual({
      tag: 'A',
      disabled: 'true',
      hasHref: false,
    });

    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(menu).toHaveJSProperty('open', true);

    await page.keyboard.press('Escape');
    await expect(menu).toHaveJSProperty('open', false);
    await expect(trigger).toBeFocused();
  });

  for (const [label, key] of [
    ['Enter', 'Enter'],
    ['Space', 'Space'],
  ] as const) {
    test(`trusted ${label} activates an enabled link once and closes the menu`, async ({
      page,
    }) => {
      await gotoStory(
        page,
        'components-menu-menu-item-link--accessibility',
        'swc-button'
      );
      const menu = page.locator('swc-menu');
      const trigger = page.getByRole('button', { name: 'Help' });

      await page.evaluate(() => {
        (window as unknown as { __linkClicks: number }).__linkClicks = 0;
        const first = document.querySelector('swc-menu-item-link');
        first?.addEventListener('click', (event) => {
          event.preventDefault();
          (window as unknown as { __linkClicks: number }).__linkClicks += 1;
        });
      });

      await trigger.click();
      await expect(menu).toHaveJSProperty('open', true);

      await page.keyboard.press(key);
      await expect(menu).toHaveJSProperty('open', false);

      const clicks = await page.evaluate(
        () => (window as unknown as { __linkClicks: number }).__linkClicks
      );
      expect(clicks).toBe(1);
    });

    test(`uncanceled ${label} performs real same-document hash navigation`, async ({
      page,
    }) => {
      await gotoStory(
        page,
        'components-menu-menu-item-link--accessibility',
        'swc-button'
      );
      const menu = page.locator('swc-menu');
      const trigger = page.getByRole('button', { name: 'Help' });

      await trigger.click();
      await expect(menu).toHaveJSProperty('open', true);

      await page.keyboard.press(key);
      await expect(menu).toHaveJSProperty('open', false);
      await expect(page).toHaveURL(/#documentation$/);
    });
  }

  test('preserves target="_blank" and download attributes on real anchors', async ({
    page,
  }) => {
    await gotoStory(
      page,
      'components-menu-menu-item-link--accessibility',
      'swc-button'
    );
    const trigger = page.getByRole('button', { name: 'Help' });

    await trigger.click();
    await expect(page.locator('swc-menu')).toHaveJSProperty('open', true);

    const blankAnchors = await page.evaluate(() =>
      Array.from(document.querySelectorAll('swc-menu-item-link'))
        .map((el) => el.shadowRoot?.querySelector('a'))
        .filter((a): a is HTMLAnchorElement => Boolean(a))
        .map((a) => ({
          href: a.getAttribute('href'),
          target: a.getAttribute('target'),
          rel: a.getAttribute('rel'),
        }))
    );

    expect(blankAnchors[1]).toEqual({
      href: 'https://adobe.com',
      target: '_blank',
      rel: 'noopener noreferrer',
    });
    expect(blankAnchors[2]).toEqual({
      href: 'https://spectrum.adobe.com',
      target: '_blank',
      rel: 'noopener noreferrer',
    });

    const downloadPromise = page.waitForEvent('download');
    await page.evaluate(() => {
      const first = document.querySelector(
        'swc-menu-item-link'
      ) as HTMLElement & {
        href?: string;
        download?: string;
      };
      first.href = 'data:text/plain;charset=utf-8,hello';
      first.download = 'sample.txt';
    });
    await page.keyboard.press('Enter');
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('sample.txt');
  });
});
