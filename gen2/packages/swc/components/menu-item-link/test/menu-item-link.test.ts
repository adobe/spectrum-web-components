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
        expect(item.getAttribute('role'), 'host has no ARIA role').toBeNull();
        expect(
          item.getAttribute('tabindex'),
          'host has no tabindex'
        ).toBeNull();
        expect(
          anchor,
          'focusElement is a native anchor element'
        ).toBeInstanceOf(HTMLAnchorElement);
        expect(
          anchor.getAttribute('role'),
          'internal anchor carries role="menuitem"'
        ).toBe('menuitem');
        expect(
          anchor.getAttribute('tabindex'),
          'first link anchor receives roving tabindex="0"'
        ).toBe('0');
      }
    );

    await step('forwards native link attributes to the internal anchor', () => {
      expect(item.size, 'default size is m').toBe('m');
      expect(item.disabled, 'default disabled is false').toBe(false);
      expect(item.current, 'default current is false').toBe(false);
      expect(item.hideLinkOutIcon, 'default hideLinkOutIcon is false').toBe(
        false
      );
      expect(
        anchor.getAttribute('href'),
        'href forwards to internal anchor'
      ).toBe('#docs');
      expect(
        anchor.getAttribute('target'),
        'target forwards to internal anchor'
      ).toBe('_blank');
      expect(
        anchor.getAttribute('rel'),
        'rel forwards to internal anchor'
      ).toBe('noopener noreferrer');
      expect(
        anchor.getAttribute('download'),
        'download forwards to internal anchor'
      ).toBe('guide.pdf');
      expect(
        anchor.getAttribute('referrerpolicy'),
        'referrerpolicy forwards to internal anchor'
      ).toBe('no-referrer');
      expect(
        anchor.getAttribute('hreflang'),
        'hreflang forwards to internal anchor'
      ).toBe('en');
      expect(
        anchor.getAttribute('ping'),
        'ping forwards to internal anchor'
      ).toBe('https://example.com/ping');
    });

    await step('wires label and description references onto the anchor', () => {
      const label = item.querySelector('[slot="label"]');
      const description = item.querySelector('[slot="description"]');
      const secondary = item.querySelector('[slot="secondary"]');
      const refs = anchor as HTMLAnchorElement & {
        ariaLabelledByElements?: readonly Element[] | null;
        ariaDescribedByElements?: readonly Element[] | null;
      };
      expect(
        refs.ariaLabelledByElements,
        'anchor ariaLabelledByElements references label slot'
      ).toEqual([label]);
      expect(
        refs.ariaDescribedByElements,
        'anchor ariaDescribedByElements references description then secondary'
      ).toEqual([description, secondary]);
      expect(
        item.labelText,
        'labelText returns trimmed text of label slot'
      ).toBe('Documentation');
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
    const [home, adobe, spectrum] = await getComponents<MenuItemLink>(
      canvasElement,
      'swc-menu-item-link'
    );

    await step(
      'sets aria-current="page" on the anchor when current is true',
      async () => {
        expect(
          home.getAttribute('aria-current'),
          'host does not carry aria-current'
        ).toBeNull();
        expect(
          home.focusElement?.getAttribute('aria-current'),
          'anchor exposes aria-current="page" when current is true'
        ).toBe('page');
        expect(
          home.focusElement?.getAttribute('aria-checked'),
          'current link does not set aria-checked'
        ).toBeNull();
        expect(
          home.focusElement?.getAttribute('aria-selected'),
          'current link does not set aria-selected'
        ).toBeNull();

        home.current = false;
        await home.updateComplete;
        expect(
          home.focusElement?.getAttribute('aria-current'),
          'clearing current removes aria-current from anchor'
        ).toBeNull();
      }
    );

    await step(
      'renders decorative link-out icon and accessible new-tab description for target="_blank"',
      async () => {
        expect(
          home.shadowRoot?.querySelector('.swc-MenuItemLink-decorator'),
          'same-tab link renders no link-out decorator'
        ).toBeNull();

        const decorator = adobe.shadowRoot?.querySelector(
          '.swc-MenuItemLink-decorator'
        );
        expect(
          decorator,
          'target="_blank" link renders link-out decorator'
        ).not.toBeNull();
        expect(
          decorator?.getAttribute('aria-hidden'),
          'link-out decorator is aria-hidden'
        ).toBe('true');
        const icon = decorator?.querySelector('swc-ui-icon');
        expect(
          icon?.getAttribute('icon'),
          'decorator uses link-out UI icon'
        ).toBe('link-out');

        expect(
          spectrum.shadowRoot?.querySelector('.swc-MenuItemLink-decorator'),
          'hide-link-out-icon suppresses decorator'
        ).toBeNull();

        const adobeRefs = adobe.focusElement as HTMLAnchorElement & {
          ariaDescribedByElements?: readonly Element[] | null;
        };
        const spectrumRefs = spectrum.focusElement as HTMLAnchorElement & {
          ariaDescribedByElements?: readonly Element[] | null;
        };
        expect(
          adobeRefs.ariaDescribedByElements?.map((el) =>
            el.textContent?.trim()
          ),
          'target="_blank" link wires accessible new-tab description'
        ).toEqual(['Opens in a new tab']);
        expect(
          spectrumRefs.ariaDescribedByElements?.map((el) =>
            el.textContent?.trim()
          ),
          'hide-link-out-icon link still exposes accessible new-tab description'
        ).toEqual(['Opens in a new tab']);

        adobe.hideLinkOutIcon = true;
        await adobe.updateComplete;
        expect(
          adobe.shadowRoot?.querySelector('.swc-MenuItemLink-decorator'),
          'toggling hideLinkOutIcon removes decorator'
        ).toBeNull();
        expect(
          adobeRefs.ariaDescribedByElements?.map((el) =>
            el.textContent?.trim()
          ),
          'toggling hideLinkOutIcon keeps accessible new-tab description'
        ).toEqual(['Opens in a new tab']);

        adobe.target = '_self';
        await adobe.updateComplete;
        expect(
          adobeRefs.ariaDescribedByElements,
          'changing target away from _blank clears new-tab description'
        ).toBeNull();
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
    const trigger = await getComponent<HTMLElement>(
      canvasElement,
      'swc-button'
    );
    const items = await getComponents<MenuItemLink>(
      canvasElement,
      'swc-menu-item-link'
    );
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
        expect(
          disabledItem.getAttribute('aria-disabled'),
          'host does not carry aria-disabled'
        ).toBeNull();
        expect(
          disabledAnchor.getAttribute('aria-disabled'),
          'disabled anchor exposes aria-disabled="true"'
        ).toBe('true');
        expect(
          disabledAnchor.hasAttribute('href'),
          'disabled anchor omits href'
        ).toBe(false);
      }
    );

    await step(
      'stays discoverable via arrows but blocks click, auxclick, Enter, and Space',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() =>
          expect(menu.open, 'clicking trigger opens the menu').toBe(true)
        );

        pressFromActiveElement('ArrowDown');
        expect(
          getActiveElement(),
          'ArrowDown moves focus to the disabled link anchor'
        ).toBe(disabledAnchor);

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

        expect(
          auxEvent.defaultPrevented,
          'disabled link prevents default on auxclick'
        ).toBe(true);
        expect(
          enterEvent.defaultPrevented,
          'disabled link prevents default on Enter'
        ).toBe(true);
        expect(
          spaceEvent.defaultPrevented,
          'disabled link prevents default on Space'
        ).toBe(true);
        expect(clicks, 'disabled link blocks click listeners').toBe(0);
        expect(auxclicks, 'disabled link blocks auxclick listeners').toBe(0);
        expect(menu.open, 'activating disabled link keeps menu open').toBe(
          true
        );
      }
    );

    await step(
      'restores href and allows auxclick when re-enabled',
      async () => {
        disabledItem.disabled = false;
        await disabledItem.updateComplete;
        expect(
          disabledAnchor.getAttribute('aria-disabled'),
          're-enabling clears aria-disabled on anchor'
        ).toBeNull();
        expect(
          disabledAnchor.getAttribute('href'),
          're-enabling restores href on anchor'
        ).toBe('#notes');

        disabledAnchor.dispatchEvent(
          new MouseEvent('auxclick', {
            button: 1,
            bubbles: true,
            composed: true,
            cancelable: true,
          })
        );
        expect(
          auxclicks,
          'enabled link allows auxclick to reach listener'
        ).toBe(1);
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
    const trigger = await getComponent<HTMLElement>(
      canvasElement,
      'swc-button'
    );
    const commandItem = await getComponent<MenuItem>(
      canvasElement,
      'swc-menu-item'
    );
    const [docsLink, supportLink] = await getComponents<MenuItemLink>(
      canvasElement,
      'swc-menu-item-link'
    );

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
      expect(docsLink.size, 'docs link inherits initial menu size l').toBe('l');
      expect(
        supportLink.size,
        'support link inherits initial menu size l'
      ).toBe('l');

      for (const size of MENU_ITEM_VALID_SIZES) {
        menu.size = size;
        await menu.updateComplete;
        expect(docsLink.size, `docs link updates to size ${size}`).toBe(size);
      }
      menu.size = 'm';
      await menu.updateComplete;
    });

    await step(
      'roving tabindex and arrow navigation reach internal anchors alongside command items',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() =>
          expect(menu.open, 'clicking trigger opens the menu').toBe(true)
        );
        await waitFor(() =>
          expect(
            getActiveElement(),
            'opening menu focuses first command item'
          ).toBe(commandItem)
        );

        pressFromActiveElement('ArrowDown');
        expect(
          getActiveElement(),
          'ArrowDown moves focus to docs link anchor'
        ).toBe(docsLink.focusElement);
        expect(
          docsLink.focusElement?.tabIndex,
          'focused link anchor has roving tabIndex 0'
        ).toBe(0);
        expect(
          commandItem.tabIndex,
          'previous command item gets roving tabIndex -1'
        ).toBe(-1);

        // Updating a reactive property must not reset the roving tabindex.
        docsLink.current = true;
        await docsLink.updateComplete;
        expect(
          docsLink.focusElement?.tabIndex,
          'reactive property update preserves roving tabIndex 0'
        ).toBe(0);

        // Typeahead matches labelText and moves focus to Support's anchor.
        pressFromActiveElement('s');
        expect(
          getActiveElement(),
          'typeahead focuses Support link anchor'
        ).toBe(supportLink.focusElement);
      }
    );

    await step(
      'Space prevents scroll, activates anchor once, and closes the menu',
      async () => {
        const spaceDown = pressFromActiveElement(' ');
        expect(
          spaceDown.defaultPrevented,
          'Space prevents page scrolling'
        ).toBe(true);
        expect(supportClicks, 'Space activates enabled link anchor once').toBe(
          1
        );
        await waitFor(() =>
          expect(menu.open, 'Space activation closes the menu').toBe(false)
        );
      }
    );

    await step(
      'Enter does not preventDefault on an enabled link anchor and does not synthesize a second click',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() =>
          expect(menu.open, 'reopening menu sets open to true').toBe(true)
        );
        await waitFor(() =>
          expect(
            getActiveElement(),
            'reopening menu focuses first command item'
          ).toBe(commandItem)
        );

        pressFromActiveElement('ArrowDown');
        expect(getActiveElement(), 'ArrowDown focuses docs link anchor').toBe(
          docsLink.focusElement
        );

        const enterRepeat = pressFromActiveElement('Enter', { repeat: true });
        expect(
          enterRepeat.defaultPrevented,
          'repeated Enter prevents native default activation'
        ).toBe(true);

        const enterDown = pressFromActiveElement('Enter');
        expect(
          enterDown.defaultPrevented,
          'Enter does not preventDefault on an enabled link anchor'
        ).toBe(false);
        expect(
          docsClicks,
          'synthetic Enter does not dispatch an extra synthetic click'
        ).toBe(0);

        docsLink.focusElement!.click();
        expect(docsClicks, 'anchor click activates link once').toBe(1);
        await waitFor(() =>
          expect(menu.open, 'anchor click closes the menu').toBe(false)
        );
      }
    );

    await step(
      'pointermove sets pointer-focus on the row host and keydown clears it',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() =>
          expect(menu.open, 'opening menu sets open to true').toBe(true)
        );

        docsLink.focusElement!.dispatchEvent(
          new PointerEvent('pointermove', { bubbles: true, composed: true })
        );
        expect(
          docsLink.hasAttribute('pointer-focus'),
          'pointermove sets pointer-focus on link host'
        ).toBe(true);
        expect(getActiveElement(), 'pointermove focuses link anchor').toBe(
          docsLink.focusElement
        );

        pressFromActiveElement('ArrowDown');
        expect(
          docsLink.hasAttribute('pointer-focus'),
          'ArrowDown clears pointer-focus from previous link host'
        ).toBe(false);
        expect(
          getActiveElement(),
          'ArrowDown moves focus to support link anchor'
        ).toBe(supportLink.focusElement);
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
        await waitFor(() =>
          expect(
            menu.open,
            'clicking trigger inside shadow root opens menu'
          ).toBe(true)
        );
        await waitFor(() =>
          expect(
            getActiveElement(),
            'opening shadow-root menu focuses first command item'
          ).toBe(alpha)
        );

        pressFromActiveElement('b');
        expect(
          getActiveElement(),
          'typeahead matches Bravo label slot inside shadow root'
        ).toBe(bravo);

        pressFromActiveElement('ArrowDown');
        expect(
          getActiveElement(),
          'ArrowDown moves focus to Charlie link anchor inside shadow root'
        ).toBe(charlie.focusElement);
      }
    );

    await step(
      'pointermove sets pointer-focus on the row host, never on the outer shadow host',
      () => {
        bravo.dispatchEvent(
          new PointerEvent('pointermove', { bubbles: true, composed: true })
        );
        expect(
          bravo.hasAttribute('pointer-focus'),
          'pointermove sets pointer-focus on command row host'
        ).toBe(true);
        expect(
          outerHost.hasAttribute('pointer-focus'),
          'pointermove never sets pointer-focus on outer shadow host'
        ).toBe(false);

        charlie.focusElement!.dispatchEvent(
          new PointerEvent('pointermove', { bubbles: true, composed: true })
        );
        expect(
          charlie.hasAttribute('pointer-focus'),
          'pointermove sets pointer-focus on link row host'
        ).toBe(true);
        expect(
          bravo.hasAttribute('pointer-focus'),
          'pointermove clears pointer-focus from previous command row host'
        ).toBe(false);
        expect(
          outerHost.hasAttribute('pointer-focus'),
          'pointermove on link never sets pointer-focus on outer shadow host'
        ).toBe(false);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Link-out icon color isolation from --swc-icon-color
// ──────────────────────────────────────────────────────────────

export const LinkOutIconColorIsolationTest: Story = {
  render: () => html`
    <div
      style="
        --swc-icon-color: rgb(255, 0, 0);
        --swc-menu-item-link-out-icon-color-default: rgb(0, 128, 0);
        --swc-menu-item-link-out-icon-color-disabled: rgb(128, 128, 128);
      "
    >
      <swc-button id="link-color-isolation-trigger">Help</swc-button>
      <swc-menu for="link-color-isolation-trigger">
        <swc-menu-item>
          <span slot="label">Overview</span>
        </swc-menu-item>
        <swc-menu-item-link
          style="--swc-icon-color: rgb(255, 0, 0);"
          href="https://example.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span slot="label">External docs</span>
        </swc-menu-item-link>
      </swc-menu>
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      '#link-color-isolation-trigger'
    )!;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const item = await getComponent<MenuItemLink>(
      canvasElement,
      'swc-menu-item-link'
    );
    await userEvent.click(trigger);
    await waitFor(() =>
      expect(menu.open, 'clicking trigger opens menu').toBe(true)
    );
    const uiIcon = item.shadowRoot!.querySelector<
      HTMLElement & { updateComplete: Promise<boolean> }
    >('.swc-MenuItemLink-decorator swc-ui-icon')!;
    await uiIcon.updateComplete;
    const path = uiIcon.shadowRoot!.querySelector('path')!;

    await step(
      'default state uses --swc-menu-item-link-out-icon-color-default instead of inherited --swc-icon-color',
      () => {
        expect(
          getComputedStyle(path).fill,
          'link-out icon fill follows --swc-menu-item-link-out-icon-color-default'
        ).toBe('rgb(0, 128, 0)');
      }
    );

    await step(
      'disabled state switches to --swc-menu-item-link-out-icon-color-disabled',
      async () => {
        item.disabled = true;
        await item.updateComplete;
        expect(
          getComputedStyle(path).fill,
          'disabled link-out icon fill follows --swc-menu-item-link-out-icon-color-disabled'
        ).toBe('rgb(128, 128, 128)');
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Consumer color overrides preserved on keyboard focus
// ──────────────────────────────────────────────────────────────

export const ConsumerColorOverridesOnFocusTest: Story = {
  render: () => html`
    <swc-button id="link-focus-color-trigger">Help</swc-button>
    <swc-menu for="link-focus-color-trigger">
      <swc-menu-item-link
        style="
          --swc-menu-item-label-color: rgb(10, 20, 30);
          --swc-menu-item-description-color: rgb(40, 50, 60);
          --swc-menu-item-secondary-color: rgb(70, 80, 90);
        "
        href="#docs"
      >
        <span slot="label">Documentation</span>
        <span slot="description">API reference</span>
        <span slot="secondary">v2</span>
      </swc-menu-item-link>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      '#link-focus-color-trigger'
    )!;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const item = await getComponent<MenuItemLink>(
      canvasElement,
      'swc-menu-item-link'
    );
    const anchor = item.focusElement!;
    const description = item.querySelector('[slot="description"]')!;
    const secondary = item.querySelector('[slot="secondary"]')!;

    await step('consumer color overrides apply at rest', async () => {
      await userEvent.click(trigger);
      await waitFor(() =>
        expect(menu.open, 'clicking trigger opens menu').toBe(true)
      );
      expect(
        getComputedStyle(anchor).color,
        'label color uses consumer override at rest'
      ).toBe('rgb(10, 20, 30)');
      expect(
        getComputedStyle(description).color,
        'description color uses consumer override at rest'
      ).toBe('rgb(40, 50, 60)');
      expect(
        getComputedStyle(secondary).color,
        'secondary color uses consumer override at rest'
      ).toBe('rgb(70, 80, 90)');
    });

    await step(
      'consumer color overrides are preserved when keyboard-focused',
      async () => {
        menu.open = false;
        await waitFor(() =>
          expect(menu.open, 'setting open=false closes menu').toBe(false)
        );
        trigger.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() =>
          expect(menu.open, 'Enter on trigger opens menu').toBe(true)
        );
        await waitFor(() =>
          expect(getActiveElement(), 'opening menu focuses link anchor').toBe(
            anchor
          )
        );
        expect(
          anchor.matches(':focus-visible'),
          'anchor matches :focus-visible after keyboard open'
        ).toBe(true);
        expect(
          getComputedStyle(anchor).color,
          'label color preserves consumer override on keyboard focus'
        ).toBe('rgb(10, 20, 30)');
        expect(
          getComputedStyle(description).color,
          'description color preserves consumer override on keyboard focus'
        ).toBe('rgb(40, 50, 60)');
        expect(
          getComputedStyle(secondary).color,
          'secondary color preserves consumer override on keyboard focus'
        ).toBe('rgb(70, 80, 90)');
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Programmatic host click() forwarding
// ──────────────────────────────────────────────────────────────

export const ProgrammaticClickForwardingTest: Story = {
  render: () => html`
    <swc-button id="link-host-click-trigger">Help</swc-button>
    <swc-menu for="link-host-click-trigger">
      <swc-menu-item-link id="enabled-host-click" href="#enabled">
        <span slot="label">Enabled link</span>
      </swc-menu-item-link>
      <swc-menu-item-link id="disabled-host-click" href="#disabled" disabled>
        <span slot="label">Disabled link</span>
      </swc-menu-item-link>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      '#link-host-click-trigger'
    )!;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const [enabledLink, disabledLink] = await getComponents<MenuItemLink>(
      canvasElement,
      'swc-menu-item-link'
    );

    let enabledClicks = 0;
    let enabledOrigin: EventTarget | undefined;
    let disabledClicks = 0;

    enabledLink.addEventListener('click', (event) => {
      event.preventDefault();
      enabledClicks += 1;
      enabledOrigin = event.composedPath()[0];
    });
    disabledLink.addEventListener('click', (event) => {
      event.preventDefault();
      disabledClicks += 1;
    });

    await step(
      'disabledLink.click() does not activate or close the menu',
      async () => {
        await userEvent.click(trigger);
        await waitFor(() =>
          expect(menu.open, 'clicking trigger opens menu').toBe(true)
        );

        disabledLink.click();
        expect(
          disabledClicks,
          'programmatic click on disabled link fires no click event'
        ).toBe(0);
        expect(
          menu.open,
          'programmatic click on disabled link keeps menu open'
        ).toBe(true);
      }
    );

    await step(
      'enabledLink.click() forwards to the internal anchor once and closes the menu',
      async () => {
        enabledLink.click();
        expect(
          enabledClicks,
          'programmatic click on enabled link activates anchor once'
        ).toBe(1);
        expect(
          enabledOrigin,
          'forwarded click originates on the internal anchor'
        ).toBe(enabledLink.focusElement);
        await waitFor(() =>
          expect(
            menu.open,
            'programmatic click on enabled link closes the menu'
          ).toBe(false)
        );
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Hiding a focused link row moves focus to nearest row
// ──────────────────────────────────────────────────────────────

export const HidingFocusedLinkMovesFocusTest: Story = {
  render: () => html`
    <swc-button id="link-hide-focus-trigger">Help</swc-button>
    <swc-menu for="link-hide-focus-trigger">
      <swc-menu-item-link id="hide-alpha" href="#alpha">
        <span slot="label">Alpha</span>
      </swc-menu-item-link>
      <swc-menu-item-link id="hide-bravo" href="#bravo">
        <span slot="label">Bravo</span>
      </swc-menu-item-link>
      <swc-menu-item-link id="hide-charlie" href="#charlie">
        <span slot="label">Charlie</span>
      </swc-menu-item-link>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      '#link-hide-focus-trigger'
    )!;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const [alpha, bravo, charlie] = await getComponents<MenuItemLink>(
      canvasElement,
      'swc-menu-item-link'
    );

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(menu.open, 'clicking trigger opens menu').toBe(true)
    );
    await waitFor(() =>
      expect(getActiveElement(), 'initial focus lands on Alpha anchor').toBe(
        alpha.focusElement
      )
    );

    pressFromActiveElement('ArrowDown');
    expect(getActiveElement(), 'ArrowDown focuses Bravo anchor').toBe(
      bravo.focusElement
    );

    await step(
      'hiding the focused link host moves focus to the next visible link anchor',
      async () => {
        bravo.hidden = true;
        await waitFor(() =>
          expect(
            getActiveElement(),
            'hiding Bravo moves focus to Charlie anchor'
          ).toBe(charlie.focusElement)
        );
      }
    );

    await step(
      'hiding the last visible link host moves focus to the previous visible link anchor',
      async () => {
        charlie.hidden = true;
        await waitFor(() =>
          expect(
            getActiveElement(),
            'hiding Charlie moves focus back to Alpha anchor'
          ).toBe(alpha.focusElement)
        );
      }
    );

    await step(
      'hiding the final remaining link host closes the menu and returns focus to the trigger',
      async () => {
        alpha.hidden = true;
        await waitFor(() =>
          expect(
            menu.open,
            'hiding the last visible link closes the menu'
          ).toBe(false)
        );
        await waitFor(() =>
          expect(
            trigger.matches(':focus-within'),
            'closing after hiding all links restores focus to the trigger'
          ).toBe(true)
        );
      }
    );
  },
};
