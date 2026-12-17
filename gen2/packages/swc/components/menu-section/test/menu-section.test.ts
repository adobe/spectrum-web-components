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

import { Menu } from '@adobe/spectrum-wc/components/menu/Menu.js';
import { MenuItem } from '@adobe/spectrum-wc/components/menu-item/MenuItem.js';
import { MenuSection } from '@adobe/spectrum-wc/components/menu-section/MenuSection.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/menu-section/swc-menu-section.js';
import '@adobe/spectrum-wc/components/menu-separator/swc-menu-separator.js';

import meta from '../stories/menu-section.stories.js';

export default {
  ...meta,
  title: 'Menu/Menu section/Tests',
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

const sectionedMenuTemplate = (id: string) => html`
  <swc-button id=${id}>Publish</swc-button>
  <swc-menu for=${id}>
    <swc-menu-section>
      <span slot="label">Export</span>
      <span slot="description">Save to your device</span>
      <swc-menu-item>
        <span slot="label">Image</span>
      </swc-menu-item>
      <swc-menu-item>
        <span slot="label">Video</span>
      </swc-menu-item>
    </swc-menu-section>
    <swc-menu-separator></swc-menu-separator>
    <swc-menu-section aria-label="Account actions">
      <swc-menu-item>
        <span slot="label">Settings</span>
      </swc-menu-item>
      <swc-menu-item>
        <span slot="label">Sign out</span>
      </swc-menu-item>
    </swc-menu-section>
  </swc-menu>
`;

// ──────────────────────────────────────────────────────────────
// TEST: Defaults and semantics
// ──────────────────────────────────────────────────────────────

export const DefaultsAndSemanticsTest: Story = {
  render: () => sectionedMenuTemplate('sec-defaults-trigger'),
  play: async ({ canvasElement, step }) => {
    const sections = Array.from(
      canvasElement.querySelectorAll<MenuSection>('swc-menu-section')
    );
    await Promise.all(sections.map((section) => section.updateComplete));

    await step('exposes group role and default size', async () => {
      expect(sections[0].getAttribute('role')).toBe('group');
      expect(sections[0].size).toBe('m');
      expect(sections[1].getAttribute('role')).toBe('group');
      expect(sections[1].getAttribute('aria-label')).toBe('Account actions');
    });

    await step(
      'renders presentation header wrappers for labeled section and hides header when empty',
      async () => {
        const header0 = sections[0].shadowRoot?.querySelector(
          '.swc-MenuSection-header'
        );
        const label0 = sections[0].shadowRoot?.querySelector(
          '.swc-MenuSection-label'
        );
        const desc0 = sections[0].shadowRoot?.querySelector(
          '.swc-MenuSection-description'
        );
        expect(header0?.hasAttribute('hidden')).toBe(false);
        expect(label0?.getAttribute('role')).toBe('presentation');
        expect(label0?.hasAttribute('hidden')).toBe(false);
        expect(desc0?.getAttribute('role')).toBe('presentation');
        expect(desc0?.hasAttribute('hidden')).toBe(false);

        const header1 = sections[1].shadowRoot?.querySelector(
          '.swc-MenuSection-header'
        );
        expect(header1?.hasAttribute('hidden')).toBe(true);
      }
    );

    await step(
      'wires ElementInternals ariaLabelledByElements and ariaDescribedByElements',
      async () => {
        const labelEl = sections[0].querySelector('[slot="label"]');
        const descEl = sections[0].querySelector('[slot="description"]');
        const internals = (
          sections[0] as unknown as { internals: ElementInternals }
        ).internals;

        expect(internals.ariaLabelledByElements).toEqual([labelEl]);
        expect(internals.ariaDescribedByElements).toEqual([descEl]);

        const internals1 = (
          sections[1] as unknown as { internals: ElementInternals }
        ).internals;
        expect(internals1.ariaLabelledByElements).toBeNull();
        expect(internals1.ariaDescribedByElements).toBeNull();
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Keyboard and focus across sections
// ──────────────────────────────────────────────────────────────

export const KeyboardAndFocusAcrossSectionsTest: Story = {
  render: () => sectionedMenuTemplate('sec-keyboard-trigger'),
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#sec-keyboard-trigger'
    ) as HTMLElement;
    const items = Array.from(
      canvasElement.querySelectorAll<MenuItem>('swc-menu-item')
    );

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));

    await step('opening focuses first enabled row', async () => {
      await waitFor(() => expect(document.activeElement).toBe(items[0]));
    });

    await step(
      'ArrowDown and ArrowUp cross section boundaries and wrap without stopping on headers',
      async () => {
        pressFromActiveRow('ArrowDown');
        expect(document.activeElement).toBe(items[1]);

        pressFromActiveRow('ArrowDown');
        expect(document.activeElement).toBe(items[2]);

        pressFromActiveRow('ArrowDown');
        expect(document.activeElement).toBe(items[3]);

        pressFromActiveRow('ArrowDown');
        expect(document.activeElement).toBe(items[0]);

        pressFromActiveRow('ArrowUp');
        expect(document.activeElement).toBe(items[3]);

        pressFromActiveRow('Home');
        expect(document.activeElement).toBe(items[0]);

        pressFromActiveRow('End');
        expect(document.activeElement).toBe(items[3]);
      }
    );

    await step('typeahead searches rows across sections', async () => {
      pressFromActiveRow('v');
      expect(document.activeElement).toBe(items[1]);
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Hidden sections skipped in navigation
// ──────────────────────────────────────────────────────────────

export const HiddenSectionSkippedInNavigationTest: Story = {
  render: () => html`
    <swc-button id="sec-hidden-trigger">Publish</swc-button>
    <swc-menu for="sec-hidden-trigger">
      <swc-menu-section hidden aria-label="Hidden actions">
        <swc-menu-item>
          <span slot="label">Share</span>
        </swc-menu-item>
      </swc-menu-section>
      <swc-menu-section>
        <span slot="label">Export</span>
        <swc-menu-item>
          <span slot="label">Image</span>
        </swc-menu-item>
        <swc-menu-item>
          <span slot="label">Video</span>
        </swc-menu-item>
      </swc-menu-section>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = canvasElement.querySelector(
      '#sec-hidden-trigger'
    ) as HTMLElement;
    const sections = Array.from(
      canvasElement.querySelectorAll<MenuSection>('swc-menu-section')
    );
    const items = Array.from(
      canvasElement.querySelectorAll<MenuItem>('swc-menu-item')
    );

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open).toBe(true));

    await step(
      'skips rows inside hidden section on open and during arrow-key wrap',
      async () => {
        await waitFor(() => expect(document.activeElement).toBe(items[1]));

        pressFromActiveRow('ArrowDown');
        expect(document.activeElement).toBe(items[2]);

        pressFromActiveRow('ArrowDown');
        expect(document.activeElement).toBe(items[1]);
      }
    );

    await step('typeahead ignores rows inside a hidden section', async () => {
      pressFromActiveRow('s');
      expect(document.activeElement).toBe(items[1]);
    });

    await step(
      'unhiding section makes its rows reachable by keyboard',
      async () => {
        sections[0].hidden = false;
        await sections[0].updateComplete;

        pressFromActiveRow('ArrowUp');
        expect(document.activeElement).toBe(items[0]);
      }
    );

    await step(
      'hiding the currently focused section repairs focus to a visible row',
      async () => {
        sections[0].hidden = true;
        await waitFor(() => expect(document.activeElement).toBe(items[1]));
      }
    );

    await step(
      'hiding all remaining sections closes the menu and restores trigger focus',
      async () => {
        sections[1].hidden = true;
        await waitFor(() => expect(menu.open).toBe(false));
        await waitFor(() => expect(document.activeElement).toBe(trigger));
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Size propagation and dynamic slots
// ──────────────────────────────────────────────────────────────

export const SizePropagationAndDynamicSlotTest: Story = {
  render: () => html`
    <swc-button id="sec-size-trigger">Publish</swc-button>
    <swc-menu for="sec-size-trigger" size="l">
      <swc-menu-section>
        <span slot="label">Export</span>
        <swc-menu-item>
          <span slot="label">Image</span>
        </swc-menu-item>
      </swc-menu-section>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const section =
      canvasElement.querySelector<MenuSection>('swc-menu-section')!;
    const item = canvasElement.querySelector<MenuItem>('swc-menu-item')!;
    await Promise.all([
      menu.updateComplete,
      section.updateComplete,
      item.updateComplete,
    ]);

    await step(
      'propagates menu size through section to slotted items',
      async () => {
        expect(section.size).toBe('l');
        expect(item.size).toBe('l');

        menu.size = 's';
        await menu.updateComplete;
        await section.updateComplete;
        await item.updateComplete;

        expect(section.size).toBe('s');
        expect(item.size).toBe('s');
      }
    );

    await step(
      'dynamically inserted item receives section size and joins roving focus',
      async () => {
        const added = document.createElement('swc-menu-item') as MenuItem;
        const label = document.createElement('span');
        label.slot = 'label';
        label.textContent = 'PDF';
        added.append(label);
        section.append(added);

        await waitFor(() => expect(added.size).toBe('s'));

        const trigger = canvasElement.querySelector(
          '#sec-size-trigger'
        ) as HTMLElement;
        await userEvent.click(trigger);
        await waitFor(() => expect(menu.open).toBe(true));
        await waitFor(() => expect(document.activeElement).toBe(item));

        pressFromActiveRow('ArrowDown');
        expect(document.activeElement).toBe(added);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Mixed sections and validation
// ──────────────────────────────────────────────────────────────

export const MixedSectionsAndValidationTest: Story = {
  render: () => html`
    <div id="sec-validation-host"></div>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector('#sec-validation-host')!;

    await step(
      'separate sections emit no warnings when slotting valid items',
      async () => {
        await withWarningSpy(async (warnCalls) => {
          host.innerHTML = `
            <swc-button id="sec-mixed-ok">Publish</swc-button>
            <swc-menu for="sec-mixed-ok">
              <swc-menu-section>
                <span slot="label">Export</span>
                <swc-menu-item><span slot="label">Image</span></swc-menu-item>
              </swc-menu-section>
              <swc-menu-separator></swc-menu-separator>
              <swc-menu-section>
                <span slot="label">Share</span>
                <swc-menu-item><span slot="label">Copy link</span></swc-menu-item>
              </swc-menu-section>
            </swc-menu>
          `;
          const menu = host.querySelector<Menu>('swc-menu')!;
          await menu.updateComplete;
          await Promise.all(
            Array.from(
              host.querySelectorAll<MenuSection>('swc-menu-section')
            ).map((s) => s.updateComplete)
          );
          expect(warnCalls).toHaveLength(0);
        });
      }
    );

    await step(
      'mixing selection kinds inside one section warns via shared warnIfMixedSelection',
      async () => {
        await withWarningSpy(async (warnCalls) => {
          host.innerHTML = `
            <swc-menu-section aria-label="Mixed">
              <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
              <swc-menu-item><span slot="label">Show grid</span></swc-menu-item>
            </swc-menu-section>
          `;
          const section = host.querySelector<MenuSection>('swc-menu-section')!;
          await section.updateComplete;
          const items = section.querySelectorAll<MenuItem>('swc-menu-item');
          items[1].setAttribute('role', 'menuitemcheckbox');
          const added = document.createElement('swc-menu-item');
          const label = document.createElement('span');
          label.slot = 'label';
          label.textContent = 'Copy';
          added.append(label);
          section.append(added);
          await waitFor(() =>
            expect(
              warnCalls.some((call) =>
                String(call[1]).includes('mixed menu item selection types')
              )
            ).toBe(true)
          );
        });
      }
    );

    await step(
      'nesting a section or placing a separator inside a section warns',
      async () => {
        await withWarningSpy(async (warnCalls) => {
          host.innerHTML = `
            <swc-menu-section aria-label="Outer">
              <swc-menu-section aria-label="Inner">
                <swc-menu-item><span slot="label">Nested</span></swc-menu-item>
              </swc-menu-section>
              <swc-menu-separator></swc-menu-separator>
            </swc-menu-section>
          `;
          const outer = host.querySelector<MenuSection>('swc-menu-section')!;
          await outer.updateComplete;
          await waitFor(() => expect(warnCalls.length).toBeGreaterThan(0));
        });
      }
    );

    await step('unnamed section warns in dev mode', async () => {
      await withWarningSpy(async (warnCalls) => {
        host.innerHTML = `
          <swc-menu-section>
            <swc-menu-item><span slot="label">Item</span></swc-menu-item>
          </swc-menu-section>
        `;
        const section = host.querySelector<MenuSection>('swc-menu-section')!;
        await section.updateComplete;
        await waitFor(() =>
          expect(
            warnCalls.some((call) =>
              String(call[1]).includes('requires an accessible name')
            )
          ).toBe(true)
        );
      });
    });

    host.innerHTML = '';
  },
};
