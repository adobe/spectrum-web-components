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
import { expect, waitFor } from 'storybook/test';

import type { Button } from '@adobe/spectrum-wc/components/button.js';
import { IllustratedMessage } from '@adobe/spectrum-wc/components/illustrated-message.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/illustrated-message/swc-illustrated-message.js';

import meta, {
  Actions,
  IllustrationAccessibility,
  Orientation,
  Overview,
  Sizes,
} from '../stories/illustrated-message.stories.js';

// This file defines dev-only test stories that reuse the main story metadata.
export default {
  ...meta,
  title: 'Illustrated message/Tests',
  parameters: {
    ...meta.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

// ──────────────────────────────────────────────────────────────
// TEST: Defaults
// ──────────────────────────────────────────────────────────────

export const OverviewTest: Story = {
  ...Overview,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step('confirms heading element lives in light DOM', async () => {
      const headingInLight =
        illustratedMessage.querySelector('[slot="heading"]');
      expect(headingInLight, 'heading element in light DOM').not.toBeNull();

      const headingInShadow = illustratedMessage.shadowRoot?.querySelector(
        'h1, h2, h3, h4, h5, h6'
      );
      expect(headingInShadow, 'no heading element in shadow DOM').toBeNull();
    });
  },
};

export const DefaultValuesTest: Story = {
  render: () => html`
    <swc-illustrated-message></swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step('reflects default size "m" as attribute', async () => {
      expect(illustratedMessage.size, 'default size property').toBe('m');
      expect(
        illustratedMessage.getAttribute('size'),
        'default size attribute'
      ).toBe('m');
    });

    await step(
      'reflects default orientation "vertical" as attribute',
      async () => {
        expect(
          illustratedMessage.orientation,
          'default orientation property'
        ).toBe('vertical');
        expect(
          illustratedMessage.getAttribute('orientation'),
          'default orientation attribute'
        ).toBe('vertical');
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Properties / Attributes
// ──────────────────────────────────────────────────────────────

export const PropertyMutationTest: Story = {
  ...Overview,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step(
      'size reflects to attribute after direct property mutation',
      async () => {
        illustratedMessage.size = 's';
        await illustratedMessage.updateComplete;
        expect(
          illustratedMessage.getAttribute('size'),
          'size attribute reflects "s"'
        ).toBe('s');

        illustratedMessage.size = 'l';
        await illustratedMessage.updateComplete;
        expect(
          illustratedMessage.getAttribute('size'),
          'size attribute reflects "l"'
        ).toBe('l');

        illustratedMessage.size = 'm';
        await illustratedMessage.updateComplete;
        expect(
          illustratedMessage.getAttribute('size'),
          'size attribute restores to "m"'
        ).toBe('m');
      }
    );

    await step(
      'orientation reflects to attribute after direct property mutation',
      async () => {
        illustratedMessage.orientation = 'horizontal';
        await illustratedMessage.updateComplete;
        expect(
          illustratedMessage.getAttribute('orientation'),
          'orientation attribute reflects "horizontal"'
        ).toBe('horizontal');

        illustratedMessage.orientation = 'vertical';
        await illustratedMessage.updateComplete;
        expect(
          illustratedMessage.getAttribute('orientation'),
          'orientation attribute reflects "vertical"'
        ).toBe('vertical');
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Slots
// ──────────────────────────────────────────────────────────────

export const DefaultSlotIllustrationTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <svg
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 160 160"
      >
        <path d="M0 0" />
      </svg>
      <h2 slot="heading">Test heading</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step(
      'displays the illustration assigned to the default slot',
      async () => {
        const slot =
          illustratedMessage.shadowRoot?.querySelector<HTMLSlotElement>(
            'slot:not([name])'
          );
        expect(slot, 'default slot is rendered').toBeTruthy();
        expect(slot?.assignedElements()[0]).toBeInstanceOf(SVGSVGElement);

        const wrapper = illustratedMessage.shadowRoot?.querySelector(
          '.swc-IllustratedMessage-illustration'
        );
        expect(wrapper?.hasAttribute('hidden')).toBe(false);
        expect(getComputedStyle(wrapper!).display).not.toBe('none');
        expect(
          slot?.assignedElements()[0]?.getBoundingClientRect().height
        ).toBeGreaterThan(0);
      }
    );
  },
};

export const IllustrationWrapperCollapsesWhenEmptyTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Heading</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step(
      'hides the illustration wrapper when no illustration is slotted',
      async () => {
        const wrapper = illustratedMessage.shadowRoot?.querySelector(
          '.swc-IllustratedMessage-illustration'
        );
        expect(wrapper?.hasAttribute('hidden'), 'wrapper has [hidden]').toBe(
          true
        );
      }
    );
  },
};

export const DescriptionWrapperCollapsesWhenEmptyTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Heading</h2>
      <swc-button slot="actions">Action</swc-button>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );
    const wrapper = illustratedMessage.shadowRoot?.querySelector<HTMLElement>(
      '.swc-IllustratedMessage-description'
    );

    await step(
      'hides the description wrapper when no description is slotted',
      async () => {
        expect(wrapper?.hasAttribute('hidden'), 'wrapper has [hidden]').toBe(
          true
        );
      }
    );

    await step('adds no extra gap above the actions', async () => {
      const heading = illustratedMessage
        .querySelector('[slot="heading"]')!
        .getBoundingClientRect();
      const actions = illustratedMessage
        .querySelector('[slot="actions"]')!
        .getBoundingClientRect();
      expect(Math.round(actions.top - heading.bottom)).toBe(24);
    });

    await step('shows the wrapper once a description is added', async () => {
      const description = document.createElement('span');
      description.slot = 'description';
      description.textContent = 'Added later.';
      illustratedMessage.append(description);
      // The presence controller updates from a MutationObserver callback.
      await waitFor(() =>
        expect(wrapper?.hasAttribute('hidden'), 'wrapper has [hidden]').toBe(
          false
        )
      );
    });
  },
};

export const DescriptionSlotTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Heading</h2>
      <span slot="description">Description text here.</span>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step(
      'displays content assigned to the description slot',
      async () => {
        const slot =
          illustratedMessage.shadowRoot?.querySelector<HTMLSlotElement>(
            'slot[name="description"]'
          );
        expect(slot, 'description slot is rendered').toBeTruthy();
        const [description] = slot?.assignedElements() ?? [];
        expect(description?.textContent?.trim()).toBe('Description text here.');
        expect(description?.getBoundingClientRect().height).toBeGreaterThan(0);
      }
    );
  },
};

export const HeadingSlotValidElementsTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Heading test</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    for (const tag of ['h2', 'h3', 'h4', 'h5', 'h6'] as const) {
      await step(`does not warn when heading slot contains <${tag}>`, () =>
        withWarningSpy(async (warnCalls) => {
          const heading = document.createElement(tag);
          heading.setAttribute('slot', 'heading');
          heading.textContent = `Heading as ${tag}`;

          illustratedMessage.querySelector('[slot="heading"]')?.remove();
          illustratedMessage.appendChild(heading);
          illustratedMessage.requestUpdate();
          await illustratedMessage.updateComplete;

          expect(warnCalls.length, `no warning for valid <${tag}>`).toBe(0);
        })
      );
    }
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Actions slot
// ──────────────────────────────────────────────────────────────

export const ActionsSizePropagationTest: Story = {
  render: () => html`
    <swc-illustrated-message size="l">
      <h2 slot="heading">Heading</h2>
      <swc-button slot="actions" variant="accent">Browse files</swc-button>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step(
      'propagates initial size to slotted action element',
      async () => {
        const button = illustratedMessage.querySelector('[slot="actions"]');
        expect(button?.getAttribute('size'), 'button size matches "l"').toBe(
          'l'
        );
      }
    );
  },
};

export const ActionsSizeChangeTest: Story = {
  ...Actions,
  play: async ({ canvasElement, step }) => {
    const elements = await getComponents<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );
    expect(elements.length).toBeGreaterThan(0);

    for (const size of IllustratedMessage.VALID_SIZES) {
      await step(
        `propagates size="${size}" to slotted action element`,
        async () => {
          const el = elements.find(
            (item) => item.getAttribute('size') === size
          );
          expect(el, `message with size="${size}"`).toBeDefined();
          const button = el?.querySelector('[slot="actions"]');
          expect(
            button?.getAttribute('size'),
            `button size reflects "${size}"`
          ).toBe(size);
        }
      );
    }

    await step('propagates size to every action example', async () => {
      for (const el of elements) {
        const action = el.querySelector('[slot="actions"]');
        expect(action, 'slotted action is present').not.toBeNull();
        expect(action?.getAttribute('size')).toBe(el.size);
      }
    });

    await step(
      'updates slotted action element when size property changes',
      async () => {
        const first = elements[0];
        const button = first.querySelector('[slot="actions"]');

        for (const size of IllustratedMessage.VALID_SIZES) {
          first.size = size;
          await first.updateComplete;
          expect(
            button?.getAttribute('size'),
            `button size updated to "${size}"`
          ).toBe(size);
        }
      }
    );
  },
};

export const ActionsInvalidSizeTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Heading</h2>
      <swc-button slot="actions" variant="accent">Browse files</swc-button>
      <swc-button slot="actions" variant="secondary">Cancel</swc-button>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );
    const buttons = Array.from(
      illustratedMessage.querySelectorAll<Button>('[slot="actions"]')
    );

    await step(
      'gives slotted actions the default size for an invalid size and warns once',
      () =>
        withWarningSpy(async (warnCalls) => {
          illustratedMessage.setAttribute('size', 'XL');
          await illustratedMessage.updateComplete;
          await Promise.all(buttons.map((button) => button.updateComplete));

          expect(
            illustratedMessage.getAttribute('size'),
            'attribute is kept'
          ).toBe('XL');
          for (const button of buttons) {
            expect(button.getAttribute('size'), 'action gets the default').toBe(
              'm'
            );
          }
          expect(
            warnCalls.every((call) => call[0] === illustratedMessage),
            'only the illustrated message warns'
          ).toBe(true);
          expect(String(warnCalls[0]?.[1] ?? '')).toMatch(/"size".*"XL"/);
        })
    );
  },
};

export const ActionsDynamicSlotTest: Story = {
  render: () => html`
    <swc-illustrated-message size="s">
      <h2 slot="heading">Heading</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step(
      'propagates size to action element added after initial render',
      async () => {
        const actionsSlot =
          illustratedMessage.shadowRoot?.querySelector<HTMLSlotElement>(
            'slot[name="actions"]'
          );
        expect(
          actionsSlot,
          'actions slot must exist in shadow DOM'
        ).not.toBeNull();
        if (!actionsSlot) {
          return;
        }

        const slotChanged = new Promise<void>((resolve) =>
          actionsSlot.addEventListener('slotchange', () => resolve(), {
            once: true,
          })
        );

        const button = document.createElement('swc-button');
        button.setAttribute('slot', 'actions');
        button.setAttribute('variant', 'accent');
        button.textContent = 'Browse files';
        illustratedMessage.appendChild(button);

        await slotChanged;

        expect(
          button.getAttribute('size'),
          'dynamically added button receives current size "s"'
        ).toBe('s');
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Variants / States
// ──────────────────────────────────────────────────────────────

export const SizesTest: Story = {
  ...Sizes,
  play: async ({ canvasElement, step }) => {
    const elements = await getComponents<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step('renders one component per valid size', async () => {
      expect(elements.length, 'number of size variants rendered').toBe(
        IllustratedMessage.VALID_SIZES.length
      );
    });

    await step(
      'each component reflects its size as a property and attribute',
      async () => {
        for (const size of IllustratedMessage.VALID_SIZES) {
          const el = elements.find(
            (item) => item.getAttribute('size') === size
          );
          expect(el, `component with size="${size}"`).not.toBeUndefined();
          expect(el?.size, `size property is "${size}"`).toBe(size);
        }
      }
    );
  },
};

export const OrientationTest: Story = {
  ...Orientation,
  play: async ({ canvasElement, step }) => {
    const elements = await getComponents<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step('renders one component per valid orientation', async () => {
      expect(elements.length, 'number of orientation variants rendered').toBe(
        IllustratedMessage.VALID_ORIENTATIONS.length
      );
    });

    await step(
      'each component reflects its orientation as a property and attribute',
      async () => {
        for (const orientation of IllustratedMessage.VALID_ORIENTATIONS) {
          const el = elements.find(
            (item) => item.getAttribute('orientation') === orientation
          );
          expect(
            el,
            `component with orientation="${orientation}"`
          ).not.toBeUndefined();
          expect(
            el?.orientation,
            `orientation property is "${orientation}"`
          ).toBe(orientation);
        }
      }
    );
  },
};

export const IllustrationAccessibilityTest: Story = {
  ...IllustrationAccessibility,
  play: async ({ canvasElement, step }) => {
    const elements = await getComponents<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step(
      'first component has a decorative illustration (aria-hidden)',
      async () => {
        const [first] = elements;
        const svg = first?.querySelector('svg');
        expect(
          svg?.getAttribute('aria-hidden'),
          'the first illustration is hidden from assistive technology'
        ).toBe('true');
        expect(svg?.hasAttribute('aria-label'), 'and has no name').toBe(false);
      }
    );

    await step(
      'second component has an informative illustration (role="img" + aria-label)',
      async () => {
        const [, second] = elements;
        const informativeSvg = second?.querySelector('svg[role="img"]');
        expect(
          informativeSvg,
          'informative svg with role="img" in second component'
        ).not.toBeNull();
        expect(
          informativeSvg?.getAttribute('aria-label'),
          'informative svg has aria-label'
        ).toBe('Cloud storage illustration');
        expect(
          informativeSvg?.hasAttribute('aria-hidden'),
          'an informative illustration is not hidden'
        ).toBe(false);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Dev mode warnings
// ──────────────────────────────────────────────────────────────

export const ValidSizeNoWarningTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Test</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    for (const size of IllustratedMessage.VALID_SIZES) {
      await step(
        `does not warn and reflects property when size="${size}"`,
        () =>
          withWarningSpy(async (warnCalls) => {
            illustratedMessage.setAttribute('size', size);
            await illustratedMessage.updateComplete;

            expect(warnCalls.length, `no warnings for size="${size}"`).toBe(0);
            expect(
              illustratedMessage.size,
              `size property reflects "${size}"`
            ).toBe(size);
            expect(
              illustratedMessage.getAttribute('size'),
              `size attribute reflects "${size}"`
            ).toBe(size);
          })
      );
    }
  },
};

export const InvalidSizeWarningTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Test</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step('warns when size is set to an invalid value', () =>
      withWarningSpy(async (warnCalls) => {
        illustratedMessage.setAttribute('size', 'xl');
        await illustratedMessage.updateComplete;

        expect(
          warnCalls.length,
          'warning count for invalid size'
        ).toBeGreaterThan(0);
        expect(
          String(warnCalls[0]?.[1] ?? ''),
          'warning message mentions size'
        ).toContain('size');
      })
    );
  },
};

export const ValidOrientationNoWarningTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Test</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    for (const orientation of IllustratedMessage.VALID_ORIENTATIONS) {
      await step(
        `does not warn and reflects property when orientation="${orientation}"`,
        () =>
          withWarningSpy(async (warnCalls) => {
            illustratedMessage.setAttribute('orientation', orientation);
            await illustratedMessage.updateComplete;

            expect(
              warnCalls.length,
              `no warnings for orientation="${orientation}"`
            ).toBe(0);
            expect(
              illustratedMessage.orientation,
              `orientation property reflects "${orientation}"`
            ).toBe(orientation);
            expect(
              illustratedMessage.getAttribute('orientation'),
              `orientation attribute reflects "${orientation}"`
            ).toBe(orientation);
          })
      );
    }
  },
};

export const InvalidOrientationWarningTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Test</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step('warns when orientation is set to an invalid value', () =>
      withWarningSpy(async (warnCalls) => {
        illustratedMessage.setAttribute('orientation', 'diagonal');
        await illustratedMessage.updateComplete;

        expect(
          warnCalls.length,
          'warning count for invalid orientation'
        ).toBeGreaterThan(0);
        expect(
          String(warnCalls[0]?.[1] ?? ''),
          'warning message mentions orientation'
        ).toContain('orientation');
      })
    );
  },
};

export const HeadingSlotInvalidElementWarningTest: Story = {
  parameters: { expectedWarnings: ['SWC-SLOT-CHILD-NOT-ALLOWED'] },
  render: () => html`
    <swc-illustrated-message>
      <div slot="heading">Not a heading</div>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step('warns when heading slot contains a non-heading element', () =>
      withWarningSpy(async (warnCalls) => {
        const headingSlot =
          illustratedMessage.shadowRoot?.querySelector<HTMLSlotElement>(
            'slot[name="heading"]'
          );
        if (!headingSlot) {
          return;
        }

        const slotChanged = new Promise<void>((resolve) =>
          headingSlot.addEventListener('slotchange', () => resolve(), {
            once: true,
          })
        );

        const div = document.createElement('div');
        div.setAttribute('slot', 'heading');
        div.textContent = 'Not a heading';

        illustratedMessage.querySelector('[slot="heading"]')?.remove();
        illustratedMessage.appendChild(div);

        await slotChanged;

        expect(
          warnCalls.length,
          'warning fired for invalid heading slot element'
        ).toBeGreaterThan(0);
        expect(
          String(warnCalls[0]?.[1] ?? ''),
          'warning message mentions heading slot'
        ).toContain('heading');
      })
    );
  },
};

export const HeadingSlotEmptyNoWarningTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">Initial heading</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step('does not warn when heading slot is empty', () =>
      withWarningSpy(async (warnCalls) => {
        const headingSlot =
          illustratedMessage.shadowRoot?.querySelector<HTMLSlotElement>(
            'slot[name="heading"]'
          );
        if (!headingSlot) {
          return;
        }

        const slotChanged = new Promise<void>((resolve) =>
          headingSlot.addEventListener('slotchange', () => resolve(), {
            once: true,
          })
        );

        illustratedMessage.querySelector('[slot="heading"]')?.remove();

        await slotChanged;

        expect(warnCalls.length, 'no warning for empty heading slot').toBe(0);
      })
    );
  },
};

export const HeadingSlotMultipleWarningTest: Story = {
  render: () => html`
    <swc-illustrated-message>
      <h2 slot="heading">First heading</h2>
    </swc-illustrated-message>
  `,
  play: async ({ canvasElement, step }) => {
    const illustratedMessage = await getComponent<IllustratedMessage>(
      canvasElement,
      'swc-illustrated-message'
    );

    await step('warns when the heading slot has more than one element', () =>
      withWarningSpy(async (warnCalls) => {
        const headingSlot =
          illustratedMessage.shadowRoot?.querySelector<HTMLSlotElement>(
            'slot[name="heading"]'
          );
        if (!headingSlot) {
          return;
        }

        const slotChanged = new Promise<void>((resolve) =>
          headingSlot.addEventListener('slotchange', () => resolve(), {
            once: true,
          })
        );

        const second = document.createElement('h2');
        second.setAttribute('slot', 'heading');
        second.textContent = 'Second heading';
        illustratedMessage.appendChild(second);

        await slotChanged;

        expect(
          warnCalls.length,
          'warns for more than one heading element'
        ).toBeGreaterThan(0);
        const message = String(warnCalls[0]?.[1] ?? '');
        expect(message, 'message references a single heading').toContain(
          'single heading'
        );
      })
    );
  },
};
