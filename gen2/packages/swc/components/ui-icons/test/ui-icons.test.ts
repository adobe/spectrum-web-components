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
import { getComponent } from '@swc-test-helpers/dom';
import { expect } from 'storybook/test';

import { UiIcon } from '@adobe/spectrum-wc/components/ui-icons.js';

import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';

import preview from '../../../.storybook/preview';
import type { UiIconName } from '../icon-set.js';
import { UI_ICONS } from '../icon-set.js';
import { meta as storyMeta } from '../stories/ui-icons.stories.js';
import { Overview } from '../stories/ui-icons.stories.js';
import { DIRECTIONAL_UI_ICONS } from '../ui-icon-direction.js';
import type { UiIconArt } from '../ui-icons.types.js';
import { resolveUiIconArt } from '../ui-icons.types.js';

// This file defines dev-only test stories that reuse the main story metadata.
const meta = preview.meta({
  ...storyMeta.input,
  title: 'UI icons/Tests',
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
    const icon = await getComponent<UiIcon>(canvasElement, 'swc-ui-icon');

    await step('renders the requested icon at the default size', async () => {
      expect(icon.icon, 'icon property is "chevron"').toBe('chevron');
      expect(icon.size, 'default size is "m"').toBe('m');
      expect(
        icon.shadowRoot?.querySelector('svg'),
        'renders an svg'
      ).toBeTruthy();
    });
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Properties / Attributes
// ──────────────────────────────────────────────────────────────

export const IconAttributeTest = meta.story({
  render: () => html`
    <swc-ui-icon icon="checkmark" accessible-label="Done"></swc-ui-icon>
  `,
  play: async ({ canvasElement, step }) => {
    const icon = await getComponent<UiIcon>(canvasElement, 'swc-ui-icon');

    await step('renders the svg for the selected icon-set', async () => {
      expect(icon.icon, 'icon property is "checkmark"').toBe('checkmark');
      expect(
        icon.shadowRoot?.querySelector('svg'),
        'renders an svg'
      ).toBeTruthy();
    });
  },
});

export const SizeSelectsStepTest = meta.story({
  render: () => html`
    <swc-ui-icon
      icon="chevron"
      size="xs"
      accessible-label="Chevron"
    ></swc-ui-icon>
  `,
  play: async ({ canvasElement, step }) => {
    const icon = await getComponent<UiIcon>(canvasElement, 'swc-ui-icon');
    const viewBox = () =>
      icon.shadowRoot?.querySelector('svg')?.getAttribute('viewBox') ?? '';

    let extraSmall = '';

    await step('reflects size and renders the xs optical step', async () => {
      expect(icon.getAttribute('size'), 'size attribute is "xs"').toBe('xs');
      extraSmall = viewBox();
      expect(extraSmall, 'xs renders an svg with a viewBox').toBeTruthy();
    });

    await step('a larger size selects a different optical step', async () => {
      icon.size = 'xl';
      await icon.updateComplete;
      const extraLarge = viewBox();
      expect(icon.getAttribute('size'), 'size attribute is "xl"').toBe('xl');
      expect(extraLarge, 'xl renders an svg with a viewBox').toBeTruthy();
      expect(extraLarge, 'xl optical step differs from the xs step').not.toBe(
        extraSmall
      );
    });
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Accessibility (host owns semantics, inherited from IconBase)
// ──────────────────────────────────────────────────────────────

export const LabeledHostAccessibilityTest = meta.story({
  render: () => html`
    <swc-ui-icon icon="chevron" accessible-label="Expand"></swc-ui-icon>
  `,
  play: async ({ canvasElement, step }) => {
    const icon = await getComponent<UiIcon>(canvasElement, 'swc-ui-icon');

    await step('exposes the host as a labeled image', async () => {
      expect(icon.getAttribute('role'), 'host has role="img"').toBe('img');
      expect(
        icon.getAttribute('aria-label'),
        'host aria-label matches accessibleLabel'
      ).toBe('Expand');
      expect(
        icon.hasAttribute('aria-hidden'),
        'labeled host is not aria-hidden'
      ).toBe(false);
    });
  },
});

export const DecorativeHostAccessibilityTest = meta.story({
  render: () => html`
    <swc-ui-icon icon="chevron"></swc-ui-icon>
  `,
  play: async ({ canvasElement, step }) => {
    const icon = await getComponent<UiIcon>(canvasElement, 'swc-ui-icon');

    await step('hides the host from AT when no label', async () => {
      expect(
        icon.getAttribute('aria-hidden'),
        'host has aria-hidden="true"'
      ).toBe('true');
      expect(icon.hasAttribute('role'), 'host has no role').toBe(false);
      expect(icon.hasAttribute('aria-label'), 'host has no aria-label').toBe(
        false
      );
    });
  },
});

export const LabelTogglingTest = meta.story({
  render: () => html`
    <swc-ui-icon icon="chevron" accessible-label="x"></swc-ui-icon>
  `,
  play: async ({ canvasElement, step }) => {
    const icon = await getComponent<UiIcon>(canvasElement, 'swc-ui-icon');

    await step('initial label sets aria-label on the host', async () => {
      expect(icon.getAttribute('aria-label'), 'host aria-label is "x"').toBe(
        'x'
      );
      expect(
        icon.hasAttribute('aria-hidden'),
        'host is not aria-hidden when labeled'
      ).toBe(false);
    });

    await step('clearing the label hides the host', async () => {
      icon.accessibleLabel = '';
      await icon.updateComplete;
      expect(
        icon.getAttribute('aria-hidden'),
        'host has aria-hidden="true" after clearing'
      ).toBe('true');
      expect(
        icon.hasAttribute('aria-label'),
        'host has no aria-label after clearing'
      ).toBe(false);
    });
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: RTL mirroring
// ──────────────────────────────────────────────────────────────

const MIRRORING_DECISIONS = {
  add: false,
  arrow: true,
  asterisk: false,
  checkmark: false,
  chevron: true,
  'corner-triangle': true,
  cross: false,
  dash: false,
  'drag-handle': false,
  'link-out': false,
} as const satisfies Record<UiIconName, boolean>;

export const DirectionalMirroringTest = meta.story({
  render: () => html`
    <div id="rtl-wrapper" dir="rtl">
      ${Object.keys(UI_ICONS).map(
        (name) => html`
          <swc-ui-icon
            icon=${name as UiIconName}
            data-icon=${name}
            accessible-label=${name}
          ></swc-ui-icon>
        `
      )}
    </div>
    <div id="ltr-wrapper" dir="ltr">
      ${Object.keys(UI_ICONS).map(
        (name) => html`
          <swc-ui-icon
            icon=${name as UiIconName}
            data-icon=${name}
            accessible-label=${name}
          ></swc-ui-icon>
        `
      )}
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    await getComponent<UiIcon>(canvasElement, 'swc-ui-icon');

    await step('every icon has an explicit mirroring decision', () => {
      expect(Object.keys(MIRRORING_DECISIONS).sort()).toEqual(
        Object.keys(UI_ICONS).sort()
      );
      expect([...DIRECTIONAL_UI_ICONS].sort()).toEqual(
        Object.entries(MIRRORING_DECISIONS)
          .filter(([, mirrors]) => mirrors)
          .map(([name]) => name)
          .sort()
      );
    });

    const rtlWrapper = canvasElement.querySelector(
      '#rtl-wrapper'
    ) as HTMLElement;
    const ltrWrapper = canvasElement.querySelector(
      '#ltr-wrapper'
    ) as HTMLElement;

    await step(
      'every icon mirrors under RTL if it is in the directional set',
      async () => {
        for (const name of Object.keys(UI_ICONS) as UiIconName[]) {
          const icon = rtlWrapper.querySelector(`[data-icon="${name}"]`)!;
          const expected = MIRRORING_DECISIONS[name] ? '-1 1' : 'none';
          expect(getComputedStyle(icon).scale, `${name} under RTL`).toBe(
            expected
          );
        }
      }
    );

    await step('no icon mirrors under LTR, directional or not', async () => {
      for (const name of Object.keys(UI_ICONS) as UiIconName[]) {
        const icon = ltrWrapper.querySelector(`[data-icon="${name}"]`)!;
        expect(getComputedStyle(icon).scale, `${name} under LTR`).toBe('none');
      }
    });
  },
});

// Real consumers (AccordionItem, MessageSources, ResponseStatus) never set `dir` directly on their <swc-ui-icon>; they rely on it inheriting from an ancestor.
export const DirectionalIconMirrorsWithInheritedRtlTest = meta.story({
  render: () => html`
    <div id="direction-wrapper" dir="ltr">
      <swc-ui-icon icon="chevron" accessible-label="Expand"></swc-ui-icon>
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const icon = await getComponent<UiIcon>(canvasElement, 'swc-ui-icon');
    const wrapper = canvasElement.querySelector(
      '#direction-wrapper'
    ) as HTMLElement;

    await step('does not mirror while the ancestor is LTR', async () => {
      expect(
        getComputedStyle(icon).scale,
        'chevron is unmirrored while the ancestor is LTR'
      ).toBe('none');
    });

    await step(
      'mirrors once an ancestor dir attribute flips to RTL at runtime',
      async () => {
        wrapper.setAttribute('dir', 'rtl');
        await icon.updateComplete;
        expect(
          getComputedStyle(icon).scale,
          'chevron mirrors once the ancestor is RTL, with no dir attribute of its own'
        ).toBe('-1 1');
      }
    );

    wrapper.setAttribute('dir', 'ltr');
  },
});

// ──────────────────────────────────────────────────────────────
// TEST: Edge cases
// ──────────────────────────────────────────────────────────────

export const UnknownIconTest = meta.story({
  render: () => html`
    <swc-ui-icon icon=${'not-an-icon' as UiIconName}></swc-ui-icon>
  `,
  play: async ({ canvasElement, step }) => {
    const icon = await getComponent<UiIcon>(canvasElement, 'swc-ui-icon');

    await step(
      'renders no svg for an unknown icon without throwing',
      async () => {
        expect(
          icon.shadowRoot?.querySelector('svg'),
          'no svg is rendered for an unknown icon'
        ).toBeNull();
      }
    );
  },
});

// The shipped icons cover every optical step, so a partial bundle (only steps
// 50 and 300) is used to exercise the nearest-step fallback directly.
export const NearestStepFallbackTest = meta.story({
  render: () => html`
    <swc-ui-icon icon="chevron"></swc-ui-icon>
  `,
  play: async ({ step }) => {
    // A bundle that ships only the smallest (50) and largest (300) steps.
    const small = html`
      <svg id="small"></svg>
    `;
    const large = html`
      <svg id="large"></svg>
    `;
    const partial: UiIconArt = { 50: small, 300: large };

    await step('uses the exact step when the bundle ships it', async () => {
      expect(resolveUiIconArt(partial, 'xs'), 'xs (50) is present').toBe(small);
      expect(resolveUiIconArt(partial, 'xl'), 'xl (300) is present').toBe(
        large
      );
    });

    await step(
      'falls back to the nearest available step when the exact one is missing',
      async () => {
        // m -> 100 is absent; nearest of {50, 300} by numeral distance is 50.
        expect(
          resolveUiIconArt(partial, 'm'),
          'm (100) falls back to the 50 step'
        ).toBe(small);
        // l -> 200 is absent; nearest of {50, 300} is 300.
        expect(
          resolveUiIconArt(partial, 'l'),
          'l (200) falls back to the 300 step'
        ).toBe(large);
        // s -> 75 is absent; nearest of {50, 300} is 50.
        expect(
          resolveUiIconArt(partial, 's'),
          's (75) falls back to the 50 step'
        ).toBe(small);
      }
    );

    await step('returns undefined for an empty or missing bundle', async () => {
      expect(
        resolveUiIconArt({}, 'm'),
        'an empty bundle resolves to undefined'
      ).toBeUndefined();
      expect(
        resolveUiIconArt(undefined, 'm'),
        'a missing bundle resolves to undefined'
      ).toBeUndefined();
    });
  },
});
