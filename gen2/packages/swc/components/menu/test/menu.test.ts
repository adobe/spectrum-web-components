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
  waitForEvent,
  withWarningSpy,
} from '@swc-test-helpers/dom';
import { expect, userEvent, waitFor } from 'storybook/test';

import { Menu, MenuItem } from '@adobe/spectrum-wc/components/menu.js';
import {
  MENU_PLACEMENTS,
  MENU_VALID_SIZES,
} from '@adobe/spectrum-wc-core/components/menu/Menu.types.js';
import { MENU_ITEM_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu/MenuItem.types.js';
import { isTopDismissible } from '@adobe/spectrum-wc-core/utils.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu/swc-menu-item.js';

import meta, { OpenAndClose } from '../stories/menu.stories.js';

// This file defines dev-only test stories that reuse the main story metadata.
export default {
  ...meta,
  title: 'Menu/Tests',
  parameters: {
    ...meta.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

// ─── Test helpers ─────────────────────────────────────────────────────────────

const defaultItems = html`
  <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
  <swc-menu-item><span slot="label">Copy</span></swc-menu-item>
  <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
`;

// `userEvent.keyboard` tracks its own notion of focus and stops reaching the
// menu once a row has a shadow root, landing the key on `body`. Dispatching
// from the focused row is what a real key press does.
const keyEvent = (type: 'keydown' | 'keyup', key: string): KeyboardEvent =>
  new KeyboardEvent(type, {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
  });

// Rows activate on `keydown`, but a real press sends both halves and the menu
// guards against the keyup of the press that chose a row, so a synthetic press
// has to send both. The keydown is returned because that is the half the
// component cancels, for example to claim Enter from the browser.
const pressFromActiveRow = (key: string): KeyboardEvent => {
  const target = document.activeElement ?? document.body;
  const down = keyEvent('keydown', key);
  target.dispatchEvent(down);
  (document.activeElement ?? document.body).dispatchEvent(
    keyEvent('keyup', key)
  );
  return down;
};

// Rows take their text from a named `label` slot, so a bare text node renders
// nowhere; every programmatically built row needs a real slotted element.
const labelSpan = (text: string): HTMLSpanElement => {
  const span = document.createElement('span');
  span.slot = 'label';
  span.textContent = text;
  return span;
};

const getItems = (canvasElement: HTMLElement): HTMLElement[] =>
  Array.from(canvasElement.querySelectorAll('swc-menu-item')) as HTMLElement[];

// The native popover lives on the shadow-internal `.swc-Menu` surface, not on
// the `<swc-menu>` host, so `:popover-open` must be checked there.
const isMenuOpen = (menu: Menu): boolean =>
  menu.shadowRoot?.querySelector('.swc-Menu')?.matches(':popover-open') ??
  false;

// ──────────────────────────────────────────────────────────────
// TEST: Defaults
// ──────────────────────────────────────────────────────────────

export const DefaultsTest: Story = {
  render: () => html`
    <swc-button id="defaults-trigger">Edit</swc-button>
    <swc-menu for="defaults-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step('renders expected default property values', async () => {
      expect(menu.placement, 'default placement is bottom-start').toBe(
        'bottom-start'
      );
      expect(menu.shouldFlip, 'default shouldFlip is true').toBe(true);
      expect(menu.open, 'default open is false').toBe(false);
      expect(menu.size, 'default size is m').toBe('m');
      expect(menu.for, 'for reflects the attribute').toBe('defaults-trigger');
      expect(menu.triggerElement, 'default triggerElement is null').toBeNull();
    });

    await step('does not set a role on the host element', async () => {
      expect(menu.hasAttribute('role'), 'host has no role attribute').toBe(
        false
      );
    });

    await step(
      'renders popover="auto" and role="menu" on the shadow-internal surface',
      async () => {
        const surface = menu.shadowRoot?.querySelector('.swc-Menu');
        expect(
          surface?.getAttribute('popover'),
          'shadow surface is popover="auto"'
        ).toBe('auto');
        expect(
          surface?.getAttribute('role'),
          'shadow surface has role="menu"'
        ).toBe('menu');
      }
    );

    await step(
      'does not carry an actual-placement attribute while closed',
      async () => {
        expect(
          menu.hasAttribute('actual-placement'),
          'no actual-placement while closed'
        ).toBe(false);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Properties / Attributes
// ──────────────────────────────────────────────────────────────

export const PropertyMutationTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step('reflects placement attribute after mutation', async () => {
      menu.placement = 'top-end';
      await menu.updateComplete;
      expect(menu.getAttribute('placement'), 'placement is top-end').toBe(
        'top-end'
      );

      menu.placement = 'bottom-start';
      await menu.updateComplete;
      expect(
        menu.getAttribute('placement'),
        'placement reverts to bottom-start'
      ).toBe('bottom-start');
    });

    await step('updates the shouldFlip property directly', async () => {
      menu.shouldFlip = false;
      await menu.updateComplete;
      expect(menu.shouldFlip, 'shouldFlip is false').toBe(false);

      menu.shouldFlip = true;
      await menu.updateComplete;
      expect(menu.shouldFlip, 'shouldFlip reverts to true').toBe(true);
    });

    await step('reflects open attribute after mutation', async () => {
      menu.open = true;
      await waitFor(() => expect(menu.hasAttribute('open')).toBe(true));
      menu.open = false;
      await waitFor(() => expect(menu.hasAttribute('open')).toBe(false));
    });

    await step('renders in every valid size', async () => {
      for (const size of MENU_VALID_SIZES) {
        menu.size = size;
        await menu.updateComplete;
        expect(menu.size, `size property is "${size}"`).toBe(size);
        expect(menu.getAttribute('size'), `size attribute is "${size}"`).toBe(
          size
        );
      }
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Lifecycle events
// ──────────────────────────────────────────────────────────────

export const LifecycleEventsTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step('fires swc-open and swc-after-open when opened', async () => {
      // swc-after-open waits on the transition, so it can land either side
      // of the popover-open flip. Await the events, don't poll around them.
      const openPromise = waitForEvent(menu, 'swc-open');
      const afterOpenPromise = waitForEvent(menu, 'swc-after-open');

      menu.open = true;
      await openPromise;
      await afterOpenPromise;
    });

    await step('fires swc-close and swc-after-close when closed', async () => {
      const closePromise = waitForEvent(menu, 'swc-close');
      const afterClosePromise = waitForEvent(menu, 'swc-after-close');

      menu.open = false;
      await closePromise;
      await afterClosePromise;
    });

    await step('dispatches events that bubble and are composed', async () => {
      const openPromise = waitForEvent(menu, 'swc-open');
      const afterOpenPromise = waitForEvent(menu, 'swc-after-open');
      menu.open = true;
      const openEvent = await openPromise;
      const afterOpenEvent = await afterOpenPromise;

      const closePromise = waitForEvent(menu, 'swc-close');
      const afterClosePromise = waitForEvent(menu, 'swc-after-close');
      menu.open = false;
      const closeEvent = await closePromise;
      const afterCloseEvent = await afterClosePromise;

      for (const [name, event] of [
        ['swc-open', openEvent],
        ['swc-after-open', afterOpenEvent],
        ['swc-close', closeEvent],
        ['swc-after-close', afterCloseEvent],
      ] as const) {
        expect(event.bubbles, `${name} bubbles`).toBe(true);
        expect(event.composed, `${name} is composed`).toBe(true);
      }
    });
  },
};

export const StartsOpenNoPhantomEventTest: Story = {
  render: () => html`
    <button id="starts-open-trigger">Edit</button>
    <div id="starts-open-mount"></div>
  `,
  play: async ({ canvasElement, step }) => {
    const mount = canvasElement.querySelector(
      '#starts-open-mount'
    ) as HTMLElement;

    await step(
      'does not dispatch swc-open when the menu starts already open',
      async () => {
        let openFired = false;
        const menu = document.createElement('swc-menu') as Menu;
        menu.addEventListener('swc-open', () => (openFired = true));
        menu.setAttribute('for', 'starts-open-trigger');
        menu.open = true;
        menu.innerHTML =
          '<swc-menu-item><span slot="label">Cut</span></swc-menu-item>';
        mount.appendChild(menu);

        await menu.updateComplete;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
        expect(
          openFired,
          'swc-open does not fire on the very first render'
        ).toBe(false);

        menu.open = false;
        await menu.updateComplete;
        menu.remove();
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Click-to-toggle
// ──────────────────────────────────────────────────────────────

export const ClickToToggleTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#open-close-trigger'
    ) as HTMLElement;

    await step('clicking the trigger opens the menu', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
      expect(menu.open, 'open is true after trigger click').toBe(true);
    });

    await step('clicking the trigger again closes the menu', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(isMenuOpen(menu)).toBe(false));
      expect(menu.open, 'open is false after second trigger click').toBe(false);
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Trigger ARIA wiring
// ──────────────────────────────────────────────────────────────

export const TriggerAriaWiringNativeTest: Story = {
  render: () => html`
    <button id="aria-native-trigger">Native trigger</button>
    <swc-menu for="aria-native-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#aria-native-trigger'
    ) as HTMLButtonElement;

    await step(
      'wires aria-haspopup and aria-expanded directly on a native trigger',
      async () => {
        expect(
          trigger.getAttribute('aria-haspopup'),
          'aria-haspopup is menu'
        ).toBe('menu');
        expect(
          trigger.getAttribute('aria-expanded'),
          'aria-expanded starts false'
        ).toBe('false');

        menu.open = true;
        await menu.updateComplete;
        expect(
          trigger.getAttribute('aria-expanded'),
          'aria-expanded reflects open'
        ).toBe('true');

        menu.open = false;
        await menu.updateComplete;
        expect(
          trigger.getAttribute('aria-expanded'),
          'aria-expanded reflects closed'
        ).toBe('false');
      }
    );
  },
};

export const TriggerAriaWiringSwcButtonTest: Story = {
  render: () => html`
    <swc-button id="aria-swc-trigger">Edit</swc-button>
    <swc-menu for="aria-swc-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const swcTrigger = canvasElement.querySelector(
      '#aria-swc-trigger'
    ) as HTMLElement & { updateComplete: Promise<boolean> };
    await swcTrigger.updateComplete;
    const innerButton = swcTrigger.shadowRoot?.querySelector('button') ?? null;

    await step(
      'wires aria-haspopup and aria-expanded onto the inner shadow button',
      async () => {
        expect(innerButton, 'swc-button has an inner button').toBeTruthy();
        expect(
          innerButton?.getAttribute('aria-haspopup'),
          'inner button aria-haspopup'
        ).toBe('menu');
        expect(
          innerButton?.getAttribute('aria-expanded'),
          'inner button aria-expanded before open'
        ).toBe('false');

        menu.open = true;
        await menu.updateComplete;
        expect(
          innerButton?.getAttribute('aria-expanded'),
          'inner button aria-expanded after open'
        ).toBe('true');

        menu.open = false;
        await menu.updateComplete;
      }
    );

    // The menu-button pattern names the menu after its button. `swc-menu` has
    // no `label` of its own, so without this the `role="menu"` surface reaches
    // assistive tech unnamed.
    await step('names the role="menu" surface after its trigger', async () => {
      const surface = menu.shadowRoot?.querySelector('.swc-Menu') as
        | (HTMLElement & { ariaLabelledByElements?: readonly Element[] | null })
        | null;
      // Wiring, not the computed name: Chromium resolves the reference but
      // Playwright can't see IDL-only ones. Same shape as tooltip.test.ts.
      expect(
        [...(surface?.ariaLabelledByElements ?? [])],
        'surface is labelled by the trigger'
      ).toContain(swcTrigger);
    });
  },
};

export const TriggerElementOverrideTest: Story = {
  render: () => html`
    <button id="aria-wrong-trigger">Wrong</button>
    <button id="aria-correct-trigger">Correct</button>
    <swc-menu for="aria-wrong-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const wrong = canvasElement.querySelector(
      '#aria-wrong-trigger'
    ) as HTMLButtonElement;
    const correct = canvasElement.querySelector(
      '#aria-correct-trigger'
    ) as HTMLButtonElement;

    await step(
      'triggerElement overrides for and receives the ARIA wiring instead',
      async () => {
        menu.triggerElement = correct;
        await menu.updateComplete;

        expect(
          correct.getAttribute('aria-haspopup'),
          'correct target is wired'
        ).toBe('menu');
        expect(
          wrong.hasAttribute('aria-haspopup'),
          'for target is not wired once triggerElement overrides it'
        ).toBe(false);
      }
    );

    await step(
      'click on the triggerElement target toggles the menu',
      async () => {
        await userEvent.click(correct);
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
        menu.open = false;
        await menu.updateComplete;
      }
    );
  },
};

export const TriggerSwapClearsOldAriaTest: Story = {
  render: () => html`
    <button id="aria-old-trigger">Old</button>
    <button id="aria-new-trigger">New</button>
    <swc-menu for="aria-old-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const oldTrigger = canvasElement.querySelector(
      '#aria-old-trigger'
    ) as HTMLButtonElement;
    const newTrigger = canvasElement.querySelector(
      '#aria-new-trigger'
    ) as HTMLButtonElement;

    await step('wires the initial for target', async () => {
      expect(
        oldTrigger.getAttribute('aria-haspopup'),
        'initial trigger aria-haspopup'
      ).toBe('menu');
    });

    await step(
      'swapping for to a new id clears the previous trigger and wires the new one',
      async () => {
        menu.for = 'aria-new-trigger';
        await menu.updateComplete;

        expect(
          oldTrigger.hasAttribute('aria-haspopup'),
          'old trigger aria-haspopup cleared'
        ).toBe(false);
        expect(
          oldTrigger.hasAttribute('aria-expanded'),
          'old trigger aria-expanded cleared'
        ).toBe(false);
        expect(
          newTrigger.getAttribute('aria-haspopup'),
          'new trigger is wired'
        ).toBe('menu');
      }
    );
  },
};

export const ForIdNotFoundWarningTest: Story = {
  render: () => html`
    <swc-menu for="does-not-exist">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step(
      'warns in DEBUG mode when the for attribute does not resolve to an element',
      () =>
        withWarningSpy(async (warnCalls) => {
          menu.open = true;
          await menu.updateComplete;
          menu.open = false;
          await menu.updateComplete;

          expect(
            warnCalls.length,
            'at least one warning is emitted for unresolved for attribute'
          ).toBeGreaterThan(0);
          expect(
            String(warnCalls[0]?.[1] ?? ''),
            'warning message references the for attribute value'
          ).toContain('does-not-exist');
        })
    );
  },
};

export const NoTriggerNoThrowTest: Story = {
  render: () => html`
    <swc-menu>${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step(
      'opens without throwing when no for attribute or triggerElement is set',
      async () => {
        const activeElementBefore = document.activeElement;
        let threw = false;
        try {
          menu.open = true;
          await menu.updateComplete;
        } catch {
          threw = true;
        }
        expect(threw, 'no error thrown when opening without a trigger').toBe(
          false
        );
        // MenuBase._show() guards the focus-first-row step on a resolved
        // trigger, since without one the surface never gets `actual-placement`
        // and stays invisible; focus should not move into it.
        expect(
          document.activeElement,
          'focus does not move into the menu when it has no resolved trigger'
        ).toBe(activeElementBefore);
        menu.open = false;
        await menu.updateComplete;
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Shadow root scoping
// ──────────────────────────────────────────────────────────────

export const ShadowRootScopeTest: Story = {
  render: () => html`
    <div id="menu-shadow-root-host"></div>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector(
      '#menu-shadow-root-host'
    ) as HTMLDivElement;
    const shadow = host.attachShadow({ mode: 'open' });

    const trigger = document.createElement('button');
    trigger.id = 'sr-menu-trigger';
    trigger.textContent = 'Trigger';

    const menu = document.createElement('swc-menu') as Menu;
    menu.innerHTML =
      '<swc-menu-item><span slot="label">Cut</span></swc-menu-item>';

    shadow.append(trigger, menu);

    // Set `for` after connecting so getRootNode() resolves the trigger
    // scoped to the shadow root once the first updated() runs.
    menu.for = 'sr-menu-trigger';
    await menu.updateComplete;

    await step(
      'resolves the trigger via getRootNode() scoped to the shadow root',
      async () => {
        expect(
          trigger.getAttribute('aria-haspopup'),
          'trigger inside the shadow root is wired'
        ).toBe('menu');

        menu.open = true;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
        menu.open = false;
        await menu.updateComplete;
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Focus management
// ──────────────────────────────────────────────────────────────

export const FocusManagementTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#open-close-trigger'
    ) as HTMLElement;

    await step('opening moves focus to the first row', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
      await waitFor(() =>
        expect(document.activeElement, 'focus moves to the first row').toBe(
          getItems(canvasElement)[0]
        )
      );
    });

    await step('closing restores focus to the trigger', async () => {
      menu.open = false;
      await waitFor(() => expect(isMenuOpen(menu)).toBe(false));
      expect(document.activeElement, 'focus returns to the trigger').toBe(
        trigger
      );
    });
  },
};

export const FocusNotStolenOnCloseTest: Story = {
  render: () => html`
    <button id="fm-trigger">Edit</button>
    <button id="fm-elsewhere">Elsewhere</button>
    <swc-menu for="fm-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const elsewhere = canvasElement.querySelector(
      '#fm-elsewhere'
    ) as HTMLButtonElement;

    await step(
      'does not move focus to the trigger when focus was not inside the menu at close',
      async () => {
        menu.open = true;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));

        elsewhere.focus();
        expect(document.activeElement, 'focus moved to elsewhere').toBe(
          elsewhere
        );

        menu.open = false;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(false));
        expect(
          document.activeElement,
          'focus remains on the externally-focused element'
        ).toBe(elsewhere);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Keyboard interactions
// ──────────────────────────────────────────────────────────────

export const TabTrapAndEnterClosesTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#open-close-trigger'
    ) as HTMLElement;

    await step('opens and focuses the first row', async () => {
      await userEvent.click(trigger);
      await waitFor(() =>
        expect(document.activeElement, 'focus moves to the first row').toBe(
          getItems(canvasElement)[0]
        )
      );
    });

    await step('Tab closes the menu and leaves it', async () => {
      // APG: Tab moves focus out of the menu and closes it, rather than moving
      // between rows. The default is deliberately not prevented, so the press
      // carries focus on from the trigger the close restores it to.
      const press = pressFromActiveRow('Tab');

      expect(press.defaultPrevented, 'Tab is not swallowed').toBe(false);
      await waitFor(() => expect(isMenuOpen(menu)).toBe(false));
      expect(menu.open, 'the menu closes').toBe(false);
    });

    await step('Shift+Tab closes the menu too', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(menu.open).toBe(true));

      const active = document.activeElement as HTMLElement;
      active.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Tab',
          shiftKey: true,
          bubbles: true,
          composed: true,
          cancelable: true,
        })
      );

      await waitFor(() => expect(menu.open, 'the menu closes').toBe(false));
    });

    await step('Enter on the focused row closes the menu', async () => {
      // Reopened: the Tab steps above now leave the menu closed.
      await userEvent.click(trigger);
      await waitFor(() => expect(menu.open).toBe(true));
      await waitFor(() =>
        expect(document.activeElement).toBe(getItems(canvasElement)[0])
      );

      let closeCount = 0;
      menu.addEventListener('swc-close', () => closeCount++);
      pressFromActiveRow('Enter');
      await waitFor(() => expect(isMenuOpen(menu)).toBe(false));
      expect(menu.open, 'menu closes on Enter').toBe(false);
      expect(closeCount, 'swc-close fires exactly once').toBe(1);
    });
  },
};

export const ArrowKeyNavigationTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#open-close-trigger'
    ) as HTMLElement;

    await step('opens and focuses the first row', async () => {
      await userEvent.click(trigger);
      await waitFor(() =>
        expect(document.activeElement, 'focus moves to the first row').toBe(
          getItems(canvasElement)[0]
        )
      );
    });

    await step('ArrowDown moves focus to the next row', async () => {
      pressFromActiveRow('ArrowDown');
      expect(document.activeElement, 'focus on second row').toBe(
        getItems(canvasElement)[1]
      );
    });

    await step('ArrowDown wraps from the last row to the first', async () => {
      pressFromActiveRow('ArrowDown');
      expect(document.activeElement, 'focus on third row').toBe(
        getItems(canvasElement)[2]
      );
      pressFromActiveRow('ArrowDown');
      expect(document.activeElement, 'focus wraps to first row').toBe(
        getItems(canvasElement)[0]
      );
    });

    await step('ArrowUp wraps from the first row to the last', async () => {
      pressFromActiveRow('ArrowUp');
      expect(document.activeElement, 'focus wraps to last row').toBe(
        getItems(canvasElement)[2]
      );
    });

    await step(
      'End moves focus to the last row, Home to the first',
      async () => {
        pressFromActiveRow('Home');
        expect(document.activeElement, 'focus on first row').toBe(
          getItems(canvasElement)[0]
        );
        pressFromActiveRow('End');
        expect(document.activeElement, 'focus on last row').toBe(
          getItems(canvasElement)[2]
        );
      }
    );

    await step(
      'picks up a row added while open (slotchange refreshes navigation)',
      async () => {
        const newRow = document.createElement('swc-menu-item');
        newRow.setAttribute('tabindex', '-1');
        newRow.append(labelSpan('Duplicate'));
        menu.appendChild(newRow);
        await new Promise((r) => requestAnimationFrame(r));

        pressFromActiveRow('End');
        expect(
          document.activeElement,
          'End moves focus to the newly added row'
        ).toBe(getItems(canvasElement)[3]);

        // Move focus off the row before removing it, so this exercises the
        // roving set picking up the removal rather than focus recovery for
        // a removed-while-focused row (a separate, untested concern).
        pressFromActiveRow('Home');
        expect(document.activeElement, 'focus back on the first row').toBe(
          getItems(canvasElement)[0]
        );

        newRow.remove();
        await new Promise((r) => requestAnimationFrame(r));

        pressFromActiveRow('End');
        expect(
          document.activeElement,
          'End moves focus to the last row again once the added row is removed'
        ).toBe(getItems(canvasElement)[2]);
      }
    );

    await step('closes the menu', async () => {
      menu.open = false;
      await menu.updateComplete;
    });
  },
};

export const ClickActivationTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#open-close-trigger'
    ) as HTMLElement;

    await step(
      'clicking inside the menu but not on a row does not close it',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));

        await userEvent.click(menu);
        await menu.updateComplete;
        expect(
          menu.open,
          'menu stays open after a click on the host itself'
        ).toBe(true);
      }
    );

    await step('clicking a row closes the menu', async () => {
      await userEvent.click(getItems(canvasElement)[1]);
      await waitFor(() => expect(isMenuOpen(menu)).toBe(false));
      expect(menu.open, 'menu closes after clicking a row').toBe(false);
    });

    await step(
      'clicking a row while already closed is a no-op smoke check',
      async () => {
        await userEvent.click(getItems(canvasElement)[0]);
        await menu.updateComplete;
        expect(menu.open, 'menu remains closed').toBe(false);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Slot restriction
// ──────────────────────────────────────────────────────────────

export const SlotRestrictionWarningTest: Story = {
  render: () => html`
    <swc-button id="slot-warning-trigger">Edit</swc-button>
    <swc-menu for="slot-warning-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step('warns when a disallowed child is slotted', () =>
      withWarningSpy(async (warnCalls) => {
        const bad = document.createElement('div');
        bad.textContent = 'Not allowed';
        menu.appendChild(bad);
        await menu.updateComplete;
        await new Promise((r) => requestAnimationFrame(r));

        expect(
          warnCalls.length,
          'warns for the disallowed child'
        ).toBeGreaterThan(0);
        expect(
          String(warnCalls[0]?.[1] ?? ''),
          'warning references the disallowed tag'
        ).toContain('div');
        bad.remove();
      })
    );
  },
};

export const SlotRestrictionValidNoWarningTest: Story = {
  render: () => html`
    <swc-button id="slot-valid-trigger">Edit</swc-button>
    <swc-menu for="slot-valid-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step('does not warn when adding another allowed child', () =>
      withWarningSpy(async (warnCalls) => {
        const item = document.createElement('swc-menu-item');
        item.setAttribute('tabindex', '-1');
        item.append(labelSpan('Delete'));
        menu.appendChild(item);
        await menu.updateComplete;
        await new Promise((r) => requestAnimationFrame(r));

        expect(warnCalls.length, 'no warnings for an allowed child').toBe(0);
        item.remove();
      })
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: PlacementController integration
// ──────────────────────────────────────────────────────────────

export const PlacementControllerIntegrationTest: Story = {
  render: () => html`
    <div style="display: flex; justify-content: center; padding: 120px;">
      <swc-button id="placement-trigger">Edit</swc-button>
    </div>
    <swc-menu for="placement-trigger" placement="bottom-start">
      ${defaultItems}
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const surface = () =>
      menu.shadowRoot?.querySelector('.swc-Menu') as HTMLElement | null;

    await step(
      'applies translate positioning via PlacementController when opened',
      async () => {
        menu.open = true;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
        await waitFor(() => expect(surface()?.style.translate).toBeTruthy());
      }
    );

    await step(
      'sets the actual-placement attribute to a valid physical side',
      async () => {
        await waitFor(() =>
          expect(['top', 'bottom', 'left', 'right']).toContain(
            menu.getAttribute('actual-placement')
          )
        );
      }
    );

    await step('clears actual-placement once the menu closes', async () => {
      menu.open = false;
      await waitFor(
        () => expect(menu.hasAttribute('actual-placement')).toBe(false),
        { timeout: 2000 }
      );
    });

    await step('clears the inline position styles once the menu closes', () => {
      // Cleared in the same post-transition teardown as `actual-placement`.
      for (const property of [
        'top',
        'left',
        'translate',
        '--swc-placement-available-width',
        '--swc-placement-available-height',
      ]) {
        expect(
          surface()?.style.getPropertyValue(property),
          `surface ${property} is removed`
        ).toBe('');
      }
    });
  },
};

export const CloseDuringEntranceKeepsPositionTest: Story = {
  render: () => html`
    <div style="display: flex; justify-content: center; padding: 120px;">
      <swc-button id="close-during-entrance-trigger">Edit</swc-button>
    </div>
    <swc-menu for="close-during-entrance-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const surface = menu.shadowRoot?.querySelector('.swc-Menu') as HTMLElement;
    const nextFrame = (): Promise<void> =>
      new Promise((resolve) => requestAnimationFrame(() => resolve()));

    await step(
      'a surface closed mid-entrance keeps its position until it fades out',
      async () => {
        menu.open = true;
        // Close mid-entrance, once the fade-in is visibly under way.
        for (
          let frame = 0;
          frame < 60 && parseFloat(getComputedStyle(surface).opacity) < 0.3;
          frame++
        ) {
          await nextFrame();
        }
        menu.open = false;
        for (let frame = 0; frame < 60; frame++) {
          await nextFrame();
          const opacity = parseFloat(getComputedStyle(surface).opacity);
          if (opacity > 0) {
            expect(
              surface.style.translate,
              `a visible surface (opacity ${opacity}) keeps its position`
            ).not.toBe('');
          } else if (surface.style.translate === '') {
            break;
          }
        }
        expect(surface.style.translate, 'cleared once faded out').toBe('');
      }
    );
  },
};

export const ReanchorOnPlacementChangeTest: Story = {
  render: () => html`
    <div style="display: flex; justify-content: center; padding: 120px;">
      <swc-button id="reanchor-trigger">Edit</swc-button>
      <swc-button id="reanchor-trigger-2">Edit 2</swc-button>
    </div>
    <swc-menu for="reanchor-trigger" placement="bottom-start">
      ${defaultItems}
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step(
      'reruns positioning when placement changes while open',
      async () => {
        menu.open = true;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
        await waitFor(() =>
          expect(menu.getAttribute('actual-placement')).toBeTruthy()
        );

        menu.removeAttribute('actual-placement');
        menu.placement = 'top-end';
        await menu.updateComplete;

        await waitFor(() =>
          expect(menu.getAttribute('actual-placement')).toBeTruthy()
        );

        menu.open = false;
        await menu.updateComplete;
      }
    );

    await step(
      'reruns positioning when shouldFlip, for, or triggerElement changes while open',
      async () => {
        const trigger1 = canvasElement.querySelector(
          '#reanchor-trigger'
        ) as HTMLElement;
        const trigger2 = canvasElement.querySelector(
          '#reanchor-trigger-2'
        ) as HTMLElement;
        // `actual-placement` returning only proves positioning reran, not
        // which trigger it hit; compare distance to each instead.
        const surfaceDistanceTo = (target: HTMLElement): number => {
          const surfaceRect = menu.shadowRoot
            ?.querySelector('.swc-Menu')
            ?.getBoundingClientRect();
          return Math.abs(
            (surfaceRect?.left ?? 0) - target.getBoundingClientRect().left
          );
        };

        menu.open = true;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));

        menu.removeAttribute('actual-placement');
        menu.shouldFlip = false;
        await menu.updateComplete;
        await waitFor(() =>
          expect(menu.getAttribute('actual-placement')).toBeTruthy()
        );

        menu.removeAttribute('actual-placement');
        menu.for = 'reanchor-trigger-2';
        await menu.updateComplete;
        await waitFor(() =>
          expect(menu.getAttribute('actual-placement')).toBeTruthy()
        );
        expect(
          surfaceDistanceTo(trigger2),
          'surface re-anchors to the new for target, not the old trigger'
        ).toBeLessThan(surfaceDistanceTo(trigger1));

        menu.removeAttribute('actual-placement');
        menu.triggerElement = trigger1;
        await menu.updateComplete;
        await waitFor(() =>
          expect(menu.getAttribute('actual-placement')).toBeTruthy()
        );
        expect(
          surfaceDistanceTo(trigger1),
          'surface re-anchors to triggerElement, not the previous for target'
        ).toBeLessThan(surfaceDistanceTo(trigger2));

        menu.open = false;
        await menu.updateComplete;
      }
    );
  },
};

export const InvalidPlacementWarningTest: Story = {
  render: () => html`
    <swc-button id="invalid-placement-trigger">Edit</swc-button>
    <swc-menu for="invalid-placement-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step(
      'warns when placement is set to an invalid value in DEBUG mode',
      () =>
        withWarningSpy(async (warnCalls) => {
          menu.placement = 'diagonal' as Menu['placement'];
          await menu.updateComplete;

          expect(
            warnCalls.length,
            'at least one warning for invalid placement'
          ).toBeGreaterThan(0);
          expect(
            String(warnCalls[0]?.[1] || ''),
            'warning references placement'
          ).toContain('placement');
        })
    );
  },
};

export const ValidPlacementNoWarningTest: Story = {
  render: () => html`
    <swc-button id="valid-placement-trigger">Edit</swc-button>
    <swc-menu for="valid-placement-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step('does not warn for valid placement values in DEBUG mode', () =>
      withWarningSpy(async (warnCalls) => {
        for (const placement of MENU_PLACEMENTS) {
          menu.placement = placement;
          await menu.updateComplete;
        }
        expect(warnCalls.length, 'no warnings for valid placements').toBe(0);
      })
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Native close reconciliation
// ──────────────────────────────────────────────────────────────

export const NativeCloseReconciliationTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const surface = () =>
      menu.shadowRoot?.querySelector('.swc-Menu') as HTMLElement;

    await step(
      'syncs the open property down when the surface closes without open being set first',
      async () => {
        menu.open = true;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));

        // hidePopover() fires a real beforetoggle, so this hits the same
        // _syncOpen path a trusted Escape would.
        surface().hidePopover();
        await waitFor(() => expect(menu.open).toBe(false));
        expect(isMenuOpen(menu), 'surface is closed').toBe(false);
      }
    );
  },
};

export const KeydownWhileClosedTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step(
      'a keydown that arrives just as the menu closes is a no-op',
      async () => {
        menu.open = true;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));

        // The listener outlives the synchronous `open = false`, so
        // dispatching here (from a row, so it's in the composed path) hits
        // handleKeyDown's own `!this.open` guard.
        const row = getItems(canvasElement)[0];
        menu.open = false;
        const event = new KeyboardEvent('keydown', {
          key: 'Tab',
          bubbles: true,
          cancelable: true,
        });
        row.dispatchEvent(event);
        expect(
          event.defaultPrevented,
          'Tab is not trapped once the menu has closed'
        ).toBe(false);

        await waitFor(() => expect(isMenuOpen(menu)).toBe(false));
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Trigger resolution changes
// ──────────────────────────────────────────────────────────────

export const TriggerBecomesUnresolvedTest: Story = {
  render: () => html`
    <button id="tbu-old-trigger">Old</button>
    <swc-menu for="tbu-old-trigger">${defaultItems}</swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const oldTrigger = canvasElement.querySelector(
      '#tbu-old-trigger'
    ) as HTMLButtonElement;

    await step('wires the initial valid trigger', async () => {
      expect(
        oldTrigger.getAttribute('aria-haspopup'),
        'initial trigger aria-haspopup'
      ).toBe('menu');
    });

    await step(
      'switching for to an id that does not resolve clears the old click listener without adding a new one',
      () =>
        withWarningSpy(async () => {
          menu.for = 'does-not-exist-either';
          await menu.updateComplete;

          expect(
            oldTrigger.hasAttribute('aria-haspopup'),
            'old trigger is no longer wired'
          ).toBe(false);

          // The old trigger's click listener was removed and no trigger
          // resolved to receive a new one; clicking the old trigger element
          // must no longer toggle the menu.
          await userEvent.click(oldTrigger);
          await menu.updateComplete;
          expect(
            menu.open,
            'menu does not open from the now-unwired old trigger'
          ).toBe(false);
        })
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Opening with no rows
// ──────────────────────────────────────────────────────────────

export const OpensWithNoItemsTest: Story = {
  render: () => html`
    <swc-button id="empty-menu-trigger">Edit</swc-button>
    <swc-menu for="empty-menu-trigger"></swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step('opens without throwing when it has no rows', async () => {
      let threw = false;
      try {
        menu.open = true;
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
      } catch {
        threw = true;
      }
      expect(threw, 'no error opening an empty menu').toBe(false);

      menu.open = false;
      await menu.updateComplete;
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Dismissible stack integration
// ──────────────────────────────────────────────────────────────

export const DismissibleStackTest: Story = {
  ...OpenAndClose,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await step('registers as the top dismissible while open', async () => {
      menu.open = true;
      await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
      expect(
        isTopDismissible(menu),
        'menu is the top dismissible while open'
      ).toBe(true);
    });

    await step('unregisters once closed', async () => {
      menu.open = false;
      await waitFor(() => expect(isMenuOpen(menu)).toBe(false));
      expect(
        isTopDismissible(menu),
        'menu is no longer a dismissible once closed'
      ).toBe(false);
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Disconnect cleanup
// ──────────────────────────────────────────────────────────────

export const DisconnectCleanupTest: Story = {
  render: () => html`
    <button id="disconnect-trigger">Edit</button>
    <div id="disconnect-mount"></div>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#disconnect-trigger'
    ) as HTMLButtonElement;
    const mount = canvasElement.querySelector(
      '#disconnect-mount'
    ) as HTMLElement;
    const menu = document.createElement('swc-menu') as Menu;
    menu.setAttribute('for', 'disconnect-trigger');
    menu.innerHTML =
      '<swc-menu-item><span slot="label">Cut</span></swc-menu-item>';
    mount.appendChild(menu);
    await menu.updateComplete;

    await step('wires the trigger while connected', async () => {
      expect(
        trigger.getAttribute('aria-haspopup'),
        'trigger aria-haspopup'
      ).toBe('menu');
    });

    await step('disconnects while closed', async () => {
      menu.remove();
      await new Promise((r) => requestAnimationFrame(r));
    });

    await step('clears the trigger aria after disconnect', async () => {
      expect(
        trigger.hasAttribute('aria-haspopup'),
        'aria-haspopup cleared'
      ).toBe(false);
      expect(
        trigger.hasAttribute('aria-expanded'),
        'aria-expanded cleared'
      ).toBe(false);
    });

    // Removing while open also has to drop the keydown listener, unregister
    // from the dismissible stack, and stop placement.
    await step(
      'disconnects while open and unregisters from the dismissible stack',
      async () => {
        const trigger2 = document.createElement('button');
        trigger2.id = 'disconnect-trigger-2';
        trigger2.textContent = 'Edit 2';
        canvasElement.appendChild(trigger2);

        const menu2 = document.createElement('swc-menu') as Menu;
        menu2.setAttribute('for', 'disconnect-trigger-2');
        menu2.innerHTML =
          '<swc-menu-item><span slot="label">Cut</span></swc-menu-item>';
        canvasElement.appendChild(menu2);
        await menu2.updateComplete;

        menu2.open = true;
        await waitFor(() => expect(isMenuOpen(menu2)).toBe(true));
        expect(
          isTopDismissible(menu2),
          'menu2 is the top dismissible while open'
        ).toBe(true);

        menu2.remove();
        await new Promise((r) => requestAnimationFrame(r));

        expect(
          isTopDismissible(menu2),
          'menu unregisters from the dismissible stack when removed while open'
        ).toBe(false);
      }
    );

    // Closing arms a deferred `swc-after-close` (with an allow-discrete
    // fallback timer). Removing the menu before that settles must cancel it,
    // or the timer outlives the element and fires from a detached node.
    await step(
      'removing a closing menu cancels its pending after-event',
      async () => {
        const trigger3 = document.createElement('button');
        trigger3.id = 'disconnect-trigger-3';
        trigger3.textContent = 'Edit 3';
        canvasElement.appendChild(trigger3);

        const menu3 = document.createElement('swc-menu') as Menu;
        menu3.setAttribute('for', 'disconnect-trigger-3');
        menu3.innerHTML =
          '<swc-menu-item><span slot="label">Cut</span></swc-menu-item>';
        canvasElement.appendChild(menu3);
        await menu3.updateComplete;

        menu3.open = true;
        await waitFor(() => expect(isMenuOpen(menu3)).toBe(true));

        let afterCloseFired = false;
        menu3.addEventListener('swc-after-close', () => {
          afterCloseFired = true;
        });

        // Wait for swc-close so `_dispatchClose` has actually armed the
        // deferred after-event, then remove while it is still pending.
        const closePromise = waitForEvent(menu3, 'swc-close');
        menu3.open = false;
        await closePromise;
        menu3.remove();

        // Longer than the surface's 200ms transition plus runAfterTransition's
        // 100ms fallback buffer, so a surviving timer would have fired by now.
        await new Promise((r) => setTimeout(r, 500));

        expect(
          afterCloseFired,
          'no swc-after-close from a menu removed mid-close'
        ).toBe(false);
      }
    );
  },
};

// ══════════════════════════════════════════════════════════════
// swc-menu-item
// ══════════════════════════════════════════════════════════════

const getRows = (canvasElement: HTMLElement): MenuItem[] =>
  Array.from(canvasElement.querySelectorAll('swc-menu-item'));

const rowsInMenu = (rows: unknown, id: string) => html`
  <swc-button id=${id}>Edit</swc-button>
  <swc-menu for=${id}>${rows}</swc-menu>
`;

const threeRows = html`
  <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
  <swc-menu-item disabled><span slot="label">Copy</span></swc-menu-item>
  <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
`;

// ──────────────────────────────────────────────────────────────
// TEST: Defaults
// ──────────────────────────────────────────────────────────────

export const ItemDefaultsTest: Story = {
  parameters: {
    // reason: renders swc-menu-item without a menu parent to test it alone, so axe's `aria-required-parent` fails by design.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
  `,
  play: async ({ canvasElement, step }) => {
    const item = await getComponent<MenuItem>(canvasElement, 'swc-menu-item');

    await step('renders expected default property values', async () => {
      expect(item.size, 'default size is m').toBe('m');
      expect(item.disabled, 'default disabled is false').toBe(false);
    });

    await step('carries role="menuitem" on the host', async () => {
      expect(item.getAttribute('role'), 'host role').toBe('menuitem');
    });

    await step('exposes no aria-disabled when enabled', async () => {
      expect(item.hasAttribute('aria-disabled'), 'no aria-disabled').toBe(
        false
      );
    });

    // Order is the reading order the row is announced in, so a swap is a
    // regression even though both slots still render.
    await step('renders the visual slot ahead of the label', async () => {
      const slots = Array.from(
        item.shadowRoot?.querySelectorAll('slot') ?? []
      ).map((slot) => slot.name);
      expect(
        slots,
        'visual, then the label, its description, then the secondary text'
      ).toEqual(['visual', 'label', 'description', 'secondary']);
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Layout classes follow slot content
// ──────────────────────────────────────────────────────────────

const contentClasses = (row: MenuItem): string[] =>
  Array.from(
    row.shadowRoot?.querySelector('.swc-MenuItem-content')?.classList ?? []
  ).filter((name) => name !== 'swc-MenuItem-content');

// The row's layout is driven by classes that follow what is slotted, so the
// layout has to update when content arrives, leaves or is re-slotted after
// the first render. Asserted here rather than in a visual snapshot: the state
// is a class on the content element, which is deterministic to read.
export const ItemLayoutClassesTest: Story = {
  parameters: {
    // reason: renders swc-menu-item without a menu parent to test it alone, so axe's `aria-required-parent` fails by design.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
  `,
  play: async ({ canvasElement, step }) => {
    const [row] = getRows(canvasElement);
    await row.updateComplete;

    await step('starts with no layout classes', async () => {
      expect(contentClasses(row), 'plain label row').toEqual([]);
    });

    await step('a description added later adds its class', async () => {
      const description = document.createElement('span');
      description.slot = 'description';
      description.textContent = 'Cuts the selection';
      row.append(description);
      await waitFor(() =>
        expect(contentClasses(row)).toEqual([
          'swc-MenuItem-content--hasDescription',
        ])
      );
    });

    await step('a slotted thumbnail adds its class', async () => {
      const thumbnail = document.createElement('swc-thumbnail');
      thumbnail.slot = 'visual';
      row.prepend(thumbnail);
      await waitFor(() =>
        expect(contentClasses(row).sort()).toEqual([
          'swc-MenuItem-content--hasDescription',
          'swc-MenuItem-content--hasThumbnail',
        ])
      );
    });

    await step(
      'swapping the thumbnail for an icon drops its class',
      async () => {
        row.querySelector('swc-thumbnail')?.remove();
        const icon = document.createElement('span');
        icon.slot = 'visual';
        row.prepend(icon);
        await waitFor(() =>
          expect(contentClasses(row)).toEqual([
            'swc-MenuItem-content--hasDescription',
          ])
        );
      }
    );

    await step(
      'moving the description out of its slot drops its class',
      async () => {
        row.querySelector('[slot="description"]')?.removeAttribute('slot');
        await waitFor(() => expect(contentClasses(row)).toEqual([]));
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Properties / Attributes
// ──────────────────────────────────────────────────────────────

export const ItemPropertyMutationTest: Story = {
  parameters: {
    // reason: renders swc-menu-item without a menu parent to test it alone, so axe's `aria-required-parent` fails by design.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
  `,
  play: async ({ canvasElement, step }) => {
    const item = await getComponent<MenuItem>(canvasElement, 'swc-menu-item');

    await step('renders in every valid size', async () => {
      for (const size of MENU_ITEM_VALID_SIZES) {
        item.size = size;
        await item.updateComplete;
        expect(item.getAttribute('size'), `size attribute is "${size}"`).toBe(
          size
        );
      }
    });

    await step('reflects disabled and maps it to aria-disabled', async () => {
      item.disabled = true;
      await item.updateComplete;
      expect(item.hasAttribute('disabled'), 'disabled reflects').toBe(true);
      expect(item.getAttribute('aria-disabled'), 'aria-disabled set').toBe(
        'true'
      );

      item.disabled = false;
      await item.updateComplete;
      expect(item.hasAttribute('aria-disabled'), 'aria-disabled cleared').toBe(
        false
      );
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Accessible name and description
// ──────────────────────────────────────────────────────────────

// `internals` is protected, and ARIA element references are invisible to both
// the DOM and Playwright's accessible-name computation, so the references are
// read off internals directly rather than asserted through an ARIA snapshot.
const ariaOf = (row: MenuItem): ElementInternals =>
  (row as unknown as { internals: ElementInternals }).internals;

export const ItemAriaTextWiringTest: Story = {
  parameters: {
    // reason: renders swc-menu-item without a menu parent to test it alone, so axe's `aria-required-parent` fails by design.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <swc-menu-item>
      <span slot="label">Paste special</span>
      <span slot="description">Keeps the source formatting</span>
    </swc-menu-item>
    <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
    <swc-menu-item>
      <span slot="label">Copy</span>
      <span slot="secondary">⌘C</span>
    </swc-menu-item>
    <swc-menu-item>
      <span slot="label">Paste</span>
      <span slot="description">Pastes the clipboard</span>
      <span slot="secondary">⌘V</span>
    </swc-menu-item>
  `,
  play: async ({ canvasElement, step }) => {
    const [described, plain, shortcutOnly, both] = getRows(canvasElement);
    await described.updateComplete;
    await plain.updateComplete;
    await shortcutOnly.updateComplete;
    await both.updateComplete;

    await step('names the row from its label alone', async () => {
      expect(
        ariaOf(described).ariaLabelledByElements,
        'the label slot is the only name source'
      ).toEqual([described.querySelector('[slot="label"]')]);
    });

    await step('describes the row from its description', async () => {
      expect(
        ariaOf(described).ariaDescribedByElements,
        'the description slot is the description'
      ).toEqual([described.querySelector('[slot="description"]')]);
    });

    await step('leaves a row with no description undescribed', async () => {
      expect(
        ariaOf(plain).ariaDescribedByElements,
        'no description reference'
      ).toBe(null);
    });

    await step('describes a row from its secondary text alone', async () => {
      expect(
        ariaOf(shortcutOnly).ariaDescribedByElements,
        'the secondary slot is the description'
      ).toEqual([shortcutOnly.querySelector('[slot="secondary"]')]);
      expect(
        ariaOf(shortcutOnly).ariaLabelledByElements,
        'secondary text never joins the name'
      ).toEqual([shortcutOnly.querySelector('[slot="label"]')]);
    });

    await step('appends secondary text after the description', async () => {
      expect(
        ariaOf(both).ariaDescribedByElements,
        'description first, then secondary'
      ).toEqual([
        both.querySelector('[slot="description"]'),
        both.querySelector('[slot="secondary"]'),
      ]);
    });

    // The reason the references go on internals rather than on the host:
    // writing them to `this` reflects onto these attributes and would discard
    // whatever a consumer put there.
    await step('writes no ARIA attributes onto the host', async () => {
      expect(
        described.hasAttribute('aria-labelledby'),
        'no aria-labelledby on the host'
      ).toBe(false);
      expect(
        described.hasAttribute('aria-describedby'),
        'no aria-describedby on the host'
      ).toBe(false);
    });

    await step("preserves a consumer's own aria-describedby", async () => {
      plain.setAttribute('aria-describedby', 'consumer-note');
      plain.append(labelSpan('Cut again'));
      await waitFor(() => {
        expect(
          ariaOf(plain).ariaLabelledByElements?.length,
          'the re-run picked up the new label'
        ).toBe(2);
      });
      expect(
        plain.getAttribute('aria-describedby'),
        'the consumer value survives'
      ).toBe('consumer-note');
    });

    // Proves the wiring tracks the slot instead of running once: a stale
    // reference would leave the row with no accessible name at all.
    await step('re-points the name when the label is swapped', async () => {
      described.querySelector('[slot="label"]')?.remove();
      const replacement = labelSpan('Paste and match style');
      described.prepend(replacement);

      await waitFor(() => {
        expect(
          ariaOf(described).ariaLabelledByElements,
          'the name follows the swap'
        ).toEqual([replacement]);
      });
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Missing label warning
// ──────────────────────────────────────────────────────────────

export const ItemMissingLabelWarningTest: Story = {
  render: () => html`
    <div></div>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector('div') as HTMLElement;

    // An entirely empty row fires no `slotchange` at all, so the first render
    // is the only thing that can reach the warning. Remove the `firstUpdated`
    // call and this step is the one that fails.
    await step('warns for a row with no slotted content at all', () =>
      withWarningSpy(async (warnCalls) => {
        const row = document.createElement('swc-menu-item');
        host.append(row);
        await (row as MenuItem).updateComplete;

        expect(warnCalls.length, 'warns on an empty row').toBeGreaterThan(0);
        expect(String(warnCalls[0][1]), 'names the label slot').toContain(
          'requires content in the "label" slot'
        );
        row.remove();
      })
    );

    await step('warns for a row with a description but no label', () =>
      withWarningSpy(async (warnCalls) => {
        const row = document.createElement('swc-menu-item');
        row.append(
          Object.assign(document.createElement('span'), {
            slot: 'description',
            textContent: 'Orphaned description',
          })
        );
        host.append(row);
        await (row as MenuItem).updateComplete;

        // Count is not pinned: the handler runs on first render and again on
        // the description slot's `slotchange`, and the spy bypasses the
        // `issuedWarnings` dedupe that collapses them in real dev use.
        expect(warnCalls.length, 'warns at least once').toBeGreaterThan(0);
        row.remove();
      })
    );

    await step('stays quiet once the row has a label', () =>
      withWarningSpy(async (warnCalls) => {
        const row = document.createElement('swc-menu-item');
        row.append(labelSpan('Cut'));
        host.append(row);
        await (row as MenuItem).updateComplete;

        expect(warnCalls.length, 'no warning for a labelled row').toBe(0);
        row.remove();
      })
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Role
// ──────────────────────────────────────────────────────────────

export const ItemRoleIsAlwaysMenuitemTest: Story = {
  parameters: {
    // reason: renders swc-menu-item without a menu parent to test it alone, so axe's `aria-required-parent` fails by design.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <swc-menu-item role="menuitemcheckbox">
      <span slot="label">Wrap</span>
    </swc-menu-item>
  `,
  play: async ({ canvasElement, step }) => {
    const item = await getComponent<MenuItem>(canvasElement, 'swc-menu-item');

    // Selection rows ship as their own components. Letting an author swap in
    // `menuitemcheckbox` would promise visuals and behavior this row has not
    // got, so the role is fixed rather than a default.
    await step('overwrites an author-supplied role', async () => {
      expect(item.getAttribute('role'), 'role is always menuitem').toBe(
        'menuitem'
      );
    });

    await step('keeps the role fixed when re-set after connect', async () => {
      item.setAttribute('role', 'menuitemradio');
      item.remove();
      canvasElement.append(item);
      await item.updateComplete;
      expect(item.getAttribute('role'), 'reconnect restores menuitem').toBe(
        'menuitem'
      );
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Menu integration
// ──────────────────────────────────────────────────────────────

// ──────────────────────────────────────────────────────────────
// TEST: Typeahead
// ──────────────────────────────────────────────────────────────

export const ItemTypeaheadTest: Story = {
  render: () => rowsInMenu(threeRows, 'typeahead-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#typeahead-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    const rows = getRows(canvasElement);
    await waitFor(() => expect(document.activeElement).toBe(rows[0]));

    await step('a letter moves focus to the row it starts', async () => {
      // Rows are Cut, Copy, Paste; focus starts on Cut.
      rows[0].dispatchEvent(keyEvent('keydown', 'p'));

      expect(document.activeElement, 'focus lands on Paste').toBe(rows[2]);
      expect(menu.open, 'searching does not close the menu').toBe(true);
    });

    // The buffer is deliberately shared across presses, so each step that
    // means to start a fresh search has to outwait it. Anything shorter and
    // the previous step's letters are still part of the prefix.
    const letItExpire = (): Promise<void> =>
      new Promise((resolve) => setTimeout(resolve, 600));

    await step('letters accumulate into one prefix', async () => {
      await letItExpire();

      // 'c' matches Cut. 'cu' has to still match it rather than restarting the
      // search at 'u', which would find nothing and leave focus behind.
      rows[2].dispatchEvent(keyEvent('keydown', 'c'));
      expect(document.activeElement, 'c matches Cut').toBe(rows[0]);

      rows[0].dispatchEvent(keyEvent('keydown', 'u'));
      expect(document.activeElement, 'cu still matches Cut').toBe(rows[0]);

      // Reaching the second row needs a prefix only it answers to, and `Copy`
      // is the disabled row here, which typeahead leaves alone. See
      // `ItemTypeaheadDisabledOnlyMatchTest` for what a prefix only it answers
      // to does.
      await letItExpire();
      rows[0].dispatchEvent(keyEvent('keydown', 'p'));
      expect(document.activeElement, 'p reaches Paste').toBe(rows[2]);
    });

    await step('an unmatched letter leaves focus alone', async () => {
      await letItExpire();

      const before = document.activeElement;
      rows[1].dispatchEvent(keyEvent('keydown', 'z'));

      expect(document.activeElement, 'focus does not move').toBe(before);
    });

    await step('the buffer expires between searches', async () => {
      await letItExpire();

      // A bare 'p' only reaches Paste if 'z' is no longer part of the prefix.
      rows[1].dispatchEvent(keyEvent('keydown', 'p'));

      expect(document.activeElement, 'the search starts clean').toBe(rows[2]);
    });
  },
};

export const ItemTypeaheadDisabledSkipTest: Story = {
  // `Delete` is disabled and sits between two rows. Each case is its own story
  // so the search starts from an empty typeahead buffer; the buffer only
  // clears on a timer or on close, so sharing a menu between cases would mean
  // waiting it out, and a stale prefix matching nothing would let the
  // assertion pass without exercising the disabled path at all.
  render: () =>
    rowsInMenu(
      html`
        <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
        <swc-menu-item disabled><span slot="label">Delete</span></swc-menu-item>
        <swc-menu-item><span slot="label">Duplicate</span></swc-menu-item>
      `,
      'typeahead-disabled-skip-trigger'
    ),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#typeahead-disabled-skip-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    const rows = getRows(canvasElement);
    await waitFor(() => expect(document.activeElement).toBe(rows[0]));

    await step('a disabled row does not block a later match', async () => {
      expect(rows[1].getAttribute('aria-disabled'), 'Delete is disabled').toBe(
        'true'
      );

      // `d` matches disabled Delete before Duplicate. Skipping it during the
      // search rather than stopping at it is what lets Duplicate win, which is
      // how React Spectrum resolves typeahead.
      rows[0].dispatchEvent(keyEvent('keydown', 'd'));

      expect(document.activeElement, 'focus reaches Duplicate').toBe(rows[2]);
    });
  },
};

export const ItemTypeaheadDisabledOnlyMatchTest: Story = {
  render: () =>
    rowsInMenu(
      // Here `d` answers to the disabled row and to nothing else, so there is
      // no reachable match at all.
      html`
        <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
        <swc-menu-item disabled><span slot="label">Delete</span></swc-menu-item>
        <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
      `,
      'typeahead-disabled-only-trigger'
    ),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#typeahead-disabled-only-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    const rows = getRows(canvasElement);
    await waitFor(() => expect(document.activeElement).toBe(rows[0]));

    await step(
      'a prefix only a disabled row answers to moves nothing',
      async () => {
        // Focus starts on Cut, so a fallback to the first enabled row would be
        // invisible. Move to Paste with End, which leaves the buffer empty.
        rows[0].dispatchEvent(keyEvent('keydown', 'End'));
        expect(document.activeElement, 'focus starts on Paste').toBe(rows[2]);

        rows[2].dispatchEvent(keyEvent('keydown', 'd'));

        expect(document.activeElement, 'focus stays on Paste').toBe(rows[2]);
      }
    );
  },
};

export const ItemTypeaheadSlotOrderTest: Story = {
  render: () =>
    rowsInMenu(
      html`
        <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
        <swc-menu-item>
          <span slot="secondary">Ctrl V</span>
          <span slot="label">Paste</span>
        </swc-menu-item>
      `,
      'typeahead-slot-order-trigger'
    ),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#typeahead-slot-order-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    const rows = getRows(canvasElement);
    await waitFor(() => expect(document.activeElement).toBe(rows[0]));

    await step(
      'a label authored after another slot still matches',
      async () => {
        // The row's grid layout puts the label first on screen whatever the DOM
        // order, and the row names itself from the `label` slot alone. Matching
        // `textContent` instead would search `Ctrl VPaste`, which no letter of
        // the visible label starts.
        expect(
          rows[1].textContent?.replace(/\s+/g, ' ').trim(),
          'textContent leads with the secondary slot'
        ).toBe('Ctrl V Paste');

        rows[0].dispatchEvent(keyEvent('keydown', 'p'));

        expect(document.activeElement, 'p reaches the Paste row').toBe(rows[1]);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Hover follows the pointer, not the cursor's resting place
// ──────────────────────────────────────────────────────────────

const pointerEvent = (type: 'pointerover' | 'pointermove'): PointerEvent =>
  new PointerEvent(type, { bubbles: true, composed: true });

// ──────────────────────────────────────────────────────────────
// TEST: Only the pointer fades the highlight
// ──────────────────────────────────────────────────────────────

export const ItemHighlightTimingTest: Story = {
  render: () => rowsInMenu(threeRows, 'highlight-timing-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#highlight-timing-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    const rows = getRows(canvasElement);
    const transitions = (row: MenuItem): string =>
      getComputedStyle(
        row.shadowRoot?.querySelector('.swc-MenuItem') as Element
      ).transitionProperty;

    // Asserted on `transition-property` rather than by timing a fade, because
    // the Chromium Playwright project forces reduced motion and would report
    // every transition as instant.
    await step('a keyboard-moved row paints at once', async () => {
      expect(transitions(rows[2]), 'colour is not transitioned').not.toMatch(
        /background-color/
      );
    });

    await step('a pointer-moved row keeps the fade', async () => {
      rows[2].dispatchEvent(
        new PointerEvent('pointermove', { bubbles: true, composed: true })
      );
      await rows[2].updateComplete;

      expect(transitions(rows[2]), 'colour is transitioned').toMatch(
        /background-color/
      );
    });
  },
};

export const ItemHoverModalityTest: Story = {
  render: () => rowsInMenu(threeRows, 'hover-modality-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#hover-modality-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    const rows = getRows(canvasElement);
    await waitFor(() => expect(document.activeElement).toBe(rows[0]));

    // Opening the surface under a cursor that never moved makes the browser
    // fire `pointerover` for the row now beneath it. Treating that as a hover
    // starts focus under the cursor, so Enter chooses that row rather than the
    // first: the whole bug, in one event.
    await step(
      'a row arriving under a still cursor keeps its hands off focus',
      async () => {
        rows[2].dispatchEvent(pointerEvent('pointerover'));

        expect(document.activeElement, 'focus stays on the first row').toBe(
          rows[0]
        );
      }
    );

    await step('a pointer that moves does take focus', async () => {
      rows[2].dispatchEvent(pointerEvent('pointermove'));

      expect(document.activeElement, 'focus follows the moved pointer').toBe(
        rows[2]
      );
    });
  },
};

export const ItemDiscoveryTest: Story = {
  render: () => rowsInMenu(threeRows, 'discovery-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#discovery-trigger'
    ) as HTMLElement;

    await step('opening focuses the first row', async () => {
      await userEvent.click(trigger);
      await waitFor(() =>
        expect(document.activeElement, 'focus on the first row').toBe(
          getRows(canvasElement)[0]
        )
      );
    });

    // Raised in review from a screen recording: after a mouse open, the
    // first arrow press appears to land on row two. Focus is on row one
    // either way; what differs is whether the browser paints a ring for
    // programmatic focus, which `:focus-visible` withholds after a pointer
    // interaction. Asserting both open paths keeps that an appearance
    // question for the row chrome story rather than a focus bug.
    await step('opening from the keyboard focuses the first row', async () => {
      // Closed directly: native popover light-dismiss ignores a synthetic
      // Escape, so `userEvent` cannot drive that path here.
      const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
        open: boolean;
      };
      menu.open = false;
      await waitFor(() => expect(menu.open, 'menu closed').toBe(false));

      trigger.focus();
      await userEvent.keyboard('{Enter}');

      await waitFor(() =>
        expect(document.activeElement, 'focus on the first row').toBe(
          getRows(canvasElement)[0]
        )
      );
    });

    // B20/Q20: disabled rows keep their place in the roving set. This is the
    // test the plan named as the one that settles whether the hand-rolled
    // mapping is enough.
    await step('arrow keys still reach a disabled row', async () => {
      await waitFor(() =>
        expect(
          getRows(canvasElement)[0].getAttribute('tabindex'),
          'first row holds the tab stop before navigating'
        ).toBe('0')
      );

      // Dispatched from the row rather than through `userEvent.keyboard`:
      // that helper tracks its own notion of focus and stops reaching the
      // menu once the row has a shadow root, landing the key on `body`.
      getRows(canvasElement)[0].dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
          composed: true,
          cancelable: true,
        })
      );

      await waitFor(() =>
        expect(
          document.activeElement,
          'ArrowDown reaches the disabled row rather than skipping it'
        ).toBe(getRows(canvasElement)[1])
      );
      expect(
        getRows(canvasElement)[1].getAttribute('aria-disabled'),
        'the row it reached is genuinely the disabled one'
      ).toBe('true');
    });
  },
};

const leadingDisabledRows = html`
  <swc-menu-item disabled><span slot="label">Cut</span></swc-menu-item>
  <swc-menu-item disabled><span slot="label">Copy</span></swc-menu-item>
  <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
`;

const allDisabledRows = html`
  <swc-menu-item disabled><span slot="label">Cut</span></swc-menu-item>
  <swc-menu-item disabled><span slot="label">Copy</span></swc-menu-item>
`;

export const ItemOpenFocusSkipsDisabledTest: Story = {
  render: () => html`
    ${rowsInMenu(leadingDisabledRows, 'leading-disabled-trigger')}
    ${rowsInMenu(allDisabledRows, 'all-disabled-trigger')}
  `,
  play: async ({ canvasElement, step }) => {
    const menus = canvasElement.querySelectorAll<
      HTMLElement & { open: boolean }
    >('swc-menu');
    const [leadingMenu, allDisabledMenu] = [...menus];

    await step(
      'opening focuses the first enabled row and gives it the tab stop',
      async () => {
        await userEvent.click(
          canvasElement.querySelector(
            '#leading-disabled-trigger'
          ) as HTMLElement
        );
        const rows = [
          ...leadingMenu.querySelectorAll<MenuItem>('swc-menu-item'),
        ];
        await waitFor(() =>
          expect(
            document.activeElement,
            'focus skips the leading disabled rows'
          ).toBe(rows[2])
        );
        expect(
          rows[2].getAttribute('tabindex'),
          'focus and tab stop agree'
        ).toBe('0');
        leadingMenu.open = false;
        await waitFor(() => expect(leadingMenu.open).toBe(false));
      }
    );

    await step(
      'a menu of only disabled rows still focuses the first row',
      async () => {
        await userEvent.click(
          canvasElement.querySelector('#all-disabled-trigger') as HTMLElement
        );
        const rows = [
          ...allDisabledMenu.querySelectorAll<MenuItem>('swc-menu-item'),
        ];
        await waitFor(() =>
          expect(
            document.activeElement,
            'focus falls back to the first row'
          ).toBe(rows[0])
        );
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Keyboard activation
// ──────────────────────────────────────────────────────────────

// Dispatched from the row for the same reason as the arrow-key step above.
// Both halves, since activation happens on `keyup`; the returned keydown is
// the half the row cancels.
const pressRowKey = (row: MenuItem, key: string): KeyboardEvent => {
  const down = keyEvent('keydown', key);
  row.dispatchEvent(down);
  row.dispatchEvent(keyEvent('keyup', key));
  return down;
};

export const ItemKeyboardActivationTest: Story = {
  render: () => rowsInMenu(threeRows, 'activation-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#activation-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    await step('Enter on a disabled row does nothing', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(menu.open).toBe(true));

      const [, disabledRow] = getRows(canvasElement);
      let clicked = false;
      disabledRow.addEventListener('click', () => {
        clicked = true;
      });

      const event = pressRowKey(disabledRow, 'Enter');

      expect(event.defaultPrevented, 'the key is still swallowed').toBe(true);
      expect(clicked, 'no activation reaches the consumer').toBe(false);
      expect(menu.open, 'the menu stays open').toBe(true);
    });

    // The a11y analysis requires Enter *and* Space (WCAG 2.1.1). Space is
    // the one that was missing: the row never turned it into a click.
    await step('Space on an enabled row activates and closes', async () => {
      const [firstRow] = getRows(canvasElement);
      let clicked = false;
      firstRow.addEventListener('click', () => {
        clicked = true;
      });

      const event = pressRowKey(firstRow, ' ');

      expect(event.defaultPrevented, 'the page does not scroll').toBe(true);
      expect(clicked, 'the consumer click handler runs').toBe(true);
      await waitFor(() => expect(menu.open, 'the menu closes').toBe(false));
    });

    await step('Space on a disabled row does nothing', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(menu.open).toBe(true));

      const [, disabledRow] = getRows(canvasElement);
      let clicked = false;
      disabledRow.addEventListener('click', () => {
        clicked = true;
      });

      const event = pressRowKey(disabledRow, ' ');

      expect(event.defaultPrevented, 'the page does not scroll').toBe(true);
      expect(clicked, 'no activation reaches the consumer').toBe(false);
      expect(menu.open, 'the menu stays open').toBe(true);
    });

    // Modified presses belong to the app or to assistive technology, so the
    // row leaves them alone rather than treating them as activation.
    await step('a modified press does not activate a row', async () => {
      // The previous step leaves the menu open; clicking the trigger here
      // would toggle it shut.
      if (!menu.open) {
        await userEvent.click(trigger);
      }
      await waitFor(() => expect(menu.open).toBe(true));

      const [firstRow] = getRows(canvasElement);
      let clicked = false;
      firstRow.addEventListener('click', () => {
        clicked = true;
      });

      for (const modifier of [
        'shiftKey',
        'ctrlKey',
        'altKey',
        'metaKey',
      ] as const) {
        for (const key of ['Enter', ' ']) {
          const down = new KeyboardEvent('keydown', {
            key,
            [modifier]: true,
            bubbles: true,
            composed: true,
            cancelable: true,
          });
          firstRow.dispatchEvent(down);
          firstRow.dispatchEvent(
            new KeyboardEvent('keyup', {
              key,
              [modifier]: true,
              bubbles: true,
              composed: true,
              cancelable: true,
            })
          );
          expect(
            down.defaultPrevented,
            `${modifier} + ${key} stays available to the app`
          ).toBe(false);
        }
      }

      expect(clicked, 'no modified press activates the row').toBe(false);
      expect(menu.open, 'the menu stays open').toBe(true);
    });

    await step('Enter on an enabled row reaches its handler', async () => {
      const [firstRow] = getRows(canvasElement);
      let clicked = false;
      firstRow.addEventListener('click', () => {
        clicked = true;
      });

      pressRowKey(firstRow, 'Enter');

      expect(clicked, 'the consumer click handler runs').toBe(true);
      await waitFor(() => expect(menu.open, 'the menu closes').toBe(false));
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Activation happens on keydown
// ──────────────────────────────────────────────────────────────

// Selection and closing happen on `keydown`, matching React Spectrum. The row
// that receives the keydown is the row that activates, so no state spans the
// two halves of a press and a stray `keyup` is inert wherever it lands.
const modifiedKeyEvent = (
  type: 'keydown' | 'keyup',
  key: string
): KeyboardEvent =>
  new KeyboardEvent(type, {
    key,
    shiftKey: true,
    bubbles: true,
    composed: true,
    cancelable: true,
  });

// Auto-repeat, which the browser sends while an activation key is held down.
const repeatKeyEvent = (
  type: 'keydown' | 'keyup',
  key: string
): KeyboardEvent =>
  new KeyboardEvent(type, {
    key,
    repeat: true,
    bubbles: true,
    composed: true,
    cancelable: true,
  });

export const ItemPressStateTest: Story = {
  render: () => rowsInMenu(threeRows, 'press-state-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#press-state-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };
    const reopen = async (): Promise<void> => {
      if (!menu.open) {
        await userEvent.click(trigger);
      }
      await waitFor(() => expect(menu.open).toBe(true));
    };

    await step('a lone keyup never activates a row', async () => {
      await reopen();

      const [firstRow] = getRows(canvasElement);
      let clicked = false;
      firstRow.addEventListener('click', () => {
        clicked = true;
      });

      // The shape of the trigger-press bug: Enter opens the menu and moves
      // focus here before its own keyup, so the row sees a keyup it never saw
      // begin. Acting on keydown is what makes that inert.
      firstRow.dispatchEvent(keyEvent('keyup', 'Enter'));

      expect(clicked, 'the orphan keyup does not activate').toBe(false);
      expect(menu.open, 'the menu stays open').toBe(true);
    });

    await step('a disabled row does not activate', async () => {
      await reopen();

      const [, disabledRow] = getRows(canvasElement);
      let clicked = false;
      disabledRow.addEventListener('click', () => {
        clicked = true;
      });

      disabledRow.dispatchEvent(keyEvent('keydown', 'Enter'));

      expect(clicked, 'no activation reaches the consumer').toBe(false);
      expect(menu.open, 'the menu stays open').toBe(true);
    });

    await step('a modified press does not activate', async () => {
      await reopen();

      const [firstRow] = getRows(canvasElement);
      let clicked = false;
      firstRow.addEventListener('click', () => {
        clicked = true;
      });

      // Shift+Enter belongs to the app or to assistive technology.
      firstRow.dispatchEvent(modifiedKeyEvent('keydown', 'Enter'));

      expect(clicked, 'the modified press does not activate').toBe(false);
      expect(menu.open, 'the menu stays open').toBe(true);
    });

    await step('a held key does not activate twice', async () => {
      await reopen();

      const [firstRow] = getRows(canvasElement);
      let clicks = 0;
      firstRow.addEventListener('click', () => {
        clicks += 1;
      });

      firstRow.dispatchEvent(keyEvent('keydown', 'Enter'));
      // Auto-repeat while the key is held, then the release.
      firstRow.dispatchEvent(repeatKeyEvent('keydown', 'Enter'));
      firstRow.dispatchEvent(keyEvent('keyup', 'Enter'));

      expect(clicks, 'one press, one activation').toBe(1);
      await waitFor(() => expect(menu.open, 'the menu closes').toBe(false));
    });
  },
};

export const ItemActivationKeyGuardTest: Story = {
  render: () => rowsInMenu(threeRows, 'activation-guard-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#activation-guard-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };
    // The guard's reset is deferred by a macrotask so a key's own default
    // action runs first, so each check has to let one pass.
    const settle = (): Promise<void> =>
      new Promise((resolve) => {
        setTimeout(resolve);
      });

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));

    await step(
      'an unrelated key release does not disarm the guard',
      async () => {
        const [firstRow] = getRows(canvasElement);

        // Enter activates on keydown, so the menu closes and focus returns to
        // the trigger while the key is still held.
        firstRow.dispatchEvent(keyEvent('keydown', 'Enter'));
        await waitFor(() =>
          expect(menu.open, 'the row activated and closed the menu').toBe(false)
        );

        // Shift goes down and up inside that Enter press. Only the key that
        // armed the guard may disarm it.
        document.dispatchEvent(keyEvent('keyup', 'Shift'));
        await settle();

        // What the rest of the Enter press produces on the refocused trigger.
        trigger.click();
        expect(menu.open, 'the menu does not reopen on the same press').toBe(
          false
        );
      }
    );

    await step('releasing the activation key disarms the guard', async () => {
      document.dispatchEvent(keyEvent('keyup', 'Enter'));
      await settle();

      trigger.click();
      await waitFor(() =>
        expect(menu.open, 'a new press opens the menu again').toBe(true)
      );
    });

    await step(
      'losing the window disarms a guard whose keyup never came',
      async () => {
        const [firstRow] = getRows(canvasElement);

        firstRow.dispatchEvent(keyEvent('keydown', 'Enter'));
        await waitFor(() => expect(menu.open, 'the menu closed').toBe(false));

        // The keyup never arrives: the row's action opened a dialog or another
        // window, or focus moved away mid-press. Without a second release path
        // the guard stays armed and the trigger stops responding for good.
        window.dispatchEvent(new Event('blur'));
        await settle();

        trigger.click();
        await waitFor(() =>
          expect(menu.open, 'the trigger still works').toBe(true)
        );
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Size cascades from the menu
// ──────────────────────────────────────────────────────────────

export const ItemSizeCascadeTest: Story = {
  render: () => rowsInMenu(threeRows, 'size-cascade-trigger'),
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    // The menu propagates its size on slot assignment and whenever its own
    // size changes; it does not watch a row for a size set out of band.
    await step('rows take the menu size on slot assignment', async () => {
      await waitFor(() => {
        for (const row of getRows(canvasElement)) {
          expect(row.size, 'row matches the default menu size').toBe('m');
        }
      });
    });

    await step('changing the menu size updates every row', async () => {
      for (const size of MENU_VALID_SIZES) {
        menu.size = size;
        await menu.updateComplete;
        await waitFor(() => {
          for (const row of getRows(canvasElement)) {
            expect(row.size, `row follows menu size "${size}"`).toBe(size);
          }
        });
      }
    });

    await step('a row authored with its own size is overridden', async () => {
      menu.size = 'l';
      await menu.updateComplete;

      const row = document.createElement('swc-menu-item') as MenuItem;
      row.setAttribute('size', 's');
      row.append(labelSpan('Late arrival'));
      menu.append(row);

      await waitFor(() =>
        expect(row.size, 'the menu wins over the authored size').toBe('l')
      );
      row.remove();
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: An invalid menu size resolves before it reaches the rows
// ──────────────────────────────────────────────────────────────

export const ItemSizeInvalidTest: Story = {
  render: () => rowsInMenu(threeRows, 'size-invalid-trigger'),
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    // Start from a non-default size so resolving back to `m` is a real change
    // rather than the value the rows already carried.
    await step('rows follow a valid menu size', async () => {
      menu.size = 'l';
      await menu.updateComplete;
      await waitFor(() => {
        for (const row of getRows(canvasElement)) {
          expect(row.size, 'row follows the menu').toBe('l');
        }
      });
    });

    await step('an invalid menu size reaches the rows resolved', () =>
      withWarningSpy(async (warnCalls) => {
        // `SizedMixin` keeps an invalid size on the menu and warns, but the
        // menu propagates `resolvedSize`, so `"M"` never lands on a row.
        menu.size = 'M' as Menu['size'];
        await menu.updateComplete;

        await waitFor(() => {
          for (const row of getRows(canvasElement)) {
            expect(row.size, 'row takes the resolved size').toBe('m');
          }
        });

        expect(menu.size, 'the menu keeps the value as authored').toBe('M');

        const warnedLocalName = (call: unknown[]): string | undefined =>
          (call[0] as HTMLElement | undefined)?.localName;

        expect(
          warnCalls.filter((call) => warnedLocalName(call) === 'swc-menu')
            .length,
          'the menu warns about its own size'
        ).toBeGreaterThan(0);

        expect(
          warnCalls.filter((call) => warnedLocalName(call) === 'swc-menu-item'),
          'no row is blamed for a size set on the menu'
        ).toEqual([]);
      })
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Disabled row swallows a pointer click
// ──────────────────────────────────────────────────────────────

export const ItemDisabledClickTest: Story = {
  render: () => rowsInMenu(threeRows, 'disabled-click-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#disabled-click-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    // `aria-disabled` keeps the row focusable, so it stays clickable unless
    // the row stops the event. Without the capture listener the consumer's
    // own handler runs on a row the user was told is unavailable.
    await step('a click on a disabled row reaches no handler', async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(menu.open).toBe(true));

      const [, disabledRow] = getRows(canvasElement);
      let clicked = false;
      disabledRow.addEventListener('click', () => {
        clicked = true;
      });

      await userEvent.click(disabledRow);

      expect(clicked, 'no activation reaches the consumer').toBe(false);
      expect(menu.open, 'the menu stays open').toBe(true);
    });

    await step('a click on an enabled row still activates', async () => {
      const [firstRow] = getRows(canvasElement);
      let clicked = false;
      firstRow.addEventListener('click', () => {
        clicked = true;
      });

      await userEvent.click(firstRow);

      expect(clicked, 'the consumer click handler runs').toBe(true);
      await waitFor(() => expect(menu.open, 'the menu closes').toBe(false));
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Resting rows carry no fill
// ──────────────────────────────────────────────────────────────

// Spectrum gives every `menu-item-background-color-*` state the same grey, so
// the row chrome is only flat while `menu-item-background-opacity` is applied.
// Reading the colour alone cannot tell a resting row from a hovered one; the
// alpha is the whole difference.
const backgroundAlpha = (row: MenuItem): number => {
  const chrome = row.shadowRoot?.querySelector('.swc-MenuItem');
  const color = getComputedStyle(chrome as Element).backgroundColor;
  const channels = /\(([^)]+)\)/
    .exec(color)?.[1]
    .split(/[\s,/]+/)
    .filter(Boolean);
  return channels && channels.length > 3 ? Number(channels[3]) : 1;
};

// ──────────────────────────────────────────────────────────────
// TEST: A row reads as a control, not as prose
// ──────────────────────────────────────────────────────────────

export const ItemTextIsNotSelectableTest: Story = {
  render: () => rowsInMenu(threeRows, 'text-selection-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#text-selection-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    // The rows live in a closed popover until this runs. An unrendered subtree
    // has no used values to report, and WebKit answers `auto` for all of them.
    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));

    await step('no text caret over the label', async () => {
      // Read on the slotted label, which is the light DOM the pointer is
      // actually over when hovering the text. `cursor` inherits across the
      // slot in every engine.
      const [firstRow] = getRows(canvasElement);
      const label = firstRow.querySelector('[slot="label"]') as HTMLElement;

      expect(getComputedStyle(label).cursor).toBe('default');
    });

    await step('the row suppresses text selection', async () => {
      // Read on the chrome element, not the label. `user-select: auto` on a
      // descendant is *defined* to behave as `none` when its parent resolves
      // to `none`, and Firefox and WebKit report that descendant as `auto`
      // while Chromium resolves it eagerly to `none`. The declaration's own
      // element is the only place the three engines agree, and the spec makes
      // the subtree follow it.
      const [firstRow] = getRows(canvasElement);
      const chrome = firstRow.shadowRoot?.querySelector(
        '.swc-MenuItem'
      ) as Element;

      expect(getComputedStyle(chrome).userSelect).toBe('none');
    });
  },
};

export const ItemRestingFillTest: Story = {
  render: () => rowsInMenu(threeRows, 'resting-fill-trigger'),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#resting-fill-trigger'
    ) as HTMLElement;
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));
    const [firstRow, disabledRow, lastRow] = getRows(canvasElement);

    await step('an untouched row paints no fill', async () => {
      // Opening focuses the first row, so the last one is the only row in the
      // menu that is neither hovered nor focused.
      expect(backgroundAlpha(lastRow), 'resting row is transparent').toBe(0);
    });

    await step('a disabled row paints no fill', async () => {
      expect(backgroundAlpha(disabledRow), 'disabled row is transparent').toBe(
        0
      );
    });

    await step('the focused row is filled', async () => {
      // Guards the fix from the other side: if the opacity reached every state
      // rather than the resting one, nothing would ever paint.
      await waitFor(() =>
        expect(
          backgroundAlpha(firstRow),
          'focused row is opaque'
        ).toBeGreaterThan(0)
      );
    });
  },
};

export const SharedOverlayMotionTest: Story = {
  render: () => html`
    <div style="padding: 80px;">
      <swc-button id="motion-menu-trigger">Edit</swc-button>
      <swc-menu for="motion-menu-trigger">${defaultItems}</swc-menu>
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const surface = menu.shadowRoot?.querySelector('.swc-Menu') as HTMLElement;

    await step(
      'applies the shared overlay class, 200ms duration, and exit easing',
      () => {
        expect(
          surface.classList.contains('swc-AnchoredOverlay'),
          'menu surface opts into .swc-AnchoredOverlay'
        ).toBe(true);
        const style = getComputedStyle(surface);
        const durations = style.transitionDuration
          .split(',')
          .map((entry) => entry.trim());
        expect(
          durations,
          'every transitioned property uses the shared 200ms duration'
        ).toEqual(['0.2s', '0.2s', '0.2s', '0.2s']);
        expect(
          style.transitionTimingFunction,
          'closed surface uses ease-in for opacity and transform'
        ).toBe(
          'cubic-bezier(0.5, 0, 1, 1), cubic-bezier(0.5, 0, 1, 1), ease, ease'
        );
      }
    );

    await step('uses ease entrance easing when open and anchored', async () => {
      menu.open = true;
      await waitFor(() =>
        expect(menu.hasAttribute('actual-placement')).toBe(true)
      );
      expect(
        getComputedStyle(surface).transitionTimingFunction,
        'open anchored surface uses ease'
      ).toBe('ease');
      menu.open = false;
      await menu.updateComplete;
    });
  },
};
