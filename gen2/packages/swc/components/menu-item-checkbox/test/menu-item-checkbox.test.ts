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
import {
  getComponent,
  getComponents,
  withWarningSpy,
} from '@swc-test-helpers/dom';
import { expect, userEvent, waitFor } from 'storybook/test';

import { Menu } from '@adobe/spectrum-wc/components/menu.js';
import { MenuItemCheckbox } from '@adobe/spectrum-wc/components/menu-item-checkbox.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/menu-item-checkbox/swc-menu-item-checkbox.js';

import meta, { Selection } from '../stories/menu-item-checkbox.stories.js';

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

const getCheckboxItems = (
  canvasElement: HTMLElement
): Promise<MenuItemCheckbox[]> =>
  getComponents<MenuItemCheckbox>(canvasElement, 'swc-menu-item-checkbox');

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
    const items = await getCheckboxItems(canvasElement);

    await step('exposes fixed menuitemcheckbox role and defaults', async () => {
      expect(
        items[0].getAttribute('role'),
        'first row exposes fixed menuitemcheckbox role'
      ).toBe('menuitemcheckbox');
      expect(items[0].checked, 'first row starts checked').toBe(true);
      expect(
        items[0].getAttribute('aria-checked'),
        'checked row sets aria-checked="true"'
      ).toBe('true');
      expect(items[0].size, 'default size is m').toBe('m');

      expect(
        items[1].getAttribute('role'),
        'second row exposes fixed menuitemcheckbox role'
      ).toBe('menuitemcheckbox');
      expect(items[1].checked, 'second row starts unchecked').toBe(false);
      expect(
        items[1].getAttribute('aria-checked'),
        'unchecked row sets aria-checked="false"'
      ).toBe('false');
      expect(items[1].disabled, 'second row is enabled by default').toBe(false);
      expect(
        items[1].getAttribute('aria-disabled'),
        'enabled row omits aria-disabled'
      ).toBeNull();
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
        expect(
          checkedBox?.getAttribute('aria-hidden'),
          'checkbox indicator is decorative'
        ).toBe('true');
        expect(
          checkedBox?.querySelector('swc-ui-icon'),
          'checked row renders checkmark icon'
        ).not.toBeNull();
        expect(
          uncheckedBox?.querySelector('swc-ui-icon'),
          'unchecked row omits checkmark icon'
        ).toBeNull();
        expect(
          items[0].shadowRoot?.querySelector('input'),
          'row does not nest a native input'
        ).toBeNull();
      }
    );

    await step(
      'programmatic checked toggle updates aria-checked without firing change',
      async () => {
        let changeCount = 0;
        items[1].addEventListener('change', () => changeCount++);

        items[1].checked = true;
        await items[1].updateComplete;

        expect(
          items[1].hasAttribute('checked'),
          'checked property reflects to host attribute'
        ).toBe(true);
        expect(
          items[1].getAttribute('aria-checked'),
          'aria-checked updates to true'
        ).toBe('true');
        expect(
          items[1].shadowRoot?.querySelector('swc-ui-icon'),
          'checkmark icon appears when checked'
        ).not.toBeNull();
        expect(
          changeCount,
          'programmatic checked assignment does not fire change'
        ).toBe(0);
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
    const trigger = await getComponent(canvasElement, '#cb-pointer-trigger');
    const items = await getCheckboxItems(canvasElement);

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(menu.open, 'clicking trigger opens menu').toBe(true)
    );

    await step(
      'clicking an unchecked item checks it, fires change, and keeps menu open',
      async () => {
        let receivedEvent: Event | null = null;
        menu.addEventListener('change', (event) => {
          receivedEvent = event;
        });

        await userEvent.click(items[1]);
        await items[1].updateComplete;

        expect(items[1].checked, 'clicked item becomes checked').toBe(true);
        expect(
          items[1].getAttribute('aria-checked'),
          'clicked item updates aria-checked to true'
        ).toBe('true');
        expect(items[0].checked, 'sibling remains checked').toBe(true);
        expect(menu.open, 'menu stays open on pointer click').toBe(true);
        expect(receivedEvent, 'change event is dispatched').not.toBeNull();
        expect(receivedEvent!.bubbles, 'change event bubbles').toBe(true);
        expect(receivedEvent!.composed, 'change event is composed').toBe(true);
        expect(
          receivedEvent!.cancelable,
          'change event is non-cancelable'
        ).toBe(false);
      }
    );

    await step(
      'clicking a checked item unchecks it without affecting siblings',
      async () => {
        await userEvent.click(items[0]);
        await items[0].updateComplete;

        expect(items[0].checked, 'checked item unchecks on click').toBe(false);
        expect(
          items[0].getAttribute('aria-checked'),
          'unchecked item sets aria-checked="false"'
        ).toBe('false');
        expect(items[1].checked, 'other item stays checked').toBe(true);
        expect(menu.open, 'menu remains open after unchecking').toBe(true);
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
    const trigger = await getComponent(canvasElement, '#cb-keyboard-trigger');
    const items = await getCheckboxItems(canvasElement);

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(
        document.activeElement,
        'opening focuses first enabled checked row'
      ).toBe(items[0])
    );

    await step(
      'arrow keys and Home/End move focus without changing checked state',
      async () => {
        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown moves focus to second row'
        ).toBe(items[1]);
        expect(
          items[0].checked,
          'first row stays checked after ArrowDown'
        ).toBe(true);
        expect(
          items[1].checked,
          'second row stays unchecked after ArrowDown'
        ).toBe(false);

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'disabled checkbox row stays arrow-reachable'
        ).toBe(items[2]);

        pressFromActiveRow('Home');
        expect(document.activeElement, 'Home moves focus to first row').toBe(
          items[0]
        );

        pressFromActiveRow('End');
        expect(document.activeElement, 'End moves focus to last row').toBe(
          items[2]
        );
      }
    );

    await step(
      'Space toggles checked, fires change, keeps menu open, and retains focus',
      async () => {
        pressFromActiveRow('ArrowUp');
        expect(
          document.activeElement,
          'ArrowUp moves focus back to second row'
        ).toBe(items[1]);

        let changeCount = 0;
        items[1].addEventListener('change', () => changeCount++);

        const down = pressFromActiveRow(' ');
        await items[1].updateComplete;

        expect(down.defaultPrevented, 'Space prevents page scroll').toBe(true);
        expect(items[1].checked, 'Space checks focused row').toBe(true);
        expect(
          items[1].getAttribute('aria-checked'),
          'aria-checked updates to true on Space'
        ).toBe('true');
        expect(changeCount, 'Space dispatches one change event').toBe(1);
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

        expect(
          items[1].checked,
          'modified and repeat presses do not toggle checked'
        ).toBe(true);
        expect(menu.open, 'modified and repeat presses do not close menu').toBe(
          true
        );
      }
    );

    await step('Enter toggles checked and closes the menu', async () => {
      pressFromActiveRow('Enter');
      await items[1].updateComplete;

      expect(items[1].checked, 'Enter unchecks focused row').toBe(false);
      expect(
        items[1].getAttribute('aria-checked'),
        'aria-checked updates to false on Enter'
      ).toBe('false');
      await waitFor(() =>
        expect(menu.open, 'Enter closes the menu').toBe(false)
      );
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
        await waitFor(() =>
          expect(menu.open, 'trigger reopens the menu').toBe(true)
        );
        await waitFor(() =>
          expect(
            document.activeElement,
            'reopening focuses the first enabled checked row'
          ).toBe(items[1])
        );

        expect(items[0].checked, 'first row remains unchecked').toBe(false);
        expect(items[1].checked, 'second row remains checked').toBe(true);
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
    const trigger = await getComponent(canvasElement, '#cb-disabled-trigger');
    const item = (await getCheckboxItems(canvasElement))[0];

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(menu.open, 'clicking trigger opens disabled-item menu').toBe(true)
    );
    await waitFor(() =>
      expect(
        document.activeElement,
        'menu of only disabled rows focuses the first row'
      ).toBe(item)
    );

    await step(
      'preserves aria-checked alongside aria-disabled and blocks all activation',
      async () => {
        expect(
          item.getAttribute('aria-disabled'),
          'disabled row sets aria-disabled="true"'
        ).toBe('true');
        expect(
          item.getAttribute('aria-checked'),
          'disabled row preserves aria-checked="true"'
        ).toBe('true');

        let changeCount = 0;
        item.addEventListener('change', () => changeCount++);

        await userEvent.click(item);
        pressFromActiveRow(' ');
        pressFromActiveRow('Enter');
        await item.updateComplete;

        expect(item.checked, 'disabled row does not toggle checked').toBe(true);
        expect(
          item.getAttribute('aria-checked'),
          'disabled row keeps aria-checked="true"'
        ).toBe('true');
        expect(changeCount, 'disabled row fires no change events').toBe(0);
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
    const item = (await getCheckboxItems(canvasElement))[0];

    await step('propagates menu size onto checkbox rows', async () => {
      await waitFor(() =>
        expect(
          item.size,
          'initial menu size l propagates to checkbox row'
        ).toBe('l')
      );
      const icon = item.shadowRoot?.querySelector('swc-ui-icon');
      expect(
        icon?.getAttribute('size'),
        'large checkbox row renders medium checkmark icon'
      ).toBe('m');

      menu.size = 's';
      await menu.updateComplete;
      await waitFor(() =>
        expect(
          item.size,
          'updated menu size s propagates to checkbox row'
        ).toBe('s')
      );
      await item.updateComplete;
      expect(
        item.shadowRoot?.querySelector('swc-ui-icon')?.getAttribute('size'),
        'small checkbox row renders extra-small checkmark icon'
      ).toBe('xs');
    });

    await step(
      'warns in dev mode when mixing menu item types without swc-menu-section',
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
    const trigger = await getComponent(canvasElement, '#cb-scroll-trigger');
    const items = await getCheckboxItems(canvasElement);
    const surface = menu.shadowRoot!.querySelector('.swc-Menu') as HTMLElement;
    surface.style.maxBlockSize = '120px';

    await step(
      'opening scrolls a checked row below the fold into view within the menu surface',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() =>
          expect(menu.open, 'clicking trigger opens scrollable menu').toBe(true)
        );
        await waitFor(() =>
          expect(
            document.activeElement,
            'opening focuses checked row below the fold'
          ).toBe(items[11])
        );

        const surfaceRect = surface.getBoundingClientRect();
        const itemRect = items[11].getBoundingClientRect();
        expect(
          surface.scrollTop,
          'menu surface scrolls down to reveal focused row'
        ).toBeGreaterThan(0);
        expect(
          itemRect.top,
          'focused row top is within visible scrollport'
        ).toBeGreaterThanOrEqual(surfaceRect.top - 1);
        expect(
          itemRect.bottom,
          'focused row bottom is within visible scrollport'
        ).toBeLessThanOrEqual(surfaceRect.bottom + 1);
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
        await waitFor(() =>
          expect(
            menu.open,
            'consumer change handler closes menu on Space'
          ).toBe(false)
        );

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

// ──────────────────────────────────────────────────────────────
// TEST: Selection story live summary
// ──────────────────────────────────────────────────────────────

export const SelectionStorySummaryTest: Story = {
  ...Selection,
  play: async ({ canvasElement, step }) => {
    const trigger = await getComponent(
      canvasElement,
      '#checkbox-selection-trigger'
    );
    const items = await getCheckboxItems(canvasElement);
    const output = canvasElement.querySelector(
      '[data-selection-output]'
    ) as HTMLElement;

    await userEvent.click(trigger);

    await step(
      'updates summary synchronously when checking a second row',
      async () => {
        await userEvent.click(items[1]);
        expect(
          output.textContent?.trim(),
          'summary includes both Show rulers and Show grid immediately on change'
        ).toBe('Current selection: Show rulers, Show grid');
      }
    );

    await step(
      'updates summary synchronously when unchecking the first row',
      async () => {
        await userEvent.click(items[0]);
        expect(
          output.textContent?.trim(),
          'summary drops Show rulers and shows only Show grid immediately on change'
        ).toBe('Current selection: Show grid');
      }
    );
  },
};
