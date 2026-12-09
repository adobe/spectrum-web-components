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

/**
 * Close-path contract for popover, menu, and tooltip (#6912). Every way an
 * overlay closes must leave the same final state:
 *
 * - `open` is false.
 * - The events ran once each, in order: `swc-open`, `swc-after-open`,
 *   `swc-close`, `swc-after-close`.
 * - No placement output is left behind: no inline `top`, `left`,
 *   `translate`, or `--swc-placement-*` on the host or in its shadow root,
 *   and no `actual-placement` attribute.
 * - When the close path moves focus, it goes back to the trigger.
 *
 * To cover another overlay or close path, add a row to `CASES`.
 */

import type { Page } from '@playwright/test';
import { expect, test } from '@swc-test-helpers/playwright';
import { focusedId, gotoStory } from '@swc-test-helpers/playwright';

type Overlay = 'popover' | 'menu' | 'tooltip';

type CloseCase = {
  overlay: Overlay;
  path: string;
  close: (page: Page) => Promise<void>;
  /** The `id` that has focus after closing, when the path decides it. */
  focus?: string;
};

const TRIGGER: Record<Overlay, string> = {
  popover: 'popover-trigger',
  menu: 'menu-trigger',
  tooltip: 'tooltip-trigger',
};

const EXPECTED_EVENTS = [
  'swc-open',
  'swc-after-open',
  'swc-close',
  'swc-after-close',
];

const setOpen = (page: Page, id: string, open: boolean) =>
  page.evaluate(
    ({ id, open }) => {
      (document.getElementById(id) as HTMLElement & { open: boolean }).open =
        open;
    },
    { id, open }
  );

const open = async (page: Page, overlay: Overlay): Promise<void> => {
  if (overlay === 'tooltip') {
    // Keyboard focus opens a tooltip without the hover delay. Tab from the
    // previous trigger, so the tooltip opens once.
    await page.locator(`#${TRIGGER.menu}`).focus();
    await page.keyboard.press('Tab');
    await expect.poll(() => focusedId(page)).toBe(TRIGGER.tooltip);
  } else {
    await page.locator(`#${TRIGGER[overlay]}`).focus();
    await page.keyboard.press('Enter');
  }
};

const CASES: CloseCase[] = [
  {
    overlay: 'popover',
    path: 'Escape',
    close: (page) => page.keyboard.press('Escape'),
    focus: 'popover-trigger',
  },
  {
    overlay: 'popover',
    path: 'outside click',
    close: (page) => page.mouse.click(5, 5),
  },
  {
    overlay: 'popover',
    path: 'open = false',
    close: (page) => setOpen(page, 'popover', false),
  },
  {
    overlay: 'menu',
    path: 'Escape',
    close: (page) => page.keyboard.press('Escape'),
    focus: 'menu-trigger',
  },
  {
    overlay: 'menu',
    path: 'outside click',
    close: (page) => page.mouse.click(5, 5),
  },
  {
    overlay: 'menu',
    path: 'choosing a row',
    close: (page) => page.keyboard.press('Enter'),
    focus: 'menu-trigger',
  },
  {
    overlay: 'menu',
    path: 'open = false',
    close: (page) => setOpen(page, 'menu', false),
  },
  {
    overlay: 'tooltip',
    path: 'Escape',
    close: (page) => page.keyboard.press('Escape'),
    focus: 'tooltip-trigger',
  },
  {
    overlay: 'tooltip',
    path: 'focus leaving the trigger',
    close: (page) => page.keyboard.press('Tab'),
  },
  {
    overlay: 'tooltip',
    path: 'open = false',
    close: (page) => setOpen(page, 'tooltip', false),
  },
];

/** The overlay events `id` dispatched, as `id:event`, in order. */
const overlayEvents = (page: Page, id: string): Promise<string[]> =>
  page.evaluate(
    (id) =>
      (window as unknown as { overlayEvents: string[] }).overlayEvents.filter(
        (entry) => entry.startsWith(`${id}:`)
      ),
    id
  );

/** Inline placement output left on the host or in its shadow root. */
const placementLeftovers = (page: Page, id: string): Promise<string[]> =>
  page.evaluate((id) => {
    const host = document.getElementById(id)!;
    const leftovers: string[] = [];
    if (host.hasAttribute('actual-placement')) {
      leftovers.push('actual-placement attribute');
    }
    const elements = [
      host,
      ...(host.shadowRoot?.querySelectorAll<HTMLElement>('*') ?? []),
    ];
    for (const element of elements) {
      const style = element.style;
      for (let index = 0; index < style.length; index++) {
        const property = style[index];
        if (
          ['top', 'left', 'translate'].includes(property) ||
          property.startsWith('--swc-placement-')
        ) {
          leftovers.push(
            `${element === host ? id : element.localName}.style.${property}`
          );
        }
      }
    }
    return leftovers;
  }, id);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoStory(
    page,
    'integration-compositions--overlay-close-paths',
    'swc-button'
  );
  await page.evaluate((names) => {
    const log: string[] = [];
    (window as unknown as { overlayEvents: string[] }).overlayEvents = log;
    for (const name of names) {
      document.addEventListener(
        name,
        (event) => log.push(`${(event.target as HTMLElement).id}:${name}`),
        true
      );
    }
  }, EXPECTED_EVENTS);
});

for (const closeCase of CASES) {
  const { overlay, path } = closeCase;
  test(`${overlay} closed by ${path}`, async ({ page }) => {
    await open(page, overlay);
    await expect
      .poll(() =>
        page.evaluate(
          (id) =>
            (document.getElementById(id) as HTMLElement & { open: boolean })
              .open,
          overlay
        )
      )
      .toBe(true);
    await expect
      .poll(() => placementLeftovers(page, overlay), {
        message: 'placement output while open',
      })
      .not.toEqual([]);
    await expect
      .poll(() => overlayEvents(page, overlay), {
        message: 'the open transition finished',
      })
      .toEqual([`${overlay}:swc-open`, `${overlay}:swc-after-open`]);

    if (overlay === 'menu' && path === 'choosing a row') {
      await expect.poll(() => focusedId(page)).toBe('cut');
    }
    await closeCase.close(page);

    await expect
      .poll(() =>
        page.evaluate(
          (id) =>
            (document.getElementById(id) as HTMLElement & { open: boolean })
              .open,
          overlay
        )
      )
      .toBe(false);
    await expect
      .poll(() => overlayEvents(page, overlay), {
        message: 'events in order, once each',
      })
      .toEqual(EXPECTED_EVENTS.map((name) => `${overlay}:${name}`));
    await expect
      .poll(() => placementLeftovers(page, overlay), {
        message: 'placement output after closing',
      })
      .toEqual([]);
    if (closeCase.focus) {
      await expect
        .poll(() => focusedId(page), { message: 'focus after closing' })
        .toBe(closeCase.focus);
    }
  });
}
