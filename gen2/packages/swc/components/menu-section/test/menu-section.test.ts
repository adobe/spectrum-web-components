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
    const sections = await getComponents<MenuSection>(
      canvasElement,
      'swc-menu-section'
    );

    await step('exposes group role and default size', async () => {
      expect(
        sections[0].getAttribute('role'),
        'labeled section should have role="group"'
      ).toBe('group');
      expect(sections[0].size, 'default section size should be m').toBe('m');
      expect(
        sections[1].getAttribute('role'),
        'headerless section should have role="group"'
      ).toBe('group');
      expect(
        sections[1].getAttribute('aria-label'),
        'headerless section should preserve its aria-label'
      ).toBe('Account actions');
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
        expect(
          header0?.hasAttribute('hidden'),
          'header container should be visible when label/description is slotted'
        ).toBe(false);
        expect(
          label0?.getAttribute('role'),
          'label wrapper should have role="presentation"'
        ).toBe('presentation');
        expect(
          label0?.hasAttribute('hidden'),
          'label wrapper should be visible when label is slotted'
        ).toBe(false);
        expect(
          desc0?.getAttribute('role'),
          'description wrapper should have role="presentation"'
        ).toBe('presentation');
        expect(
          desc0?.hasAttribute('hidden'),
          'description wrapper should be visible when description is slotted'
        ).toBe(false);

        const header1 = sections[1].shadowRoot?.querySelector(
          '.swc-MenuSection-header'
        );
        expect(
          header1?.hasAttribute('hidden'),
          'header container should be hidden when no label or description is slotted'
        ).toBe(true);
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

        expect(
          internals.ariaLabelledByElements,
          'labeled section should wire internals.ariaLabelledByElements to label slot'
        ).toEqual([labelEl]);
        expect(
          internals.ariaDescribedByElements,
          'labeled section should wire internals.ariaDescribedByElements to description slot'
        ).toEqual([descEl]);

        const internals1 = (
          sections[1] as unknown as { internals: ElementInternals }
        ).internals;
        expect(
          internals1.ariaLabelledByElements,
          'headerless section should leave internals.ariaLabelledByElements null'
        ).toBeNull();
        expect(
          internals1.ariaDescribedByElements,
          'headerless section should leave internals.ariaDescribedByElements null'
        ).toBeNull();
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
    const trigger = await getComponent<HTMLElement>(
      canvasElement,
      '#sec-keyboard-trigger'
    );
    const items = await getComponents<MenuItem>(canvasElement, 'swc-menu-item');

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(menu.open, 'clicking trigger should open menu').toBe(true)
    );

    await step('opening focuses first enabled row', async () => {
      await waitFor(() =>
        expect(
          document.activeElement,
          'first enabled row should receive focus on open'
        ).toBe(items[0])
      );
    });

    await step(
      'ArrowDown and ArrowUp cross section boundaries and wrap without stopping on headers',
      async () => {
        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should move to second item in first section'
        ).toBe(items[1]);

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should cross separator into first item of second section'
        ).toBe(items[2]);

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should move to last item in second section'
        ).toBe(items[3]);

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown on last item should wrap to first item'
        ).toBe(items[0]);

        pressFromActiveRow('ArrowUp');
        expect(
          document.activeElement,
          'ArrowUp on first item should wrap to last item'
        ).toBe(items[3]);

        pressFromActiveRow('Home');
        expect(
          document.activeElement,
          'Home should move focus to first item'
        ).toBe(items[0]);

        pressFromActiveRow('End');
        expect(
          document.activeElement,
          'End should move focus to last item'
        ).toBe(items[3]);
      }
    );

    await step('typeahead searches rows across sections', async () => {
      pressFromActiveRow('v');
      expect(
        document.activeElement,
        'typing "v" should focus Video row across sections'
      ).toBe(items[1]);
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
    const trigger = await getComponent<HTMLElement>(
      canvasElement,
      '#sec-hidden-trigger'
    );
    const sections = await getComponents<MenuSection>(
      canvasElement,
      'swc-menu-section'
    );
    const items = await getComponents<MenuItem>(canvasElement, 'swc-menu-item');

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(menu.open, 'clicking trigger should open menu').toBe(true)
    );

    await step(
      'skips rows inside hidden section on open and during arrow-key wrap',
      async () => {
        await waitFor(() =>
          expect(
            document.activeElement,
            'opening should skip hidden section and focus first visible row'
          ).toBe(items[1])
        );

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should move to second visible row'
        ).toBe(items[2]);

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should wrap past hidden section back to first visible row'
        ).toBe(items[1]);
      }
    );

    await step('typeahead ignores rows inside a hidden section', async () => {
      pressFromActiveRow('s');
      expect(
        document.activeElement,
        'typing "s" should not focus hidden Share row'
      ).toBe(items[1]);
    });

    await step(
      'unhiding section makes its rows reachable by keyboard',
      async () => {
        sections[0].hidden = false;
        await sections[0].updateComplete;

        pressFromActiveRow('ArrowUp');
        expect(
          document.activeElement,
          'ArrowUp should reach newly unhidden section row'
        ).toBe(items[0]);
      }
    );

    await step(
      'hiding the currently focused section repairs focus to a visible row',
      async () => {
        sections[0].hidden = true;
        await waitFor(() =>
          expect(
            document.activeElement,
            'hiding focused section should move focus to next visible row'
          ).toBe(items[1])
        );
      }
    );

    await step(
      'hiding all remaining sections closes the menu and restores trigger focus',
      async () => {
        sections[1].hidden = true;
        await waitFor(() =>
          expect(
            menu.open,
            'menu should close when all sections become hidden'
          ).toBe(false)
        );
        await waitFor(() =>
          expect(
            document.activeElement,
            'trigger should regain focus when menu closes after hiding all sections'
          ).toBe(trigger)
        );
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
    const section = await getComponent<MenuSection>(
      canvasElement,
      'swc-menu-section'
    );
    const item = await getComponent<MenuItem>(canvasElement, 'swc-menu-item');

    await step(
      'propagates menu size through section to slotted items',
      async () => {
        expect(section.size, 'section should inherit initial size l').toBe('l');
        expect(
          item.size,
          'slotted item should inherit initial size l from section'
        ).toBe('l');

        menu.size = 's';
        await menu.updateComplete;
        await section.updateComplete;
        await item.updateComplete;

        expect(section.size, 'section should update to size s').toBe('s');
        expect(item.size, 'slotted item should update to size s').toBe('s');
      }
    );

    const trigger = await getComponent<HTMLElement>(
      canvasElement,
      '#sec-size-trigger'
    );
    let added!: MenuItem;

    await step(
      'dynamically inserted item receives section size and joins roving focus',
      async () => {
        added = document.createElement('swc-menu-item') as MenuItem;
        const label = document.createElement('span');
        label.slot = 'label';
        label.textContent = 'PDF';
        added.append(label);
        section.append(added);

        await waitFor(() =>
          expect(
            added.size,
            'dynamically inserted item should receive section size s'
          ).toBe('s')
        );

        await userEvent.click(trigger);
        await waitFor(() =>
          expect(menu.open, 'clicking trigger should open menu').toBe(true)
        );
        await waitFor(() =>
          expect(
            document.activeElement,
            'first item should be focused on open'
          ).toBe(item)
        );

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should move focus to dynamically inserted item'
        ).toBe(added);
      }
    );

    let third!: MenuItem;

    await step(
      'removing the currently focused row restores focus to a remaining row and keeps ArrowDown working',
      async () => {
        third = document.createElement('swc-menu-item') as MenuItem;
        const label = document.createElement('span');
        label.slot = 'label';
        label.textContent = 'SVG';
        third.append(label);
        section.append(third);
        await third.updateComplete;

        added.remove();
        await waitFor(() =>
          expect(
            document.activeElement,
            'removing the focused row should move DOM focus to a remaining row'
          ).toBe(item)
        );

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should continue navigating remaining rows after focus repair'
        ).toBe(third);
      }
    );

    await step(
      'removing the last remaining focused row closes the menu and restores trigger focus',
      async () => {
        item.remove();
        third.remove();

        await waitFor(() =>
          expect(
            menu.open,
            'menu should close when the last remaining row is removed'
          ).toBe(false)
        );
        await waitFor(() =>
          expect(
            document.activeElement,
            'trigger should regain focus when menu closes after removing the last row'
          ).toBe(trigger)
        );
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
    const host = canvasElement.querySelector<HTMLElement>(
      '#sec-validation-host'
    )!;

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
          await getComponent<Menu>(host, 'swc-menu');
          await getComponents<MenuSection>(host, 'swc-menu-section');
          expect(
            warnCalls,
            'valid separate sections should emit no dev warnings'
          ).toHaveLength(0);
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
          const section = await getComponent<MenuSection>(
            host,
            'swc-menu-section'
          );
          const items = await getComponents<MenuItem>(section, 'swc-menu-item');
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
              ),
              'mixing selection kinds in one section should emit mixed-selection warning'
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
          await getComponent<MenuSection>(host, 'swc-menu-section');
          await waitFor(() => {
            expect(
              warnCalls.some((call) =>
                String(call[1]).includes('received a <swc-menu-section>')
              ),
              'nesting a section inside a section should emit a slot warning'
            ).toBe(true);
            expect(
              warnCalls.some((call) =>
                String(call[1]).includes('received a <swc-menu-separator>')
              ),
              'placing a separator inside a section should emit a slot warning'
            ).toBe(true);
          });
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
        await getComponent<MenuSection>(host, 'swc-menu-section');
        await waitFor(() =>
          expect(
            warnCalls.some((call) =>
              String(call[1]).includes('requires an accessible name')
            ),
            'unnamed section should emit accessible-name dev warning'
          ).toBe(true)
        );
      });
    });

    host.innerHTML = '';
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Focus repair edge cases
// ──────────────────────────────────────────────────────────────

const createLateFocusRow = (labelText: string): MenuItem => {
  const row = document.createElement('swc-menu-item') as MenuItem;
  const label = document.createElement('span');
  label.slot = 'label';
  label.textContent = labelText;
  row.append(label);

  let ready = false;
  let resolveReady!: () => void;
  const readyPromise = new Promise<void>((resolve) => {
    resolveReady = () => {
      ready = true;
      resolve();
    };
  });
  Object.defineProperty(row, 'focusElement', {
    configurable: true,
    get: () => (ready ? row : null),
  });
  Object.defineProperty(row, 'updateComplete', {
    configurable: true,
    get: () => readyPromise,
  });
  queueMicrotask(resolveReady);
  return row;
};

export const FocusRepairEdgeCasesTest: Story = {
  render: () => html`
    <swc-button id="sec-repair-trigger">Actions</swc-button>
    <button id="sec-repair-outside" type="button">Outside</button>
    <swc-menu for="sec-repair-trigger">
      <swc-menu-section aria-label="Section A">
        <swc-menu-item hidden>
          <span slot="label">Hidden A1</span>
        </swc-menu-item>
        <swc-menu-item>
          <span slot="label">Visible A1</span>
        </swc-menu-item>
        <swc-menu-item>
          <span slot="label">Visible A2</span>
        </swc-menu-item>
        <swc-menu-item hidden>
          <span slot="label">Hidden A2</span>
        </swc-menu-item>
      </swc-menu-section>
      <swc-menu-section aria-label="Section B">
        <swc-menu-item>
          <span slot="label">Row B1</span>
        </swc-menu-item>
        <swc-menu-item>
          <span slot="label">Row B2</span>
        </swc-menu-item>
      </swc-menu-section>
    </swc-menu>
  `,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const trigger = await getComponent<HTMLElement>(
      canvasElement,
      '#sec-repair-trigger'
    );
    const outsideBtn = canvasElement.querySelector<HTMLButtonElement>(
      '#sec-repair-outside'
    )!;
    const sections = await getComponents<MenuSection>(
      canvasElement,
      'swc-menu-section'
    );
    const items = await getComponents<MenuItem>(canvasElement, 'swc-menu-item');
    const [, visibleA1, visibleA2, , rowB1, rowB2] = items;

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(menu.open, 'clicking trigger should open menu').toBe(true)
    );
    await waitFor(() =>
      expect(
        document.activeElement,
        'opening should skip hidden first row and focus Visible A1'
      ).toBe(visibleA1)
    );

    await step(
      'hiding a focused row inside a section moves focus to the nearest enabled row',
      async () => {
        pressFromActiveRow('ArrowDown');
        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown twice should focus Row B1 in Section B'
        ).toBe(rowB1);

        rowB1.hidden = true;
        await waitFor(() =>
          expect(
            document.activeElement,
            'hiding Row B1 should move focus to the next row Row B2 in the section'
          ).toBe(rowB2)
        );
      }
    );

    await step(
      'hiding focused section skips individually hidden row and focuses nearest visible row',
      async () => {
        sections[1].hidden = true;
        await waitFor(() =>
          expect(
            document.activeElement,
            'hiding Section B should skip Hidden A2 and focus nearest visible row Visible A2'
          ).toBe(visibleA2)
        );

        pressFromActiveRow('ArrowUp');
        expect(
          document.activeElement,
          'ArrowUp should continue working after section-hide focus repair'
        ).toBe(visibleA1);

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should return to Visible A2'
        ).toBe(visibleA2);
      }
    );

    await step(
      'moving the currently focused row with menu.append restores DOM focus',
      async () => {
        menu.append(visibleA2);
        await waitFor(() =>
          expect(
            document.activeElement,
            're-appending the focused row should restore focus instead of dropping to body'
          ).toBe(visibleA2)
        );

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should still navigate after moving the focused row'
        ).toBe(visibleA1);
      }
    );

    await step(
      'removing a row or hiding its section does not pull focus back from outside the menu',
      async () => {
        outsideBtn.focus();
        expect(
          document.activeElement,
          'external button should receive focus'
        ).toBe(outsideBtn);

        visibleA1.remove();
        sections[0].hidden = true;
        await menu.updateComplete;
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(
          document.activeElement,
          'focus should remain on the external button'
        ).toBe(outsideBtn);
      }
    );

    await step(
      'replacing children with rows whose focusElement renders asynchronously keeps menu open and focuses first row',
      async () => {
        visibleA2.focus();
        expect(
          document.activeElement,
          'menu row should regain focus before replaceChildren'
        ).toBe(visibleA2);

        const late1 = createLateFocusRow('Late 1');
        const late2 = createLateFocusRow('Late 2');
        menu.replaceChildren(late1, late2);

        await waitFor(() =>
          expect(
            document.activeElement,
            'focus should move to the first newly rendered row'
          ).toBe(late1)
        );
        expect(
          menu.open,
          'menu should remain open while newly slotted rows finish rendering'
        ).toBe(true);

        pressFromActiveRow('ArrowDown');
        expect(
          document.activeElement,
          'ArrowDown should move focus to the second newly rendered row'
        ).toBe(late2);
      }
    );
  },
};
