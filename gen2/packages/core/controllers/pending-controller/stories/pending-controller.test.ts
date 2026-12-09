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
 * These Storybook play tests verify observable `PendingController` behavior with
 * programmatic property changes. The demo host's timers run on a
 * `ManualClock`, so the activation delay elapses when the test advances it.
 * Timer edge cases (pending cleared before the delay, disconnect mid-delay)
 * are covered by the Node model test in `test/unit/pending-controller.test.ts`.
 *
 * ### Focus-retention contract
 *
 * When `pendingActive` transitions from `false` to `true`, the controller calls
 * `host.requestUpdate()`, which triggers a Lit re-render. Because lit-html patches
 * the DOM in place rather than replacing elements, the focused `<button>` is not
 * destroyed. The test verifies that `shadowRoot.activeElement` still points to the
 * same internal button after the re-render.
 */

import { expect, waitFor } from '@storybook/test';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { ensureDocumentHasFocus, ManualClock } from '@swc-test-helpers/dom';

import { DEMO_PENDING_DELAY, type DemoPendingHost } from './demo-hosts.js';
import pendingMeta, { FocusRetained } from './pending-controller.stories.js';

// ─────────────────────────
//     META
// ─────────────────────────

export default {
  ...pendingMeta,
  title: 'Controllers/Pending controller/Tests',
  parameters: {
    ...pendingMeta.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

// ──────────────────────────────────────────────────────────────────────────
//     Focus retained through controller-triggered re-render
// ──────────────────────────────────────────────────────────────────────────

/**
 * Verifies that when `pendingActive` becomes `true` (after the controller's 250 ms
 * delay following a mouse-focus-style interaction), Lit's in-place DOM patch does
 * not move focus away from the internal `<button>`.
 *
 * Sequence:
 * 1. Focus the internal button (simulating mouse-click focus).
 * 2. Verify focus is on the button before any pending state.
 * 3. Set `pending = true` — immediately applies `aria-disabled` and `aria-label`.
 * 4. Advance the manual clock by the controller's delay.
 * 5. Verify `pendingActive` visual is active (spinner present, CSS class applied).
 * 6. Verify focus is still on the same button element after the re-render.
 */
export const FocusRetainedTest: Story = {
  ...FocusRetained,
  play: async ({ canvasElement, step }) => {
    const host =
      canvasElement.querySelector<DemoPendingHost>('demo-pending-host');
    if (!host) {
      throw new Error('demo-pending-host not found');
    }

    const clock = new ManualClock();
    host.clock = clock;
    const shadowRoot = host.shadowRoot as ShadowRoot;
    const internalButton =
      shadowRoot.querySelector<HTMLButtonElement>('button');
    if (!internalButton) {
      throw new Error('Internal <button> not found');
    }

    await step('button is not pending in initial state', async () => {
      expect(host.pending, 'pending defaults to false').toBe(false);
      expect(
        internalButton.getAttribute('aria-disabled'),
        'aria-disabled is absent in default state'
      ).toBeNull();
    });

    await step(
      'mouse-focus-style interaction: button receives focus',
      async () => {
        // Dispatch pointerdown before focus to mirror the sequence a real
        // mouse click produces (pointer-click focus, not keyboard focus).
        internalButton.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, composed: true })
        );
        // Test files run in parallel pages, and in Firefox another page can
        // take window focus between activating this document and focusing the
        // button. Retry until both hold. The rest of the test advances a
        // manual clock and awaits only microtasks, so focus can't move again.
        await waitFor(() => {
          ensureDocumentHasFocus(canvasElement);
          internalButton.focus();
          expect(
            shadowRoot.activeElement,
            'internal button is the active element in the shadow root'
          ).toBe(internalButton);
        });
      }
    );

    await step(
      'setting pending=true immediately applies aria attributes; focus is preserved',
      async () => {
        host.pending = true;
        await host.updateComplete;

        expect(
          internalButton.getAttribute('aria-disabled'),
          'aria-disabled is set to true immediately when pending'
        ).toBe('true');
        expect(
          internalButton.getAttribute('aria-label'),
          'aria-label is set to the derived busy name immediately'
        ).toBe('Save, busy');
        expect(
          shadowRoot.activeElement,
          'focus is still on the internal button after the immediate aria update'
        ).toBe(internalButton);
      }
    );

    await step(
      'after the controller delay, pendingActive re-renders the button; focus is preserved',
      async () => {
        clock.advance(DEMO_PENDING_DELAY - 1);
        await host.updateComplete;
        expect(
          internalButton.classList.contains('is-pendingActive'),
          'pendingActive is not applied before the delay elapses'
        ).toBe(false);
        clock.advance(1);
        await host.updateComplete;

        const spinner = shadowRoot.querySelector('.swc-PendingSpinner');
        expect(
          spinner,
          'spinner is rendered once pendingActive is true'
        ).toBeTruthy();
        expect(
          internalButton.classList.contains('is-pendingActive'),
          'pendingActive CSS class is applied after the controller delay'
        ).toBe(true);
        expect(
          shadowRoot.activeElement,
          'focus is still on the same button element after the controller-triggered re-render'
        ).toBe(internalButton);
      }
    );

    await step(
      'clearing pending removes the busy visual; focus is preserved',
      async () => {
        host.pending = false;
        await host.updateComplete;

        expect(
          shadowRoot.querySelector('.swc-PendingSpinner'),
          'spinner is removed after pending clears'
        ).toBeNull();
        expect(
          internalButton.classList.contains('is-pendingActive'),
          'pendingActive class is removed after pending clears'
        ).toBe(false);
        expect(
          shadowRoot.activeElement,
          'focus is still on the button after pending clears'
        ).toBe(internalButton);
      }
    );
  },
};
FocusRetainedTest.storyName = 'Focus retained on re-render (test)';
