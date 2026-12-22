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
    browserName,
    page,
  }) => {
    const root = await gotoStory(
      page,
      'components-menu-menu-item-link--accessibility',
      'swc-button'
    );
    await page.getByRole('button', { name: 'Help' }).click();
    await expect(
      page.locator('swc-menu'),
      'menu should open when the trigger is clicked'
    ).toHaveJSProperty('open', true);

    // Playwright's ARIA snapshot does not read `ariaLabelledByElements` IDL
    // (Chromium resolves it to "Adobe" with "Opens in a new tab" as the
    // description; the IDL wiring is asserted in menu-item-link.test.ts).
    await expect(
      root,
      'open menu should expose one menuitem per anchor with disabled state'
    ).toMatchAriaSnapshot(`
      - button "Help" [expanded]
      - menu:
        - menuitem "Documentation"
        - menuitem "Adobe Opens in a new tab"
        - menuitem "Spectrum"
        - menuitem "Release notes" [disabled]
    `);

    await expect(
      root.getByRole('menuitem', { name: 'Documentation' }),
      'current destination link should expose aria-current="page"'
    ).toHaveAttribute('aria-current', 'page');

    // Ensure no separate link role is exposed alongside menuitem.
    await expect(
      root.getByRole('link'),
      'link rows should expose menuitem rather than a separate link role'
    ).toHaveCount(0);

    // Verify in Chromium's real AX tree that the hidden new-tab hint computes
    // as Spectrum's accessible description without exposing loose StaticText
    // directly under role="menu".
    if (browserName === 'chromium') {
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = await cdp.send('Accessibility.getFullAXTree');
      const byId = new Map(nodes.map((node) => [node.nodeId, node]));
      const menuNode = nodes.find((node) => node.role?.value === 'menu');
      expect(menuNode, 'AX tree should contain a menu node').toBeDefined();

      const directMenuChildren = (menuNode?.childIds ?? [])
        .map((id) => byId.get(id))
        .filter((node): node is NonNullable<typeof node> => Boolean(node));
      const looseTextChildren = directMenuChildren.filter(
        (node) => node.role?.value === 'StaticText'
      );
      expect(
        looseTextChildren,
        'role="menu" should have no loose StaticText children from the new-tab hint'
      ).toHaveLength(0);

      const spectrumNode = nodes.find(
        (node) =>
          node.role?.value === 'menuitem' && node.name?.value === 'Spectrum'
      );
      expect(
        spectrumNode?.description?.value,
        'Spectrum anchor should compute "Opens in a new tab" from the hidden hint span'
      ).toBe('Opens in a new tab');
    }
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
    await expect(
      menu,
      'menu should open when the trigger is clicked'
    ).toHaveJSProperty('open', true);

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
    expect(
      activeTag,
      'initial focus should land on the first link shadow-internal anchor'
    ).toEqual({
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
    expect(
      lastActive,
      'End should focus the disabled link anchor with aria-disabled and no href'
    ).toEqual({
      tag: 'A',
      disabled: 'true',
      hasHref: false,
    });

    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(
      menu,
      'activating a disabled link should keep the menu open'
    ).toHaveJSProperty('open', true);

    await page.keyboard.press('Escape');
    await expect(menu, 'Escape should close the menu').toHaveJSProperty(
      'open',
      false
    );
    await expect(
      trigger,
      'Escape should return focus to the menu trigger'
    ).toBeFocused();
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
      await expect(
        menu,
        'menu should open when the trigger is clicked'
      ).toHaveJSProperty('open', true);

      await page.keyboard.press(key);
      await expect(
        menu,
        `pressing ${label} on an enabled link should close the menu`
      ).toHaveJSProperty('open', false);

      const clicks = await page.evaluate(
        () => (window as unknown as { __linkClicks: number }).__linkClicks
      );
      expect(
        clicks,
        `pressing ${label} on an enabled link should activate it exactly once`
      ).toBe(1);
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
      await expect(
        menu,
        'menu should open when the trigger is clicked'
      ).toHaveJSProperty('open', true);

      await page.keyboard.press(key);
      await expect(
        menu,
        `uncanceled ${label} should close the menu`
      ).toHaveJSProperty('open', false);
      await expect(
        page,
        `uncanceled ${label} should navigate to the #documentation hash`
      ).toHaveURL(/#documentation$/);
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
    await expect(
      page.locator('swc-menu'),
      'menu should open when the trigger is clicked'
    ).toHaveJSProperty('open', true);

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

    expect(
      blankAnchors[1],
      'Adobe link should forward href, target="_blank", and rel to its internal anchor'
    ).toEqual({
      href: 'https://adobe.com',
      target: '_blank',
      rel: 'noopener noreferrer',
    });
    expect(
      blankAnchors[2],
      'Spectrum link should forward href, target="_blank", and rel to its internal anchor'
    ).toEqual({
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
    expect(
      download.suggestedFilename(),
      'activating a download link should trigger a native download with the suggested filename'
    ).toBe('sample.txt');
  });
});
