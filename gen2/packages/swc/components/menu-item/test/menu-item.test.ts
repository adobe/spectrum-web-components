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

import { html, render } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { getComponent, withWarningSpy } from '@swc-test-helpers/dom';
import { expect, userEvent, waitFor } from 'storybook/test';

import { Menu } from '@adobe/spectrum-wc/components/menu.js';
import { MenuItem } from '@adobe/spectrum-wc/components/menu-item.js';
import { MENU_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu/Menu.types.js';
import { blockClickWhenDisabled } from '@adobe/spectrum-wc-core/components/menu-item/MenuItem.base.js';
import { MENU_ITEM_VALID_SIZES } from '@adobe/spectrum-wc-core/components/menu-item/MenuItem.types.js';
import { MenuItemSelectableBase } from '@adobe/spectrum-wc-core/components/menu-item/MenuItemSelectable.base.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';

import { renderMenuItemContent } from '../menu-item-template.js';
import meta from '../stories/menu-item.stories.js';

// This file defines dev-only test stories that reuse the main story metadata.
export default {
  ...meta,
  title: 'Menu/Menu item/Tests',
  parameters: {
    ...meta.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

// ─── Test helpers ─────────────────────────────────────────────────────────────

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

// Rows take their text from a named `label` slot, so a bare text node renders
// nowhere; every programmatically built row needs a real slotted element.
const labelSpan = (text: string): HTMLSpanElement => {
  const span = document.createElement('span');
  span.slot = 'label';
  span.textContent = text;
  return span;
};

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

export const ItemTypeaheadRevealedRowTest: Story = {
  render: () =>
    rowsInMenu(
      html`
        <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
        <swc-menu-item hidden><span slot="label">Paste</span></swc-menu-item>
      `,
      'typeahead-revealed-trigger'
    ),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#typeahead-revealed-trigger'
    ) as HTMLElement;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');

    await userEvent.click(trigger);
    await waitFor(() => expect(menu.open, 'menu opens').toBe(true));
    const rows = getRows(canvasElement);
    await waitFor(() =>
      expect(document.activeElement, 'focus starts on Cut').toBe(rows[0])
    );

    await step('the first letter reaches a row revealed while open', () => {
      rows[1].hidden = false;
      rows[0].dispatchEvent(keyEvent('keydown', 'p'));

      expect(document.activeElement, 'focus lands on Paste').toBe(rows[1]);
    });
  },
};

export const ItemTypeaheadScrollsMatchIntoViewTest: Story = {
  render: () =>
    rowsInMenu(
      html`
        ${Array.from(
          { length: 60 },
          (_, index) => html`
            <swc-menu-item>
              <span slot="label">Row ${index}</span>
            </swc-menu-item>
          `
        )}
        <swc-menu-item><span slot="label">Zoom</span></swc-menu-item>
      `,
      'typeahead-scroll-trigger'
    ),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#typeahead-scroll-trigger'
    ) as HTMLElement;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const surface = menu.shadowRoot!.querySelector<HTMLElement>('[popover]')!;

    await userEvent.click(trigger);
    const rows = getRows(canvasElement);
    await waitFor(() =>
      expect(document.activeElement, 'focus starts on the first row').toBe(
        rows[0]
      )
    );
    await waitFor(() =>
      expect(
        surface.scrollHeight,
        'the menu is long enough to scroll'
      ).toBeGreaterThan(surface.clientHeight)
    );

    await step('typing scrolls the matched row into view', () => {
      const match = rows[rows.length - 1];
      rows[0].dispatchEvent(keyEvent('keydown', 'z'));

      expect(document.activeElement, 'focus lands on Zoom').toBe(match);
      expect(
        match.getBoundingClientRect().bottom,
        'the matched row is inside the visible part of the menu'
      ).toBeLessThanOrEqual(surface.getBoundingClientRect().bottom + 1);
    });
  },
};

export const FocusedRowHiddenTest: Story = {
  render: () =>
    rowsInMenu(
      html`
        <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
        <swc-menu-item><span slot="label">Copy</span></swc-menu-item>
        <swc-menu-item disabled><span slot="label">Paste</span></swc-menu-item>
        <swc-menu-item><span slot="label">Delete</span></swc-menu-item>
      `,
      'focused-row-hidden-trigger'
    ),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#focused-row-hidden-trigger'
    ) as HTMLElement;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const rows = getRows(canvasElement);
    const [cut, copy, , del] = rows;

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(document.activeElement, 'focus starts on Cut').toBe(cut)
    );
    cut.dispatchEvent(keyEvent('keydown', 'ArrowDown'));
    expect(document.activeElement, 'ArrowDown reaches Copy').toBe(copy);

    await step('hiding another row leaves focus alone', async () => {
      cut.hidden = true;
      await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(document.activeElement, 'focus stays on Copy').toBe(copy);
      cut.hidden = false;
    });

    await step('focus moves to the next enabled row', async () => {
      copy.hidden = true;
      await waitFor(() =>
        expect(document.activeElement, 'focus moves to Delete').toBe(del)
      );
      expect(menu.open, 'the menu stays open').toBe(true);
    });

    await step('focus moves back when no later row is left', async () => {
      del.hidden = true;
      await waitFor(() =>
        expect(document.activeElement, 'focus moves to Cut').toBe(cut)
      );
    });

    await step('focus moved by the app is not taken back', async () => {
      const outside = document.createElement('button');
      outside.textContent = 'Outside';
      canvasElement.append(outside);
      del.hidden = false;
      cut.hidden = true;
      outside.focus();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(document.activeElement, 'focus stays on the outside button').toBe(
        outside
      );
      outside.remove();
      del.focus();
      expect(document.activeElement, 'focus is back on Delete').toBe(del);
    });

    await step(
      'the menu closes and focus returns to the trigger when every row is hidden',
      async () => {
        rows.forEach((row) => {
          row.hidden = true;
        });
        await waitFor(() => expect(menu.open, 'the menu closes').toBe(false));
        await waitFor(() =>
          expect(document.activeElement, 'focus returns to the trigger').toBe(
            trigger
          )
        );
      }
    );
  },
};

export const FocusedRowRemovedTest: Story = {
  render: () =>
    rowsInMenu(
      html`
        <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
        <swc-menu-item><span slot="label">Copy</span></swc-menu-item>
        <swc-menu-item disabled><span slot="label">Paste</span></swc-menu-item>
        <swc-menu-item><span slot="label">Delete</span></swc-menu-item>
        <swc-menu-item><span slot="label">Rename</span></swc-menu-item>
      `,
      'focused-row-removed-trigger'
    ),
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#focused-row-removed-trigger'
    ) as HTMLElement;
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const [cut, copy, paste, del, rename] = getRows(canvasElement);

    await userEvent.click(trigger);
    await waitFor(() =>
      expect(document.activeElement, 'focus starts on Cut').toBe(cut)
    );
    cut.dispatchEvent(keyEvent('keydown', 'ArrowDown'));
    expect(document.activeElement, 'ArrowDown reaches Copy').toBe(copy);

    await step('a moved row keeps focus', async () => {
      menu.prepend(copy);
      await waitFor(() =>
        expect(document.activeElement, 'focus stays on Copy').toBe(copy)
      );
      cut.after(copy);
      await waitFor(() =>
        expect(document.activeElement, 'focus stays on Copy').toBe(copy)
      );
    });

    await step(
      'focus moves to the next enabled row, even when earlier rows go too',
      async () => {
        const added = document.createElement('swc-menu-item') as MenuItem;
        added.append(labelSpan('New'));
        menu.prepend(added);
        cut.remove();
        copy.remove();
        await waitFor(() =>
          expect(document.activeElement, 'focus moves to Delete').toBe(del)
        );
        expect(menu.open, 'the menu stays open').toBe(true);
        del.dispatchEvent(keyEvent('keydown', 'ArrowDown'));
        expect(document.activeElement, 'arrow keys still work').toBe(rename);
      }
    );

    await step('focus moves back when no later row is left', async () => {
      rename.remove();
      await waitFor(() =>
        expect(document.activeElement, 'focus moves to Delete').toBe(del)
      );
    });

    await step(
      'focus moves to a new row when every row is replaced',
      async () => {
        const replacement = document.createElement('swc-menu-item') as MenuItem;
        replacement.append(labelSpan('Replacement'));
        menu.replaceChildren(replacement);
        await waitFor(() =>
          expect(document.activeElement, 'focus moves to Replacement').toBe(
            replacement
          )
        );
        expect(paste.isConnected, 'the old rows are gone').toBe(false);
      }
    );

    await step(
      'the menu closes and focus returns to the trigger when no row is left',
      async () => {
        menu.replaceChildren();
        await waitFor(() => expect(menu.open, 'the menu closes').toBe(false));
        await waitFor(() =>
          expect(document.activeElement, 'focus returns to the trigger').toBe(
            trigger
          )
        );
      }
    );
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

// ──────────────────────────────────────────────────────────────
// TEST: Shared selectable base and template helpers
// ──────────────────────────────────────────────────────────────

const TEST_SELECTABLE_TAG = 'test-swc-menu-item-selectable';

class TestSelectableMenuItem extends MenuItemSelectableBase {
  public allowToggle = true;

  protected override get itemRole(): string {
    return 'menuitemcheckbox';
  }

  protected override toggle(): boolean {
    if (!this.allowToggle) {
      return false;
    }
    this.checked = !this.checked;
    return true;
  }

  protected override render() {
    return renderMenuItemContent({
      hasThumbnail: false,
      hasDescription: false,
      onTextSlotChange: this.handleTextSlotChange,
    });
  }
}

if (!customElements.get(TEST_SELECTABLE_TAG)) {
  customElements.define(TEST_SELECTABLE_TAG, TestSelectableMenuItem);
}

export const SharedSelectableBaseAndTemplateTest: Story = {
  parameters: {
    // reason: exercises MenuItemSelectableBase and renderMenuItemContent in isolation without a menu parent.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <div></div>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector('div') as HTMLElement;

    await step(
      'MenuItemSelectableBase syncs aria-checked and dispatches non-cancelable change',
      async () => {
        const item = document.createElement(
          TEST_SELECTABLE_TAG
        ) as TestSelectableMenuItem;
        item.append(labelSpan('Word wrap'));
        host.append(item);
        await item.updateComplete;

        expect(item.getAttribute('role')).toBe('menuitemcheckbox');
        expect(item.getAttribute('aria-checked')).toBe('false');

        const events: Event[] = [];
        item.addEventListener('change', (event) => events.push(event));

        item.click();
        expect(item.checked, 'click toggles checked').toBe(true);
        expect(item.getAttribute('aria-checked')).toBe('true');
        expect(events.length).toBe(1);
        expect(events[0].bubbles).toBe(true);
        expect(events[0].composed).toBe(true);
        expect(events[0].cancelable).toBe(false);

        item.allowToggle = false;
        item.click();
        expect(
          events.length,
          'no change event when toggle() returns false'
        ).toBe(1);

        item.allowToggle = true;
        item.disabled = true;
        await item.updateComplete;
        item.click();
        expect(item.checked, 'disabled click does not toggle').toBe(true);
        expect(events.length).toBe(1);

        item.remove();
      }
    );

    await step(
      'renderMenuItemContent renders layout classes and slot order',
      () => {
        const container = document.createElement('div');
        render(
          renderMenuItemContent({
            hasThumbnail: true,
            hasDescription: true,
            onTextSlotChange: () => {},
          }),
          container
        );
        const content = container.querySelector('.swc-MenuItem-content');
        expect(
          content?.classList.contains('swc-MenuItem-content--hasThumbnail')
        ).toBe(true);
        expect(
          content?.classList.contains('swc-MenuItem-content--hasDescription')
        ).toBe(true);
        const slotNames = Array.from(container.querySelectorAll('slot')).map(
          (slot) => slot.name
        );
        expect(slotNames).toEqual([
          'visual',
          'label',
          'description',
          'secondary',
        ]);
      }
    );

    await step('blockClickWhenDisabled blocks only when disabled', () => {
      const enabledEvent = new MouseEvent('click', { cancelable: true });
      expect(blockClickWhenDisabled(enabledEvent, false)).toBe(false);
      expect(enabledEvent.defaultPrevented).toBe(false);

      const disabledEvent = new MouseEvent('click', { cancelable: true });
      expect(blockClickWhenDisabled(disabledEvent, true)).toBe(true);
      expect(disabledEvent.defaultPrevented).toBe(true);
    });
  },
};
