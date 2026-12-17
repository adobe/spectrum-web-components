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
import { MenuItemRadio } from '@adobe/spectrum-wc/components/menu-item-radio.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/menu-item-radio/swc-menu-item-radio.js';

import meta from '../stories/menu-item-radio.stories.js';

export default {
  ...meta,
  title: 'Menu/Menu item radio/Tests',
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

const getRadioItems = (root: ParentNode): MenuItemRadio[] =>
  Array.from(root.querySelectorAll<MenuItemRadio>('swc-menu-item-radio'));

const radioMenuTemplate = (id: string) => html`
  <swc-button id=${id}>Sort by</swc-button>
  <swc-menu for=${id}>
    <swc-menu-item-radio checked>
      <span slot="label">Name</span>
    </swc-menu-item-radio>
    <swc-menu-item-radio>
      <span slot="label">Date</span>
      <span slot="description">Most recently modified</span>
      <span slot="secondary">⌘D</span>
    </swc-menu-item-radio>
    <swc-menu-item-radio disabled>
      <span slot="label">Size</span>
    </swc-menu-item-radio>
  </swc-menu>
`;

// ──────────────────────────────────────────────────────────────
// TEST: Defaults and semantics
// ──────────────────────────────────────────────────────────────

export const DefaultsAndSemanticsTest: Story = {
  render: () => radioMenuTemplate('radio-defaults-trigger'),
  play: async ({ canvasElement, step }) => {
    const items = getRadioItems(canvasElement);
    await Promise.all(items.map((item) => item.updateComplete));

    await step('exposes fixed menuitemradio role and defaults', async () => {
      expect(items[0].getAttribute('role')).toBe('menuitemradio');
      expect(items[0].checked).toBe(true);
      expect(items[0].getAttribute('aria-checked')).toBe('true');
      expect(items[0].size).toBe('m');

      expect(items[1].getAttribute('role')).toBe('menuitemradio');
      expect(items[1].checked).toBe(false);
      expect(items[1].getAttribute('aria-checked')).toBe('false');
      expect(items[1].disabled).toBe(false);
      expect(items[1].getAttribute('aria-disabled')).toBeNull();
    });

    await step(
      'renders decorative checkmark indicator without nested controls',
      async () => {
        const checkedIndicator = items[0].shadowRoot?.querySelector(
          '.swc-MenuItemRadio-indicator'
        );
        const uncheckedIndicator = items[1].shadowRoot?.querySelector(
          '.swc-MenuItemRadio-indicator'
        );
        expect(checkedIndicator?.getAttribute('aria-hidden')).toBe('true');
        expect(checkedIndicator?.querySelector('swc-ui-icon')).not.toBeNull();
        expect(uncheckedIndicator?.getAttribute('aria-hidden')).toBe('true');
        expect(uncheckedIndicator?.querySelector('swc-ui-icon')).toBeNull();
        expect(items[0].shadowRoot?.querySelector('input')).toBeNull();
      }
    );

    await step(
      'programmatic checked assignment enforces mutual exclusion without firing change',
      async () => {
        let changeCount = 0;
        items[1].addEventListener('change', () => changeCount++);

        items[1].checked = true;
        await Promise.all([items[0].updateComplete, items[1].updateComplete]);

        expect(items[1].hasAttribute('checked')).toBe(true);
        expect(items[1].getAttribute('aria-checked')).toBe('true');
        expect(
          items[1].shadowRoot?.querySelector('swc-ui-icon')
        ).not.toBeNull();
        expect(items[0].checked, 'previous sibling unchecked').toBe(false);
        expect(items[0].getAttribute('aria-checked')).toBe('false');
        expect(items[0].shadowRoot?.querySelector('swc-ui-icon')).toBeNull();
        expect(changeCount).toBe(0);
      }
    );

    await step(
      'moving an already-rendered checked item into another menu reconciles mutual exclusion',
      async () => {
        const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
        const otherMenu = document.createElement('swc-menu');
        const movedItem = document.createElement(
          'swc-menu-item-radio'
        ) as MenuItemRadio;
        movedItem.checked = true;
        const label = document.createElement('span');
        label.slot = 'label';
        label.textContent = 'Kind';
        movedItem.append(label);
        otherMenu.append(movedItem);
        canvasElement.append(otherMenu);
        await movedItem.updateComplete;

        menu.append(movedItem);
        await Promise.all([items[1].updateComplete, movedItem.updateComplete]);

        expect(movedItem.checked).toBe(true);
        expect(movedItem.getAttribute('aria-checked')).toBe('true');
        expect(items[1].checked, 'existing checked sibling unchecked').toBe(
          false
        );
        expect(items[1].getAttribute('aria-checked')).toBe('false');

        movedItem.remove();
        otherMenu.remove();
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Exclusive pointer selection
// ──────────────────────────────────────────────────────────────

export const ExclusivePointerSelectionTest: Story = {
  render: () => radioMenuTemplate('radio-pointer-trigger'),
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#radio-pointer-trigger'
    ) as HTMLElement;
    const items = getRadioItems(canvasElement);

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));

    await step(
      'clicking an unchecked item checks it, unchecks previous sibling, fires change, and closes menu',
      async () => {
        let receivedEvent: Event | null = null;
        let siblingCheckedDuringEvent: boolean | null = null;
        menu.addEventListener('change', (event) => {
          receivedEvent = event;
          siblingCheckedDuringEvent = items[0].checked;
        });

        await userEvent.click(items[1]);
        await Promise.all([items[0].updateComplete, items[1].updateComplete]);

        expect(items[1].checked).toBe(true);
        expect(items[1].getAttribute('aria-checked')).toBe('true');
        expect(items[0].checked, 'previous sibling unchecked').toBe(false);
        expect(items[0].getAttribute('aria-checked')).toBe('false');
        expect(
          siblingCheckedDuringEvent,
          'sibling already unchecked when change fires'
        ).toBe(false);
        expect(receivedEvent).not.toBeNull();
        expect(receivedEvent!.bubbles).toBe(true);
        expect(receivedEvent!.composed).toBe(true);
        expect(receivedEvent!.cancelable).toBe(false);
        await waitFor(() => expect(menu.open).toBe(false));
      }
    );

    await step(
      'clicking an already-checked item keeps it checked, fires no change, and closes menu',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(menu.open).toBe(true));

        let changeCount = 0;
        menu.addEventListener('change', () => changeCount++);

        await userEvent.click(items[1]);
        await items[1].updateComplete;

        expect(items[1].checked, 'remains checked').toBe(true);
        expect(items[1].getAttribute('aria-checked')).toBe('true');
        expect(changeCount, 'no change event for already-checked item').toBe(0);
        await waitFor(() => expect(menu.open).toBe(false));
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Keyboard activation and navigation
// ──────────────────────────────────────────────────────────────

export const KeyboardActivationAndNavigationTest: Story = {
  render: () => radioMenuTemplate('radio-keyboard-trigger'),
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#radio-keyboard-trigger'
    ) as HTMLElement;
    const items = getRadioItems(canvasElement);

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
          'disabled radio row stays arrow-reachable'
        ).toBe(items[2]);

        pressFromActiveRow('Home');
        expect(document.activeElement).toBe(items[0]);

        pressFromActiveRow('End');
        expect(document.activeElement).toBe(items[2]);
      }
    );

    await step(
      'Space checks focused item, unchecks previous sibling, fires change, keeps menu open, and retains focus',
      async () => {
        pressFromActiveRow('ArrowUp');
        expect(document.activeElement).toBe(items[1]);

        let changeCount = 0;
        items[1].addEventListener('change', () => changeCount++);

        const down = pressFromActiveRow(' ');
        await Promise.all([items[0].updateComplete, items[1].updateComplete]);

        expect(down.defaultPrevented, 'Space prevents page scroll').toBe(true);
        expect(items[1].checked).toBe(true);
        expect(items[1].getAttribute('aria-checked')).toBe('true');
        expect(items[0].checked).toBe(false);
        expect(items[0].getAttribute('aria-checked')).toBe('false');
        expect(changeCount).toBe(1);
        expect(menu.open, 'Space keeps menu open').toBe(true);
        expect(document.activeElement, 'focus stays on selected row').toBe(
          items[1]
        );
      }
    );

    await step(
      'Space on already-checked item leaves it checked without firing change',
      async () => {
        let changeCount = 0;
        items[1].addEventListener('change', () => changeCount++);

        pressFromActiveRow(' ');
        await items[1].updateComplete;

        expect(items[1].checked).toBe(true);
        expect(changeCount).toBe(0);
        expect(menu.open).toBe(true);
      }
    );

    await step(
      'modified and repeated activation keys do not change selection',
      async () => {
        pressFromActiveRow('ArrowUp');
        expect(document.activeElement).toBe(items[0]);

        pressFromActiveRow(' ', { ctrlKey: true });
        pressFromActiveRow('Enter', { shiftKey: true });
        pressFromActiveRow(' ', { repeat: true });
        await items[0].updateComplete;

        expect(items[0].checked).toBe(false);
        expect(items[1].checked).toBe(true);
        expect(menu.open).toBe(true);
      }
    );

    await step(
      'Enter checks focused item, unchecks previous sibling, and closes menu',
      async () => {
        pressFromActiveRow('Enter');
        await Promise.all([items[0].updateComplete, items[1].updateComplete]);

        expect(items[0].checked).toBe(true);
        expect(items[0].getAttribute('aria-checked')).toBe('true');
        expect(items[1].checked).toBe(false);
        expect(items[1].getAttribute('aria-checked')).toBe('false');
        await waitFor(() => expect(menu.open).toBe(false));
      }
    );

    await step(
      'checked state persists and checked row receives focus on reopen',
      async () => {
        items[1].checked = true;
        await Promise.all([items[0].updateComplete, items[1].updateComplete]);

        await userEvent.click(trigger);
        await waitFor(() => expect(menu.open).toBe(true));
        await waitFor(() =>
          expect(
            document.activeElement,
            'reopening focuses the checked radio row'
          ).toBe(items[1])
        );

        expect(items[0].checked).toBe(false);
        expect(items[1].checked).toBe(true);
      }
    );

    await step(
      'Space held-key guard prevents trigger reopen when consumer closes menu in change handler',
      async () => {
        pressFromActiveRow('ArrowUp');
        expect(document.activeElement).toBe(items[0]);

        const closeOnChange = () => {
          menu.open = false;
        };
        menu.addEventListener('change', closeOnChange, { once: true });

        pressFromActiveRow(' ');
        await waitFor(() => expect(menu.open).toBe(false));
        // Simulate trigger receiving trailing click during the same Space press.
        trigger.click();
        await menu.updateComplete;
        expect(menu.open, 'menu stays closed during held Space release').toBe(
          false
        );
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Disabled radio item
// ──────────────────────────────────────────────────────────────

export const DisabledRadioItemTest: Story = {
  render: () => html`
    <swc-button id="radio-disabled-trigger">Sort by</swc-button>
    <swc-menu for="radio-disabled-trigger">
      <swc-menu-item-radio checked>
        <span slot="label">Name</span>
      </swc-menu-item-radio>
      <swc-menu-item-radio disabled>
        <span slot="label">Size</span>
      </swc-menu-item-radio>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#radio-disabled-trigger'
    ) as HTMLElement;
    const items = getRadioItems(canvasElement);

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    await waitFor(() => expect(document.activeElement).toBe(items[0]));

    await step(
      'disabled row stays arrow-reachable and blocks activation without changing siblings',
      async () => {
        pressFromActiveRow('ArrowDown');
        expect(document.activeElement).toBe(items[1]);
        expect(items[1].getAttribute('aria-disabled')).toBe('true');
        expect(items[1].getAttribute('aria-checked')).toBe('false');

        let changeCount = 0;
        menu.addEventListener('change', () => changeCount++);

        await userEvent.click(items[1]);
        pressFromActiveRow(' ');
        pressFromActiveRow('Enter');
        await Promise.all([items[0].updateComplete, items[1].updateComplete]);

        expect(items[1].checked).toBe(false);
        expect(items[0].checked, 'sibling stays checked').toBe(true);
        expect(changeCount).toBe(0);
        expect(menu.open, 'disabled row does not close menu').toBe(true);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Size propagation and mixed-type warning
// ──────────────────────────────────────────────────────────────

export const SizePropagationAndMixedWarningTest: Story = {
  render: () => html`
    <swc-button id="radio-size-trigger">Sort by</swc-button>
    <swc-menu for="radio-size-trigger" size="l">
      <swc-menu-item-radio checked>
        <span slot="label">Name</span>
      </swc-menu-item-radio>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const item = getRadioItems(canvasElement)[0];

    await step('propagates menu size onto radio rows and icon', async () => {
      await waitFor(() => expect(item.size).toBe('l'));
      const icon = item.shadowRoot?.querySelector('swc-ui-icon');
      expect(icon?.getAttribute('size')).toBe('l');

      menu.size = 's';
      await menu.updateComplete;
      await waitFor(() => expect(item.size).toBe('s'));
      await item.updateComplete;
      expect(
        item.shadowRoot?.querySelector('swc-ui-icon')?.getAttribute('size')
      ).toBe('s');
    });

    await step(
      'warns in dev mode when mixing menu item selection types without swc-menu-section',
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
              warnCalls.some(
                (call) =>
                  String(call[1]).includes('mixed menu item selection types') &&
                  String(call[1]).includes('<swc-menu-section>')
              ),
              'emits mixed menu item selection types warning referencing <swc-menu-section>'
            ).toBe(true)
          );
          plainItem.remove();
        });
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Scrollable checked item on open
// ──────────────────────────────────────────────────────────────

export const ScrollableCheckedItemOnOpenTest: Story = {
  render: () => html`
    <swc-button id="radio-scroll-trigger">Sort by</swc-button>
    <swc-menu for="radio-scroll-trigger">
      <swc-menu-item-radio>
        <span slot="label">Option 1</span>
      </swc-menu-item-radio>
      <swc-menu-item-radio>
        <span slot="label">Option 2</span>
      </swc-menu-item-radio>
      <swc-menu-item-radio>
        <span slot="label">Option 3</span>
      </swc-menu-item-radio>
      <swc-menu-item-radio>
        <span slot="label">Option 4</span>
      </swc-menu-item-radio>
      <swc-menu-item-radio>
        <span slot="label">Option 5</span>
      </swc-menu-item-radio>
      <swc-menu-item-radio>
        <span slot="label">Option 6</span>
      </swc-menu-item-radio>
      <swc-menu-item-radio>
        <span slot="label">Option 7</span>
      </swc-menu-item-radio>
      <swc-menu-item-radio checked>
        <span slot="label">Option 8</span>
      </swc-menu-item-radio>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#radio-scroll-trigger'
    ) as HTMLElement;
    const items = getRadioItems(canvasElement);
    const surface = menu.shadowRoot?.querySelector<HTMLElement>('.swc-Menu');
    expect(surface).not.toBeNull();
    // Constrain the menu surface so Option 8 starts below the visible fold.
    surface!.style.setProperty('max-block-size', '110px');

    const initialPageScrollY = window.scrollY;
    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    await waitFor(() => expect(document.activeElement).toBe(items[7]));

    await step(
      'scrolls the checked radio item into view inside the menu surface without scrolling the page',
      async () => {
        await waitFor(() => {
          expect(surface!.scrollTop).toBeGreaterThan(0);
          const surfaceRect = surface!.getBoundingClientRect();
          const rowRect = items[7].getBoundingClientRect();
          expect(rowRect.top).toBeGreaterThanOrEqual(surfaceRect.top - 1);
          expect(rowRect.bottom).toBeLessThanOrEqual(surfaceRect.bottom + 1);
        });
        expect(window.scrollY).toBe(initialPageScrollY);
      }
    );
  },
};
