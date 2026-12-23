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
import { html, render, type TemplateResult } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import {
  getComponent,
  getComponents,
  withWarningSpy,
} from '@swc-test-helpers/dom';
import { expect, waitFor, within } from 'storybook/test';

import { Badge } from '@adobe/spectrum-wc/components/badge.js';
import {
  BADGE_VALID_SIZES,
  BADGE_VARIANTS,
  BADGE_VARIANTS_COLOR,
  BADGE_VARIANTS_SEMANTIC,
  FIXED_VALUES,
} from '@adobe/spectrum-wc-core/components/badge/Badge.types.js';

import '@adobe/spectrum-wc/components/badge/swc-badge.js';

import meta, {
  Anatomy,
  Fixed,
  NonSemanticVariants,
  Outline,
  Overview,
  SemanticVariants,
  Subtle,
} from '../stories/badge.stories.js';

// This file defines dev-only test stories that reuse the main story metadata.
export default {
  ...meta,
  title: 'Badge/Tests',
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
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');

    await step('renders expected default values and slot content', async () => {
      expect(badge.variant, 'default variant is neutral').toBe('neutral');
      expect(badge.size, 'default size is s').toBe('s');
      expect(
        badge.textContent?.trim(),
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
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');

    await step('variant reflects to attribute after mutation', async () => {
      badge.variant = 'positive';
      await badge.updateComplete;
      expect(
        badge.getAttribute('variant'),
        'variant attribute is positive after mutation'
      ).toBe('positive');

      badge.variant = 'notice';
      await badge.updateComplete;
      expect(
        badge.getAttribute('variant'),
        'variant attribute is notice after second mutation'
      ).toBe('notice');
    });

    await step('subtle reflects to attribute after mutation', async () => {
      badge.subtle = true;
      await badge.updateComplete;
      expect(
        badge.hasAttribute('subtle'),
        'subtle attribute is present after setting subtle=true'
      ).toBe(true);
    });

    await step('outline reflects to attribute after mutation', async () => {
      badge.outline = true;
      await badge.updateComplete;
      expect(
        badge.hasAttribute('outline'),
        'outline attribute is present after setting outline=true'
      ).toBe(true);
    });
  },
};

export const FixedClearingTest: Story = {
  render: () => html`
    <swc-badge fixed="block-start" variant="informative">Pinned</swc-badge>
  `,
  play: async ({ canvasElement, step }) => {
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');

    await step('initially has fixed attribute', async () => {
      expect(badge.fixed, 'fixed property is block-start initially').toBe(
        'block-start'
      );
      expect(
        badge.hasAttribute('fixed'),
        'fixed attribute is present initially'
      ).toBe(true);
    });

    await step('removes fixed attribute when set to undefined', async () => {
      badge.fixed = undefined;
      await badge.updateComplete;

      expect(badge.fixed, 'fixed property is falsy after clearing').toBeFalsy();
      expect(
        badge.hasAttribute('fixed'),
        'fixed attribute is absent after clearing'
      ).toBe(false);
    });
  },
};

export const InvalidSizeTest: Story = {
  render: () => html`
    <swc-badge size="M">Uppercase</swc-badge>
    <swc-badge>Default</swc-badge>
    <swc-badge size="m">Medium</swc-badge>
  `,
  play: async ({ canvasElement, step }) => {
    const [upper, reference, medium] = await getComponents<Badge>(
      canvasElement,
      'swc-badge'
    );
    const height = (badge: Badge): number =>
      badge.shadowRoot!.querySelector('.swc-Badge')!.getBoundingClientRect()
        .height;

    await step(
      'keeps an uppercase size and renders the default small size',
      () => {
        expect(upper.getAttribute('size'), 'attribute stays "M"').toBe('M');
        expect(height(upper), 'renders like the default').toBe(
          height(reference)
        );
        expect(height(medium), 'size="m" still renders medium').not.toBe(
          height(reference)
        );
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Slots
// ──────────────────────────────────────────────────────────────

export const AnatomyTest: Story = {
  ...Anatomy,
  play: async ({ canvasElement, step }) => {
    const badges = await getComponents<Badge>(canvasElement, 'swc-badge');

    await step('includes icon slot content', async () => {
      const badgeWithIcon = badges.find((item) =>
        item.querySelector('[slot="icon"]')
      );
      expect(
        badgeWithIcon,
        'at least one badge has icon slot content'
      ).toBeTruthy();
      const slottedIcon = badgeWithIcon?.querySelector('[slot="icon"]');
      expect(slottedIcon, 'icon slot element is present').toBeTruthy();
      expect(
        slottedIcon?.tagName.toLowerCase(),
        'icon slot holds a workflow icon element'
      ).toBe('swc-icon-checkmark');
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Variants / States
// ──────────────────────────────────────────────────────────────

export const SemanticVariantsTest: Story = {
  ...SemanticVariants,
  play: async ({ canvasElement, step }) => {
    await step('renders all semantic variant values', async () => {
      for (const variant of BADGE_VARIANTS_SEMANTIC) {
        const badge = canvasElement.querySelector(
          `swc-badge[variant="${variant}"]`
        ) as Badge | null;
        expect(
          badge,
          `badge with variant="${variant}" is rendered`
        ).toBeTruthy();
        await badge?.updateComplete;
        expect(badge?.variant, `badge variant property is "${variant}"`).toBe(
          variant
        );
      }
    });
  },
};

export const OutlineTest: Story = {
  ...Outline,
  play: async ({ canvasElement, step }) => {
    await step(
      'reflects outline attribute on all semantic variants',
      async () => {
        for (const variant of BADGE_VARIANTS_SEMANTIC) {
          const badge = canvasElement.querySelector(
            `swc-badge[variant="${variant}"]`
          ) as Badge | null;
          expect(
            badge,
            `badge with variant="${variant}" is rendered`
          ).toBeTruthy();
          await badge?.updateComplete;
          expect(
            badge?.hasAttribute('outline'),
            `badge with variant="${variant}" has outline attribute`
          ).toBe(true);
        }
      }
    );
  },
};

export const SizesTest: Story = {
  render: () => html`
    ${BADGE_VALID_SIZES.map(
      (size) => html`
        <swc-badge size=${size} variant="informative">${size}</swc-badge>
      `
    )}
  `,
  play: async ({ canvasElement, step }) => {
    await step('renders all valid sizes', async () => {
      for (const size of BADGE_VALID_SIZES) {
        const badge = canvasElement.querySelector(
          `swc-badge[size="${size}"]`
        ) as Badge | null;
        expect(badge, `badge with size="${size}" is rendered`).toBeTruthy();
        await badge?.updateComplete;
        expect(badge?.size, `badge size property is "${size}"`).toBe(size);
      }
    });
  },
};

export const SubtleTest: Story = {
  ...Subtle,
  play: async ({ canvasElement, step }) => {
    await step('reflects subtle attribute on all variants', async () => {
      for (const variant of BADGE_VARIANTS) {
        const badge = canvasElement.querySelector(
          `swc-badge[variant="${variant}"]`
        ) as Badge | null;
        expect(
          badge,
          `badge with variant="${variant}" is rendered`
        ).toBeTruthy();
        await badge?.updateComplete;
        expect(
          badge?.hasAttribute('subtle'),
          `badge with variant="${variant}" has subtle attribute`
        ).toBe(true);
      }
    });
  },
};

export const FixedTest: Story = {
  ...Fixed,
  play: async ({ canvasElement, step }) => {
    await step('reflects fixed attribute for each valid value', async () => {
      for (const value of FIXED_VALUES) {
        const badge = canvasElement.querySelector(
          `swc-badge[fixed="${value}"]`
        ) as Badge | null;
        expect(badge, `badge with fixed="${value}" is rendered`).toBeTruthy();
        await badge?.updateComplete;
        expect(badge?.fixed, `badge fixed property is "${value}"`).toBe(value);
      }
    });
  },
};

export const NonSemanticVariantsTest: Story = {
  ...NonSemanticVariants,
  play: async ({ canvasElement, step }) => {
    await step('renders all color variant values', async () => {
      for (const variant of BADGE_VARIANTS_COLOR) {
        const badge = canvasElement.querySelector(
          `swc-badge[variant="${variant}"]`
        ) as Badge | null;
        expect(
          badge,
          `badge with variant="${variant}" is rendered`
        ).toBeTruthy();
        await badge?.updateComplete;
        expect(badge?.variant, `badge variant property is "${variant}"`).toBe(
          variant
        );
      }
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Accessibility
// ──────────────────────────────────────────────────────────────

const iconOnlyBadge = (attributes: Record<string, string>) => {
  const badge = document.createElement('swc-badge') as Badge;
  for (const [name, value] of Object.entries(attributes)) {
    badge.setAttribute(name, value);
  }
  badge.innerHTML = '<svg slot="icon" aria-hidden="true"></svg>';
  return badge;
};

export const IconOnlySemanticsTest: Story = {
  render: () => html`
    <span id="badge-name">Consumer label</span>
    <div></div>
  `,
  play: async ({ canvasElement, step }) => {
    const container = canvasElement.querySelector(
      '#badge-name + div'
    ) as HTMLElement;
    const add = async (attributes: Record<string, string>) => {
      const badge = iconOnlyBadge(attributes);
      container.replaceChildren(badge);
      await badge.updateComplete;
      return badge;
    };
    const semantics = (badge: Badge) => [
      badge.getAttribute('role'),
      badge.getAttribute('aria-label'),
    ];

    await step('names an icon-only badge from accessible-label', async () => {
      const badge = await add({ 'accessible-label': 'Approved' });
      expect(semantics(badge)).toEqual(['img', 'Approved']);

      badge.accessibleLabel = 'Rejected';
      await badge.updateComplete;
      expect(semantics(badge), 'follows label changes').toEqual([
        'img',
        'Rejected',
      ]);

      badge.accessibleLabel = '';
      await badge.updateComplete;
      expect(semantics(badge), 'removes the role with a cleared label').toEqual(
        [null, null]
      );
    });

    await step('adds no role without a name', async () => {
      expect(semantics(await add({}))).toEqual([null, null]);
      expect(semantics(await add({ 'aria-labelledby': ' ' }))).toEqual([
        null,
        null,
      ]);
    });

    await step('adds role="img" to a badge named by aria-label', async () => {
      expect(semantics(await add({ 'aria-label': 'Approved' }))).toEqual([
        'img',
        'Approved',
      ]);
    });

    await step('keeps consumer role and aria-label', async () => {
      const badge = await add({
        role: 'status',
        'aria-label': 'Consumer label',
        'accessible-label': 'Approved',
      });
      expect(semantics(badge)).toEqual(['status', 'Consumer label']);

      badge.append('Approved');
      await waitFor(() =>
        expect(
          badge.shadowRoot?.querySelector('.swc-Badge--no-label')
        ).toBeNull()
      );
      expect(semantics(badge), 'with visible text').toEqual([
        'status',
        'Consumer label',
      ]);
    });

    await step('keeps a role and aria-label set after render', async () => {
      const badge = await add({ 'accessible-label': 'Approved' });
      badge.setAttribute('role', 'status');
      badge.setAttribute('aria-label', 'Consumer label');
      badge.accessibleLabel = 'Rejected';
      await badge.updateComplete;
      expect(semantics(badge)).toEqual(['status', 'Consumer label']);
    });

    await step(
      'keeps a consumer value equal to the automatic one',
      async () => {
        const badge = await add({ 'accessible-label': 'Approved' });
        badge.setAttribute('role', 'img');
        badge.setAttribute('aria-label', 'Approved');
        badge.accessibleLabel = 'Rejected';
        await badge.updateComplete;
        expect(semantics(badge)).toEqual(['img', 'Approved']);

        badge.querySelector('svg')?.remove();
        await waitFor(() =>
          expect(
            badge.shadowRoot?.querySelector('slot[name="icon"]')
          ).toBeNull()
        );
        expect(semantics(badge), 'after the icon is removed').toEqual([
          'img',
          'Approved',
        ]);
      }
    );

    await step('falls back when consumer attributes are removed', async () => {
      const badge = await add({
        role: 'status',
        'aria-label': 'Consumer label',
        'accessible-label': 'Approved',
      });
      badge.removeAttribute('role');
      badge.removeAttribute('aria-label');
      await badge.updateComplete;
      expect(semantics(badge)).toEqual(['img', 'Approved']);
    });

    await step('treats a blank label as no label', async () => {
      const badge = await add({ 'accessible-label': '  ' });
      expect(semantics(badge)).toEqual([null, null]);
      badge.removeAttribute('accessible-label');
      await badge.updateComplete;
      expect(semantics(badge)).toEqual([null, null]);
    });

    await step('adds role="img" for a resolved aria-labelledby', async () => {
      const badge = await add({ 'aria-labelledby': 'badge-name' });
      expect(semantics(badge)).toEqual(['img', null]);
      badge.setAttribute('aria-labelledby', '');
      await badge.updateComplete;
      expect(semantics(badge), 'empty value').toEqual([null, null]);
    });

    await step('ignores an aria-labelledby that has no target', async () => {
      const badge = await add({ 'aria-labelledby': 'missing' });
      expect(semantics(badge)).toEqual([null, null]);
      badge.accessibleLabel = 'Approved';
      await badge.updateComplete;
      expect(semantics(badge), 'falls back to accessible-label').toEqual([
        'img',
        'Approved',
      ]);
    });
  },
};

export const NamedIconSemanticsTest: Story = {
  render: () => html`
    <swc-badge variant="positive">
      <swc-icon-checkmark
        slot="icon"
        accessible-label="Approved"
      ></swc-icon-checkmark>
    </swc-badge>
  `,
  play: async ({ canvasElement, step }) => {
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');
    await step('keeps a name on the icon exposed', async () => {
      expect(badge.hasAttribute('role')).toBe(false);
      await expect(
        within(canvasElement).findByRole('img', { name: 'Approved' })
      ).resolves.not.toBe(badge);
    });
  },
};

export const ContentChangeSemanticsTest: Story = {
  render: () => html`
    <swc-badge variant="positive" accessible-label="Approved">
      <svg slot="icon" aria-hidden="true"></svg>
      Approved
    </swc-badge>
  `,
  play: async ({ canvasElement, step }) => {
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');
    const label = [...badge.childNodes].find(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
    ) as Text;

    await step('leaves a badge with visible text alone', async () => {
      expect(badge.hasAttribute('role')).toBe(false);
      expect(badge.hasAttribute('aria-label')).toBe(false);
    });

    await step('adds semantics when the text is removed', async () => {
      label.remove();
      await waitFor(() => expect(badge.getAttribute('role')).toBe('img'));
      expect(badge.getAttribute('aria-label')).toBe('Approved');
    });

    await step('removes them when the text returns', async () => {
      badge.append(label);
      await waitFor(() => expect(badge.hasAttribute('role')).toBe(false));
      expect(badge.hasAttribute('aria-label')).toBe(false);
    });

    await step('keeps an explicit role when the text is removed', async () => {
      badge.setAttribute('role', 'status');
      label.remove();
      await waitFor(() =>
        expect(badge.getAttribute('aria-label')).toBe('Approved')
      );
      expect(badge.getAttribute('role')).toBe('status');
      badge.removeAttribute('role');
      await waitFor(() => expect(badge.getAttribute('role')).toBe('img'));
    });

    await step('removes semantics when the icon is removed', async () => {
      badge.querySelector('svg')?.remove();
      await waitFor(() => expect(badge.hasAttribute('role')).toBe(false));
      expect(badge.hasAttribute('aria-label')).toBe(false);
    });
  },
};

export const NotFocusableTest: Story = {
  ...Overview,
  play: async ({ canvasElement, step }) => {
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');

    await step('is not in the tab order', async () => {
      expect(badge.tabIndex, 'tabIndex is -1').toBe(-1);
    });

    await step(
      'does not receive focus when focused programmatically',
      async () => {
        badge.focus();
        expect(
          document.activeElement,
          'activeElement is not the badge'
        ).not.toBe(badge);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Dev mode warnings
// ──────────────────────────────────────────────────────────────

export const InvalidVariantWarningTest: Story = {
  render: () => html`
    <swc-badge>Label</swc-badge>
  `,
  play: async ({ canvasElement, step }) => {
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');

    await step('warns when an invalid variant is set in DEBUG mode', () =>
      withWarningSpy(async (warnCalls) => {
        badge.variant = 'not-a-variant' as unknown as Badge['variant'];
        await badge.updateComplete;

        expect(
          warnCalls.length,
          'at least one warning is emitted for invalid variant'
        ).toBeGreaterThan(0);
        expect(
          String(warnCalls[0]?.[1] || ''),
          'warning message references variant'
        ).toContain('variant');
      })
    );
  },
};

export const InvalidFixedWarningTest: Story = {
  render: () => html`
    <swc-badge>Label</swc-badge>
  `,
  play: async ({ canvasElement, step }) => {
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');
    const inner = badge.shadowRoot!.querySelector('.swc-Badge')!;
    const defaultRadius = getComputedStyle(inner).borderRadius;

    await step(
      'warns, keeps the value, and renders unfixed for an invalid fixed',
      () =>
        withWarningSpy(async (warnCalls) => {
          badge.fixed = 'middle' as Badge['fixed'];
          await badge.updateComplete;

          expect(
            String(warnCalls[0]?.[1] || ''),
            'warning names the property and received value'
          ).toMatch(/"fixed".*"middle"/);
          expect(badge.getAttribute('fixed'), 'attribute keeps the value').toBe(
            'middle'
          );
          expect(
            getComputedStyle(inner).borderRadius,
            'renders the default (unfixed) corners'
          ).toBe(defaultRadius);
        })
    );

    await step('does not warn for valid fixed values', () =>
      withWarningSpy(async (warnCalls) => {
        for (const fixed of FIXED_VALUES) {
          badge.fixed = fixed;
          await badge.updateComplete;
        }
        expect(warnCalls.length, 'no warnings for valid fixed values').toBe(0);
      })
    );
  },
};

export const MissingNameWarningTest: Story = {
  render: () => html`
    <div></div>
  `,
  play: async ({ canvasElement, step }) => {
    const container = canvasElement.querySelector('div') as HTMLElement;
    const nextTask = () => new Promise((resolve) => setTimeout(resolve));
    const warningsFor = async (content: TemplateResult) => {
      let messages: string[] = [];
      await withWarningSpy(async (warnCalls) => {
        const fixture = document.createElement('div');
        container.replaceChildren(fixture);
        render(content, fixture);
        await (fixture.querySelector('swc-badge') as Badge).updateComplete;
        await nextTask();
        messages = warnCalls.map((call) => String(call[1]));
      });
      return messages;
    };

    await step('warns when neither badge nor icon has a name', async () => {
      for (const content of [
        html`
          <swc-badge>
            <swc-icon-checkmark slot="icon"></swc-icon-checkmark>
          </swc-badge>
        `,
        html`
          <swc-badge aria-labelledby="missing">
            <swc-icon-checkmark
              slot="icon"
              accessible-label=" "
            ></swc-icon-checkmark>
          </swc-badge>
        `,
        html`
          <swc-badge>
            <svg slot="icon" aria-hidden="true"><title>Approved</title></svg>
          </swc-badge>
        `,
        html`
          <swc-badge>
            <span slot="icon" aria-hidden="true">
              <swc-icon-checkmark
                accessible-label="Approved"
              ></swc-icon-checkmark>
            </span>
          </swc-badge>
        `,
      ]) {
        const messages = await warningsFor(content);
        expect(messages).toHaveLength(1);
        expect(messages[0]).toContain('accessible-label');
      }
    });

    await step('does not warn when text is added after connect', async () => {
      await withWarningSpy(async (warnCalls) => {
        const badge = document.createElement('swc-badge') as Badge;
        container.replaceChildren(badge);
        badge.innerHTML = '<svg slot="icon"></svg>Approved';
        await badge.updateComplete;
        await nextTask();
        expect(warnCalls).toHaveLength(0);
      });
    });

    await step('does not warn when there is a name', async () => {
      for (const content of [
        html`
          <swc-badge accessible-label="Approved">
            <swc-icon-checkmark slot="icon"></swc-icon-checkmark>
          </swc-badge>
        `,
        html`
          <swc-badge>
            <swc-icon-checkmark
              slot="icon"
              accessible-label="Approved"
            ></swc-icon-checkmark>
          </swc-badge>
        `,
        html`
          <swc-badge>
            <swc-icon-checkmark
              slot="icon"
              .accessibleLabel=${'Approved'}
            ></swc-icon-checkmark>
          </swc-badge>
        `,
        html`
          <swc-badge>
            <span slot="icon"><img alt="Approved" /></span>
          </swc-badge>
        `,
        html`
          <swc-badge>
            <swc-icon-checkmark slot="icon"></swc-icon-checkmark>
            Approved
          </swc-badge>
        `,
      ]) {
        expect(await warningsFor(content)).toEqual([]);
      }
    });

    await step('does not warn when the badge is hidden', async () => {
      expect(
        await warningsFor(html`
          <swc-badge aria-hidden="true">
            <swc-icon-checkmark slot="icon"></swc-icon-checkmark>
          </swc-badge>
        `)
      ).toEqual([]);
    });
  },
};

export const ValidVariantNoWarningTest: Story = {
  render: () => html`
    <swc-badge variant="positive">Approved</swc-badge>
  `,
  play: async ({ canvasElement, step }) => {
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');

    await step('does not warn when a valid variant is set in DEBUG mode', () =>
      withWarningSpy(async (warnCalls) => {
        badge.variant = 'negative';
        await badge.updateComplete;

        expect(
          warnCalls.length,
          'no warnings are emitted for valid variant'
        ).toBe(0);
      })
    );
  },
};

export const OutlineNonSemanticWarningTest: Story = {
  render: () => html`
    <swc-badge variant="seafoam" outline>Seafoam</swc-badge>
  `,
  play: async ({ canvasElement, step }) => {
    const badge = await getComponent<Badge>(canvasElement, 'swc-badge');

    await step('warns when outline is used with a non-semantic variant', () =>
      withWarningSpy(async (warnCalls) => {
        badge.requestUpdate();
        await badge.updateComplete;

        expect(
          warnCalls.length,
          'at least one warning is emitted for outline with non-semantic variant'
        ).toBeGreaterThan(0);
        expect(
          String(warnCalls[0]?.[1] || ''),
          'warning message references outline'
        ).toContain('outline');
      })
    );
  },
};
