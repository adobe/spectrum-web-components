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

import { Menu } from '@adobe/spectrum-wc/components/menu.js';
import {
  selectionKindForRow,
  shouldCloseOnActivate,
  warnIfMixedSelection,
} from '@adobe/spectrum-wc-core/components/menu/Menu.base.js';
import {
  MENU_PLACEMENTS,
  MENU_VALID_SIZES,
} from '@adobe/spectrum-wc-core/components/menu/Menu.types.js';
import { isTopDismissible } from '@adobe/spectrum-wc-core/utils.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';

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

// ──────────────────────────────────────────────────────────────
// TEST: Shared selection and activation helpers
// ──────────────────────────────────────────────────────────────

export const SharedMenuSelectionHelpersTest: Story = {
  render: () => html`
    <div></div>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector('div') as HTMLElement;
    const makeRow = (tag: string, role?: string): HTMLElement => {
      const el = document.createElement(tag);
      if (role) {
        el.setAttribute('role', role);
      }
      return el;
    };

    await step(
      'selectionKindForRow classifies by role and tag fallback',
      () => {
        expect(selectionKindForRow(makeRow('swc-menu-item', 'menuitem'))).toBe(
          'menuitem'
        );
        expect(
          selectionKindForRow(makeRow('swc-menu-item-link', 'menuitem'))
        ).toBe('menuitem');
        expect(selectionKindForRow(makeRow('swc-menu-item-link'))).toBe(
          'menuitem'
        );
        expect(
          selectionKindForRow(
            makeRow('swc-menu-item-checkbox', 'menuitemcheckbox')
          )
        ).toBe('menuitemcheckbox');
        expect(selectionKindForRow(makeRow('swc-menu-item-checkbox'))).toBe(
          'menuitemcheckbox'
        );
        expect(
          selectionKindForRow(makeRow('swc-menu-item-radio', 'menuitemradio'))
        ).toBe('menuitemradio');
        expect(selectionKindForRow(makeRow('swc-menu-item-radio'))).toBe(
          'menuitemradio'
        );
      }
    );

    await step(
      'warnIfMixedSelection stays quiet for compatible rows and warns on mixed roles',
      () =>
        withWarningSpy(async (warnCalls) => {
          warnIfMixedSelection(
            host,
            [
              makeRow('swc-menu-item', 'menuitem'),
              makeRow('swc-menu-item-link', 'menuitem'),
            ],
            'https://example.com'
          );
          expect(
            warnCalls.length,
            'command and link rows share menuitem role'
          ).toBe(0);

          warnIfMixedSelection(
            host,
            [
              makeRow('swc-menu-item', 'menuitem'),
              makeRow('swc-menu-item-checkbox', 'menuitemcheckbox'),
            ],
            'https://example.com'
          );
          expect(
            warnCalls.length,
            'mixing menuitem and menuitemcheckbox warns'
          ).toBe(1);
          expect(String(warnCalls[0][1])).toContain('mixed menu item');
        })
    );

    await step('shouldCloseOnActivate applies per-role dismissal rules', () => {
      const command = makeRow('swc-menu-item', 'menuitem');
      const checkbox = makeRow('swc-menu-item-checkbox', 'menuitemcheckbox');
      const radio = makeRow('swc-menu-item-radio', 'menuitemradio');

      expect(shouldCloseOnActivate(command, 'enter')).toBe(true);
      expect(shouldCloseOnActivate(command, 'space')).toBe(true);
      expect(shouldCloseOnActivate(command, 'pointer')).toBe(true);

      expect(shouldCloseOnActivate(checkbox, 'enter')).toBe(true);
      expect(shouldCloseOnActivate(checkbox, 'space')).toBe(false);
      expect(shouldCloseOnActivate(checkbox, 'pointer')).toBe(false);

      expect(shouldCloseOnActivate(radio, 'enter')).toBe(true);
      expect(shouldCloseOnActivate(radio, 'space')).toBe(false);
      expect(shouldCloseOnActivate(radio, 'pointer')).toBe(true);
    });
  },
};

export const CheckedFirstFocusAndScrollTest: Story = {
  render: () => html`
    <div style="padding-top: 240px;">
      <swc-button id="checked-scroll-trigger">Options</swc-button>
      <swc-menu for="checked-scroll-trigger">
        ${Array.from(
          { length: 40 },
          (_, index) => html`
            <swc-menu-item
              ?hidden=${index === 1}
              aria-checked=${[1, 2, 35].includes(index) ? 'true' : 'false'}
            >
              <span slot="label">Option ${index}</span>
            </swc-menu-item>
          `
        )}
      </swc-menu>
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#checked-scroll-trigger'
    ) as HTMLElement;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const surface = menu.shadowRoot?.querySelector('.swc-Menu') as HTMLElement;
    const rows = getItems(canvasElement);
    // Rows set their own role on connect, so the selectable ones get it here.
    rows.forEach((row, index) => {
      if (index !== 2) {
        row.setAttribute('role', 'menuitemradio');
      }
    });

    await step(
      'skips hidden and non-selectable checked rows, focuses visible checked row, and scrolls it into the constrained surface',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));
        await waitFor(() =>
          expect(menu.hasAttribute('actual-placement')).toBe(true)
        );
        await waitFor(() =>
          expect(
            document.activeElement,
            'focus skips hidden row 1 and plain row 2 and lands on checked row 35'
          ).toBe(rows[35])
        );
        expect(
          getComputedStyle(rows[1]).display,
          'hidden row is not rendered'
        ).toBe('none');
        expect(
          rows[1].tabIndex,
          'hidden row is demoted out of the tab order'
        ).toBe(-1);

        await waitFor(() => {
          const surfaceRect = surface.getBoundingClientRect();
          const rowRect = rows[35].getBoundingClientRect();
          expect(
            rowRect.top,
            'checked row top is inside surface'
          ).toBeGreaterThanOrEqual(surfaceRect.top - 1);
          expect(
            rowRect.bottom,
            'checked row bottom is inside surface'
          ).toBeLessThanOrEqual(surfaceRect.bottom + 1);
        });

        menu.open = false;
        await menu.updateComplete;
      }
    );
  },
};

export const FocusMovedBeforePlacementScrollTest: Story = {
  render: () => html`
    <swc-button id="late-placement-trigger">Options</swc-button>
    <swc-menu for="late-placement-trigger">
      ${Array.from(
        { length: 60 },
        (_, index) => html`
          <swc-menu-item><span slot="label">Row ${index}</span></swc-menu-item>
        `
      )}
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const surface = menu.shadowRoot!.querySelector<HTMLElement>('.swc-Menu')!;
    const rows = getItems(canvasElement);
    const last = rows[rows.length - 1];

    // Placement waits for fonts, so holding them back delays the first one.
    let finishPlacement = (): void => {};
    const fontsReady = new Promise<void>((resolve) => {
      finishPlacement = resolve;
    });
    Object.defineProperty(document.fonts, 'ready', {
      configurable: true,
      get: () => fontsReady,
    });

    try {
      await step(
        'first placement scrolls to the row focused since opening',
        async () => {
          menu.open = true;
          await waitFor(() =>
            expect(document.activeElement, 'focus starts on Row 0').toBe(
              rows[0]
            )
          );
          rows[0].dispatchEvent(keyEvent('keydown', 'End'));
          expect(document.activeElement, 'End reaches the last row').toBe(last);
          expect(
            menu.hasAttribute('actual-placement'),
            'placement has not finished yet'
          ).toBe(false);

          finishPlacement();
          await waitFor(() =>
            expect(menu.hasAttribute('actual-placement')).toBe(true)
          );
          expect(
            surface.scrollHeight,
            'the menu is long enough to scroll'
          ).toBeGreaterThan(surface.clientHeight);
          expect(
            last.getBoundingClientRect().bottom,
            'the last row is inside the visible part of the menu'
          ).toBeLessThanOrEqual(surface.getBoundingClientRect().bottom + 1);
        }
      );
    } finally {
      finishPlacement();
      Reflect.deleteProperty(document.fonts, 'ready');
      menu.open = false;
      await menu.updateComplete;
    }
  },
};

export const HiddenDelegatingRowSkippedTest: Story = {
  render: () => html`
    <swc-button id="delegating-hidden-trigger">Links</swc-button>
    <swc-menu for="delegating-hidden-trigger">
      <swc-menu-item hidden><span slot="label">Hidden</span></swc-menu-item>
      <swc-menu-item><span slot="label">Docs</span></swc-menu-item>
      <swc-menu-item><span slot="label">Support</span></swc-menu-item>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#delegating-hidden-trigger'
    ) as HTMLElement;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const rows = getItems(canvasElement);

    const anchors = rows.map((row) => {
      const anchor = document.createElement('a');
      anchor.setAttribute('role', 'menuitem');
      anchor.href = '#';
      anchor.textContent = row.textContent?.trim() ?? '';
      row.shadowRoot?.append(anchor);
      Object.defineProperty(row, 'focusElement', {
        configurable: true,
        get: () => anchor,
      });
      return anchor;
    });

    await step(
      'skips hidden delegating row and focuses the first visible focusElement',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(isMenuOpen(menu)).toBe(true));

        await waitFor(() => {
          expect(
            anchors[0].tabIndex,
            'hidden delegating row anchor is demoted out of the tab order'
          ).toBe(-1);
          expect(
            anchors[1].getAttribute('tabindex'),
            'first visible delegating row holds tabindex=0'
          ).toBe('0');
          expect(
            rows[1].shadowRoot?.activeElement,
            'focus lands on the first visible focusElement'
          ).toBe(anchors[1]);
        });

        anchors[1].dispatchEvent(keyEvent('keydown', 'ArrowDown'));
        expect(
          rows[2].shadowRoot?.activeElement,
          'ArrowDown moves to the next visible delegating row'
        ).toBe(anchors[2]);

        menu.open = false;
        await menu.updateComplete;
      }
    );
  },
};
