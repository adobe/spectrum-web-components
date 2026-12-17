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
import { MenuItem } from '@adobe/spectrum-wc/components/menu-item.js';
import { MenuItemLink } from '@adobe/spectrum-wc/components/menu-item-link.js';
import { MENU_ITEM_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu-item/MenuItem.types.js';
import { getActiveElement } from '@adobe/spectrum-wc-core/utils.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/menu-item-link/swc-menu-item-link.js';

import meta from '../stories/menu-item-link.stories.js';

export default {
  ...meta,
  title: 'Menu/Menu item link/Tests',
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
  options: KeyboardEventInit = {}
): KeyboardEvent =>
  new KeyboardEvent(type, {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
    ...options,
  });

const pressFromActiveElement = (
  key: string,
  options: KeyboardEventInit = {}
): KeyboardEvent => {
  const target = getActiveElement() ?? document.body;
  const down = keyEvent('keydown', key, options);
  target.dispatchEvent(down);
  (getActiveElement() ?? document.body).dispatchEvent(
    keyEvent('keyup', key, options)
  );
  return down;
};

// ──────────────────────────────────────────────────────────────
// TEST: Defaults & semantic anchor structure
// ──────────────────────────────────────────────────────────────

export const DefaultsAndSemanticsTest: Story = {
  render: () => html`
    <swc-button id="link-defaults-trigger">Help</swc-button>
    <swc-menu for="link-defaults-trigger">
      <swc-menu-item-link
        href="#docs"
        target="_blank"
        rel="noopener noreferrer"
        download="guide.pdf"
        referrerpolicy="no-referrer"
        hreflang="en"
        ping="https://example.com/ping"
      >
        <span slot="label">Documentation</span>
        <span slot="description">Read the API reference</span>
        <span slot="secondary">External</span>
      </swc-menu-item-link>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const item = await getComponent<MenuItemLink>(
      canvasElement,
      'swc-menu-item-link'
    );
    const anchor = item.focusElement!;

    await step(
      'places role="menuitem" on the internal anchor, not the host',
      () => {
        expect(item.getAttribute('role')).toBeNull();
        expect(item.getAttribute('tabindex')).toBeNull();
        expect(anchor).toBeInstanceOf(HTMLAnchorElement);
        expect(anchor.getAttribute('role')).toBe('menuitem');
        expect(anchor.getAttribute('tabindex')).toBe('0');
      }
    );

    await step('forwards native link attributes to the internal anchor', () => {
      expect(item.size).toBe('m');
      expect(item.disabled).toBe(false);
      expect(item.current).toBe(false);
      expect(item.hideLinkOutIcon).toBe(false);
      expect(anchor.getAttribute('href')).toBe('#docs');
      expect(anchor.getAttribute('target')).toBe('_blank');
      expect(anchor.getAttribute('rel')).toBe('noopener noreferrer');
      expect(anchor.getAttribute('download')).toBe('guide.pdf');
      expect(anchor.getAttribute('referrerpolicy')).toBe('no-referrer');
      expect(anchor.getAttribute('hreflang')).toBe('en');
      expect(anchor.getAttribute('ping')).toBe('https://example.com/ping');
    });

    await step('wires label and description references onto the anchor', () => {
      const label = item.querySelector('[slot="label"]');
      const description = item.querySelector('[slot="description"]');
      const secondary = item.querySelector('[slot="secondary"]');
      const refs = anchor as HTMLAnchorElement & {
        ariaLabelledByElements?: readonly Element[] | null;
        ariaDescribedByElements?: readonly Element[] | null;
      };
      expect(refs.ariaLabelledByElements).toEqual([label]);
      expect(refs.ariaDescribedByElements).toEqual([description, secondary]);
      expect(item.labelText).toBe('Documentation');
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: External link-out indicator, new-tab cue & current state
// ──────────────────────────────────────────────────────────────

export const LinkOutAndCurrentTest: Story = {
  render: () => html`
    <swc-button id="link-out-trigger">Links</swc-button>
    <swc-menu for="link-out-trigger">
      <swc-menu-item-link href="#home" current>
        <span slot="label">Home</span>
      </swc-menu-item-link>
      <swc-menu-item-link href="https://adobe.com" target="_blank">
        <span slot="label">Adobe</span>
      </swc-menu-item-link>
      <swc-menu-item-link
        href="https://spectrum.adobe.com"
        target="_blank"
        hide-link-out-icon
      >
        <span slot="label">Spectrum</span>
      </swc-menu-item-link>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const items = Array.from(
      canvasElement.querySelectorAll<MenuItemLink>('swc-menu-item-link')
    );
    await Promise.all(items.map((el) => el.updateComplete));
    const [home, adobe, spectrum] = items;

    await step(
      'sets aria-current="page" on the anchor when current is true',
      async () => {
        expect(home.getAttribute('aria-current')).toBeNull();
        expect(home.focusElement?.getAttribute('aria-current')).toBe('page');
        expect(home.focusElement?.getAttribute('aria-checked')).toBeNull();
        expect(home.focusElement?.getAttribute('aria-selected')).toBeNull();

        home.current = false;
        await home.updateComplete;
        expect(home.focusElement?.getAttribute('aria-current')).toBeNull();
      }
    );

    await step(
      'renders decorative link-out icon and accessible new-tab description for target="_blank"',
      async () => {
        expect(
          home.shadowRoot?.querySelector('.swc-MenuItemLink-decorator')
        ).toBeNull();

        const decorator = adobe.shadowRoot?.querySelector(
          '.swc-MenuItemLink-decorator'
        );
        expect(decorator).not.toBeNull();
        expect(decorator?.getAttribute('aria-hidden')).toBe('true');
        const icon = decorator?.querySelector('swc-ui-icon');
        expect(icon?.getAttribute('icon')).toBe('link-out');

        expect(
          spectrum.shadowRoot?.querySelector('.swc-MenuItemLink-decorator')
        ).toBeNull();

        const adobeRefs = adobe.focusElement as HTMLAnchorElement & {
          ariaDescribedByElements?: readonly Element[] | null;
        };
        const spectrumRefs = spectrum.focusElement as HTMLAnchorElement & {
          ariaDescribedByElements?: readonly Element[] | null;
        };
        expect(
          adobeRefs.ariaDescribedByElements?.map((el) => el.textContent?.trim())
        ).toEqual(['Opens in a new tab']);
        expect(
          spectrumRefs.ariaDescribedByElements?.map((el) =>
            el.textContent?.trim()
          )
        ).toEqual(['Opens in a new tab']);

        adobe.hideLinkOutIcon = true;
        await adobe.updateComplete;
        expect(
          adobe.shadowRoot?.querySelector('.swc-MenuItemLink-decorator')
        ).toBeNull();
        expect(
          adobeRefs.ariaDescribedByElements?.map((el) => el.textContent?.trim())
        ).toEqual(['Opens in a new tab']);

        adobe.target = '_self';
        await adobe.updateComplete;
        expect(adobeRefs.ariaDescribedByElements).toBeNull();
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Disabled link inertness
// ──────────────────────────────────────────────────────────────

export const DisabledLinkTest: Story = {
  render: () => html`
    <swc-button id="disabled-link-trigger">Help</swc-button>
    <swc-menu for="disabled-link-trigger">
      <swc-menu-item-link href="#docs">
        <span slot="label">Documentation</span>
      </swc-menu-item-link>
      <swc-menu-item-link href="#notes" disabled>
        <span slot="label">Release notes</span>
      </swc-menu-item-link>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const items = Array.from(
      canvasElement.querySelectorAll<MenuItemLink>('swc-menu-item-link')
    );
    await Promise.all(items.map((el) => el.updateComplete));
    const disabledItem = items[1];
    const disabledAnchor = disabledItem.focusElement!;

    let clicks = 0;
    let auxclicks = 0;
    disabledItem.addEventListener('click', (event) => {
      event.preventDefault();
      clicks += 1;
    });
    disabledItem.addEventListener('auxclick', (event) => {
      event.preventDefault();
      auxclicks += 1;
    });

    await step(
      'exposes aria-disabled="true" and omits href on the anchor',
      () => {
        expect(disabledItem.getAttribute('aria-disabled')).toBeNull();
        expect(disabledAnchor.getAttribute('aria-disabled')).toBe('true');
        expect(disabledAnchor.hasAttribute('href')).toBe(false);
      }
    );

    await step(
      'stays discoverable via arrows but blocks click, auxclick, Enter, and Space',
      async () => {
        await userEvent.click(canvasElement.querySelector('swc-button')!);
        await waitFor(() => expect(menu.open).toBe(true));

        pressFromActiveElement('ArrowDown');
        expect(getActiveElement()).toBe(disabledAnchor);

        disabledAnchor.click();
        const auxEvent = new MouseEvent('auxclick', {
          button: 1,
          bubbles: true,
          composed: true,
          cancelable: true,
        });
        disabledAnchor.dispatchEvent(auxEvent);
        const enterEvent = pressFromActiveElement('Enter');
        const spaceEvent = pressFromActiveElement(' ');

        expect(auxEvent.defaultPrevented).toBe(true);
        expect(enterEvent.defaultPrevented).toBe(true);
        expect(spaceEvent.defaultPrevented).toBe(true);
        expect(clicks).toBe(0);
        expect(auxclicks).toBe(0);
        expect(menu.open).toBe(true);
      }
    );

    await step(
      'restores href and allows auxclick when re-enabled',
      async () => {
        disabledItem.disabled = false;
        await disabledItem.updateComplete;
        expect(disabledAnchor.getAttribute('aria-disabled')).toBeNull();
        expect(disabledAnchor.getAttribute('href')).toBe('#notes');

        disabledAnchor.dispatchEvent(
          new MouseEvent('auxclick', {
            button: 1,
            bubbles: true,
            composed: true,
            cancelable: true,
          })
        );
        expect(auxclicks).toBe(1);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Single activation (click, Space, Enter) & menu integration
// ──────────────────────────────────────────────────────────────

export const ActivationAndMenuIntegrationTest: Story = {
  render: () => html`
    <swc-button id="integration-trigger">Menu</swc-button>
    <swc-menu for="integration-trigger" size="l">
      <swc-menu-item><span slot="label">Copy</span></swc-menu-item>
      <swc-menu-item-link href="#docs">
        <span slot="label">Documentation</span>
      </swc-menu-item-link>
      <swc-menu-item-link href="#support">
        <span slot="label">Support</span>
      </swc-menu-item-link>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector('swc-button')!;
    const commandItem = canvasElement.querySelector<MenuItem>('swc-menu-item')!;
    const [docsLink, supportLink] = Array.from(
      canvasElement.querySelectorAll<MenuItemLink>('swc-menu-item-link')
    );
    await Promise.all([
      commandItem.updateComplete,
      docsLink.updateComplete,
      supportLink.updateComplete,
    ]);

    let docsClicks = 0;
    docsLink.addEventListener('click', (event) => {
      event.preventDefault();
      docsClicks += 1;
    });

    let supportClicks = 0;
    supportLink.addEventListener('click', (event) => {
      event.preventDefault();
      supportClicks += 1;
    });

    await step('propagates menu size onto link items', async () => {
      expect(docsLink.size).toBe('l');
      expect(supportLink.size).toBe('l');

      for (const size of MENU_ITEM_VALID_SIZES) {
        menu.size = size;
        await menu.updateComplete;
        expect(docsLink.size).toBe(size);
      }
      menu.size = 'm';
      await menu.updateComplete;
    });

    await step(
      'roving tabindex and arrow navigation reach internal anchors alongside command items',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(menu.open).toBe(true));
        await waitFor(() => expect(getActiveElement()).toBe(commandItem));

        pressFromActiveElement('ArrowDown');
        expect(getActiveElement()).toBe(docsLink.focusElement);
        expect(docsLink.focusElement?.tabIndex).toBe(0);
        expect(commandItem.tabIndex).toBe(-1);

        // Updating a reactive property must not reset the roving tabindex.
        docsLink.current = true;
        await docsLink.updateComplete;
        expect(docsLink.focusElement?.tabIndex).toBe(0);

        // Typeahead matches labelText and moves focus to Support's anchor.
        pressFromActiveElement('s');
        expect(getActiveElement()).toBe(supportLink.focusElement);
      }
    );

    await step(
      'Space prevents scroll, activates anchor once, and closes the menu',
      async () => {
        const spaceDown = pressFromActiveElement(' ');
        expect(spaceDown.defaultPrevented).toBe(true);
        expect(supportClicks).toBe(1);
        await waitFor(() => expect(menu.open).toBe(false));
      }
    );

    await step(
      'Enter does not preventDefault on an enabled link anchor and does not synthesize a second click',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(menu.open).toBe(true));
        await waitFor(() => expect(getActiveElement()).toBe(commandItem));

        pressFromActiveElement('ArrowDown');
        expect(getActiveElement()).toBe(docsLink.focusElement);

        const enterDown = pressFromActiveElement('Enter');
        expect(enterDown.defaultPrevented).toBe(false);
        expect(docsClicks).toBe(0);

        docsLink.focusElement!.click();
        expect(docsClicks).toBe(1);
        await waitFor(() => expect(menu.open).toBe(false));
      }
    );

    await step(
      'pointermove sets pointer-focus on the row host and keydown clears it',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(menu.open).toBe(true));

        docsLink.focusElement!.dispatchEvent(
          new PointerEvent('pointermove', { bubbles: true, composed: true })
        );
        expect(docsLink.hasAttribute('pointer-focus')).toBe(true);
        expect(getActiveElement()).toBe(docsLink.focusElement);

        pressFromActiveElement('ArrowDown');
        expect(docsLink.hasAttribute('pointer-focus')).toBe(false);
        expect(getActiveElement()).toBe(supportLink.focusElement);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Missing label dev warning
// ──────────────────────────────────────────────────────────────

export const MissingLabelWarningTest: Story = {
  render: () => html`
    <div id="missing-label-host"></div>
  `,
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('#missing-label-host')!;
    await withWarningSpy(async (warnCalls) => {
      const el = document.createElement('swc-menu-item-link') as MenuItemLink;
      el.href = '#empty';
      host.append(el);
      await el.updateComplete;

      expect(warnCalls.length, 'warns on an empty link row').toBeGreaterThan(0);
      expect(String(warnCalls[0][1]), 'names the label slot').toContain(
        'requires content in the "label" slot'
      );
      el.remove();
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Shadow-root composition (mixed command & link rows)
// ──────────────────────────────────────────────────────────────

export const ShadowRootCompositionTest: Story = {
  render: () => html`
    <div id="shadow-composition-host"></div>
  `,
  play: async ({ canvasElement, step }) => {
    const outerHost = canvasElement.querySelector<HTMLDivElement>(
      '#shadow-composition-host'
    )!;
    const shadow = outerHost.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <swc-button id="shadow-trigger">Actions</swc-button>
      <swc-menu for="shadow-trigger">
        <swc-menu-item>
          <span slot="description">First description</span>
          <span slot="label">Alpha</span>
        </swc-menu-item>
        <swc-menu-item>
          <span slot="description">Second description</span>
          <span slot="label">Bravo</span>
        </swc-menu-item>
        <swc-menu-item-link href="#charlie">
          <span slot="description">Third description</span>
          <span slot="label">Charlie</span>
        </swc-menu-item-link>
      </swc-menu>
    `;

    const trigger = shadow.querySelector<HTMLElement>('swc-button')!;
    const menu = shadow.querySelector<Menu>('swc-menu')!;
    const [alpha, bravo] = Array.from(
      shadow.querySelectorAll<MenuItem>('swc-menu-item')
    );
    const charlie = shadow.querySelector<MenuItemLink>('swc-menu-item-link')!;
    await Promise.all([
      menu.updateComplete,
      alpha.updateComplete,
      bravo.updateComplete,
      charlie.updateComplete,
    ]);

    await step(
      'typeahead matches label slot on both command and link rows inside a shadow root',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(menu.open).toBe(true));
        await waitFor(() => expect(getActiveElement()).toBe(alpha));

        pressFromActiveElement('b');
        expect(getActiveElement()).toBe(bravo);

        pressFromActiveElement('ArrowDown');
        expect(getActiveElement()).toBe(charlie.focusElement);
      }
    );

    await step(
      'pointermove sets pointer-focus on the row host, never on the outer shadow host',
      () => {
        bravo.dispatchEvent(
          new PointerEvent('pointermove', { bubbles: true, composed: true })
        );
        expect(bravo.hasAttribute('pointer-focus')).toBe(true);
        expect(outerHost.hasAttribute('pointer-focus')).toBe(false);

        charlie.focusElement!.dispatchEvent(
          new PointerEvent('pointermove', { bubbles: true, composed: true })
        );
        expect(charlie.hasAttribute('pointer-focus')).toBe(true);
        expect(bravo.hasAttribute('pointer-focus')).toBe(false);
        expect(outerHost.hasAttribute('pointer-focus')).toBe(false);
      }
    );
  },
};
