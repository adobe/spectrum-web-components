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
 * Random sequences of overlay interactions, with trusted input. Each run opens
 * and closes a popover, two modal popovers, and two tooltips in a random order
 * and checks the same few rules after every step. A failure prints the
 * shortest sequence that breaks a rule, and its seed. Replay it with
 * `FC_SEED=<seed> yarn test:a11y:gen2 overlay-random`. In CI the seed comes
 * from the commit, so a retry can't pass by drawing other sequences.
 */

import type { Page } from '@playwright/test';
import { expect, mountFixture, test } from '@swc-test-helpers/playwright';
import fc from 'fast-check';

type Surface = 'popover' | 'modal-1' | 'modal-2' | 'tooltip-1' | 'tooltip-2';

type Step = {
  action: 'open' | 'close' | 'click' | 'enter' | 'escape' | 'press-outside';
  id: Surface;
};

const POPOVERS: Surface[] = ['popover', 'modal-1', 'modal-2'];
const SURFACES: Surface[] = [...POPOVERS, 'tooltip-1', 'tooltip-2'];

const SEED = process.env.FC_SEED
  ? Number(process.env.FC_SEED)
  : parseInt(process.env.CIRCLE_SHA1?.slice(0, 7) ?? '', 16) || Date.now();

const isModal = (id: Surface) => id.startsWith('modal');
const isTooltip = (id: Surface) => id.startsWith('tooltip');

// The tooltip triggers and the outside button are at the bottom, so the
// pointer never hovers a tooltip trigger.
const FIXTURE = `
  <div style="display: flex; gap: 16px">
    <button id="popover-trigger">Popover</button>
    <button id="modal-1-trigger">Modal 1</button>
    <button id="modal-2-trigger">Modal 2</button>
  </div>
  <swc-popover id="popover" for="popover-trigger" accessible-label="Popover">
    <button>Inside</button>
  </swc-popover>
  <swc-popover id="modal-1" modal for="modal-1-trigger" accessible-label="Modal 1">
    <button>Inside</button>
  </swc-popover>
  <swc-popover id="modal-2" modal for="modal-2-trigger" accessible-label="Modal 2">
    <button>Inside</button>
  </swc-popover>
  <button id="outside" style="position: fixed; inset-block-end: 8px; inset-inline-start: 8px">Outside</button>
  <div style="position: fixed; inset-block-end: 8px; inset-inline-end: 8px">
    <button id="tooltip-1-trigger">Tooltip 1</button>
    <button id="tooltip-2-trigger">Tooltip 2</button>
  </div>
  <swc-tooltip id="tooltip-1" for="tooltip-1-trigger">Tooltip 1</swc-tooltip>
  <swc-tooltip id="tooltip-2" for="tooltip-2-trigger">Tooltip 2</swc-tooltip>
`;

/**
 * The surfaces that must be open after `step`, oldest first, or `null` to skip
 * the step. A modal makes everything outside it inert, so a user can't reach
 * the other triggers, and a popover opened there by property is inert too: no
 * rule says what it must do. A modal opened over an open popover has its own
 * test below.
 */
function expectedAfter(open: Surface[], { action, id }: Step) {
  const modalOpen = open.some(isModal);
  const without = (closed: Surface) => open.filter((other) => other !== closed);

  switch (action) {
    case 'open':
      if (
        open.includes(id) ||
        (id === 'popover' && modalOpen) ||
        (isModal(id) && open.includes('popover'))
      ) {
        return null;
      }
      // Only one tooltip shows at a time.
      return [
        ...open.filter((other) => !(isTooltip(id) && isTooltip(other))),
        id,
      ];
    case 'close':
      return open.includes(id) ? without(id) : null;
    case 'click':
    case 'enter':
      if (
        isTooltip(id) ||
        modalOpen ||
        (action === 'enter' && isModal(id) && open.includes('popover'))
      ) {
        return null;
      }
      // A second activation of the popover's own trigger closes it.
      return id === 'popover' && open.includes(id)
        ? without(id)
        : [...without('popover'), id];
    case 'escape':
      return open.slice(0, -1);
    case 'press-outside': {
      const topModal = open.filter(isModal).pop();
      return without(topModal ?? 'popover');
    }
  }
}

/**
 * Sets `open`. Closing a modal waits for the dialog's `close` event, which
 * arrives after the dialog closed: reopening before it has its own test below.
 */
const setOpen = (page: Page, id: Surface, open: boolean) =>
  page.evaluate(
    async ({ id, open }) => {
      const element = document.getElementById(id) as HTMLElement & {
        open: boolean;
      };
      const dialog = element.shadowRoot?.querySelector('dialog');
      const closed =
        dialog &&
        !open &&
        new Promise((resolve) => {
          dialog.addEventListener('close', resolve, { once: true });
          // If the dialog never closes, let the checks report it.
          AbortSignal.timeout(2000).addEventListener('abort', resolve);
        });
      element.open = open;
      await closed;
    },
    { id, open }
  );

const mount = (page: Page) =>
  mountFixture(
    page,
    'integration-compositions--tooltip-and-popover',
    'swc-button',
    FIXTURE
  );

async function perform(page: Page, { action, id }: Step) {
  const trigger = page.locator(`#${id}-trigger`);
  switch (action) {
    case 'open':
    case 'close':
      return setOpen(page, id, action === 'open');
    case 'click': {
      const box = (await trigger.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      // WebKit, and Firefox on macOS, don't focus a button on click.
      await trigger.focus();
      return page.mouse.up();
    }
    case 'enter':
      await trigger.focus();
      return page.keyboard.press('Enter');
    case 'escape':
      return page.keyboard.press('Escape');
    case 'press-outside': {
      const box = (await page.locator('#outside').boundingBox())!;
      return page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
  }
}

/** What the page shows, in the form that `expectedPage` returns. */
const readPage = (page: Page) =>
  page.evaluate((ids) => {
    const elements = ids.map(
      (id) => document.getElementById(id) as HTMLElement & { open: boolean }
    );
    const nativeOf = (element: HTMLElement) =>
      element.shadowRoot?.querySelector<HTMLElement>('dialog, [popover]') ??
      element;
    const isShown = (element: HTMLElement) => {
      const native = nativeOf(element);
      return native instanceof HTMLDialogElement
        ? native.open
        : native.matches(':popover-open');
    };
    const active = document.activeElement;
    return {
      open: elements.filter((element) => element.open).map(({ id }) => id),
      shown: elements.filter(isShown).map(({ id }) => id),
      // Until it has its position, an open surface covers the triggers at 0,0,
      // and the popover hasn't taken focus yet.
      placed: elements
        .filter(
          (element) =>
            element.open &&
            element.hasAttribute('actual-placement') &&
            nativeOf(element).style.translate
        )
        .map(({ id }) => id),
      scrollLocked: document.documentElement.style.overflow === 'hidden',
      focusInClosed: elements
        .filter((element) => !element.open && element.contains(active))
        .map(({ id }) => id),
      focus: active?.id ?? '',
    };
  }, SURFACES);

async function expectPage(page: Page, open: Surface[], focus: string | null) {
  const inOrder = SURFACES.filter((id) => open.includes(id));
  await expect
    .poll(() => readPage(page), { timeout: 2000 })
    .toMatchObject({
      open: inOrder,
      shown: inOrder,
      placed: inOrder,
      scrollLocked: open.some(isModal),
      focusInClosed: [],
      ...(focus ? { focus } : {}),
    });
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Overlays wait for web fonts before they take their position, so a slow
  // font server would delay every step.
  await page.route(/typekit\.net/, (route) => route.abort());
});

test('overlays keep their rules in any order of interactions', async ({
  page,
}) => {
  test.slow();

  const step: fc.Arbitrary<Step> = fc.record({
    action: fc.constantFrom<Step['action']>(
      'open',
      'close',
      'click',
      'enter',
      'escape',
      'press-outside'
    ),
    id: fc.constantFrom(...SURFACES),
  });

  await fc.assert(
    fc.asyncProperty(
      fc.array(step, { minLength: 5, maxLength: 25 }),
      async (steps) => {
        await mount(page);
        let open: Surface[] = [];
        const openedFromTrigger = new Set<Surface>();

        for (const [index, next] of steps.entries()) {
          const expected = expectedAfter(open, next);
          if (!expected) {
            continue;
          }
          const closed = open.filter((id) => !expected.includes(id));
          await perform(page, next);
          // Escape returns focus to the trigger that opened the popover.
          const focus =
            next.action === 'escape' &&
            closed.length &&
            openedFromTrigger.has(closed[0])
              ? `${closed[0]}-trigger`
              : null;
          await test.step(`${index}: ${next.action} ${next.id}`, () =>
            expectPage(page, expected, focus));

          closed.forEach((id) => openedFromTrigger.delete(id));
          if (next.action === 'click' || next.action === 'enter') {
            if (expected.includes(next.id)) {
              openedFromTrigger.add(next.id);
            }
          }
          open = expected;
        }
        // The next run reloads the page, so read this run's story checks now.
        const problems = await page.evaluate(() =>
          (
            window as unknown as {
              __swcStoryChecks: { take(): Promise<string[]> };
            }
          ).__swcStoryChecks.take()
        );
        expect(problems).toEqual([]);
      }
    ),
    {
      seed: SEED,
      numRuns: Number(process.env.FC_NUM_RUNS) || 15,
      // Stop shrinking before the test times out, so the seed still prints.
      interruptAfterTimeLimit: 200_000,
      markInterruptAsFailure: true,
    }
  );
});

test('a modal closed and reopened at once stays open', async ({ page }) => {
  await mount(page);
  await setOpen(page, 'modal-1', true);
  await expectPage(page, ['modal-1'], null);
  await page.evaluate(async () => {
    const modal = document.getElementById('modal-1') as HTMLElement & {
      open: boolean;
      updateComplete: Promise<boolean>;
    };
    const dialog = modal.shadowRoot!.querySelector('dialog')!;
    const closed = new Promise((resolve) =>
      dialog.addEventListener('close', resolve, { once: true })
    );
    modal.open = false;
    await modal.updateComplete;
    modal.open = true;
    await modal.updateComplete;
    await closed;
  });
  // Remove once it's fixed.
  test.fail(
    true,
    "Known bug: the first close's `close` event arrives after the reopen and sets `open` to false while the dialog shows."
  );
  await expectPage(page, ['modal-1'], null);
});

test('a modal opened over a popover closes the popover', async ({
  page,
  browserName,
}) => {
  await mount(page);
  await setOpen(page, 'popover', true);
  await expectPage(page, ['popover'], null);
  await setOpen(page, 'modal-1', true);
  // Remove once it's fixed.
  test.fail(
    browserName === 'webkit',
    'Known bug: WebKit hides the popover, but its `open` stays true.'
  );
  await expectPage(page, ['modal-1'], null);
});
