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

import type { Button } from '@adobe/spectrum-wc/components/button.js';
import type { Popover } from '@adobe/spectrum-wc/components/popover.js';
import { Tooltip } from '@adobe/spectrum-wc/components/tooltip.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/popover/swc-popover.js';
import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';

import {
  TOOLTIP_PLACEMENTS,
  TOOLTIP_VARIANTS,
} from '../../../../core/components/tooltip/Tooltip.types.js';
import meta, {
  Overview,
  Placements,
  Variants,
} from '../stories/tooltip.stories.js';

// This file defines dev-only test stories that reuse the main story metadata.
export default {
  ...meta,
  title: 'Tooltip/Tests',
  parameters: {
    ...meta.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

// Awaits a DOM event dispatched on the given element, resolving with the event object.
const waitForEvent = <T extends Event>(
  el: EventTarget,
  eventName: string
): Promise<T> =>
  new Promise<T>((resolve) => {
    el.addEventListener(eventName, (event) => resolve(event as T), {
      once: true,
    });
  });

// ─── Test helpers ─────────────────────────────────────────────────────────────

/** Opens the tooltip and polls until it enters the top layer. Safer than
 * waitForEvent('swc-open'): beforetoggle timing varies in headless CI. */
const openTooltip = async (tooltip: Tooltip): Promise<void> => {
  tooltip.open = true;
  await waitFor(() => expect(tooltip.matches(':popover-open')).toBe(true), {
    timeout: 1000,
  });
};

/** Dispatches pointerenter on the trigger and waits for the tooltip to open. */
const hoverOpen = async (
  trigger: HTMLElement,
  tooltip: Tooltip
): Promise<void> => {
  trigger.dispatchEvent(
    new PointerEvent('pointerenter', { bubbles: false, composed: true })
  );
  await waitFor(() => expect(tooltip.open).toBe(true), { timeout: 200 });
};

/** Dispatches focusin on the trigger and waits for the tooltip to open. */
const focusOpen = async (
  trigger: HTMLElement,
  tooltip: Tooltip
): Promise<void> => {
  trigger.dispatchEvent(
    new FocusEvent('focusin', { bubbles: true, composed: true })
  );
  await waitFor(() => expect(tooltip.open).toBe(true), { timeout: 200 });
};

/** Dispatches focusout on the trigger and waits for the tooltip to close. */
const focusClose = async (
  trigger: HTMLElement,
  tooltip: Tooltip
): Promise<void> => {
  trigger.dispatchEvent(
    new FocusEvent('focusout', { bubbles: true, composed: true })
  );
  await waitFor(() => expect(tooltip.open).toBe(false), { timeout: 200 });
};

// ──────────────────────────────────────────────────────────────
// TEST: Defaults
// ──────────────────────────────────────────────────────────────

export const OverviewTest: Story = {
  ...Overview,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step('renders expected default property values', async () => {
      expect(tooltip.variant, 'default variant is neutral').toBe('neutral');
      expect(tooltip.placement, 'default placement is top').toBe('top');
      expect(tooltip.open, 'default open is false').toBe(false);
      expect(tooltip.manual, 'default manual is false').toBe(false);
      expect(tooltip.delay, 'default delay is 1500').toBe(1500);
      expect(tooltip.offset, 'default offset is 4').toBe(4);
      expect(tooltip.containerPadding, 'default containerPadding is 12').toBe(
        12
      );
    });

    await step(
      'sets --_swc-tooltip-animation-distance to offset px on first render',
      async () => {
        expect(
          tooltip.style.getPropertyValue('--_swc-tooltip-animation-distance'),
          '--_swc-tooltip-animation-distance is set to the default offset value'
        ).toBe('4px');
      }
    );

    await step('sets role="tooltip" on the host element', async () => {
      expect(tooltip.getAttribute('role'), 'host has role="tooltip"').toBe(
        'tooltip'
      );
    });

    await step('sets popover="manual" on the host element', async () => {
      expect(
        tooltip.getAttribute('popover'),
        'host has popover="manual" so it coexists with open auto popovers'
      ).toBe('manual');
    });

    await step('renders text content in default slot', async () => {
      expect(
        tooltip.textContent?.trim(),
        'default slot has text content'
      ).toBeTruthy();
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Properties / Attributes
// ──────────────────────────────────────────────────────────────

export const PropertyMutationTest: Story = {
  ...Overview,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step('reflects variant attribute after mutation', async () => {
      tooltip.variant = 'informative';
      await tooltip.updateComplete;
      expect(
        tooltip.getAttribute('variant'),
        'variant attribute is informative after mutation'
      ).toBe('informative');

      tooltip.variant = 'negative';
      await tooltip.updateComplete;
      expect(
        tooltip.getAttribute('variant'),
        'variant attribute is negative after second mutation'
      ).toBe('negative');

      tooltip.variant = 'neutral';
      await tooltip.updateComplete;
      expect(
        tooltip.getAttribute('variant'),
        'variant attribute is neutral after third mutation'
      ).toBe('neutral');
    });

    await step('reflects placement attribute after mutation', async () => {
      tooltip.placement = 'bottom';
      await tooltip.updateComplete;
      expect(
        tooltip.getAttribute('placement'),
        'placement attribute is bottom after mutation'
      ).toBe('bottom');

      tooltip.placement = 'start';
      await tooltip.updateComplete;
      expect(
        tooltip.getAttribute('placement'),
        'placement attribute is start after mutation'
      ).toBe('start');
    });

    await step(
      'updates --_swc-tooltip-animation-distance when offset changes',
      async () => {
        tooltip.offset = 8;
        await tooltip.updateComplete;
        expect(
          tooltip.style.getPropertyValue('--_swc-tooltip-animation-distance'),
          '--_swc-tooltip-animation-distance tracks offset after mutation'
        ).toBe('8px');

        tooltip.offset = 4;
        await tooltip.updateComplete;
        expect(
          tooltip.style.getPropertyValue('--_swc-tooltip-animation-distance'),
          '--_swc-tooltip-animation-distance reverts to 4px after reset'
        ).toBe('4px');
      }
    );
  },
};

export const OpenCloseTest: Story = {
  render: () => html`
    <swc-button id="tt-open-close-trigger">Toggle</swc-button>
    <swc-tooltip for="tt-open-close-trigger" placement="top">
      Tooltip text
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'reflects [open] attribute when open is set to true',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;
        expect(
          tooltip.hasAttribute('open'),
          'open attribute is present when open=true'
        ).toBe(true);
      }
    );

    await step(
      'removes [open] attribute when open is set to false',
      async () => {
        tooltip.open = false;
        await tooltip.updateComplete;
        expect(
          tooltip.hasAttribute('open'),
          'open attribute is absent when open=false'
        ).toBe(false);
      }
    );
  },
};

export const LifecycleEventsTest: Story = {
  render: () => html`
    <swc-button id="tt-events-trigger">Open</swc-button>
    <swc-tooltip for="tt-events-trigger" placement="top">
      Tooltip content
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step('fires swc-open when tooltip is opened', async () => {
      const openPromise = waitForEvent(tooltip, 'swc-open');
      tooltip.open = true;
      await openPromise;
      tooltip.open = false;
      await tooltip.updateComplete;
    });

    await step('fires swc-close when tooltip is closed', async () => {
      tooltip.open = true;
      await tooltip.updateComplete;

      const closePromise = waitForEvent(tooltip, 'swc-close');
      tooltip.open = false;
      await closePromise;
    });

    await step(
      'fires swc-after-open after the tooltip transition ends',
      async () => {
        const afterOpenPromise = waitForEvent(tooltip, 'swc-after-open');
        tooltip.open = true;
        await afterOpenPromise;
        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );

    await step(
      'fires swc-after-close after the tooltip transition ends',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;

        const afterClosePromise = waitForEvent(tooltip, 'swc-after-close');
        tooltip.open = false;
        await afterClosePromise;
      }
    );

    await step('dispatches events that bubble and are composed', async () => {
      let openBubbled = false;
      let closeBubbled = false;
      canvasElement.addEventListener(
        'swc-open',
        () => {
          openBubbled = true;
        },
        { once: true }
      );
      canvasElement.addEventListener(
        'swc-close',
        () => {
          closeBubbled = true;
        },
        { once: true }
      );

      tooltip.open = true;
      await waitForEvent(tooltip, 'swc-open');
      expect(openBubbled, 'swc-open bubbled to canvas').toBe(true);

      tooltip.open = false;
      await waitForEvent(tooltip, 'swc-close');
      expect(closeBubbled, 'swc-close bubbled to canvas').toBe(true);

      await tooltip.updateComplete;
    });
  },
};

export const AriaWiringNativeTest: Story = {
  render: () => html`
    <button id="tt-native-trigger">Save</button>
    <swc-tooltip for="tt-native-trigger" placement="top">
      Changes will be saved
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const trigger = canvasElement.querySelector('#tt-native-trigger')!;

    await step(
      'sets ariaDescribedByElements on a native trigger when open is true',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;

        const elements = trigger.ariaDescribedByElements ?? [];
        expect(elements, 'ariaDescribedByElements contains tooltip').toContain(
          tooltip
        );
      }
    );

    await step(
      'removes ariaDescribedByElements from a native trigger when open is false',
      async () => {
        tooltip.open = false;
        await tooltip.updateComplete;

        const elements = trigger.ariaDescribedByElements ?? [];
        expect(
          elements,
          'ariaDescribedByElements no longer contains tooltip'
        ).not.toContain(tooltip);
      }
    );
  },
};

export const AriaCleanupOnDisconnectTest: Story = {
  render: () => html`
    <button id="tt-disconnect-trigger">Save</button>
    <swc-tooltip for="tt-disconnect-trigger" placement="top">
      Changes will be saved
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const trigger = canvasElement.querySelector('#tt-disconnect-trigger')!;

    await step('wires ariaDescribedByElements while open', async () => {
      tooltip.open = true;
      await tooltip.updateComplete;

      const elements = trigger.ariaDescribedByElements ?? [];
      expect(elements, 'ariaDescribedByElements contains tooltip').toContain(
        tooltip
      );
    });

    await step(
      'removes itself from the trigger when disconnected while open',
      async () => {
        tooltip.remove();
        await tooltip.updateComplete;

        const elements = trigger.ariaDescribedByElements ?? [];
        expect(
          elements,
          'trigger no longer references the detached tooltip node'
        ).not.toContain(tooltip);
      }
    );
  },
};

export const AriaWiringSwcTriggerTest: Story = {
  render: () => html`
    <swc-button id="tt-swc-trigger">Save</swc-button>
    <swc-tooltip for="tt-swc-trigger" placement="top">
      Changes will be saved
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const swcButton = canvasElement.querySelector('#tt-swc-trigger') as Button;
    await swcButton.updateComplete;

    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const innerButton = swcButton.shadowRoot?.querySelector('button') ?? null;

    await step(
      'wires ariaDescribedByElements on the shadow <button> when the tooltip opens',
      async () => {
        expect(
          innerButton,
          'swc-button has an inner <button> in its shadow root'
        ).toBeTruthy();

        tooltip.open = true;
        await tooltip.updateComplete;

        const elements = innerButton?.ariaDescribedByElements ?? [];
        expect(
          elements,
          'inner shadow button ariaDescribedByElements contains tooltip host'
        ).toContain(tooltip);
      }
    );

    await step(
      'removes ariaDescribedByElements from the shadow <button> when the tooltip closes',
      async () => {
        tooltip.open = false;
        await tooltip.updateComplete;

        const elements = innerButton?.ariaDescribedByElements ?? [];
        expect(
          elements,
          'inner shadow button ariaDescribedByElements no longer contains tooltip'
        ).not.toContain(tooltip);
      }
    );
  },
};

export const AriaWiringTriggerElementOverrideTest: Story = {
  render: () => html`
    <swc-button id="tt-wrong-target">Wrong target</swc-button>
    <swc-button id="tt-correct-target">Correct target</swc-button>
    <swc-tooltip for="tt-wrong-target" placement="top">
      Tooltip text
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const wrongTarget = canvasElement.querySelector(
      '#tt-wrong-target'
    ) as Button;
    const correctTarget = canvasElement.querySelector(
      '#tt-correct-target'
    ) as Button;
    await wrongTarget.updateComplete;
    await correctTarget.updateComplete;
    const wrongInner = wrongTarget.shadowRoot?.querySelector('button') ?? null;
    const correctInner =
      correctTarget.shadowRoot?.querySelector('button') ?? null;

    await step(
      'routes ARIA wiring to the triggerElement target instead of the for target',
      async () => {
        tooltip.triggerElement = correctTarget as HTMLElement;
        tooltip.open = true;
        await tooltip.updateComplete;

        expect(
          correctInner?.ariaDescribedByElements ?? [],
          'correct target inner button receives ariaDescribedByElements'
        ).toContain(tooltip);

        expect(
          wrongInner?.ariaDescribedByElements ?? [],
          'for target inner button does not receive ariaDescribedByElements when triggerElement is set'
        ).not.toContain(tooltip);
      }
    );
  },
};

export const TriggerElementHoverTest: Story = {
  render: () => html`
    <swc-button id="tt-te-hover">Hover me</swc-button>
    <swc-tooltip placement="top" delay="0">
      Wired via triggerElement, no for attribute
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector('#tt-te-hover') as Button;
    await trigger.updateComplete;
    const innerButton = trigger.shadowRoot?.querySelector('button') ?? null;
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'wires HoverController when triggerElement is set without a for attribute',
      async () => {
        tooltip.triggerElement = trigger;
        await tooltip.updateComplete;
        await hoverOpen(trigger, tooltip);
        expect(tooltip.open, 'tooltip opens on hover via triggerElement').toBe(
          true
        );
      }
    );

    await step('sets ARIA on the inner shadow button', async () => {
      expect(
        innerButton?.ariaDescribedByElements ?? [],
        'inner shadow button receives ariaDescribedByElements via triggerElement wiring'
      ).toContain(tooltip);
    });
  },
};

export const TriggerElementOverridesForHoverTest: Story = {
  render: () => html`
    <swc-button id="tt-te-wrong">Wrong target</swc-button>
    <swc-button id="tt-te-correct">Correct target</swc-button>
    <swc-tooltip for="tt-te-wrong" delay="0" placement="top">
      Should open on correct trigger
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const wrongTrigger = canvasElement.querySelector('#tt-te-wrong') as Button;
    const correctTrigger = canvasElement.querySelector(
      '#tt-te-correct'
    ) as Button;
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'triggerElement overrides for when set — hover wires to the override target',
      async () => {
        tooltip.triggerElement = correctTrigger;
        await tooltip.updateComplete;

        // Hovering the for-target (wrong) should NOT open the tooltip.
        wrongTrigger.dispatchEvent(
          new PointerEvent('pointerenter', { bubbles: false, composed: true })
        );
        await tooltip.updateComplete;
        expect(
          tooltip.open,
          'for target does not open tooltip when triggerElement overrides it'
        ).toBe(false);

        // Hovering the triggerElement target should open it.
        await hoverOpen(correctTrigger, tooltip);
        expect(tooltip.open, 'triggerElement target opens the tooltip').toBe(
          true
        );

        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};

export const AriaWiringNoTriggerTest: Story = {
  render: () => html`
    <swc-tooltip placement="top">Standalone tooltip</swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'opens without throwing when no for attribute or triggerElement is set',
      async () => {
        let threw = false;
        try {
          tooltip.open = true;
          await tooltip.updateComplete;
        } catch {
          threw = true;
        }
        expect(threw, 'no error thrown when opening without trigger').toBe(
          false
        );
        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};

export const AriaWiringManualModeTest: Story = {
  render: () => html`
    <swc-button id="tt-manual-trigger">Save</swc-button>
    <swc-tooltip for="tt-manual-trigger" manual placement="top">
      Consumer-controlled tooltip
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const trigger = canvasElement.querySelector('#tt-manual-trigger') as Button;
    await trigger.updateComplete;
    const innerButton = trigger.shadowRoot?.querySelector('button') ?? null;

    await step(
      'wires ariaDescribedByElements even when manual mode is active',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;

        const elements = innerButton?.ariaDescribedByElements ?? [];
        expect(
          elements,
          'ariaDescribedByElements is set on inner button even in manual mode'
        ).toContain(tooltip);
      }
    );
  },
};

export const AttributeRemovalResetsTest: Story = {
  render: () => html`
    <swc-tooltip>Tooltip text</swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const el = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const cases: [string, string, string, unknown][] = [
      ['variant', 'negative', 'variant', 'neutral'],
      ['placement', 'bottom', 'placement', 'top'],
    ];

    for (const [attribute, value, property, defaultValue] of cases) {
      await step(
        `resets ${attribute} to its default without a warning when removed`,
        () =>
          withWarningSpy(async (warnCalls) => {
            el.setAttribute(attribute, value);
            await el.updateComplete;
            el.removeAttribute(attribute);
            await el.updateComplete;

            expect(
              (el as unknown as Record<string, unknown>)[property],
              `${property} after removal`
            ).toBe(defaultValue);
            expect(warnCalls.length, 'no warning when unset').toBe(0);
          })
      );
    }
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: ARIA wiring — labeling attribute
// ──────────────────────────────────────────────────────────────

export const AriaWiringLabelingTest: Story = {
  render: () => html`
    <swc-button id="tt-labeling-trigger" accessible-label="Favorite">
      ★
    </swc-button>
    <swc-tooltip for="tt-labeling-trigger" labeling placement="top">
      Favorite
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const trigger = canvasElement.querySelector(
      '#tt-labeling-trigger'
    ) as Button;
    await trigger.updateComplete;
    const innerButton = trigger.shadowRoot?.querySelector('button') ?? null;

    await step(
      'sets ariaLabelledByElements (not ariaDescribedByElements) on inner button when labeling is set',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;

        expect(
          innerButton?.ariaLabelledByElements ?? [],
          'inner button ariaLabelledByElements contains tooltip when labeling is set'
        ).toContain(tooltip);

        expect(
          innerButton?.ariaDescribedByElements ?? [],
          'inner button ariaDescribedByElements does not contain tooltip when labeling is set'
        ).not.toContain(tooltip);
      }
    );

    await step(
      'clears ariaLabelledByElements from inner button when closed',
      async () => {
        tooltip.open = false;
        await tooltip.updateComplete;

        expect(
          innerButton?.ariaLabelledByElements ?? [],
          'inner button ariaLabelledByElements no longer contains tooltip after close'
        ).not.toContain(tooltip);
      }
    );

    await step(
      'switches to ariaDescribedByElements on inner button when labeling is removed while open',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;

        tooltip.labeling = false;
        await tooltip.updateComplete;

        expect(
          innerButton?.ariaDescribedByElements ?? [],
          'inner button ariaDescribedByElements contains tooltip after labeling removed'
        ).toContain(tooltip);

        expect(
          innerButton?.ariaLabelledByElements ?? [],
          'inner button ariaLabelledByElements does not contain tooltip after labeling removed'
        ).not.toContain(tooltip);

        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Variants / States
// ──────────────────────────────────────────────────────────────

export const EscapeClosesTest: Story = {
  render: () => html`
    <swc-button id="tt-escape-trigger">Open</swc-button>
    <swc-tooltip for="tt-escape-trigger" placement="top">
      Press Escape to close
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step('closes the open tooltip when Escape is pressed', async () => {
      await openTooltip(tooltip);
      expect(tooltip.open, 'tooltip is open before Escape').toBe(true);

      // Synthetic (untrusted) Escape closes via the JS `handleKeyDown` handler,
      // not the native popover Escape (which needs trusted input; that path is
      // covered by the trusted-Escape test in tooltip.a11y.spec.ts). That handler
      // is also what a `manual` tooltip would rely on, since manual popovers get
      // no native light-dismiss.
      await userEvent.keyboard('{Escape}');
      await waitFor(
        () => expect(tooltip.matches(':popover-open')).toBe(false),
        { timeout: 1000 }
      );
      expect(tooltip.open, 'tooltip is closed after Escape').toBe(false);
    });
  },
};

export const VariantsTest: Story = {
  ...Variants,
  play: async ({ canvasElement, step }) => {
    await step('renders all valid tooltip variants', async () => {
      for (const variant of TOOLTIP_VARIANTS) {
        const tooltip = canvasElement.querySelector(
          `swc-tooltip[variant="${variant}"]`
        ) as Tooltip | null;
        expect(
          tooltip,
          `tooltip with variant="${variant}" is rendered`
        ).toBeTruthy();
        await tooltip?.updateComplete;
        expect(
          tooltip?.variant,
          `tooltip variant property is "${variant}"`
        ).toBe(variant);
      }
    });

    // Open each variant in turn via focus. `popover="manual"` drops the native
    // auto-dismiss, but the single-open singleton closes the previous tooltip
    // when the next opens, so only one is open at a time; each assertion checks
    // the tooltip it just opened.
    const variants = [...TOOLTIP_VARIANTS];
    const buttons = [
      ...canvasElement.querySelectorAll('swc-button'),
    ] as HTMLElement[];
    const tooltips = [
      ...canvasElement.querySelectorAll('swc-tooltip'),
    ] as Tooltip[];
    for (let i = 0; i < variants.length; i++) {
      await step(`opens ${variants[i]} variant tooltip via focus`, async () => {
        await focusOpen(buttons[i], tooltips[i]);
      });
    }
  },
};

export const PlacementsTest: Story = {
  ...Placements,
  play: async ({ canvasElement, step }) => {
    await step('renders all valid placement values', async () => {
      const tooltips = await getComponents<Tooltip>(
        canvasElement,
        'swc-tooltip'
      );
      for (const placement of TOOLTIP_PLACEMENTS) {
        const tooltip = tooltips.find((t) => t.placement === placement);
        expect(
          tooltip,
          `tooltip with placement="${placement}" is rendered`
        ).toBeTruthy();
      }
    });

    // Open each placement in turn via focus. DOM render order: top → right → end → bottom → left → start.
    // Each assertion only checks the tooltip it just opened; with
    // popover="manual" tooltips no longer auto-dismiss one another.
    const placementOrder = ['top', 'right', 'end', 'bottom', 'left', 'start'];
    const buttons = [
      ...canvasElement.querySelectorAll('swc-button'),
    ] as HTMLElement[];
    const tooltips = [
      ...canvasElement.querySelectorAll('swc-tooltip'),
    ] as Tooltip[];
    for (let i = 0; i < placementOrder.length; i++) {
      await step(
        `opens ${placementOrder[i]} placement tooltip via focus`,
        async () => {
          await focusOpen(buttons[i], tooltips[i]);
        }
      );
    }
  },
};

// ──────────────────────────────────────────────────────────────
// VRT: Visual regression tests
// ──────────────────────────────────────────────────────────────

export const ForcedColorsOpenTest: Story = {
  render: () => html`
    <swc-button id="tt-forced-colors-trigger">Action</swc-button>
    <swc-tooltip for="tt-forced-colors-trigger" placement="top">
      Save your changes
    </swc-tooltip>
  `,
  parameters: {
    chromatic: { forcedColors: 'active' },
  },
  play: async ({ canvasElement }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    await openTooltip(tooltip);
  },
};

export const CJKLineHeightTest: Story = {
  render: () => html`
    <swc-button id="tt-cjk-trigger">Action</swc-button>
    <swc-tooltip for="tt-cjk-trigger" placement="top" lang="ja">
      変更内容を保存する
    </swc-tooltip>
  `,
  play: async ({ canvasElement }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    await openTooltip(tooltip);
  },
};

export const LogicalPlacementRTLTest: Story = {
  render: () => html`
    <swc-button id="tt-rtl-trigger">Action</swc-button>
    <swc-tooltip for="tt-rtl-trigger" placement="start" dir="rtl">
      Appears at start (right in RTL)
    </swc-tooltip>
  `,
  play: async ({ canvasElement }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    await openTooltip(tooltip);
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Dev mode warnings
// ──────────────────────────────────────────────────────────────

// ──────────────────────────────────────────────────────────────
// TEST: HoverController integration
// ──────────────────────────────────────────────────────────────

export const HoverCloseBaseline: Story = {
  render: () => html`
    <p>
      Hover the button, then move away without clicking. The tooltip should
      close after 300 ms. Keyboard focus intentionally keeps it open until focus
      leaves.
    </p>
    <swc-button id="tooltip-close-baseline">Immediate tooltip</swc-button>
    <swc-tooltip for="tooltip-close-baseline" delay="0">
      This tooltip should close when you leave
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = await getComponent<HTMLElement>(
      canvasElement,
      '#tooltip-close-baseline'
    );
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step('Open on pointer hover without keyboard focus', async () => {
      trigger.dispatchEvent(new PointerEvent('pointerenter'));
      await waitFor(() => expect(tooltip.matches(':popover-open')).toBe(true));
    });

    await step('Leave and confirm the tooltip closes', async () => {
      trigger.dispatchEvent(new PointerEvent('pointerleave'));
      await waitFor(() => expect(tooltip.matches(':popover-open')).toBe(false));
    });
  },
  parameters: { flexLayout: 'column-stretch', autoplay: true },
};
HoverCloseBaseline.storyName = 'Hover close baseline';

export const ClosesAfterCrossingAnotherTrigger: Story = {
  render: () => html`
    <p>
      The play function runs the sequence automatically. To repeat it manually,
      reload this story and follow these steps without clicking.
    </p>
    <ol>
      <li>Hover A to open its immediate tooltip.</li>
      <li>Move onto B within 300 ms of leaving A.</li>
      <li>Move away from B before its 1500 ms opening delay expires.</li>
    </ol>
    <div>
      <swc-button id="tooltip-stuck-a">A: delay 0 ms</swc-button>
      <swc-tooltip for="tooltip-stuck-a" delay="0">
        A should not still be visible after you leave both buttons
      </swc-tooltip>
      <swc-button id="tooltip-stuck-b">B: delay 1500 ms</swc-button>
      <swc-tooltip for="tooltip-stuck-b" delay="1500">
        B should not open during this sequence
      </swc-tooltip>
    </div>
    <output role="status">Waiting for the reproduction to run.</output>
  `,
  play: async ({ canvasElement, step }) => {
    const triggerA = await getComponent<HTMLElement>(
      canvasElement,
      '#tooltip-stuck-a'
    );
    const triggerB = await getComponent<HTMLElement>(
      canvasElement,
      '#tooltip-stuck-b'
    );
    const tooltipA = await getComponent<Tooltip>(
      canvasElement,
      'swc-tooltip[for="tooltip-stuck-a"]'
    );
    const tooltipB = await getComponent<Tooltip>(
      canvasElement,
      'swc-tooltip[for="tooltip-stuck-b"]'
    );
    const status = await getComponent<HTMLElement>(canvasElement, 'output');

    await step('Start with cold shared hover state', async () => {
      // Other stories may have warmed this document. Wait for the controller
      // to reset its shared state before exercising the cold-start path.
      const warmStateKey = Symbol.for('swc-hover-state:swc-tooltip');
      const storyDocument = canvasElement.ownerDocument as Document & {
        [warmStateKey]?: { readonly isWarm: boolean };
      };
      triggerA.dispatchEvent(new PointerEvent('pointerleave'));
      await waitFor(() =>
        expect(storyDocument[warmStateKey]?.isWarm).toBe(false)
      );
    });

    await step('Hover A until its immediate tooltip is visible', async () => {
      triggerA.dispatchEvent(new PointerEvent('pointerenter'));
      await waitFor(() => expect(tooltipA.matches(':popover-open')).toBe(true));
    });

    await step(
      'Cross B briefly, then confirm A closes without B opening',
      async () => {
        triggerA.dispatchEvent(new PointerEvent('pointerleave'));
        triggerB.dispatchEvent(new PointerEvent('pointerenter'));
        triggerB.dispatchEvent(new PointerEvent('pointerleave'));
        status.textContent = 'Waiting for tooltip A to close.';
        await waitFor(() =>
          expect(tooltipA.matches(':popover-open'), 'tooltip A is closed').toBe(
            false
          )
        );
        expect(tooltipB.matches(':popover-open'), 'tooltip B is closed').toBe(
          false
        );
        status.textContent = 'Both tooltips closed after leaving the triggers.';
      }
    );
  },
  parameters: { flexLayout: 'column-stretch', autoplay: true },
};
ClosesAfterCrossingAnotherTrigger.storyName =
  'Closes after crossing another trigger';

export const HoverOpensTest: Story = {
  render: () => html`
    <swc-button id="tt-hover-trigger">Hover me</swc-button>
    <swc-tooltip for="tt-hover-trigger" delay="0" placement="top">
      Appears on hover
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector('#tt-hover-trigger') as Button;
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step('opens the tooltip on hover', async () => {
      await hoverOpen(trigger, tooltip);
      expect(tooltip.open, 'tooltip is open after hover').toBe(true);
    });
  },
};

export const FocusOpensTest: Story = {
  render: () => html`
    <swc-button id="tt-focus-trigger">Focus me</swc-button>
    <swc-tooltip for="tt-focus-trigger" placement="top">
      Appears on focus
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector('#tt-focus-trigger') as Button;
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'opens the tooltip immediately when the trigger receives keyboard focus',
      async () => {
        await focusOpen(trigger, tooltip);
        expect(tooltip.open, 'tooltip is open after focus').toBe(true);
      }
    );

    await step('closes the tooltip when focus leaves the trigger', async () => {
      await focusClose(trigger, tooltip);
      expect(tooltip.open, 'tooltip is closed after blur').toBe(false);
    });
  },
};

export const DisabledPreventsHoverTest: Story = {
  render: () => html`
    <swc-button id="tt-disabled-trigger">Hover me</swc-button>
    <swc-tooltip for="tt-disabled-trigger" delay="0" disabled placement="top">
      Should not appear
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#tt-disabled-trigger'
    ) as Button;
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'does not open the tooltip when disabled and trigger is hovered',
      async () => {
        trigger.dispatchEvent(
          new PointerEvent('pointerenter', { bubbles: false, composed: true })
        );
        await tooltip.updateComplete;
        expect(tooltip.open, 'tooltip remains closed when disabled').toBe(
          false
        );
      }
    );
  },
};

export const DisabledPreventsProgrammaticOpenTest: Story = {
  render: () => html`
    <swc-button id="tt-disabled-open-trigger">Action</swc-button>
    <swc-tooltip for="tt-disabled-open-trigger" disabled placement="top">
      Should not appear
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'setting open = true while disabled does not open the tooltip',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;
        expect(
          tooltip.open,
          'disabled takes priority: open reverts to false'
        ).toBe(false);
        expect(
          tooltip.matches(':popover-open'),
          'tooltip does not enter the top layer when disabled'
        ).toBe(false);
        expect(
          tooltip.hasAttribute('open'),
          'open attribute does not reflect true when disabled'
        ).toBe(false);
      }
    );

    await step('enabling then setting open = true opens normally', async () => {
      tooltip.disabled = false;
      await tooltip.updateComplete;
      tooltip.open = true;
      await waitFor(
        () =>
          expect(
            tooltip.matches(':popover-open'),
            'tooltip opens once enabled'
          ).toBe(true),
        { timeout: 1000 }
      );

      tooltip.open = false;
      await tooltip.updateComplete;
    });

    await step('disabling while open closes the tooltip', async () => {
      tooltip.open = true;
      await waitFor(() => expect(tooltip.matches(':popover-open')).toBe(true), {
        timeout: 1000,
      });

      tooltip.disabled = true;
      await tooltip.updateComplete;
      expect(
        tooltip.open,
        'open reverts to false when disabled is set while open'
      ).toBe(false);
    });
  },
};

export const ManualPreventsHoverTest: Story = {
  render: () => html`
    <swc-button id="tt-manual-hover-trigger">Hover me</swc-button>
    <swc-tooltip for="tt-manual-hover-trigger" delay="0" manual placement="top">
      Manual tooltip
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const trigger = canvasElement.querySelector(
      '#tt-manual-hover-trigger'
    ) as Button;
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'does not open the tooltip on hover when manual mode is active',
      async () => {
        trigger.dispatchEvent(
          new PointerEvent('pointerenter', { bubbles: false, composed: true })
        );
        await tooltip.updateComplete;
        expect(tooltip.open, 'tooltip remains closed in manual mode').toBe(
          false
        );
      }
    );

    await step(
      'opens when open is set directly even in manual mode',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;
        expect(tooltip.open, 'tooltip opens via property in manual mode').toBe(
          true
        );
        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: PlacementController integration
// ──────────────────────────────────────────────────────────────

export const PlacementControllerTest: Story = {
  render: () => html`
    <div style="display: flex; justify-content: center; padding: 120px;">
      <swc-button id="tt-placement-trigger">Trigger</swc-button>
    </div>
    <swc-tooltip for="tt-placement-trigger" placement="top">
      Positioned by PlacementController
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'applies translate positioning via PlacementController when opened',
      async () => {
        tooltip.open = true;
        // Poll for the popover-open state rather than waiting for swc-open:
        // beforetoggle timing varies across browsers in headless CI.
        await waitFor(
          () =>
            expect(
              tooltip.matches(':popover-open'),
              'tooltip entered the top layer'
            ).toBe(true),
          { timeout: 1000 }
        );

        // PlacementController is async; poll until it has applied positioning.
        await waitFor(
          () =>
            expect(
              tooltip.style.translate,
              'PlacementController applied a translate value'
            ).toBeTruthy(),
          { timeout: 1000 }
        );
      }
    );

    await step(
      'sets the actual-placement attribute to a valid physical side',
      async () => {
        await waitFor(
          () =>
            expect(
              ['top', 'bottom', 'left', 'right'],
              'actual-placement attribute reflects a valid physical side'
            ).toContain(tooltip.getAttribute('actual-placement')),
          { timeout: 1000 }
        );
      }
    );

    await step('positions the tip element via arrow middleware', async () => {
      // The arrow middleware writes translate on the tip span so the tip
      // tracks the trigger center independently of any cross-axis shift.
      const tip = tooltip.shadowRoot?.querySelector(
        '.swc-Tooltip-tip'
      ) as HTMLElement | null;
      await waitFor(
        () =>
          expect(
            tip?.style.translate,
            'arrow middleware set translate on .swc-Tooltip-tip'
          ).toBeTruthy(),
        { timeout: 1000 }
      );
    });

    await step('clears the inline position styles when closed', async () => {
      const tip = tooltip.shadowRoot?.querySelector(
        '.swc-Tooltip-tip'
      ) as HTMLElement | null;

      tooltip.open = false;

      // Poll for the bubble translate to clear rather than waiting for
      // swc-after-close: Firefox specifically in CI may not fire transitionend for
      // transition-behavior:allow-discrete discrete properties, which would
      // cause an unbounded hang if we waitForEvent('swc-after-close').
      await waitFor(
        () =>
          expect(
            tooltip.style.translate,
            'bubble translate is cleared after close'
          ).toBeFalsy(),
        { timeout: 2000 }
      );
      // The rest is cleared in the same call, so no more polling is needed.
      for (const property of [
        'top',
        'left',
        'translate',
        '--swc-placement-available-width',
        '--swc-placement-available-height',
      ]) {
        expect(
          tooltip.style.getPropertyValue(property),
          `bubble ${property} is cleared after close`
        ).toBe('');
      }
      for (const property of ['top', 'left', 'translate']) {
        expect(
          tip?.style.getPropertyValue(property),
          `tip ${property} is cleared after close`
        ).toBe('');
      }
      expect(
        tooltip.style.getPropertyValue('--_swc-tooltip-animation-distance'),
        'the tooltip keeps its own inline animation distance'
      ).toBe('4px');
    });

    await step(
      'uses the updated requested placement when consumer changes placement before reopening',
      async () => {
        // Consumer explicitly requests a different side.
        tooltip.placement = 'bottom';
        await tooltip.updateComplete;

        await openTooltip(tooltip);

        // PlacementController should rerun with the new requested placement.
        await waitFor(
          () =>
            expect(
              tooltip.style.translate,
              'PlacementController positioned tooltip for the new placement'
            ).toBeTruthy(),
          { timeout: 1000 }
        );

        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Shadow root scoping
// ──────────────────────────────────────────────────────────────

export const ShadowRootScopeTest: Story = {
  // Render an empty host; the shadow root and its contents are built in the
  // play function so getRootNode() on the tooltip returns the shadow root.
  render: () => html`
    <div id="shadow-root-host"></div>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector(
      '#shadow-root-host'
    ) as HTMLDivElement;
    const shadow = host.attachShadow({ mode: 'open' });

    const trigger = document.createElement('button');
    trigger.id = 'sr-trigger';
    trigger.textContent = 'Trigger';

    const tooltip = document.createElement('swc-tooltip') as Tooltip;
    tooltip.setAttribute('placement', 'top');
    tooltip.textContent = 'Shadow-scoped tooltip';

    shadow.append(trigger, tooltip);

    // Set 'for' after connecting so getRootNode() returns the shadow root when
    // the first updated() resolves the trigger via getRootNode().getElementById.
    tooltip.for = 'sr-trigger';
    await tooltip.updateComplete;

    await step(
      'resolves the trigger via getRootNode() scoped to the shadow root',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;

        expect(
          trigger.ariaDescribedByElements ?? [],
          'native trigger inside shadow root receives ariaDescribedByElements wiring'
        ).toContain(tooltip);

        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};

export const ForIdNotFoundWarningTest: Story = {
  render: () => html`
    <swc-tooltip for="does-not-exist" placement="top">Tooltip</swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'warns in DEBUG mode when the for attribute does not resolve to an element',
      () =>
        withWarningSpy(async (warnCalls) => {
          tooltip.open = true;
          await tooltip.updateComplete;
          tooltip.open = false;
          await tooltip.updateComplete;

          expect(
            warnCalls.length,
            'at least one warning is emitted for unresolved for attribute'
          ).toBeGreaterThan(0);
          expect(
            String(warnCalls[0]?.[1] ?? ''),
            'warning message references the for attribute value'
          ).toContain('does-not-exist');
        })
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: actual-placement attribute — flip
// ──────────────────────────────────────────────────────────────

export const ActualPlacementFlipTest: Story = {
  // The trigger is pinned to the top of the viewport with position:fixed so
  // there is no room above for a placement="top" tooltip. Floating UI's flip
  // middleware will resolve to "bottom" and onPlacementChange should write
  // actual-placement="bottom" via setAttribute.
  render: () => html`
    <div
      style="position: fixed; top: 0; left: 50%; transform: translateX(-50%); z-index: 100;"
    >
      <swc-button id="tt-flip-btn">Trigger</swc-button>
      <swc-tooltip for="tt-flip-btn" placement="top">
        Tooltip that flips to bottom
      </swc-tooltip>
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'sets actual-placement to the flipped side when placement="top" but there is no room above',
      async () => {
        tooltip.open = true;

        // Poll until onPlacementChange has written the flipped side. The initial
        // setAttribute in updated() sets "top"; computePlacement() is async and
        // overwrites it once Floating UI resolves the flip.
        await waitFor(
          () =>
            expect(
              tooltip.getAttribute('actual-placement'),
              'actual-placement reflects the flipped physical side'
            ).toBe('bottom'),
          { timeout: 2000 }
        );

        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: long, wrapping content is kept within the viewport edge
// ──────────────────────────────────────────────────────────────

// The trigger is pinned to the top-right corner with position:fixed. A bubble
// centered on an edge-pinned trigger would overflow the right edge regardless of
// viewport size, so the shift middleware always has a real collision to resolve
// — unlike a centered trigger, where the assertion would pass trivially in a
// large viewport. placement="bottom" leaves vertical room (trigger at the top),
// keeping the test focused on the horizontal shift driven by the wide content.
export const LongContentPlacementTest: Story = {
  render: () => html`
    <div style="position: fixed; top: 0; right: 0;">
      <swc-button id="tt-long-trigger">Trigger</swc-button>
    </div>
    <swc-tooltip for="tt-long-trigger" placement="bottom">
      This tooltip contains an unusually long descriptive message that wraps
      across multiple lines; with the trigger pinned to the top-right corner the
      shift middleware must pull the wide bubble back so it stays within the
      right viewport edge.
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const trigger = canvasElement.querySelector('#tt-long-trigger')!;

    await step('size middleware runs against the wrapped content', async () => {
      await openTooltip(tooltip);

      await waitFor(
        () =>
          expect(
            tooltip.style.translate,
            'PlacementController applied a translate value'
          ).toBeTruthy(),
        { timeout: 1000 }
      );
      // Presence of the available-space custom property confirms autoUpdate
      // ran the size middleware against the rendered (wrapped) content.
      expect(
        tooltip.style.getPropertyValue('--swc-placement-available-width'),
        'size middleware set --swc-placement-available-width'
      ).toBeTruthy();
    });

    await step(
      'shift pulls a would-overflow bubble back within the right edge',
      async () => {
        const triggerRect = trigger.getBoundingClientRect();
        const rect = tooltip.getBoundingClientRect();
        const triggerCenterX = triggerRect.left + triggerRect.width / 2;

        // Precondition: a bubble centered on this edge-pinned trigger WOULD
        // overflow the right edge. This guards the test against silently
        // becoming trivial — if there is no collision for shift to resolve
        // (e.g. the trigger is no longer at the edge), fail loudly here rather
        // than passing a meaningless in-bounds check below.
        const unshiftedRight = triggerCenterX + rect.width / 2;
        expect(
          unshiftedRight,
          'an un-shifted bubble would overflow the right edge (collision exists)'
        ).toBeGreaterThan(window.innerWidth);

        // The shift middleware must keep the actual bubble within the viewport.
        // A 1px tolerance absorbs subpixel rounding from Floating UI.
        expect(
          rect.right,
          'shift keeps the bubble within the right edge'
        ).toBeLessThanOrEqual(window.innerWidth + 1);
        expect(
          rect.left,
          'bubble does not overflow the left edge'
        ).toBeGreaterThanOrEqual(-1);

        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: actual-placement is set before showPopover (@starting-style)
// ──────────────────────────────────────────────────────────────

export const ActualPlacementBeforeShowTest: Story = {
  render: () => html`
    <div style="display: flex; justify-content: center; padding: 120px;">
      <swc-button id="tt-sync-trigger">Trigger</swc-button>
    </div>
    <swc-tooltip for="tt-sync-trigger" placement="top">
      Animates from the correct direction on first open
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step(
      'sets actual-placement before showPopover so @starting-style has a direction',
      async () => {
        // Capture the attribute value at the exact moment the popover is shown.
        // The browser locks in @starting-style at showPopover(), so the
        // direction-bearing attribute must already be present. PlacementController
        // also writes actual-placement, but asynchronously (after showPopover),
        // so this guards that the synchronous declared-side write in updated()
        // is not lost — without it, the entrance animation has no direction.
        let placementAtShow: string | null = 'show-not-called';
        const originalShowPopover = tooltip.showPopover;
        tooltip.showPopover = function (this: Tooltip): void {
          placementAtShow = this.getAttribute('actual-placement');
          originalShowPopover.call(this);
        };

        tooltip.open = true;
        await tooltip.updateComplete;

        expect(
          placementAtShow,
          'actual-placement reflects the declared physical side at showPopover() time'
        ).toBe('top');

        tooltip.showPopover = originalShowPopover;
        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Coexistence with an open popover (popover="manual")
// ──────────────────────────────────────────────────────────────

// A `<swc-popover>` surface is a `<div popover="auto">`, which light-dismisses
// every other open auto popover the moment another auto popover opens. Tooltip
// uses `popover="manual"` precisely so a hover tooltip does not join that group:
// opening a tooltip must not tear down a popover the user is working in, and
// opening a popover must not dismiss a visible tooltip. These two stories guard
// both directions; a regression to `popover="auto"` on Tooltip fails them.

export const CoexistsTooltipOpenedOverPopoverTest: Story = {
  render: () => html`
    <button id="tt-coexist-popover-trigger">Open popover</button>
    <swc-popover for="tt-coexist-popover-trigger">Popover content</swc-popover>
    <swc-button id="tt-coexist-tooltip-trigger">Hover me</swc-button>
    <swc-tooltip for="tt-coexist-tooltip-trigger" delay="0" placement="top">
      Tooltip text
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const popover = await getComponent<Popover>(canvasElement, 'swc-popover');
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const popoverTrigger = canvasElement.querySelector(
      '#tt-coexist-popover-trigger'
    ) as HTMLButtonElement;
    const tooltipTrigger = canvasElement.querySelector(
      '#tt-coexist-tooltip-trigger'
    ) as Button;
    await popover.updateComplete;

    await step('opens the popover via its trigger', async () => {
      await userEvent.click(popoverTrigger);
      await waitFor(() => expect(popover.open).toBe(true), { timeout: 1000 });
    });

    await step(
      'hovering a tooltip trigger opens the tooltip without dismissing the popover',
      async () => {
        // pointerenter (not pointerdown/click), so this is not an outside-press
        // that would light-dismiss the popover; the only thing that could close
        // it is the tooltip joining the auto popover group, which manual avoids.
        await hoverOpen(tooltipTrigger, tooltip);
        expect(tooltip.open, 'tooltip is open after hover').toBe(true);
        expect(
          tooltip.matches(':popover-open'),
          'tooltip is in the top layer'
        ).toBe(true);
        // `popover.open` is Popover's reconciled source of truth: if the inner
        // `<div popover="auto">` surface were light-dismissed, its `toggle`
        // event would sync `open` back to false. It staying true means the
        // surface is genuinely still shown. (`:popover-open` matches the inner
        // surface, not the `swc-popover` host, so it is not asserted here.)
        expect(
          popover.open,
          'popover stays open while the tooltip is shown'
        ).toBe(true);
      }
    );
  },
};

export const CoexistsPopoverOpenedOverTooltipTest: Story = {
  render: () => html`
    <button id="tt-coexist2-popover-trigger">Open popover</button>
    <swc-popover for="tt-coexist2-popover-trigger">Popover content</swc-popover>
    <swc-button id="tt-coexist2-tooltip-trigger">Trigger</swc-button>
    <swc-tooltip for="tt-coexist2-tooltip-trigger" placement="top">
      Tooltip text
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const popover = await getComponent<Popover>(canvasElement, 'swc-popover');
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const popoverTrigger = canvasElement.querySelector(
      '#tt-coexist2-popover-trigger'
    ) as HTMLButtonElement;
    await popover.updateComplete;

    await step('shows the tooltip first', async () => {
      // Open programmatically so the assertion isolates the popover-open path
      // from hover/focus timing.
      await openTooltip(tooltip);
      expect(tooltip.open, 'tooltip is open').toBe(true);
    });

    await step(
      'opening a popover does not dismiss the visible tooltip',
      async () => {
        await userEvent.click(popoverTrigger);
        await waitFor(() => expect(popover.open).toBe(true), { timeout: 1000 });
        expect(
          tooltip.open,
          'manual tooltip is untouched by the auto popover opening'
        ).toBe(true);
        expect(
          tooltip.matches(':popover-open'),
          'tooltip stays in the top layer'
        ).toBe(true);
      }
    );
  },
};

// The realistic case: a tooltip on a control that lives *inside* the popover's
// slotted content. The tooltip trigger is a DOM descendant of the open popover,
// so hovering it must show the tooltip without collapsing the popover it sits
// in. With popover="manual" the tooltip never joins the popover's auto group.
export const CoexistsTooltipInsidePopoverTest: Story = {
  render: () => html`
    <button id="tt-inside-popover-trigger">Open popover</button>
    <swc-popover for="tt-inside-popover-trigger">
      <swc-button id="tt-inside-tooltip-trigger">Hover me</swc-button>
      <swc-tooltip for="tt-inside-tooltip-trigger" delay="0" placement="top">
        Tooltip text
      </swc-tooltip>
    </swc-popover>
  `,
  play: async ({ canvasElement, step }) => {
    const popover = await getComponent<Popover>(canvasElement, 'swc-popover');
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const popoverTrigger = canvasElement.querySelector(
      '#tt-inside-popover-trigger'
    ) as HTMLButtonElement;
    await popover.updateComplete;

    await step('opens the popover via its trigger', async () => {
      await userEvent.click(popoverTrigger);
      await waitFor(() => expect(popover.open).toBe(true), { timeout: 1000 });
    });

    await step(
      'hovering a control inside the popover shows the tooltip and keeps the popover open',
      async () => {
        const innerTrigger = canvasElement.querySelector(
          '#tt-inside-tooltip-trigger'
        ) as Button;
        await hoverOpen(innerTrigger, tooltip);
        expect(tooltip.open, 'tooltip is open after hover').toBe(true);
        expect(
          tooltip.matches(':popover-open'),
          'tooltip is in the top layer'
        ).toBe(true);
        expect(
          popover.open,
          'the popover the tooltip lives in stays open'
        ).toBe(true);
      }
    );
  },
};

// A tooltip on top of a popover is the topmost dismissible, so Escape must close
// the tooltip only. Guards the JS side (stack registration, `isTopDismissible`
// gate, `stopPropagation()`). Synthetic Escape can't drive the popover's native
// dismiss, so the second-Escape leg lives in tooltip.a11y.spec.ts.
export const EscapeClosesTopmostTooltipTest: Story = {
  render: () => html`
    <button id="tt-esc-order-popover-trigger">Open popover</button>
    <swc-popover for="tt-esc-order-popover-trigger">
      Popover content
    </swc-popover>
    <swc-button id="tt-esc-order-tooltip-trigger">Trigger</swc-button>
    <swc-tooltip for="tt-esc-order-tooltip-trigger" placement="top">
      Tooltip text
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const popover = await getComponent<Popover>(canvasElement, 'swc-popover');
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    const popoverTrigger = canvasElement.querySelector(
      '#tt-esc-order-popover-trigger'
    ) as HTMLButtonElement;
    await popover.updateComplete;

    await step('opens the popover, then the tooltip on top of it', async () => {
      await userEvent.click(popoverTrigger);
      await waitFor(() => expect(popover.open).toBe(true), { timeout: 1000 });
      // Opened last, so the tooltip is the topmost dismissible.
      await openTooltip(tooltip);
      expect(tooltip.open, 'tooltip is open').toBe(true);
    });

    await step(
      'Escape closes only the topmost tooltip and leaves the popover open',
      async () => {
        await userEvent.keyboard('{Escape}');
        await waitFor(
          () => expect(tooltip.matches(':popover-open')).toBe(false),
          { timeout: 1000 }
        );
        expect(tooltip.open, 'tooltip closed on Escape').toBe(false);
        expect(
          popover.open,
          'popover is not dismissed by the Escape that closed the tooltip'
        ).toBe(true);
      }
    );
  },
};

// Two sibling tooltips: opening the second must close the first, since
// `popover="manual"` dropped the native auto singleton that used to do this.
export const SingletonClosesPreviousTooltipTest: Story = {
  render: () => html`
    <swc-button id="tt-singleton-trigger-a">First</swc-button>
    <swc-tooltip for="tt-singleton-trigger-a" delay="0" placement="top">
      First tooltip
    </swc-tooltip>
    <swc-button id="tt-singleton-trigger-b">Second</swc-button>
    <swc-tooltip for="tt-singleton-trigger-b" delay="0" placement="top">
      Second tooltip
    </swc-tooltip>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltips = canvasElement.querySelectorAll<Tooltip>('swc-tooltip');
    const [tooltipA, tooltipB] = tooltips;
    const triggerA = canvasElement.querySelector(
      '#tt-singleton-trigger-a'
    ) as Button;
    const triggerB = canvasElement.querySelector(
      '#tt-singleton-trigger-b'
    ) as Button;
    await tooltipA.updateComplete;
    await tooltipB.updateComplete;

    await step(
      'hovering the first trigger opens the first tooltip',
      async () => {
        await hoverOpen(triggerA, tooltipA);
        expect(tooltipA.open, 'first tooltip is open').toBe(true);
      }
    );

    await step('opening the second tooltip closes the first one', async () => {
      await hoverOpen(triggerB, tooltipB);
      expect(tooltipB.open, 'second tooltip is open').toBe(true);
      await waitFor(() => expect(tooltipA.open).toBe(false), {
        timeout: 1000,
      });
      expect(
        tooltipA.matches(':popover-open'),
        'first tooltip left the top layer'
      ).toBe(false);
    });
  },
};

export const SharedOverlayMotionTest: Story = {
  render: () => html`
    <div style="padding: 80px;">
      <button id="motion-trigger">Trigger</button>
      <swc-tooltip for="motion-trigger" placement="top" offset="24">
        Tooltip
      </swc-tooltip>
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');

    await step('resolves the shared 200ms duration and exit easing', () => {
      const style = getComputedStyle(tooltip);
      expect(
        style.transitionDuration,
        'tooltip uses the shared 200ms duration'
      ).toBe('0.2s');
      expect(
        style.transitionTimingFunction,
        'closed tooltip uses the shared ease-in exit curve'
      ).toBe('cubic-bezier(0.5, 0, 1, 1)');
    });

    await step(
      'uses ease on open and the non-default offset as the entrance slide distance',
      async () => {
        tooltip.open = true;
        await tooltip.updateComplete;

        expect(
          getComputedStyle(tooltip).transitionTimingFunction,
          'open tooltip uses the shared ease entrance curve'
        ).toBe('ease');

        const transformTransition = tooltip
          .getAnimations()
          .find(
            (animation): animation is CSSTransition =>
              animation instanceof CSSTransition &&
              animation.transitionProperty === 'transform'
          );
        expect(
          transformTransition,
          'transform entrance transition is running'
        ).toBeDefined();

        const startKeyframe = (
          transformTransition?.effect as KeyframeEffect | null
        )?.getKeyframes()[0];
        expect(
          new DOMMatrix(String(startKeyframe?.transform)).m42,
          'entrance transform starts from the 24px offset rather than the 4px default'
        ).toBe(24);

        tooltip.open = false;
        await tooltip.updateComplete;
      }
    );
  },
};
