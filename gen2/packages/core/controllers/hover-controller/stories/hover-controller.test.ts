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
 * These Storybook play tests verify user-observable behaviour (open/close state
 * and timing) with pointer/focus event dispatch. Every demo host in a story
 * shares one `ManualClock`, so delays elapse only when a test calls
 * `clock.advance()`: no real waits, and timer order is deterministic.
 *
 * Multi-document warm-state isolation, timer interleavings across instances,
 * and the Tooltip model (including known bug F2) are covered by the Node tests
 * in `test/unit/hover-controller.test.ts`.
 *
 * ### Pointer-click vs keyboard focus contract
 *
 * `HoverController` opens on `focusin` only when no `pointerdown` immediately
 * preceded it (`hadPointerdown` flag). Tests simulate keyboard focus by dispatching
 * `focusin` without a prior `pointerdown`; they simulate pointer-click focus by
 * dispatching `pointerdown` immediately before `focusin`. `userEvent.tab()` is also
 * used for keyboard-focus tests to mirror real Tab navigation in Chromium.
 */

import { html } from 'lit';
import { expect, userEvent, waitFor } from '@storybook/test';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { ManualClock } from '@swc-test-helpers/dom';

import './demo-hosts.js';

import type { DemoHoverHost, DemoHoverHostB } from './demo-hosts.js';
import hoverMeta, {
  Disabled,
  ImmediateDelay,
  KeyboardFocus,
  Manual,
  MultiTypeIsolation,
  PointerBridge,
  WarmUpAndCooldown,
} from './hover-controller.stories.js';

// ─────────────────────────
//     HELPERS
// ─────────────────────────

/** Dispatches a composed `pointerenter` from the given element. */
function pointerEnter(target: HTMLElement): void {
  target.dispatchEvent(
    new PointerEvent('pointerenter', { bubbles: false, composed: true })
  );
}

/** Dispatches a composed `pointerleave` from the given element. */
function pointerLeave(target: HTMLElement): void {
  target.dispatchEvent(
    new PointerEvent('pointerleave', { bubbles: false, composed: true })
  );
}

/**
 * Gives every demo host in the story one shared manual clock, so hover delays
 * run when the test advances time instead of after real waits.
 */
function useClock(canvas: HTMLElement): ManualClock {
  const clock = new ManualClock();
  for (const host of canvas.ownerDocument.querySelectorAll<DemoHoverHost>(
    'demo-hover-host, demo-hover-host-b'
  )) {
    host.clock = clock;
  }
  return clock;
}

/**
 * Returns the `demo-hover-host` by its trigger-id attribute within the canvas.
 * Assumes exactly one host per trigger ID in the story.
 */
function getHost(canvas: HTMLElement, triggerId: string): DemoHoverHost {
  const host = canvas.ownerDocument.querySelector<DemoHoverHost>(
    `demo-hover-host[trigger-id="${triggerId}"]`
  );
  if (!host) {
    throw new Error(`demo-hover-host[trigger-id="${triggerId}"] not found`);
  }
  return host;
}

function getHostB(canvas: HTMLElement, triggerId: string): DemoHoverHostB {
  const host = canvas.ownerDocument.querySelector<DemoHoverHostB>(
    `demo-hover-host-b[trigger-id="${triggerId}"]`
  );
  if (!host) {
    throw new Error(`demo-hover-host-b[trigger-id="${triggerId}"] not found`);
  }
  return host;
}

function getTrigger(canvas: HTMLElement, id: string): HTMLButtonElement {
  const trigger =
    canvas.querySelector<HTMLButtonElement>(`#${id}`) ??
    canvas.ownerDocument.querySelector<HTMLButtonElement>(`#${id}`);
  if (!trigger) {
    throw new Error(`Trigger #${id} not found`);
  }
  return trigger;
}

// ─────────────────────────
//     META
// ─────────────────────────

export default {
  ...hoverMeta,
  title: 'Controllers/Hover controller/Tests',
  parameters: {
    ...hoverMeta.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

// ──────────────────────────────────────────────────────────────────────────
//     Warm-up: shows after delay elapses
// ──────────────────────────────────────────────────────────────────────────

export const WarmupTimerOpens: Story = {
  ...WarmUpAndCooldown,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'warm-trigger-a');
    const host = getHost(canvasElement, 'warm-trigger-a');

    await step('popover is initially closed', async () => {
      expect(host.matches(':popover-open')).toBe(false);
    });

    await step(
      'pointerenter starts warmup; popover stays closed during delay',
      async () => {
        pointerEnter(trigger);
        expect(host.matches(':popover-open')).toBe(false);
      }
    );

    await step('popover opens exactly when the delay elapses', async () => {
      clock.advance(host.delay - 1);
      expect(host.matches(':popover-open')).toBe(false);
      clock.advance(1);
      expect(host.matches(':popover-open')).toBe(true);
    });

    pointerLeave(trigger);
    clock.advance(350);
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Warm-state acceleration: second pointerenter opens immediately
// ──────────────────────────────────────────────────────────────────────────

export const WarmStateAcceleration: Story = {
  ...WarmUpAndCooldown,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const triggerA = getTrigger(canvasElement, 'warm-trigger-a');
    const triggerB = getTrigger(canvasElement, 'warm-trigger-b');
    const hostA = getHost(canvasElement, 'warm-trigger-a');
    const hostB = getHost(canvasElement, 'warm-trigger-b');

    await step(
      'warm up type by hovering trigger A until it opens',
      async () => {
        pointerEnter(triggerA);
        clock.advance(350);
        expect(hostA.matches(':popover-open')).toBe(true);
      }
    );

    await step(
      'move pointer to trigger B without waiting for cooldown',
      async () => {
        // Leave A, immediately enter B — cooldown for A has NOT fired yet.
        pointerLeave(triggerA);
        pointerEnter(triggerB);
      }
    );

    await step('trigger B opens immediately (still warm)', async () => {
      // No additional wait; warm state is true so showPopover is synchronous.
      expect(hostB.matches(':popover-open')).toBe(true);
    });

    pointerLeave(triggerB);
    clock.advance(350);
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Cooldown: warm state resets after delay-ms idle
// ──────────────────────────────────────────────────────────────────────────

export const CooldownResetsWarmState: Story = {
  ...WarmUpAndCooldown,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const triggerA = getTrigger(canvasElement, 'warm-trigger-a');
    const triggerB = getTrigger(canvasElement, 'warm-trigger-b');
    const hostA = getHost(canvasElement, 'warm-trigger-a');
    const hostB = getHost(canvasElement, 'warm-trigger-b');

    await step('warm up by hovering trigger A', async () => {
      pointerEnter(triggerA);
      clock.advance(350);
      expect(hostA.matches(':popover-open')).toBe(true);
    });

    await step('leave trigger A; wait for cooldown to elapse', async () => {
      pointerLeave(triggerA);
      // Cooldown fires after closeDelay (300 ms default); wait well beyond that.
      clock.advance(400);
      expect(hostA.matches(':popover-open')).toBe(false);
    });

    await step(
      'hover trigger B after cooldown — must re-warm, not open immediately',
      async () => {
        pointerEnter(triggerB);
        // Still closed immediately after enter (warmup restarted from zero).
        expect(hostB.matches(':popover-open')).toBe(false);
        clock.advance(350);
        // Now open after the new warmup.
        expect(hostB.matches(':popover-open')).toBe(true);
      }
    );

    pointerLeave(triggerB);
    clock.advance(350);
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Cooldown cancel: pointerenter during cooldown reopens immediately
// ──────────────────────────────────────────────────────────────────────────

export const CooldownCancelledByReenter: Story = {
  ...WarmUpAndCooldown,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const triggerA = getTrigger(canvasElement, 'warm-trigger-a');
    const hostA = getHost(canvasElement, 'warm-trigger-a');

    await step('warm up trigger A', async () => {
      pointerEnter(triggerA);
      clock.advance(350);
      expect(hostA.matches(':popover-open')).toBe(true);
    });

    await step('leave trigger A — cooldown timer starts', async () => {
      pointerLeave(triggerA);
    });

    await step(
      're-enter trigger before cooldown fires; popover stays or reopens immediately',
      async () => {
        // Re-enter immediately — cooldown should be cancelled.
        pointerEnter(triggerA);
        expect(hostA.matches(':popover-open')).toBe(true);
      }
    );

    pointerLeave(triggerA);
    clock.advance(350);
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Disconnect does not cancel another instance's shared cooldown
// ──────────────────────────────────────────────────────────────────────────

export const DisconnectDoesNotCancelSharedCooldown: Story = {
  ...WarmUpAndCooldown,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const triggerA = getTrigger(canvasElement, 'warm-trigger-a');
    const hostA = getHost(canvasElement, 'warm-trigger-a');
    const hostB = getHost(canvasElement, 'warm-trigger-b');

    await step('warm up by hovering trigger A until it opens', async () => {
      pointerEnter(triggerA);
      clock.advance(350);
      expect(hostA.matches(':popover-open')).toBe(true);
    });

    await step(
      'leave trigger A to start the shared cooldown timer',
      async () => {
        pointerLeave(triggerA);
      }
    );

    await step(
      'disconnect host B before cooldown fires — must not cancel the shared timer',
      async () => {
        // Remove B well within the 300 ms cooldown window.
        hostB.remove();
        clock.advance(50);
      }
    );

    await step(
      'after cooldown elapses, warm state has reset — next hover re-warms',
      async () => {
        // Wait well past the 300 ms cooldown. If the bug were present, the timer
        // would have been cancelled and isWarm would remain true, causing trigger A
        // to open immediately on the next pointerenter.
        clock.advance(350);
        pointerEnter(triggerA);
        expect(hostA.matches(':popover-open')).toBe(false);
        clock.advance(350);
        expect(hostA.matches(':popover-open')).toBe(true);
      }
    );

    pointerLeave(triggerA);
    clock.advance(350);
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Focus opens immediately regardless of warm state
// ──────────────────────────────────────────────────────────────────────────

/**
 * `userEvent.tab()` dispatches a real keydown(Tab) event; Chromium sets
 * `:focus-visible` on the resulting focus transition, which passes the
 * controller's guard and opens the popover immediately.
 */
export const FocusOpensImmediately: Story = {
  ...KeyboardFocus,
  play: async ({ canvasElement, step }) => {
    useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'focus-trigger');
    const host = getHost(canvasElement, 'focus-trigger');

    await step('popover is initially closed', async () => {
      expect(host.matches(':popover-open')).toBe(false);
    });

    await step('keyboard focus opens popover immediately', async () => {
      await userEvent.tab();
      // :focus-visible is set by keyboard navigation; controller opens synchronously.
      await waitFor(
        () => {
          expect(host.matches(':popover-open')).toBe(true);
        },
        { timeout: 300 }
      );
    });

    trigger.blur();
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Focus-out closes immediately
// ──────────────────────────────────────────────────────────────────────────

export const FocusOutClosesImmediately: Story = {
  ...KeyboardFocus,
  play: async ({ canvasElement, step }) => {
    useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'focus-trigger');
    const host = getHost(canvasElement, 'focus-trigger');

    await step('open via keyboard focus', async () => {
      await userEvent.tab();
      await waitFor(
        () => {
          expect(host.matches(':popover-open')).toBe(true);
        },
        { timeout: 300 }
      );
    });

    await step(
      'focusout closes popover immediately without waiting for any timer',
      async () => {
        trigger.blur();
        expect(host.matches(':popover-open')).toBe(false);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Focus cancels in-flight warmup timer
// ──────────────────────────────────────────────────────────────────────────

/**
 * If the pointer enters the trigger (starting the warmup timer) and the user then
 * keyboard-focuses it before the timer fires, the timer is cancelled and the
 * popover opens immediately.
 */
export const FocusCancelsWarmupTimer: Story = {
  ...KeyboardFocus,
  play: async ({ canvasElement, step }) => {
    useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'focus-trigger');
    const host = getHost(canvasElement, 'focus-trigger');

    await step(
      'pointerenter starts warmup (delay=1500 ms); popover still closed',
      async () => {
        pointerEnter(trigger);
        expect(host.matches(':popover-open')).toBe(false);
      }
    );

    await step(
      'keyboard focus cancels warmup and opens immediately',
      async () => {
        await userEvent.tab();
        await waitFor(
          () => {
            expect(host.matches(':popover-open')).toBe(true);
          },
          { timeout: 300 }
        );
      }
    );

    trigger.blur();
  },
};
FocusCancelsWarmupTimer.storyName = 'Keyboard focus cancels warmup timer';

// ──────────────────────────────────────────────────────────────────────────
//     Focus priority: pointer leave is a no-op while trigger is focused
// ──────────────────────────────────────────────────────────────────────────

/**
 * While the trigger is in focus-priority mode (`focusin` with `:focus-visible`),
 * `pointerleave` must not start the cooldown timer. The popover stays open until
 * `focusout` fires.
 */
export const FocusPriorityBlocksPointerLeave: Story = {
  ...KeyboardFocus,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'focus-trigger');
    const host = getHost(canvasElement, 'focus-trigger');

    await step('keyboard focus opens popover', async () => {
      await userEvent.tab();
      await waitFor(
        () => {
          expect(host.matches(':popover-open')).toBe(true);
        },
        { timeout: 300 }
      );
    });

    await step(
      'pointerleave while focused does not start cooldown; popover stays open',
      async () => {
        pointerLeave(trigger);
        // Wait well beyond a cooldown period to confirm no timer fired.
        clock.advance(300);
        expect(host.matches(':popover-open')).toBe(true);
      }
    );

    await step('focusout closes the popover', async () => {
      trigger.blur();
      expect(host.matches(':popover-open')).toBe(false);
    });
  },
};
FocusPriorityBlocksPointerLeave.storyName =
  'Focus priority blocks pointer leave';

// ──────────────────────────────────────────────────────────────────────────
//     Pointer-click focus does not open the popover
// ──────────────────────────────────────────────────────────────────────────

/**
 * Simulates pointer-click focus by dispatching `pointerdown` immediately
 * before `focusin`. The controller sees `hadPointerdown = true` when `focusin`
 * arrives and skips the open, preventing the flash caused by `popover="auto"`
 * light-dismissing the popover on the same `pointerdown`.
 */
export const PointerClickFocusDoesNotOpen: Story = {
  ...KeyboardFocus,
  play: async ({ canvasElement, step }) => {
    useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'focus-trigger');
    const host = getHost(canvasElement, 'focus-trigger');

    await step(
      'pointerdown before focusin is detected as pointer-click; controller skips open',
      async () => {
        // Dispatch pointerdown first (sets hadPointerdown = true in the controller),
        // then focusin — the same sequence a real pointer click produces.
        trigger.dispatchEvent(
          new PointerEvent('pointerdown', {
            bubbles: true,
            composed: true,
          })
        );
        trigger.dispatchEvent(
          new FocusEvent('focusin', { bubbles: true, composed: true })
        );
        expect(host.matches(':popover-open')).toBe(false);
      }
    );

    trigger.blur();
  },
};
PointerClickFocusDoesNotOpen.storyName = 'Pointer-click focus does not open';

// ──────────────────────────────────────────────────────────────────────────
//     WCAG pointer bridge: popover stays open when pointer moves to host
// ──────────────────────────────────────────────────────────────────────────

export const PointerBridgeKeepsOpen: Story = {
  ...PointerBridge,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'bridge-trigger');
    const host = getHost(canvasElement, 'bridge-trigger');

    await step('open via hover', async () => {
      pointerEnter(trigger);
      // PointerBridge story uses delay="200".
      clock.advance(300);
      expect(host.matches(':popover-open')).toBe(true);
    });

    await step('leave trigger — cooldown timer starts', async () => {
      pointerLeave(trigger);
    });

    await step(
      'enter popover host before cooldown fires — cancels cooldown',
      async () => {
        pointerEnter(host);
        // Wait longer than closeDelay (300 ms default) to confirm timer was cancelled.
        clock.advance(350);
        expect(host.matches(':popover-open')).toBe(true);
      }
    );

    pointerLeave(host);
    clock.advance(300);
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Disabled guard: pointer events do not open the popover
// ──────────────────────────────────────────────────────────────────────────

export const DisabledGuard: Story = {
  ...Disabled,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'disabled-trigger');
    const host = getHost(canvasElement, 'disabled-trigger');

    await step('pointerenter has no effect when host is disabled', async () => {
      pointerEnter(trigger);
      clock.advance(150);
      expect(host.matches(':popover-open')).toBe(false);
    });
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Manual guard: pointer events do not open the popover
// ──────────────────────────────────────────────────────────────────────────

export const ManualGuard: Story = {
  ...Manual,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'manual-trigger');
    const host = getHost(canvasElement, 'manual-trigger');

    await step(
      'pointerenter has no effect when host is in manual mode',
      async () => {
        pointerEnter(trigger);
        clock.advance(150);
        expect(host.matches(':popover-open')).toBe(false);
      }
    );

    await step('showPopover() still works programmatically', async () => {
      host.showPopover();
      expect(host.matches(':popover-open')).toBe(true);
      host.hidePopover();
    });
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     Guard re-evaluation: disabling mid-session stops future events
// ──────────────────────────────────────────────────────────────────────────

export const GuardReEvaluation: Story = {
  render: () => html`
    <div style="padding: 8px 0 48px;">
      <button id="guard-eval-trigger">Hover me</button>
    </div>
    <demo-hover-host
      id="guard-eval-host"
      trigger-id="guard-eval-trigger"
      delay="100"
    >
      Popover
    </demo-hover-host>
  `,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'guard-eval-trigger');
    const host =
      canvasElement.ownerDocument.querySelector<DemoHoverHost>(
        '#guard-eval-host'
      )!;

    await step('hover opens popover normally', async () => {
      pointerEnter(trigger);
      clock.advance(150);
      expect(host.matches(':popover-open')).toBe(true);
    });

    await step(
      'disabled=true while popover is open closes it immediately',
      async () => {
        host.disabled = true;
        await host.updateComplete;
        // hostUpdated() detects the guard activated and calls callHidePopover().
        expect(host.matches(':popover-open')).toBe(false);
      }
    );

    await step('hover has no effect while disabled', async () => {
      pointerEnter(trigger);
      clock.advance(150);
      expect(host.matches(':popover-open')).toBe(false);
    });

    await step('set disabled=false; hover opens again', async () => {
      host.disabled = false;
      await host.updateComplete;
      pointerEnter(trigger);
      clock.advance(150);
      expect(host.matches(':popover-open')).toBe(true);
      pointerLeave(trigger);
      clock.advance(400);
    });
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     setTarget(null): detaches listeners from previous trigger
// ──────────────────────────────────────────────────────────────────────────

export const SetTargetNull: Story = {
  render: () => html`
    <div style="padding: 8px 0 48px;">
      <button id="null-target-trigger">Hover me</button>
    </div>
    <demo-hover-host
      id="null-target-host"
      trigger-id="null-target-trigger"
      delay="100"
    >
      Popover
    </demo-hover-host>
    <button id="clear-target-btn">Clear trigger-id</button>
  `,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'null-target-trigger');
    const host =
      canvasElement.ownerDocument.querySelector<DemoHoverHost>(
        '#null-target-host'
      )!;
    const clearBtn =
      canvasElement.ownerDocument.querySelector<HTMLButtonElement>(
        '#clear-target-btn'
      )!;

    await step('hover opens normally', async () => {
      pointerEnter(trigger);
      clock.advance(150);
      expect(host.matches(':popover-open')).toBe(true);
      pointerLeave(trigger);
      // Wait for closeDelay (300 ms) to elapse so the popover is closed
      // before the next step detaches the trigger.
      clock.advance(400);
    });

    await step(
      'clear trigger-id; setTarget(null) detaches listeners',
      async () => {
        clearBtn.addEventListener(
          'click',
          () => {
            host.triggerId = '';
          },
          { once: true }
        );
        clearBtn.click();
        await host.updateComplete;

        pointerEnter(trigger);
        clock.advance(150);
        expect(host.matches(':popover-open')).toBe(false);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     delay=0: opens synchronously on pointerenter
// ──────────────────────────────────────────────────────────────────────────

export const DelayZeroOpensSync: Story = {
  ...ImmediateDelay,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'immediate-trigger');
    const host = getHost(canvasElement, 'immediate-trigger');

    await step('pointerenter opens immediately when delay=0', async () => {
      pointerEnter(trigger);
      expect(host.matches(':popover-open')).toBe(true);
    });

    await step(
      'pointerleave starts closeDelay cooldown (default 300 ms)',
      async () => {
        pointerLeave(trigger);
        // closeDelay (300 ms default) is independent of delay=0; wait for it.
        clock.advance(400);
        expect(host.matches(':popover-open')).toBe(false);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────────────────
//     closeDelay: custom value is used instead of default
// ──────────────────────────────────────────────────────────────────────────

export const CustomCloseDelay: Story = {
  render: () => html`
    <div style="padding: 8px 0 48px;">
      <button id="close-delay-trigger">Hover me</button>
    </div>
    <demo-hover-host
      id="close-delay-host"
      trigger-id="close-delay-trigger"
      delay="100"
      close-delay="100"
    >
      Popover
    </demo-hover-host>
  `,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const trigger = getTrigger(canvasElement, 'close-delay-trigger');
    const host =
      canvasElement.ownerDocument.querySelector<DemoHoverHost>(
        '#close-delay-host'
      )!;

    await step('hover opens popover after warmup', async () => {
      pointerEnter(trigger);
      clock.advance(150);
      expect(host.matches(':popover-open')).toBe(true);
    });

    await step(
      'pointerleave closes after custom closeDelay=100 ms, not the default 300 ms',
      async () => {
        pointerLeave(trigger);
        // If the default 300 ms were used, the popover would still be open
        // at 200 ms. With closeDelay=100, it should already be closed.
        clock.advance(200);
        expect(host.matches(':popover-open')).toBe(false);
      }
    );
  },
};
CustomCloseDelay.storyName = 'Custom closeDelay value';

// ──────────────────────────────────────────────────────────────────────────
//     Multi-type isolation: different warmStateKey values are independent
// ──────────────────────────────────────────────────────────────────────────

export const WarmStateTypeIsolation: Story = {
  ...MultiTypeIsolation,
  play: async ({ canvasElement, step }) => {
    const clock = useClock(canvasElement);
    const triggerA = getTrigger(canvasElement, 'isolation-trigger-a');
    const triggerB = getTrigger(canvasElement, 'isolation-trigger-b');
    const hostA = getHost(canvasElement, 'isolation-trigger-a');
    const hostB = getHostB(canvasElement, 'isolation-trigger-b');

    await step('warm up type A by hovering trigger A', async () => {
      pointerEnter(triggerA);
      // MultiTypeIsolation story uses delay="250".
      clock.advance(350);
      expect(hostA.matches(':popover-open')).toBe(true);
      pointerLeave(triggerA);
    });

    await step(
      'hover trigger B immediately after — type B is cold, must wait full delay',
      async () => {
        pointerEnter(triggerB);
        // Immediately after enter, should still be closed (not warmed by type A).
        expect(hostB.matches(':popover-open')).toBe(false);
        clock.advance(350);
        expect(hostB.matches(':popover-open')).toBe(true);
      }
    );

    pointerLeave(triggerB);
    clock.advance(350);
  },
};
