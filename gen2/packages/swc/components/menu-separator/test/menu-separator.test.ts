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

import { getComponent, withWarningSpy } from '@swc-test-helpers/dom';
import { expect, userEvent, waitFor } from 'storybook/test';

import type { Menu } from '@adobe/spectrum-wc/components/menu/Menu.js';
import { MenuSeparator } from '@adobe/spectrum-wc/components/menu-separator/MenuSeparator.js';

import '@adobe/spectrum-wc/components/menu-separator/swc-menu-separator.js';

import preview from '../../../.storybook/preview';
import { meta as storyMeta } from '../stories/menu-separator.stories.js';
import { Anatomy, Overview } from '../stories/menu-separator.stories.js';

// This file defines dev-only test stories that reuse the main story metadata.
const meta = preview.meta({
  ...storyMeta.input,
  title: 'Menu/Menu separator/Tests',
  parameters: {
    ...storyMeta.input.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
});

// ──────────────────────────────────────────────────────────────
// TEST: Defaults
// ──────────────────────────────────────────────────────────────

export const OverviewTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const separator = await getComponent<MenuSeparator>(
      canvasElement,
      'swc-menu-separator'
    );

    await step('exposes role="separator" on the host', async () => {
      expect(separator.getAttribute('role'), 'role is separator').toBe(
        'separator'
      );
    });

    await step('adds no focus or naming attributes', async () => {
      expect(separator.hasAttribute('tabindex'), 'no tabindex').toBe(false);
      expect(separator.hasAttribute('aria-label'), 'no aria-label').toBe(false);
      expect(
        separator.hasAttribute('aria-orientation'),
        'no aria-orientation'
      ).toBe(false);
    });

    await step('renders the internal line element', async () => {
      expect(
        separator.shadowRoot?.querySelector('.swc-MenuSeparator'),
        'internal line element renders'
      ).toBeTruthy();
    });
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Styling
// ──────────────────────────────────────────────────────────────

export const AnatomyTest = meta.story({
  ...Anatomy.input,
  play: async ({ canvasElement, step }) => {
    const separator = await getComponent<MenuSeparator>(
      canvasElement,
      'swc-menu-separator'
    );
    const line = separator.shadowRoot?.querySelector(
      '.swc-MenuSeparator'
    ) as HTMLElement;

    await step('renders the medium divider thickness', async () => {
      expect(getComputedStyle(line).blockSize, 'line is 2px').toBe('2px');
    });

    await step('centers the line in the 12px container', async () => {
      expect(getComputedStyle(line).marginBlockStart, 'start margin').toBe(
        '5px'
      );
      expect(getComputedStyle(line).marginBlockEnd, 'end margin').toBe('5px');
    });
  },
});

// `userEvent.keyboard` stops reaching the menu once rows have a shadow root,
// so dispatch the key from the focused row.
const pressArrowDown = (): void => {
  const target = document.activeElement ?? document.body;
  const init = { key: 'ArrowDown', bubbles: true, composed: true };
  target.dispatchEvent(new KeyboardEvent('keydown', init));
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent('keyup', init)
  );
};

export const FocusTest = meta.story({
  ...Anatomy.input,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const separator = await getComponent<MenuSeparator>(
      canvasElement,
      'swc-menu-separator'
    );
    const items = Array.from(
      canvasElement.querySelectorAll('swc-menu-item')
    ) as HTMLElement[];
    const popover = menu.shadowRoot?.querySelector('.swc-Menu') as HTMLElement;

    await step('fixture rows are upgraded menu items with names', async () => {
      expect(items.length, 'fixture has menu items').toBeGreaterThan(0);
      items.forEach((item) => {
        expect(
          customElements.get('swc-menu-item'),
          'swc-menu-item is registered'
        ).toBeDefined();
        expect(item.getAttribute('role'), 'row has the menuitem role').toBe(
          'menuitem'
        );
        expect(
          item.textContent?.trim(),
          'row has an accessible name'
        ).toBeTruthy();
      });
    });

    await step('keyboard navigation skips the separator', async () => {
      menu.open = true;
      await menu.updateComplete;
      await waitFor(() =>
        expect(popover.matches(':popover-open'), 'menu is open').toBe(true)
      );
      items[0].focus();
      pressArrowDown();
      expect(document.activeElement, 'ArrowDown from Cut lands on Copy').toBe(
        items[1]
      );
      pressArrowDown();
      expect(
        document.activeElement,
        'ArrowDown from Copy lands on Delete'
      ).toBe(items[2]);
    });

    await step('clicking the separator keeps the menu open', async () => {
      await userEvent.click(separator);
      expect(popover.matches(':popover-open'), 'menu stays open').toBe(true);
    });

    await step(
      'the hidden attribute removes the separator from layout',
      async () => {
        separator.hidden = true;
        await separator.updateComplete;
        expect(
          getComputedStyle(separator).display,
          'hidden separator is display: none'
        ).toBe('none');
        expect(separator.getBoundingClientRect().height, 'no height').toBe(0);
        separator.hidden = false;
      }
    );

    await step('slotting the separator logs no warning', async () => {
      await withWarningSpy(async (warnCalls) => {
        const extra = document.createElement('swc-menu-separator');
        menu.append(extra);
        await menu.updateComplete;
        extra.remove();
        expect(warnCalls.length, 'no placement warning').toBe(0);
      });
    });
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Shared inline inset
// ──────────────────────────────────────────────────────────────

export const InlineInsetTest = meta.story({
  ...Anatomy.input,
  play: async ({ canvasElement, step }) => {
    const menu = await getComponent<Menu>(canvasElement, 'swc-menu');
    const separator = await getComponent<MenuSeparator>(
      canvasElement,
      'swc-menu-separator'
    );
    const item = canvasElement.querySelector('swc-menu-item') as HTMLElement;
    const line = separator.shadowRoot?.querySelector(
      '.swc-MenuSeparator'
    ) as HTMLElement;

    const settle = async (): Promise<void> => {
      await menu.updateComplete;
      await separator.updateComplete;
    };
    const rowPadding = (): [string, string] => {
      const style = getComputedStyle(
        item.shadowRoot?.querySelector('.swc-MenuItem') as HTMLElement
      );
      return [style.paddingInlineStart, style.paddingInlineEnd];
    };
    const separatorInset = (): [string, string] => {
      const style = getComputedStyle(line);
      return [style.marginInlineStart, style.marginInlineEnd];
    };

    await step(
      'row padding and separator inset match at every menu size',
      async () => {
        const seen = new Set<string>();
        for (const size of ['s', 'm', 'l', 'xl'] as const) {
          menu.setAttribute('size', size);
          await settle();
          await waitFor(() =>
            expect(item.getAttribute('size'), `item is size ${size}`).toBe(size)
          );
          const [start, end] = rowPadding();
          expect(start, `${size}: symmetric row padding`).toBe(end);
          expect(separatorInset(), `${size}: inset matches row`).toEqual([
            start,
            end,
          ]);
          seen.add(start);
        }
        expect(seen.size, 'inset differs across sizes').toBeGreaterThan(1);
      }
    );

    await step('overriding the property on the menu moves both', async () => {
      menu.setAttribute('size', 'm');
      menu.style.setProperty('--swc-menu-item-padding-inline', '30px');
      await settle();
      expect(rowPadding(), 'row follows the override').toEqual([
        '30px',
        '30px',
      ]);
      expect(separatorInset(), 'separator follows the override').toEqual([
        '30px',
        '30px',
      ]);

      menu.style.removeProperty('--swc-menu-item-padding-inline');
      await settle();
      expect(separatorInset(), 'inset returns to the size default').toEqual(
        rowPadding()
      );
      expect(rowPadding()[0], 'default is restored').not.toBe('30px');
    });
  },
});
