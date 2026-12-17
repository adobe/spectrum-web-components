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

import { html } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { getComponent, withWarningSpy } from '@swc-test-helpers/dom';
import { expect, userEvent, waitFor } from 'storybook/test';

import { Menu } from '@adobe/spectrum-wc/components/menu.js';
import { MenuItemCheckbox } from '@adobe/spectrum-wc/components/menu-item-checkbox.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/menu-item-checkbox/swc-menu-item-checkbox.js';

import meta from '../stories/menu-item-checkbox.stories.js';

export default {
  ...meta,
  title: 'Menu/Menu item checkbox/Tests',
  parameters: {
    ...meta.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

// ─── Test helpers ─────────────────────────────────────────────────────────────

const keyEvent = (
  type: 'keydown' | 'keyup',
  key: string,
  init: KeyboardEventInit = {}
): KeyboardEvent =>
  new KeyboardEvent(type, {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
    ...init,
  });

const pressFromActiveRow = (
  key: string,
  init: KeyboardEventInit = {}
): KeyboardEvent => {
  const target = document.activeElement ?? document.body;
  const down = keyEvent('keydown', key, init);
  target.dispatchEvent(down);
  (document.activeElement ?? document.body).dispatchEvent(
    keyEvent('keyup', key, init)
  );
  return down;
};

const getCheckboxItems = (root: ParentNode): MenuItemCheckbox[] =>
  Array.from(root.querySelectorAll<MenuItemCheckbox>('swc-menu-item-checkbox'));

const checkboxMenuTemplate = (id: string) => html`
  <swc-button id=${id}>View</swc-button>
  <swc-menu for=${id}>
    <swc-menu-item-checkbox checked>
      <span slot="label">Show rulers</span>
    </swc-menu-item-checkbox>
    <swc-menu-item-checkbox>
      <span slot="label">Show grid</span>
      <span slot="description">16px alignment grid</span>
      <span slot="secondary">⌘G</span>
    </swc-menu-item-checkbox>
    <swc-menu-item-checkbox disabled>
      <span slot="label">Show guides</span>
    </swc-menu-item-checkbox>
  </swc-menu>
`;

// ──────────────────────────────────────────────────────────────
// TEST: Defaults and semantics
// ──────────────────────────────────────────────────────────────

export const DefaultsAndSemanticsTest: Story = {
  render: () => checkboxMenuTemplate('cb-defaults-trigger'),
  play: async ({ canvasElement, step }) => {
    const items = getCheckboxItems(canvasElement);
    await Promise.all(items.map((item) => item.updateComplete));

    await step('exposes fixed menuitemcheckbox role and defaults', async () => {
      expect(items[0].getAttribute('role')).toBe('menuitemcheckbox');
      expect(items[0].checked).toBe(true);
      expect(items[0].getAttribute('aria-checked')).toBe('true');
      expect(items[0].size).toBe('m');

      expect(items[1].getAttribute('role')).toBe('menuitemcheckbox');
      expect(items[1].checked).toBe(false);
      expect(items[1].getAttribute('aria-checked')).toBe('false');
      expect(items[1].disabled).toBe(false);
      expect(items[1].getAttribute('aria-disabled')).toBeNull();
    });

    await step(
      'renders decorative checkbox indicator without nested controls',
      async () => {
        const checkedBox = items[0].shadowRoot?.querySelector(
          '.swc-MenuItemCheckbox-box'
        );
        const uncheckedBox = items[1].shadowRoot?.querySelector(
          '.swc-MenuItemCheckbox-box'
        );
        expect(checkedBox?.getAttribute('aria-hidden')).toBe('true');
        expect(checkedBox?.querySelector('swc-ui-icon')).not.toBeNull();
        expect(uncheckedBox?.querySelector('swc-ui-icon')).toBeNull();
        expect(items[0].shadowRoot?.querySelector('input')).toBeNull();
      }
    );

    await step(
      'programmatic checked toggle updates aria-checked without firing change',
      async () => {
        let changeCount = 0;
        items[1].addEventListener('change', () => changeCount++);

        items[1].checked = true;
        await items[1].updateComplete;

        expect(items[1].hasAttribute('checked')).toBe(true);
        expect(items[1].getAttribute('aria-checked')).toBe('true');
        expect(
          items[1].shadowRoot?.querySelector('swc-ui-icon')
        ).not.toBeNull();
        expect(changeCount).toBe(0);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Independent pointer toggle
// ──────────────────────────────────────────────────────────────

export const IndependentPointerToggleTest: Story = {
  render: () => checkboxMenuTemplate('cb-pointer-trigger'),
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#cb-pointer-trigger'
    ) as HTMLElement;
    const items = getCheckboxItems(canvasElement);

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));

    await step(
      'clicking an unchecked item checks it, fires change, and keeps menu open',
      async () => {
        let receivedEvent: Event | null = null;
        menu.addEventListener('change', (event) => {
          receivedEvent = event;
        });

        await userEvent.click(items[1]);
        await items[1].updateComplete;

        expect(items[1].checked).toBe(true);
        expect(items[1].getAttribute('aria-checked')).toBe('true');
        expect(items[0].checked, 'sibling remains checked').toBe(true);
        expect(menu.open, 'menu stays open on pointer click').toBe(true);
        expect(receivedEvent).not.toBeNull();
        expect(receivedEvent!.bubbles).toBe(true);
        expect(receivedEvent!.composed).toBe(true);
        expect(receivedEvent!.cancelable).toBe(false);
      }
    );

    await step(
      'clicking a checked item unchecks it without affecting siblings',
      async () => {
        await userEvent.click(items[0]);
        await items[0].updateComplete;

        expect(items[0].checked).toBe(false);
        expect(items[0].getAttribute('aria-checked')).toBe('false');
        expect(items[1].checked, 'other item stays checked').toBe(true);
        expect(menu.open).toBe(true);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Keyboard activation and navigation
// ──────────────────────────────────────────────────────────────

export const KeyboardActivationAndNavigationTest: Story = {
  render: () => checkboxMenuTemplate('cb-keyboard-trigger'),
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#cb-keyboard-trigger'
    ) as HTMLElement;
    const items = getCheckboxItems(canvasElement);

    await userEvent.click(trigger);
    await waitFor(() => expect(document.activeElement).toBe(items[0]));

    await step(
      'arrow keys and Home/End move focus without changing checked state',
      async () => {
        pressFromActiveRow('ArrowDown');
        expect(document.activeElement).toBe(items[1]);
        expect(items[0].checked).toBe(true);
        expect(items[1].checked).toBe(false);

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'disabled checkbox row stays arrow-reachable'
        ).toBe(items[2]);

        pressFromActiveRow('Home');
        expect(document.activeElement).toBe(items[0]);

        pressFromActiveRow('End');
        expect(document.activeElement).toBe(items[2]);
      }
    );

    await step(
      'Space toggles checked, fires change, keeps menu open, and retains focus',
      async () => {
        pressFromActiveRow('ArrowUp');
        expect(document.activeElement).toBe(items[1]);

        let changeCount = 0;
        items[1].addEventListener('change', () => changeCount++);

        const down = pressFromActiveRow(' ');
        await items[1].updateComplete;

        expect(down.defaultPrevented, 'Space prevents page scroll').toBe(true);
        expect(items[1].checked).toBe(true);
        expect(items[1].getAttribute('aria-checked')).toBe('true');
        expect(changeCount).toBe(1);
        expect(menu.open, 'Space keeps menu open').toBe(true);
        expect(document.activeElement, 'focus stays on toggled row').toBe(
          items[1]
        );
      }
    );

    await step(
      'modified and repeated activation keys do not toggle',
      async () => {
        pressFromActiveRow(' ', { ctrlKey: true });
        pressFromActiveRow('Enter', { shiftKey: true });
        pressFromActiveRow(' ', { repeat: true });
        await items[1].updateComplete;

        expect(items[1].checked).toBe(true);
        expect(menu.open).toBe(true);
      }
    );

    await step('Enter toggles checked and closes the menu', async () => {
      pressFromActiveRow('Enter');
      await items[1].updateComplete;

      expect(items[1].checked).toBe(false);
      expect(items[1].getAttribute('aria-checked')).toBe('false');
      await waitFor(() => expect(menu.open).toBe(false));
    });

    await step(
      'checked state persists and first enabled checked item receives focus on reopen',
      async () => {
        // Uncheck first item, check second item, close, then reopen: focus should
        // land on the second item (the first enabled checked row).
        items[0].checked = false;
        items[1].checked = true;
        await Promise.all([items[0].updateComplete, items[1].updateComplete]);

        await userEvent.click(trigger);
        await waitFor(() => expect(menu.open).toBe(true));
        await waitFor(() =>
          expect(
            document.activeElement,
            'reopening focuses the first enabled checked row'
          ).toBe(items[1])
        );

        expect(items[0].checked).toBe(false);
        expect(items[1].checked).toBe(true);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Disabled state
// ──────────────────────────────────────────────────────────────

export const DisabledCheckboxItemTest: Story = {
  render: () => html`
    <swc-button id="cb-disabled-trigger">View</swc-button>
    <swc-menu for="cb-disabled-trigger">
      <swc-menu-item-checkbox checked disabled>
        <span slot="label">Locked setting</span>
      </swc-menu-item-checkbox>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#cb-disabled-trigger'
    ) as HTMLElement;
    const item = getCheckboxItems(canvasElement)[0];

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    await waitFor(() => expect(document.activeElement).toBe(item));

    await step(
      'preserves aria-checked alongside aria-disabled and blocks all activation',
      async () => {
        expect(item.getAttribute('aria-disabled')).toBe('true');
        expect(item.getAttribute('aria-checked')).toBe('true');

        let changeCount = 0;
        item.addEventListener('change', () => changeCount++);

        await userEvent.click(item);
        pressFromActiveRow(' ');
        pressFromActiveRow('Enter');
        await item.updateComplete;

        expect(item.checked).toBe(true);
        expect(item.getAttribute('aria-checked')).toBe('true');
        expect(changeCount).toBe(0);
        expect(menu.open, 'disabled row does not close menu').toBe(true);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Size propagation and mixed-selection warning
// ──────────────────────────────────────────────────────────────

export const SizePropagationAndMixedWarningTest: Story = {
  render: () => html`
    <swc-button id="cb-size-trigger">View</swc-button>
    <swc-menu for="cb-size-trigger" size="l">
      <swc-menu-item-checkbox checked>
        <span slot="label">Show rulers</span>
      </swc-menu-item-checkbox>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const item = getCheckboxItems(canvasElement)[0];

    await step('propagates menu size onto checkbox rows', async () => {
      await waitFor(() => expect(item.size).toBe('l'));
      const icon = item.shadowRoot?.querySelector('swc-ui-icon');
      expect(icon?.getAttribute('size')).toBe('m');

      menu.size = 's';
      await menu.updateComplete;
      await waitFor(() => expect(item.size).toBe('s'));
      await item.updateComplete;
      expect(
        item.shadowRoot?.querySelector('swc-ui-icon')?.getAttribute('size')
      ).toBe('xs');
    });

    await step(
      'warns in dev mode when mixing menu item types without swc-menu-group',
      async () => {
        await withWarningSpy(async (warnCalls) => {
          const plainItem = document.createElement('swc-menu-item');
          const label = document.createElement('span');
          label.slot = 'label';
          label.textContent = 'Cut';
          plainItem.append(label);
          menu.append(plainItem);

          await waitFor(() =>
            expect(
              warnCalls.some((call) =>
                String(call[1]).includes('mixed menu item selection types')
              ),
              'emits mixed menu item selection types warning'
            ).toBe(true)
          );
          plainItem.remove();
        });
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Scroll checked row into view and Space close guard
// ──────────────────────────────────────────────────────────────

export const ScrollCheckedIntoViewAndSpaceCloseGuardTest: Story = {
  render: () => html`
    <swc-button id="cb-scroll-trigger">View</swc-button>
    <swc-menu for="cb-scroll-trigger">
      ${Array.from(
        { length: 12 },
        (_, i) => html`
          <swc-menu-item-checkbox ?checked=${i === 11}>
            <span slot="label">Setting ${i + 1}</span>
          </swc-menu-item-checkbox>
        `
      )}
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#cb-scroll-trigger'
    ) as HTMLElement;
    const items = getCheckboxItems(canvasElement);
    const surface = menu.shadowRoot!.querySelector('.swc-Menu') as HTMLElement;
    surface.style.maxBlockSize = '120px';

    await step(
      'opening scrolls a checked row below the fold into view within the menu surface',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(menu.open).toBe(true));
        await waitFor(() => expect(document.activeElement).toBe(items[11]));

        const surfaceRect = surface.getBoundingClientRect();
        const itemRect = items[11].getBoundingClientRect();
        expect(surface.scrollTop).toBeGreaterThan(0);
        expect(itemRect.top).toBeGreaterThanOrEqual(surfaceRect.top - 1);
        expect(itemRect.bottom).toBeLessThanOrEqual(surfaceRect.bottom + 1);
      }
    );

    await step(
      'consumer closing menu on Space change does not reopen on Space keyup',
      async () => {
        menu.addEventListener('change', () => {
          menu.open = false;
        });

        const target = document.activeElement as HTMLElement;
        target.dispatchEvent(keyEvent('keydown', ' '));
        await waitFor(() => expect(menu.open).toBe(false));

        // Simulate trigger receiving the keyup/click of the same Space press
        // before release clears the guard.
        trigger.click();
        expect(menu.open, 'held Space guard prevents trigger reopen').toBe(
          false
        );

        document.dispatchEvent(keyEvent('keyup', ' '));
      }
    );
  },
};
