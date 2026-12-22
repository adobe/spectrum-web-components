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
  fixture,
  getComponent,
  getComponents,
  withWarningSpy,
} from '@swc-test-helpers/dom';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import {
  Radio,
  RadioGroup,
} from '@adobe/spectrum-wc/components/radio-group.js';

import '@adobe/spectrum-wc/components/radio-group/swc-radio-group.js';
import '@adobe/spectrum-wc/components/radio-group/swc-radio.js';

import meta, {
  Invalid,
  NecessityIndicator,
  Playground,
  ReadOnly,
} from '../stories/radio-group.stories.js';

/** An element carrying the ARIA element-reflection properties this file asserts on. */
type ReflectedAriaElement = Element & {
  ariaLabelledByElements: Element[] | null;
  ariaDescribedByElements: Element[] | null;
};

/** Whether an item is exposed as disabled, by itself or by its group. */
const exposedDisabled = (item: Element): boolean =>
  item.getAttribute('aria-disabled') === 'true';

// This file defines dev-only test stories that reuse the main story metadata.
export default {
  ...meta,
  title: 'Radio group/Tests - radio group',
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
  ...Playground,
  play: async ({ canvasElement }) => {
    const radioGroup = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );

    expect(radioGroup, 'renders a swc-radio-group').toBeInstanceOf(RadioGroup);
    expect(radioGroup.orientation, 'default orientation is vertical').toBe(
      'vertical'
    );
    expect(radioGroup.labelPosition, 'default label-position is top').toBe(
      'top'
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: role="radiogroup" lives on the rendered outer element, not the host
// ──────────────────────────────────────────────────────────────

export const RoleWiringTest: Story = {
  render: () => html`
    <swc-radio-group>
      <span slot="label">Favorite color</span>
      <swc-radio value="1" checked><span slot="label">Red</span></swc-radio>
      <swc-radio value="2"><span slot="label">Green</span></swc-radio>
      <swc-radio value="3"><span slot="label">Blue</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));

    expect(group.getAttribute('role'), 'host carries no role').toBeNull();
    expect(
      group.roleElement?.getAttribute('role'),
      'the internal role element carries role="radiogroup"'
    ).toBe('radiogroup');

    expect(group.roleElement).toBe(
      group.shadowRoot?.querySelector('.swc-RadioGroup')
    );
    const itemsWrapper = group.shadowRoot?.querySelector(
      '.swc-RadioGroup-items'
    );
    expect(itemsWrapper?.getAttribute('role')).toBeNull();
    expect(
      group.roleElement?.contains(
        group.shadowRoot?.querySelector('.swc-FormFieldLabel') ?? null
      )
    ).toBe(true);

    // The layout wrapper slots the light-DOM items inside the role element.
    const itemsSlot = group.roleElement?.querySelector(
      'slot:not([name])'
    ) as HTMLSlotElement | null;
    expect(itemsSlot?.parentElement).toBe(itemsWrapper);
    expect(
      itemsSlot?.assignedElements({ flatten: true }),
      'the layout wrapper slots the items inside the role element'
    ).toEqual(items);

    expect(items.map((item) => item.posInSet)).toEqual([1, 2, 3]);
    expect(items.every((item) => item.setSize === 3)).toBe(true);
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: group label/description wiring precedence
// ──────────────────────────────────────────────────────────────

export const GroupLabelWiringTest: Story = {
  render: () => html`
    <div>
      <span id="external-label">External label</span>
      <swc-radio-group id="slotted-label">
        <span slot="label">Slotted label</span>
        <span slot="description">Slotted description</span>
        <swc-radio value="1"><span slot="label">Red</span></swc-radio>
      </swc-radio-group>
      <swc-radio-group
        id="accessible-label-only"
        accessible-label="String label"
      >
        <swc-radio value="1"><span slot="label">Red</span></swc-radio>
      </swc-radio-group>
      <swc-radio-group
        id="accessible-labelledby-wins"
        accessible-labelledby="external-label"
      >
        <span slot="label">Slotted label (should be outranked)</span>
        <swc-radio value="1"><span slot="label">Red</span></swc-radio>
      </swc-radio-group>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const slotted = await getComponent<RadioGroup>(
      canvasElement,
      '#slotted-label'
    );
    const slottedRole = slotted.roleElement as ReflectedAriaElement | null;
    // The referenced element is the wrapper span in the role element's shadow
    // root, not the slotted element itself.
    const renderedLabelSpan = slotted.shadowRoot?.querySelector(
      '.swc-FormFieldLabel'
    );
    const slottedDescSpan = slotted.shadowRoot?.querySelector(
      '.swc-FormFieldDescription'
    );
    expect(
      slottedRole?.ariaLabelledByElements,
      'a slotted label wires onto the role element via ariaLabelledByElements'
    ).toEqual([renderedLabelSpan]);
    expect(
      slottedRole?.ariaDescribedByElements,
      'a slotted description wires onto the role element via ariaDescribedByElements'
    ).toEqual([slottedDescSpan]);

    const labelOnly = await getComponent<RadioGroup>(
      canvasElement,
      '#accessible-label-only'
    );
    expect(
      (labelOnly.roleElement as ReflectedAriaElement | null)?.getAttribute(
        'aria-label'
      ),
      'accessible-label with no slotted label sets aria-label on the role element'
    ).toBe('String label');

    const labelledbyWins = await getComponent<RadioGroup>(
      canvasElement,
      '#accessible-labelledby-wins'
    );
    const external = canvasElement.querySelector('#external-label');
    expect(
      (labelledbyWins.roleElement as ReflectedAriaElement | null)
        ?.ariaLabelledByElements,
      'accessible-labelledby (external reference) outranks a slotted label'
    ).toEqual([external]);
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: group labeling responds to name-source and slot changes
// ──────────────────────────────────────────────────────────────

export const GroupLabelLifecycleTest: Story = {
  render: () => html`
    <div>
      <span id="dynamic-radio-label">External label</span>
      <swc-radio-group accessible-labelledby="missing-radio-label">
        <span slot="label">Slotted label</span>
        <swc-radio value="1"><span slot="label">Red</span></swc-radio>
      </swc-radio-group>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const target = group.roleElement as ReflectedAriaElement;
    const label = group.shadowRoot?.querySelector('.swc-FormFieldLabel');

    expect(target.ariaLabelledByElements).toEqual([label]);

    group.accessibleLabel = 'String label';
    await group.updateComplete;
    expect(target.ariaLabelledByElements).toBeNull();
    expect(target.getAttribute('aria-label')).toBe('String label');

    group.accessibleLabelledby = 'dynamic-radio-label';
    await group.updateComplete;
    expect(target.ariaLabelledByElements).toEqual([
      canvasElement.querySelector('#dynamic-radio-label'),
    ]);

    group.accessibleLabelledby = '';
    group.accessibleLabel = '';
    await group.updateComplete;
    expect(target.ariaLabelledByElements).toEqual([label]);
    expect(target.getAttribute('aria-label')).toBeNull();

    group.querySelector('[slot="label"]')?.remove();
    await waitFor(() => {
      expect(target.ariaLabelledByElements).toBeNull();
    });
  },
};

export const NecessityIndicatorTest: Story = {
  ...NecessityIndicator,
  play: async ({ canvasElement, step }) => {
    const [requiredIcon, requiredLabel, optionalLabel] =
      canvasElement.querySelectorAll<RadioGroup>('swc-radio-group');
    await Promise.all(
      [requiredIcon, requiredLabel, optionalLabel].map(
        (group) => group.updateComplete
      )
    );

    const indicator = requiredIcon.shadowRoot?.querySelector(
      '.swc-FormFieldLabel-requiredIndicator'
    );
    expect(indicator).toHaveAttribute('aria-hidden', 'true');
    expect(
      indicator?.querySelector('swc-ui-icon')?.getAttribute('aria-hidden')
    ).toBe('true');
    expect(
      requiredLabel.shadowRoot
        ?.querySelector('.swc-FormFieldLabel-necessityLabel')
        ?.textContent?.trim()
    ).toBe('(required)');
    expect(
      optionalLabel.shadowRoot
        ?.querySelector('.swc-FormFieldLabel-necessityLabel')
        ?.textContent?.trim()
    ).toBe('(optional)');

    // Text indicators contribute to the group's name; only the icon is hidden.
    expect(
      requiredLabel.shadowRoot
        ?.querySelector('.swc-FormFieldLabel-necessityLabel')
        ?.hasAttribute('aria-hidden')
    ).toBe(false);

    // The label stays a non-`<label>` element wired by `aria-labelledby`.
    expect(requiredIcon.shadowRoot?.querySelector('label')).toBeNull();

    await step('read-only hides the indicator in both modes', async () => {
      const groups = [requiredIcon, requiredLabel, optionalLabel];
      const indicators = (group: RadioGroup): Element[] =>
        Array.from(
          group.shadowRoot?.querySelectorAll(
            '.swc-FormFieldLabel-requiredIndicator, .swc-FormFieldLabel-necessityLabel'
          ) ?? []
        );
      for (const group of groups) {
        group.fieldStatus = 'readonly';
      }
      await Promise.all(groups.map((group) => group.updateComplete));
      for (const group of groups) {
        expect(indicators(group)).toEqual([]);
      }
      expect(
        requiredLabel.shadowRoot
          ?.querySelector('.swc-FormFieldLabel')
          ?.textContent?.includes('(required)'),
        'the group name no longer includes "(required)"'
      ).toBe(false);

      for (const group of groups) {
        group.fieldStatus = undefined;
      }
      await Promise.all(groups.map((group) => group.updateComplete));
      for (const group of groups) {
        expect(indicators(group)).toHaveLength(1);
      }
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Invalid size
// ──────────────────────────────────────────────────────────────

export const InvalidSizeTest: Story = {
  render: () => html`
    <swc-radio-group required necessity-indicator="icon">
      <span slot="label">Favorite sport</span>
      <swc-radio value="soccer"><span slot="label">Soccer</span></swc-radio>
      <swc-radio value="tennis"><span slot="label">Tennis</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const radios = Array.from(
      canvasElement.querySelectorAll<Radio>('swc-radio')
    );

    await step(
      'keeps an invalid size, warns once, and passes radios and the icon the default',
      () =>
        withWarningSpy(async (warnCalls) => {
          group.setAttribute('size', 'XL');
          await group.updateComplete;
          await Promise.all(radios.map((radio) => radio.updateComplete));
          const icon = group.shadowRoot!.querySelector('swc-ui-icon')!;
          await (icon as HTMLElement & { updateComplete: Promise<unknown> })
            .updateComplete;

          expect(group.getAttribute('size'), 'attribute is kept').toBe('XL');
          for (const radio of radios) {
            expect(radio.getAttribute('size'), 'radio gets the default').toBe(
              'm'
            );
          }
          expect(icon.getAttribute('size'), 'icon gets the default').toBe('m');
          expect(
            warnCalls.every((call) => call[0] === group),
            'only the group warns'
          ).toBe(true);
          expect(String(warnCalls[0]?.[1] ?? '')).toMatch(/"size".*"XL"/);
        })
    );
  },
};

export const ErrorIconTest: Story = {
  ...Invalid,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const icon = group.shadowRoot?.querySelector(
      '.swc-FormFieldErrorText-icon'
    );
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon?.querySelector('swc-icon')?.getAttribute('aria-hidden')).toBe(
      'true'
    );
    expect(
      group.shadowRoot
        ?.querySelector('.swc-FormFieldErrorText')
        ?.hasAttribute('aria-live'),
      'error text does not create a live region by default'
    ).toBe(false);
    expect(
      (group.roleElement as ReflectedAriaElement).ariaDescribedByElements
    ).toEqual([group.shadowRoot?.querySelector('.swc-FormFieldErrorText')]);

    group.fieldStatus = undefined;
    await group.updateComplete;
    expect(
      group.shadowRoot?.querySelector('.swc-FormFieldErrorText-icon')
    ).toBeNull();
  },
};

export const ErrorIconDisabledFieldsetTest: Story = {
  render: () => html`
    <fieldset>
      <swc-radio-group name="a" field-status="invalid">
        <span slot="label">Shipping</span>
        <swc-radio value="1"><span slot="label">Red</span></swc-radio>
        <span slot="error-text">Choose an available option.</span>
      </swc-radio-group>
    </fieldset>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const fieldset = canvasElement.querySelector('fieldset')!;
    const icon = () =>
      group.shadowRoot?.querySelector('.swc-FormFieldErrorText-icon');

    expect(icon(), 'enabled and invalid shows the icon').toBeTruthy();

    fieldset.disabled = true;
    await waitFor(() => expect(group.matches(':state(disabled)')).toBe(true));
    await group.updateComplete;
    expect(icon(), 'a disabled fieldset hides the icon').toBeNull();
    expect(
      group.shadowRoot?.querySelector('.swc-FormFieldErrorText'),
      'the error text stays'
    ).toBeTruthy();
    expect(group.roleElement?.getAttribute('aria-invalid')).toBe('true');

    fieldset.disabled = false;
    await waitFor(() => expect(icon()).toBeTruthy());
  },
};

export const ErrorIconWithoutErrorTextTest: Story = {
  render: () => html`
    <swc-radio-group id="with-description" name="a" field-status="invalid">
      <span slot="label">With description</span>
      <span slot="description">Choose one.</span>
      <swc-radio value="1"><span slot="label">Red</span></swc-radio>
    </swc-radio-group>
    <swc-radio-group id="bare" name="b" field-status="invalid">
      <span slot="label">No messages</span>
      <swc-radio value="1"><span slot="label">Red</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement }) => {
    const withDescription = await getComponent<RadioGroup>(
      canvasElement,
      '#with-description'
    );
    const bare = await getComponent<RadioGroup>(canvasElement, '#bare');
    const icon = (group: RadioGroup) =>
      group.shadowRoot?.querySelector('.swc-FormFieldErrorText-icon');
    const describedBy = (group: RadioGroup) =>
      (group.roleElement as ReflectedAriaElement).ariaDescribedByElements ?? [];

    expect(
      icon(withDescription),
      'icon shows beside the description'
    ).toBeTruthy();
    expect(icon(withDescription)).toHaveAttribute('aria-hidden', 'true');
    expect(
      icon(withDescription)
        ?.querySelector('swc-icon')
        ?.getAttribute('aria-hidden')
    ).toBe('true');
    expect(
      withDescription.shadowRoot?.querySelector('slot[name="description"]'),
      'the description stays visible'
    ).toBeTruthy();
    expect(describedBy(withDescription)).toEqual([
      withDescription.shadowRoot?.querySelector('.swc-FormFieldDescription'),
    ]);
    expect(
      withDescription.shadowRoot?.querySelector(
        '.swc-FormFieldDescription--invalid'
      ),
      'the visible description takes the invalid styling'
    ).toBeTruthy();

    expect(
      icon(bare),
      'icon shows with no description or error text'
    ).toBeTruthy();
    expect(icon(bare)).toHaveAttribute('aria-hidden', 'true');
    expect(
      icon(bare)?.querySelector('swc-icon')?.getAttribute('aria-hidden')
    ).toBe('true');
    expect(describedBy(bare), 'nothing to describe').toHaveLength(0);

    withDescription.fieldStatus = undefined;
    bare.fieldStatus = undefined;
    await Promise.all([withDescription.updateComplete, bare.updateComplete]);
    expect(icon(withDescription)).toBeNull();
    expect(icon(bare)).toBeNull();
    expect(
      withDescription.shadowRoot?.querySelector('slot[name="description"]')
    ).toBeTruthy();
  },
};

export const GroupStateLifecycleTest: Story = {
  render: () => html`
    <swc-radio-group>
      <span slot="label">Favorite color</span>
      <swc-radio value="1" checked><span slot="label">Red</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const target = group.roleElement;
    const attributes = ['aria-required', 'aria-invalid', 'aria-readonly'];

    for (const attribute of attributes) {
      expect(target?.getAttribute(attribute)).toBe('false');
    }

    group.selected = '1';
    group.required = true;
    group.fieldStatus = 'invalid';
    await group.updateComplete;
    expect(target?.getAttribute('aria-required')).toBe('true');
    expect(target?.getAttribute('aria-invalid')).toBe('true');
    expect(target?.getAttribute('aria-readonly')).toBe('false');
    expect(group.getAttribute('aria-invalid')).toBeNull();

    group.fieldStatus = 'readonly';
    await group.updateComplete;
    expect(target?.getAttribute('aria-required')).toBe('false');
    expect(target?.getAttribute('aria-invalid')).toBe('false');
    expect(target?.getAttribute('aria-readonly')).toBe('true');
    expect(group.getAttribute('aria-readonly')).toBeNull();

    group.fieldStatus = undefined;
    await group.updateComplete;
    expect(target?.getAttribute('aria-required')).toBe('true');

    group.required = false;
    group.fieldStatus = undefined;
    await group.updateComplete;
    for (const attribute of attributes) {
      expect(target?.getAttribute(attribute)).toBe('false');
    }
  },
};

export const DisabledCascadeTest: Story = {
  parameters: {
    // reason: the disabled group's label renders #c6c6c6 on white and only the radios expose `aria-disabled`, so axe can't apply the WCAG 1.4.3 inactive-component exemption and its `color-contrast` fails by design.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <swc-radio-group field-status="disabled">
      <span slot="label">Favorite color</span>
      <swc-radio value="1"><span slot="label">Red</span></swc-radio>
      <swc-radio value="2"><span slot="label">Green</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const items = await getComponents<Radio>(group, 'swc-radio');

    await step('a disabled group disables every item', async () => {
      await waitFor(() =>
        expect(
          items.every(exposedDisabled),
          'group-level disabled cascades to every item'
        ).toBe(true)
      );
      expect(
        items.some((item) => item.disabled),
        "the cascade does not change an item's own disabled"
      ).toBe(false);
      expect(
        group.matches(':state(disabled)'),
        'the authored status sets the disabled state'
      ).toBe(true);
    });
  },
};

export const DisabledClickSuppressionTest: Story = {
  render: () => html`
    <fieldset>
      <swc-radio-group name="color" field-status="disabled">
        <span slot="label">Favorite color</span>
        <span slot="description">
          See the
          <a href="#color-guide">color guide</a>
          .
        </span>
        <swc-radio value="1"><span slot="label">Red</span></swc-radio>
        <swc-radio value="2"><span slot="label">Green</span></swc-radio>
      </swc-radio-group>
    </fieldset>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const fieldset = canvasElement.querySelector('fieldset')!;
    const item = group.querySelector<Radio>('swc-radio[value="2"]')!;
    const hostClick = fn();
    group.addEventListener('click', hostClick);

    const clickEverywhere = (): void => {
      group.click();
      item.click();
    };

    await step('the authored disabled status drops clicks', () => {
      clickEverywhere();
      expect(hostClick).not.toHaveBeenCalled();
      expect(group.selected).toBe('');
    });

    await step('a slotted description link stays clickable', () => {
      const link = group.querySelector('a')!;
      const linkClick = fn();
      link.addEventListener('click', linkClick);
      link.addEventListener('click', (event) => event.preventDefault());
      link.click();
      expect(linkClick).toHaveBeenCalledTimes(1);
      hostClick.mockClear();
    });

    await step('a disabled fieldset drops clicks', async () => {
      group.fieldStatus = undefined;
      fieldset.disabled = true;
      await group.updateComplete;
      clickEverywhere();
      expect(hostClick).not.toHaveBeenCalled();
      expect(group.selected).toBe('');
    });

    await step('an enabled group still receives clicks', async () => {
      fieldset.disabled = false;
      await group.updateComplete;
      await waitFor(() => expect(item.disabled).toBe(false));
      item.click();
      expect(hostClick).toHaveBeenCalledTimes(1);
      expect(group.selected).toBe('2');
    });
  },
};

export const DisabledStateLifecycleTest: Story = {
  render: () => html`
    <form>
      <fieldset>
        <swc-radio-group>
          <span slot="label">Shipping</span>
          <swc-radio value="standard">
            <span slot="label">Standard</span>
          </swc-radio>
          <swc-radio value="express" disabled>
            <span slot="label">Express</span>
          </swc-radio>
        </swc-radio-group>
      </fieldset>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const items = await getComponents<Radio>(group, 'swc-radio');
    const fieldset = canvasElement.querySelector('fieldset')!;

    await step('only the authored item starts disabled', async () => {
      await waitFor(() => {
        expect(
          items.map((item) => item.disabled),
          'own disabled'
        ).toEqual([false, true]);
        expect(
          items.map((item) => item.tabIndex),
          'tab stops'
        ).toEqual([0, -1]);
      });
    });

    await step('a disabled group disables every item', async () => {
      group.fieldStatus = 'disabled';
      await group.updateComplete;
      await waitFor(() => {
        expect(items.map(exposedDisabled), 'exposed disabled').toEqual([
          true,
          true,
        ]);
        expect(
          items.map((item) => item.disabled),
          'own disabled is unchanged'
        ).toEqual([false, true]);
        expect(
          items.map((item) => item.tabIndex),
          'tab stops'
        ).toEqual([-1, -1]);
      });
    });

    await step(
      'items added or removed while disabled follow the group',
      async () => {
        const added = document.createElement('swc-radio') as Radio;
        added.value = 'pickup';
        const label = document.createElement('span');
        label.slot = 'label';
        label.textContent = 'Pickup';
        added.append(label);
        group.append(added);
        await waitFor(() =>
          expect(exposedDisabled(added), 'added item is disabled').toBe(true)
        );
        added.remove();
        await waitFor(() =>
          expect(exposedDisabled(added), 'removed item is released').toBe(false)
        );
      }
    );

    await step('a disabled fieldset disables every item', async () => {
      fieldset.disabled = true;
      group.fieldStatus = undefined;
      await group.updateComplete;
      await waitFor(() => {
        expect(items.map(exposedDisabled), 'exposed disabled').toEqual([
          true,
          true,
        ]);
        expect(
          group.matches(':state(disabled)'),
          'fieldset sets the disabled state'
        ).toBe(true);
      });
    });

    await step('enabling the fieldset restores own states', async () => {
      fieldset.disabled = false;
      await waitFor(() => {
        expect(items.map(exposedDisabled), 'exposed disabled').toEqual([
          false,
          true,
        ]);
        expect(
          items.map((item) => item.tabIndex),
          'tab stops'
        ).toEqual([0, -1]);
        expect(
          group.matches(':state(disabled)'),
          'fieldset clears the disabled state'
        ).toBe(false);
      });
    });

    await step('toggling the group status restores own states', async () => {
      group.fieldStatus = 'disabled';
      await group.updateComplete;
      group.fieldStatus = undefined;
      await group.updateComplete;
      await waitFor(() => {
        expect(items.map(exposedDisabled), 'exposed disabled').toEqual([
          false,
          true,
        ]);
        expect(
          items.map((item) => item.tabIndex),
          'tab stops'
        ).toEqual([0, -1]);
      });
    });
  },
};

export const AuthoredDisabledWhileGroupDisabledTest: Story = {
  render: () => html`
    <swc-radio-group field-status="disabled">
      <span slot="label">Shipping</span>
      <swc-radio value="standard"><span slot="label">Standard</span></swc-radio>
      <swc-radio value="express" disabled>
        <span slot="label">Express</span>
      </swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const [standard, express] = await getComponents<Radio>(group, 'swc-radio');

    await step(
      'app changes keep items disabled while the group is',
      async () => {
        await waitFor(() =>
          expect(
            [standard, express].map(exposedDisabled),
            'every item starts disabled'
          ).toEqual([true, true])
        );
        express.disabled = false;
        standard.disabled = true;
        await Promise.all([standard.updateComplete, express.updateComplete]);
        expect(
          [standard, express].map(exposedDisabled),
          'the group keeps every item disabled'
        ).toEqual([true, true]);
        await userEvent.click(express);
        expect(group.selected, 'a disabled group ignores clicks').toBe('');
      }
    );

    await step('enabling the group applies the app changes', async () => {
      group.fieldStatus = undefined;
      await group.updateComplete;
      await waitFor(() =>
        expect(
          [standard, express].map(exposedDisabled),
          'each item follows its own disabled'
        ).toEqual([true, false])
      );
    });
  },
};

export const SelectedItemDisabledRovingTabindexTest: Story = {
  render: () => html`
    <swc-radio-group selected="standard">
      <span slot="label">Shipping</span>
      <swc-radio value="standard">
        <span slot="label">Standard</span>
      </swc-radio>
      <swc-radio value="express">
        <span slot="label">Express</span>
      </swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const [selected, next] = Array.from(
      group.querySelectorAll<Radio>('swc-radio')
    );

    await waitFor(() => {
      expect([selected.tabIndex, next.tabIndex]).toEqual([0, -1]);
    });

    selected.disabled = true;
    await selected.updateComplete;

    await waitFor(() => {
      expect([selected.tabIndex, next.tabIndex]).toEqual([-1, 0]);
    });
  },
};

export const FieldsetDisabledValidityTest: Story = {
  render: () => html`
    <form>
      <fieldset disabled>
        <swc-radio-group name="color" required>
          <span slot="label">Favorite color</span>
          <swc-radio value="1"><span slot="label">Red</span></swc-radio>
        </swc-radio-group>
      </fieldset>
    </form>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    expect(group.willValidate).toBe(false);
    expect(group.validity.valueMissing).toBe(false);
    expect(group.checkValidity()).toBe(true);
  },
};

export const InvalidFormSubmissionTest: Story = {
  parameters: {
    // reason: the disabled group's label renders #c6c6c6 on white and only the radios expose `aria-disabled`, so axe can't apply the WCAG 1.4.3 inactive-component exemption and its `color-contrast` fails by design.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <form>
      <swc-radio-group
        name="shipping"
        selected="express"
        required
        field-status="invalid"
      >
        <span slot="label">Shipping</span>
        <swc-radio value="express"><span slot="label">Express</span></swc-radio>
        <span slot="error-text">
          Express shipping is unavailable for this address.
        </span>
      </swc-radio-group>
    </form>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;
    const submit = fn((event: Event) => event.preventDefault());
    const invalid = (event: Event): void => event.preventDefault();
    form.addEventListener('submit', submit);
    group.addEventListener('invalid', invalid);
    try {
      expect(group.validity.customError).toBe(true);
      expect(group.validity.valueMissing).toBe(false);
      expect(group.validationMessage).not.toBe('');
      expect(group.checkValidity()).toBe(false);
      expect(group.reportValidity()).toBe(false);
      expect(form.checkValidity()).toBe(false);
      form.requestSubmit();
      expect(submit).not.toHaveBeenCalled();

      group.fieldStatus = undefined;
      await group.updateComplete;
      expect(group.checkValidity()).toBe(true);
      expect(group.reportValidity()).toBe(true);
      form.requestSubmit();
      expect(submit).toHaveBeenCalledTimes(1);

      group.selected = '';
      await group.updateComplete;
      expect(group.validity.valueMissing).toBe(true);
      expect(group.validity.customError).toBe(false);
      group.fieldStatus = 'invalid';
      await group.updateComplete;
      expect(group.validity.valueMissing).toBe(true);
      expect(group.validity.customError).toBe(true);

      group.fieldStatus = 'disabled';
      await group.updateComplete;
      expect(group.willValidate).toBe(false);
      expect(group.checkValidity()).toBe(true);
      expect(form.checkValidity()).toBe(true);
    } finally {
      form.removeEventListener('submit', submit);
      group.removeEventListener('invalid', invalid);
    }
  },
};

const preventDefault = (event: Event): void => event.preventDefault();

const reportFormValidity = (event: Event): void => {
  (event.target as HTMLElement).closest('form')?.reportValidity();
};

export const InvalidSubmitFocusTest: Story = {
  parameters: {
    // reason: the disabled group's label renders #c6c6c6 on white and only the radios expose `aria-disabled`, so axe can't apply the WCAG 1.4.3 inactive-component exemption and its `color-contrast` fails by design.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <form @submit=${preventDefault}>
      <button type="button" id="before">Before</button>
      <swc-radio-group name="shipping" required>
        <span slot="label">Shipping</span>
        <swc-radio value="express"><span slot="label">Express</span></swc-radio>
        <swc-radio value="standard">
          <span slot="label">Standard</span>
        </swc-radio>
      </swc-radio-group>
      <button type="submit" id="submit">Submit</button>
    </form>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;
    const before = canvasElement.querySelector<HTMLButtonElement>('#before')!;
    const cancel = (event: Event): void => event.preventDefault();

    before.focus();
    group.addEventListener('invalid', cancel);
    form.requestSubmit();
    group.removeEventListener('invalid', cancel);
    expect(document.activeElement, 'a canceled invalid event keeps focus').toBe(
      before
    );

    form.requestSubmit();
    const [firstRadio] = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    expect(
      document.activeElement,
      'a blocked submit focuses the first radio when none is checked'
    ).toBe(firstRadio);

    before.focus();
    group.fieldStatus = 'disabled';
    await group.updateComplete;
    group.focus();
    expect(document.activeElement, 'a disabled group ignores focus()').toBe(
      before
    );
  },
};

// With `novalidate` the browser skips validation on submit, so nothing blocks
// the submit or moves focus; validity is only reported when called explicitly.
export const InvalidSubmitNoValidateTest: Story = {
  render: () => html`
    <form novalidate @submit=${preventDefault} @reset=${preventDefault}>
      <button type="button" id="before">Before</button>
      <swc-radio-group name="shipping" required>
        <span slot="label">Shipping</span>
        <swc-radio value="express"><span slot="label">Express</span></swc-radio>
        <swc-radio value="standard">
          <span slot="label">Standard</span>
        </swc-radio>
      </swc-radio-group>
      <button type="submit" id="submit">Submit</button>
      <button type="button" id="report" @click=${reportFormValidity}>
        Report validity
      </button>
    </form>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;
    const before = canvasElement.querySelector<HTMLButtonElement>('#before')!;
    const submit = fn();
    const invalid = fn();
    form.addEventListener('submit', submit);
    group.addEventListener('invalid', invalid);
    try {
      before.focus();
      form.requestSubmit();
      expect(submit, 'submit is not blocked').toHaveBeenCalledTimes(1);
      expect(invalid, 'submit fires no invalid event').not.toHaveBeenCalled();
      expect(document.activeElement, 'submit does not move focus').toBe(before);

      expect(form.checkValidity()).toBe(false);
      expect(invalid, 'checkValidity fires invalid').toHaveBeenCalledTimes(1);
      expect(document.activeElement, 'checkValidity is silent').toBe(before);

      const [invalidEvent] = invalid.mock.calls[0] as [Event];
      expect(invalidEvent.target, 'invalid targets the host').toBe(group);
      expect(group.matches(':invalid'), 'the host matches :invalid').toBe(true);
      const [firstRadio] = Array.from(
        group.querySelectorAll<Radio>('swc-radio')
      );
      group.focus();
      expect(
        document.activeElement,
        'host.focus() reaches the first radio'
      ).toBe(firstRadio);
      before.focus();

      expect(form.reportValidity()).toBe(false);
      expect(
        document.activeElement,
        'reportValidity focuses the first radio'
      ).toBe(firstRadio);
    } finally {
      form.removeEventListener('submit', submit);
      group.removeEventListener('invalid', invalid);
    }
  },
};

// With `error-text`, the validation message is its plain text while the group
// is invalid; otherwise it is the standard fallback. There is no host
// `setCustomValidity()`.
export const ValidationMessageTest: Story = {
  render: () => html`
    <swc-radio-group name="shipping" required field-status="invalid">
      <span slot="label">Shipping</span>
      <span slot="error-text">Express is unavailable.</span>
      <swc-radio value="express"><span slot="label">Express</span></swc-radio>
      <swc-radio value="standard"><span slot="label">Standard</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const error = group.querySelector<HTMLElement>('[slot="error-text"]')!;

    await step('uses error-text present before the first render', () => {
      expect(group.validationMessage).toBe('Express is unavailable.');
      expect(group.validity.customError).toBe(true);
      expect('setCustomValidity' in group).toBe(false);
    });

    await step('tracks text-only edits to error-text', async () => {
      error.textContent = 'Choose another shipping method.';
      await waitFor(() =>
        expect(group.validationMessage).toBe('Choose another shipping method.')
      );
    });

    await step('tracks a replacement error-text element', async () => {
      const replacement = document.createElement('span');
      replacement.slot = 'error-text';
      replacement.textContent = 'Express needs an address.';
      error.replaceWith(replacement);
      await waitFor(() =>
        expect(group.validationMessage).toBe('Express needs an address.')
      );
      replacement.remove();
    });

    await step('falls back when there is no error-text', async () => {
      await waitFor(() =>
        expect(group.validationMessage).toBe('Select an option.')
      );
    });

    await step(
      'error-text is not the message while the group is not invalid',
      async () => {
        const replacement = document.createElement('span');
        replacement.slot = 'error-text';
        replacement.textContent = 'Express needs an address.';
        group.append(replacement);
        group.fieldStatus = undefined;
        await group.updateComplete;
        expect(group.validity.customError).toBe(false);
        expect(group.validity.valueMissing).toBe(true);
        expect(group.validationMessage).toBe('Select an option.');
      }
    );

    await step('is empty once the group is valid', async () => {
      group.selected = 'standard';
      await group.updateComplete;
      expect(group.checkValidity()).toBe(true);
      expect(group.validationMessage).toBe('');
    });

    await step('keeps tracking error-text after being moved', async () => {
      group
        .querySelectorAll('[slot="error-text"]')
        .forEach((element) => element.remove());
      group.fieldStatus = 'invalid';
      const message = document.createElement('span');
      message.slot = 'error-text';
      message.textContent = 'First message.';
      group.append(message);
      await waitFor(() =>
        expect(group.validationMessage).toBe('First message.')
      );

      const parent = group.parentElement!;
      group.remove();
      parent.append(group);
      await group.updateComplete;
      message.textContent = 'Second message.';
      await waitFor(() =>
        expect(group.validationMessage).toBe('Second message.')
      );
    });
  },
};

// A native failure, selection changes, and `error-text` alone never set
// `field-status` or show an error. The application does that.
export const NoAutomaticErrorTest: Story = {
  render: () => html`
    <form novalidate>
      <swc-radio-group name="shipping" required>
        <span slot="label">Shipping</span>
        <span slot="error-text">Choose a shipping method.</span>
        <swc-radio value="express"><span slot="label">Express</span></swc-radio>
        <swc-radio value="standard">
          <span slot="label">Standard</span>
        </swc-radio>
      </swc-radio-group>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;
    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    const hasErrorUi = (): boolean =>
      group.shadowRoot?.querySelector('.swc-FormFieldErrorText') !== null;

    await step('a native failure does not set field-status', async () => {
      const cancel = (event: Event): void => event.preventDefault();
      group.addEventListener('invalid', cancel);
      try {
        expect(group.checkValidity()).toBe(false);
        expect(form.checkValidity()).toBe(false);
        expect(group.reportValidity()).toBe(false);
      } finally {
        group.removeEventListener('invalid', cancel);
      }
      await group.updateComplete;
      expect(group.fieldStatus).toBeUndefined();
      expect(group.hasAttribute('field-status')).toBe(false);
      expect(hasErrorUi()).toBe(false);
      expect(group.roleElement?.getAttribute('aria-invalid')).toBe('false');
    });

    await step('error-text alone does not make the group invalid', async () => {
      await userEvent.click(items[0]);
      await group.updateComplete;
      expect(group.selected).toBe('express');
      expect(group.checkValidity()).toBe(true);
      expect(group.validity.customError).toBe(false);
      expect(group.fieldStatus).toBeUndefined();
      expect(hasErrorUi()).toBe(false);
    });
  },
};

// Native constraints and authored `invalid` are separate sources. Clearing or
// satisfying one never clears the other.
export const IndependentValiditySourcesTest: Story = {
  render: () => html`
    <swc-radio-group name="shipping" required field-status="invalid">
      <span slot="label">Shipping</span>
      <span slot="error-text">Express is unavailable.</span>
      <swc-radio value="express"><span slot="label">Express</span></swc-radio>
      <swc-radio value="standard"><span slot="label">Standard</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );

    await step('both sources fail together', () => {
      expect(group.validity.valueMissing).toBe(true);
      expect(group.validity.customError).toBe(true);
    });

    await step('satisfying the native constraint keeps invalid', async () => {
      group.selected = 'standard';
      await group.updateComplete;
      expect(group.validity.valueMissing).toBe(false);
      expect(group.validity.customError).toBe(true);
      expect(group.checkValidity()).toBe(false);
    });

    await step('clearing invalid keeps a native failure', async () => {
      group.selected = '';
      group.fieldStatus = undefined;
      await group.updateComplete;
      expect(group.validity.customError).toBe(false);
      expect(group.validity.valueMissing).toBe(true);
      expect(group.checkValidity()).toBe(false);
    });
  },
};

// Disabled and read-only groups are barred from constraint validation through
// `field-status`, with no `disabled` or `readonly` attribute on the host.
export const BarredStatusesValidityTest: Story = {
  render: () => html`
    <form>
      <swc-radio-group name="shipping" required>
        <span slot="label">Shipping</span>
        <swc-radio value="express"><span slot="label">Express</span></swc-radio>
      </swc-radio-group>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;

    await step('a required empty group fails before any status', () => {
      expect(group.willValidate).toBe(true);
      expect(form.checkValidity()).toBe(false);
    });

    for (const status of ['disabled', 'readonly'] as const) {
      await step(`${status} does not block validation`, async () => {
        group.fieldStatus = status;
        await group.updateComplete;
        expect(group.hasAttribute(status)).toBe(false);
        expect(group.willValidate).toBe(false);
        expect(group.validity.valueMissing).toBe(false);
        expect(group.checkValidity()).toBe(true);
        expect(form.checkValidity()).toBe(true);
      });
    }

    await step('clearing the status validates again', async () => {
      group.fieldStatus = undefined;
      await group.updateComplete;
      expect(group.willValidate).toBe(true);
      expect(group.validity.valueMissing).toBe(true);
    });
  },
};

export const StatusFormDataTest: Story = {
  render: () => html`
    <form>
      <swc-radio-group name="shipping" selected="standard" required>
        <span slot="label">Shipping method</span>
        <swc-radio value="standard">
          <span slot="label">Standard</span>
        </swc-radio>
        <swc-radio value="express"><span slot="label">Express</span></swc-radio>
      </swc-radio-group>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;

    await step('read-only keeps the selected value in form data', async () => {
      group.fieldStatus = 'readonly';
      await group.updateComplete;
      expect(group.selected).toBe('standard');
      expect([...new FormData(form).entries()]).toEqual([
        ['shipping', 'standard'],
      ]);
    });

    await step(
      'disabled excludes the selected value from form data',
      async () => {
        group.fieldStatus = 'disabled';
        await group.updateComplete;
        expect(group.selected).toBe('standard');
        expect([...new FormData(form).entries()]).toEqual([]);
      }
    );

    await step(
      'clearing disabled includes the same selection again',
      async () => {
        group.fieldStatus = undefined;
        await group.updateComplete;
        expect(group.selected).toBe('standard');
        expect([...new FormData(form).entries()]).toEqual([
          ['shipping', 'standard'],
        ]);
      }
    );
  },
};

export const StatusKeptOnResetAndResubmitTest: Story = {
  render: () => html`
    <form @submit=${preventDefault}>
      <swc-radio-group name="shipping" required>
        <span slot="label">Shipping method</span>
        <span slot="error-text">Choose a shipping method.</span>
        <swc-radio value="standard">
          <span slot="label">Standard</span>
        </swc-radio>
        <swc-radio value="express"><span slot="label">Express</span></swc-radio>
      </swc-radio-group>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;

    for (const status of ['readonly', 'disabled'] as const) {
      await step(`resubmitting keeps ${status}`, async () => {
        group.fieldStatus = status;
        await group.updateComplete;
        const submit = fn();
        form.addEventListener('submit', submit, { once: true });
        form.requestSubmit();
        await group.updateComplete;
        expect(submit).toHaveBeenCalledTimes(1);
        expect(group.fieldStatus).toBe(status);
      });

      await step(`reset keeps ${status}`, async () => {
        form.reset();
        await group.updateComplete;
        expect(group.fieldStatus).toBe(status);
      });
    }

    await step('reset clears invalid', async () => {
      group.fieldStatus = 'invalid';
      await group.updateComplete;
      form.reset();
      await group.updateComplete;
      expect(group.fieldStatus).toBeUndefined();
    });
  },
};

export const StatusWarningsTest: Story = {
  play: async ({ step }) => {
    const statusWarnings = (calls: unknown[][]): unknown[][] =>
      calls.filter(([, message]) => String(message).includes('field-status'));

    await step('undefined is accepted without a warning', () =>
      withWarningSpy(async (calls) => {
        const group = await fixture<RadioGroup>(html`
          <swc-radio-group>
            <span slot="label">Shipping</span>
            <swc-radio value="express">
              <span slot="label">Express</span>
            </swc-radio>
          </swc-radio-group>
        `);
        try {
          expect(statusWarnings(calls)).toHaveLength(0);
        } finally {
          group.remove();
        }
      })
    );

    await step('valid is not accepted and produces a warning', () =>
      withWarningSpy(async (calls) => {
        const group = await fixture<RadioGroup>(html`
          <swc-radio-group field-status="valid">
            <span slot="label">Shipping</span>
            <swc-radio value="express">
              <span slot="label">Express</span>
            </swc-radio>
          </swc-radio-group>
        `);
        try {
          expect(statusWarnings(calls).length).toBeGreaterThan(0);
        } finally {
          group.remove();
        }
      })
    );

    await step('an unsupported status produces a warning', () =>
      withWarningSpy(async (calls) => {
        const group = await fixture<RadioGroup>(html`
          <!-- @ts-ignore: Intentionally unsupported status tests the enum warning. -->
          <swc-radio-group field-status="unsupported">
            <span slot="label">Shipping</span>
            <swc-radio value="express">
              <span slot="label">Express</span>
            </swc-radio>
          </swc-radio-group>
        `);
        try {
          expect(statusWarnings(calls).length).toBeGreaterThan(0);
        } finally {
          group.remove();
        }
      })
    );
  },
};
StatusWarningsTest.storyName = 'Status validation warnings';

export const SideLabelAlignmentTest: Story = {
  render: () => html`
    <swc-radio-group label-position="side">
      <span slot="label">Shipping method</span>
      <swc-radio value="1"><span slot="label">Standard</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const alignment = (): string =>
      getComputedStyle(group.shadowRoot!.querySelector('.swc-FormField')!)
        .alignItems;

    await step('side labels align to the start of the items', () => {
      expect(alignment()).toBe('start');
    });
  },
};

export const ItemStylingAttributesTest: Story = {
  render: () => html`
    <swc-radio-group size="l" emphasized field-status="invalid">
      <span slot="label">Favorite color</span>
      <swc-radio value="1"><span slot="label">Red</span></swc-radio>
      <swc-radio value="2"><span slot="label">Green</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    const attributes = () =>
      items.map((item) => [
        item.getAttribute('size'),
        item.hasAttribute('emphasized'),
      ]);

    expect(attributes(), 'the group propagates its styling state').toEqual([
      ['l', true],
      ['l', true],
    ]);
    expect(
      items.some((item) => item.hasAttribute('invalid')),
      'invalid does not recolor radios, so it is not propagated'
    ).toBe(false);

    group.size = 's';
    group.emphasized = false;
    await group.updateComplete;
    expect(attributes(), 'changes and removals propagate').toEqual([
      ['s', false],
      ['s', false],
    ]);

    for (const name of ['size', 'emphasized']) {
      expect(name in items[0], `${name} is not a radio property`).toBe(false);
    }
  },
};

export const LateDefinedRadiosTest: Story = {
  render: () => html`
    <div></div>
  `,
  play: async ({ canvasElement, step }) => {
    const tagName = `late-radio-${Math.random().toString(36).slice(2, 8)}`;
    const group = document.createElement('swc-radio-group') as RadioGroup;
    group.fieldStatus = 'disabled';
    group.selected = 'b';
    group.setAttribute('size', 'l');
    group.innerHTML = `
      <span slot="label">Favorite letter</span>
      <${tagName} value="a"><span slot="label">A</span></${tagName}>
      <${tagName} value="b"><span slot="label">B</span></${tagName}>
      <${tagName} value="c"><span slot="label">C</span></${tagName}>
    `;
    canvasElement.append(group);
    await group.updateComplete;
    customElements.define(tagName, class extends Radio {});
    const items = Array.from(group.querySelectorAll<Radio>(tagName));

    await step(
      'radios defined after the group renders are synced',
      async () => {
        await waitFor(() =>
          expect(items.map((item) => item.setSize)).toEqual([3, 3, 3])
        );
        expect(items.map((item) => item.posInSet)).toEqual([1, 2, 3]);
        expect(items.map((item) => item.checked)).toEqual([false, true, false]);
        expect(items.map((item) => item.effectiveDisabled)).toEqual([
          true,
          true,
          true,
        ]);
        expect(items[0].getAttribute('size')).toBe('l');
      }
    );

    await step('a disabled group ignores Space on a radio', () => {
      // Simulate a radio that hasn't picked up the group's disabled state.
      // Clicks are already suppressed on the disabled group; Space isn't.
      items[2].groupDisabled = false;
      items[2].dispatchEvent(
        new KeyboardEvent('keyup', { key: ' ', bubbles: true, composed: true })
      );
      expect(group.selected).toBe('b');
    });

    await step('enabling the group allows selection', async () => {
      group.fieldStatus = undefined;
      await group.updateComplete;
      items[2].click();
      expect(group.selected).toBe('c');
    });
  },
};

export const LateAddedSelectionTest: Story = {
  render: () => html`
    <swc-radio-group selected="2">
      <span slot="label">Favorite color</span>
      <swc-radio value="1"><span slot="label">Red</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const item = document.createElement('swc-radio') as Radio;
    item.value = '2';
    const label = document.createElement('span');
    label.slot = 'label';
    label.textContent = 'Green';
    item.append(label);
    group.append(item);

    await waitFor(() => {
      expect(item.checked).toBe(true);
      expect(item.tabIndex).toBe(0);
      expect(item.posInSet).toBe(2);
      expect(item.setSize).toBe(2);
    });
    expect(group.selected).toBe('2');
    expect(group.querySelector<Radio>('swc-radio[value="1"]')?.checked).toBe(
      false
    );
  },
};

export const InitialCheckedRadioTest: Story = {
  render: () => html`
    <swc-radio-group selected="1">
      <span slot="label" checked value="not-a-radio">Favorite color</span>
      <swc-radio value="1"><span slot="label">Red</span></swc-radio>
      <swc-radio value="2" checked><span slot="label">Green</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    expect(group.selected).toBe('2');
    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    expect(items.map((item) => item.checked)).toEqual([false, true]);
    expect(items[1].tabIndex).toBe(0);
    group.selected = '1';
    await group.updateComplete;
    group.formResetCallback();
    await group.updateComplete;
    expect(group.selected).toBe('2');
  },
};

export const FormStateRestoreTest: Story = {
  render: () => html`
    <form>
      <swc-radio-group name="color">
        <span slot="label">Favorite color</span>
        <swc-radio value="1" checked><span slot="label">Red</span></swc-radio>
        <swc-radio value="2"><span slot="label">Green</span></swc-radio>
      </swc-radio-group>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form') as HTMLFormElement;
    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    const changeSpy = fn();
    group.addEventListener('change', changeSpy);

    await step('restores the browser-supplied selection', async () => {
      group.formStateRestoreCallback('2');
      await group.updateComplete;
      expect(group.selected).toBe('2');
      expect(items.map((item) => item.checked)).toEqual([false, true]);
      expect(items[1].tabIndex).toBe(0);
      expect([...new FormData(form).entries()]).toEqual([['color', '2']]);
      expect(changeSpy).not.toHaveBeenCalled();
    });

    await step('ignores state that is not a string', async () => {
      group.formStateRestoreCallback(null);
      await group.updateComplete;
      expect(group.selected).toBe('2');
    });

    await step('reset still returns to the authored default', async () => {
      form.reset();
      await group.updateComplete;
      expect(group.selected).toBe('1');
    });
  },
};

export const FormStateRestoreBeforeFirstUpdateTest: Story = {
  render: () => html`
    <form></form>
  `,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement;
    const group = document.createElement('swc-radio-group') as RadioGroup;
    group.name = 'color';
    group.innerHTML = `
      <span slot="label">Favorite color</span>
      <swc-radio value="1" checked><span slot="label">Red</span></swc-radio>
      <swc-radio value="2"><span slot="label">Green</span></swc-radio>
    `;
    // The browser can restore state before the group's first update; the
    // restored value must win over the pre-checked item.
    group.formStateRestoreCallback('2');
    form.append(group);
    await group.updateComplete;

    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    expect(group.selected).toBe('2');
    expect(items.map((item) => item.checked)).toEqual([false, true]);
    expect([...new FormData(form).entries()]).toEqual([['color', '2']]);

    form.reset();
    await group.updateComplete;
    expect(group.selected).toBe('1');
  },
};

export const ReadOnlySelectionTest: Story = {
  ...ReadOnly,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    const press = (target: Radio, key: string) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          composed: true,
          cancelable: true,
        })
      );
    items[1].focus();

    // Focus moves with the keys, but selection does not follow it.
    press(items[1], 'ArrowRight');
    expect(document.activeElement, 'ArrowRight moves focus').toBe(items[2]);
    press(items[2], 'Home');
    expect(document.activeElement, 'Home moves focus').toBe(items[0]);
    expect(group.selected).toBe('baseball');
    expect(items.map((item) => item.checked)).toEqual([false, true, false]);

    group.fieldStatus = undefined;
    await group.updateComplete;
    press(items[0], 'ArrowRight');
    expect(document.activeElement).toBe(items[1]);
    expect(group.selected).toBe('baseball');
    press(items[1], 'ArrowRight');
    expect(group.selected).toBe('basketball');
  },
};

export const KeyboardNavigationTest: Story = {
  render: () => html`
    <swc-radio-group selected="1">
      <span slot="label">Shipping method</span>
      <swc-radio value="1"><span slot="label">Standard</span></swc-radio>
      <swc-radio value="2"><span slot="label">Priority</span></swc-radio>
      <swc-radio value="3" disabled>
        <span slot="label">Unavailable</span>
      </swc-radio>
      <swc-radio value="4"><span slot="label">Express</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    const press = (target: Radio, key: string) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          composed: true,
          cancelable: true,
        })
      );

    items[0].focus();
    press(items[0], 'ArrowLeft');
    expect(document.activeElement, 'ArrowLeft wraps to the last item').toBe(
      items[3]
    );
    expect(group.selected).toBe('4');

    press(items[3], 'ArrowUp');
    expect(document.activeElement, 'ArrowUp moves to the previous item').toBe(
      items[1]
    );
    expect(group.selected).toBe('2');

    press(items[1], 'ArrowRight');
    expect(document.activeElement, 'ArrowRight skips the disabled item').toBe(
      items[3]
    );
    expect(group.selected).toBe('4');

    press(items[3], 'ArrowDown');
    expect(document.activeElement, 'ArrowDown wraps to the first item').toBe(
      items[0]
    );
    expect(group.selected).toBe('1');
  },
};

export const FocusAndTabStopTest: Story = {
  render: () => html`
    <form @reset=${preventDefault}>
      <swc-radio-group name="shipping">
        <span slot="label">Shipping method</span>
        <swc-radio value="1"><span slot="label">Standard</span></swc-radio>
        <swc-radio value="2"><span slot="label">Priority</span></swc-radio>
        <swc-radio value="3"><span slot="label">Express</span></swc-radio>
      </swc-radio-group>
      <button type="button" id="outside">Outside</button>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const items = await getComponents<Radio>(group, 'swc-radio');
    const outside = canvasElement.querySelector<HTMLElement>('#outside')!;
    const press = (target: Radio, key: string) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          composed: true,
          cancelable: true,
        })
      );
    const tabIndexes = (): number[] => items.map((item) => item.tabIndex);

    await step('Home on the focused first radio selects it', () => {
      items[0].focus();
      press(items[0], 'Home');
      expect(group.selected).toBe('1');
    });

    await step('focus() lands on the checked radio, where keys work', () => {
      group.selected = '2';
      outside.focus();
      group.focus();
      expect(document.activeElement).toBe(items[1]);
      press(items[1], 'ArrowDown');
      expect(document.activeElement).toBe(items[2]);
      expect(group.selected).toBe('3');
    });

    await step('a cancelled keyboard change returns focus', async () => {
      let focusedDuringChange: Element | null = null;
      const cancel = (event: Event): void => {
        if (event.target === group) {
          focusedDuringChange = document.activeElement;
          event.preventDefault();
        }
      };
      group.addEventListener('change', cancel);
      press(items[2], 'ArrowUp');
      group.removeEventListener('change', cancel);
      expect(
        focusedDuringChange,
        'change listeners see the newly focused radio'
      ).toBe(items[1]);
      await waitFor(() => expect(document.activeElement).toBe(items[2]));
      expect(group.selected).toBe('3');
      expect(tabIndexes()).toEqual([-1, -1, 0]);
    });

    await step(
      'with nothing checked, the tab stop is the first radio',
      async () => {
        outside.focus();
        group.selected = '';
        await group.updateComplete;
        expect(tabIndexes()).toEqual([0, -1, -1]);
      }
    );

    await step('an arrow key with one enabled radio selects it', async () => {
      items[0].disabled = true;
      items[2].disabled = true;
      await waitFor(() => expect(items[1].tabIndex).toBe(0));
      items[1].focus();
      press(items[1], 'ArrowDown');
      expect(group.selected).toBe('2');
    });
  },
};

export const ChangeCancellationTest: Story = {
  render: () => html`
    <swc-radio-group selected="1">
      <span slot="label">Shipping method</span>
      <swc-radio value="1"><span slot="label">Standard</span></swc-radio>
      <swc-radio value="2"><span slot="label">Express</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    let changeEvent: Event | undefined;
    const cancelChange = (event: Event): void => {
      if (event.target !== group) {
        return;
      }
      changeEvent = event;
      event.preventDefault();
    };

    group.addEventListener('change', cancelChange);
    await userEvent.click(items[1]);
    await group.updateComplete;
    group.removeEventListener('change', cancelChange);

    expect(changeEvent?.cancelable).toBe(true);
    expect(group.selected, 'a cancelled change restores the old value').toBe(
      '1'
    );
    expect(items.map((item) => item.checked)).toEqual([true, false]);
  },
};

export const SingleChangeEventTest: Story = {
  render: () => html`
    <swc-radio-group selected="1">
      <span slot="label">Shipping method</span>
      <swc-radio value="1"><span slot="label">Standard</span></swc-radio>
      <swc-radio value="2"><span slot="label">Express</span></swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const items = await getComponents<Radio>(group, 'swc-radio');

    await step(
      'a group listener receives one change per selection',
      async () => {
        const changes: Event[] = [];
        const record = (event: Event): void => {
          changes.push(event);
        };
        group.addEventListener('change', record);
        await userEvent.click(items[1]);
        await group.updateComplete;
        group.removeEventListener('change', record);

        expect(changes, 'one change per selection').toHaveLength(1);
        expect(changes[0].target, 'the group dispatches the change').toBe(
          group
        );
        expect(changes[0].cancelable, 'the change is cancelable').toBe(true);
      }
    );
  },
};

export const ChangeStateTimingTest: Story = {
  render: () => html`
    <form>
      <swc-radio-group name="shipping" required>
        <span slot="label">Shipping method</span>
        <swc-radio value="1"><span slot="label">Standard</span></swc-radio>
        <swc-radio value="2"><span slot="label">Express</span></swc-radio>
      </swc-radio-group>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;
    const items = await getComponents<Radio>(group, 'swc-radio');
    const readState = (): unknown => ({
      checked: items.map((item) => item.checked),
      valueMissing: group.validity.valueMissing,
      entries: [...new FormData(form).entries()],
    });

    await step('a change listener reads the new state', async () => {
      let seen: unknown;
      const record = (event: Event): void => {
        if (event.target === group) {
          seen = readState();
        }
      };
      group.addEventListener('change', record);
      await userEvent.click(items[1]);
      group.removeEventListener('change', record);
      expect(seen).toEqual({
        checked: [false, true],
        valueMissing: false,
        entries: [['shipping', '2']],
      });
    });

    await step('a cancelled change restores state synchronously', async () => {
      const cancel = (event: Event): void => {
        if (event.target === group) {
          event.preventDefault();
        }
      };
      group.addEventListener('change', cancel);
      await userEvent.click(items[0]);
      group.removeEventListener('change', cancel);
      expect(group.selected).toBe('2');
      expect(readState()).toEqual({
        checked: [false, true],
        valueMissing: false,
        entries: [['shipping', '2']],
      });
    });
  },
};

export const SubmittableSelectionTest: Story = {
  render: () => html`
    <form>
      <swc-radio-group name="shipping" required>
        <span slot="label">Shipping method</span>
        <swc-radio value="1"><span slot="label">Standard</span></swc-radio>
        <swc-radio value="2" checked disabled>
          <span slot="label">Express</span>
        </swc-radio>
      </swc-radio-group>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;
    const entries = (): [string, FormDataEntryValue][] => [
      ...new FormData(form).entries(),
    ];
    const disabledItem = group.querySelector<Radio>('swc-radio[value="2"]')!;

    await step('a checked, disabled radio is not submitted', () => {
      expect(group.selected).toBe('2');
      expect(disabledItem.checked).toBe(true);
      expect(entries()).toEqual([]);
      expect(group.validity.valueMissing).toBe(true);
    });

    await step('enabling the checked radio submits it', async () => {
      disabledItem.disabled = false;
      await waitFor(() => expect(entries()).toEqual([['shipping', '2']]));
      expect(group.validity.valueMissing).toBe(false);
    });

    await step('removing the checked radio stops submitting it', async () => {
      disabledItem.remove();
      await waitFor(() => expect(entries()).toEqual([]));
      expect(group.selected, 'selected is kept as authored').toBe('2');
      expect(group.validity.valueMissing).toBe(true);
    });

    await step('a selected value no radio has is not submitted', async () => {
      group.selected = 'missing';
      await group.updateComplete;
      expect(entries()).toEqual([]);
      expect(group.validity.valueMissing).toBe(true);
    });

    await step('a radio added later with that value is submitted', async () => {
      const item = document.createElement('swc-radio') as Radio;
      item.value = 'missing';
      const label = document.createElement('span');
      label.slot = 'label';
      label.textContent = 'Overnight';
      item.append(label);
      group.append(item);
      await waitFor(() => expect(entries()).toEqual([['shipping', 'missing']]));
      expect(item.checked).toBe(true);
      expect(group.validity.valueMissing).toBe(false);
    });

    await step(
      'changing the matching radio value stops submitting it',
      async () => {
        group.querySelector<Radio>('swc-radio[value="missing"]')!.value =
          'renamed';
        await waitFor(() => expect(entries()).toEqual([]));
        expect(group.validity.valueMissing).toBe(true);
      }
    );

    await step('a restored value no radio has is not submitted', async () => {
      group.formStateRestoreCallback('restored');
      await group.updateComplete;
      expect(group.selected).toBe('restored');
      expect(entries()).toEqual([]);
      expect(group.validity.valueMissing).toBe(true);
    });
  },
};

export const FormParticipationTest: Story = {
  render: () => html`
    <form novalidate @submit=${preventDefault}>
      <swc-radio-group name="shipping" required>
        <span slot="label">Shipping method</span>
        <span slot="error-text">Choose a shipping method.</span>
        <swc-radio value="standard">
          <span slot="label">Standard</span>
        </swc-radio>
        <swc-radio value="express"><span slot="label">Express</span></swc-radio>
      </swc-radio-group>
      <button class="swc-Button swc-Button--secondary" type="reset">
        Reset
      </button>
    </form>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const form = canvasElement.querySelector('form')!;
    const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
    const submittedEntries: [string, FormDataEntryValue][][] = [];
    const submit = (): void => {
      submittedEntries.push([...new FormData(form).entries()]);
    };
    form.addEventListener('submit', submit);

    try {
      await step(
        'novalidate submits an empty group without setting an error',
        () => {
          expect(group.selected).toBe('');
          expect(group.validity.valueMissing).toBe(true);
          expect([...new FormData(form).entries()]).toEqual([]);
          form.requestSubmit();
          expect(group.fieldStatus).toBeUndefined();
          expect(
            group.shadowRoot?.querySelector('.swc-FormFieldErrorText')
          ).toBeNull();
          expect(submittedEntries).toEqual([[]]);
        }
      );

      await step(
        'user selection updates form data without clearing an authored error',
        async () => {
          group.fieldStatus = 'invalid';
          await group.updateComplete;
          await userEvent.click(items[0]);
          await group.updateComplete;
          expect(group.selected).toBe('standard');
          expect(group.fieldStatus).toBe('invalid');
          expect(group.validity.valueMissing).toBe(false);
          expect(group.validity.customError).toBe(true);
          expect(
            group.shadowRoot?.querySelector('.swc-FormFieldErrorText')
          ).toBeTruthy();
          expect([...new FormData(form).entries()]).toEqual([
            ['shipping', 'standard'],
          ]);
        }
      );

      await step('explicitly clearing invalid restores validity', async () => {
        group.fieldStatus = undefined;
        await group.updateComplete;
        expect(group.checkValidity()).toBe(true);
        expect(
          group.shadowRoot?.querySelector('.swc-FormFieldErrorText')
        ).toBeNull();
        form.requestSubmit();
        expect(submittedEntries).toEqual([[], [['shipping', 'standard']]]);
      });

      await step(
        'reset restores the empty default and clears invalid',
        async () => {
          group.fieldStatus = 'invalid';
          await group.updateComplete;
          expect(group.selected).toBe('standard');
          expect(
            group.shadowRoot?.querySelector('.swc-FormFieldErrorText')
          ).toBeTruthy();

          await userEvent.click(
            form.querySelector<HTMLButtonElement>('button[type="reset"]')!
          );
          await group.updateComplete;
          expect(group.fieldStatus).toBeUndefined();
          expect(group.selected).toBe('');
          expect(
            group.shadowRoot?.querySelector('.swc-FormFieldErrorText')
          ).toBeNull();
          expect([...new FormData(form).entries()]).toEqual([]);
          expect(group.validity.valueMissing).toBe(true);
        }
      );
    } finally {
      form.removeEventListener('submit', submit);
    }
  },
};

export const DuplicateValueWarningTest: Story = {
  play: async () => {
    await withWarningSpy(async (warnCalls) => {
      const group = await fixture<RadioGroup>(html`
        <swc-radio-group>
          <span slot="label">Shipping method</span>
          <swc-radio value="same">
            <span slot="label">Standard</span>
          </swc-radio>
          <swc-radio value="same">
            <span slot="label">Express</span>
          </swc-radio>
        </swc-radio-group>
      `);

      expect(
        warnCalls.some(
          ([, message]) =>
            typeof message === 'string' &&
            message.includes('share the value "same"')
        )
      ).toBe(true);
      group.parentElement?.remove();
    });
  },
};

export const UniqueValueNoWarningTest: Story = {
  play: async () => {
    await withWarningSpy(async (warnCalls) => {
      const group = await fixture<RadioGroup>(html`
        <swc-radio-group>
          <span slot="label">Shipping method</span>
          <swc-radio value="standard">
            <span slot="label">Standard</span>
          </swc-radio>
          <swc-radio value="express">
            <span slot="label">Express</span>
          </swc-radio>
        </swc-radio-group>
      `);

      expect(
        warnCalls.some(
          ([, message]) =>
            typeof message === 'string' && message.includes('share the value')
        )
      ).toBe(false);
      group.parentElement?.remove();
    });
  },
};

export const MultipleCheckedRadiosTest: Story = {
  play: async () => {
    const originalSwc = window.__swc;
    const warn = fn();
    window.__swc = { ...originalSwc, DEBUG: true, warn };
    let group: RadioGroup | undefined;
    try {
      group = await fixture<RadioGroup>(html`
        <swc-radio-group>
          <span slot="label">Favorite color</span>
          <swc-radio value="1" checked><span slot="label">Red</span></swc-radio>
          <swc-radio value="2" checked>
            <span slot="label">Green</span>
          </swc-radio>
        </swc-radio-group>
      `);
      expect(
        warn.mock.calls.some(
          (call) =>
            call[0] === group &&
            call[1] ===
              'Multiple <swc-radio> items are initially checked; the first checked item takes precedence.'
        )
      ).toBe(true);
      expect(group.selected).toBe('1');
      expect(
        Array.from(group.querySelectorAll<Radio>('swc-radio')).map(
          (item) => item.checked
        )
      ).toEqual([true, false]);
    } finally {
      group?.remove();
      window.__swc = originalSwc;
    }
  },
};

export const ExternalCheckedWarningTest: Story = {
  play: async ({ step }) => {
    await withWarningSpy(async (warnCalls) => {
      const group = await fixture<RadioGroup>(html`
        <swc-radio-group>
          <span slot="label">Favorite color</span>
          <swc-radio value="1" checked><span slot="label">Red</span></swc-radio>
          <swc-radio value="2"><span slot="label">Green</span></swc-radio>
          <swc-radio value="3"><span slot="label">Blue</span></swc-radio>
        </swc-radio-group>
      `);
      const items = Array.from(group.querySelectorAll<Radio>('swc-radio'));
      const externalWarnings = (value?: string): unknown[][] =>
        warnCalls.filter(
          ([, message, , options]) =>
            typeof message === 'string' &&
            message.includes('"checked" was changed directly') &&
            (value === undefined ||
              (options as { issues?: string[] } | undefined)?.issues?.includes(
                `value="${value}"`
              ))
        );

      try {
        await step('selection through the group does not warn', async () => {
          items[1].click();
          group.selected = '3';
          await group.updateComplete;
          // Each radio reflects `checked` during its update, and the group's
          // observer runs before these awaits resume.
          await Promise.all(items.map((item) => item.updateComplete));
          expect(externalWarnings()).toEqual([]);
        });

        await step('setting checked on a radio directly warns', async () => {
          items[0].checked = true;
          await waitFor(() => expect(externalWarnings('1')).toHaveLength(1));
        });

        await step(
          'appending a checked radio with another value warns',
          async () => {
            warnCalls.length = 0;
            const late = document.createElement('swc-radio') as Radio;
            late.value = '4';
            late.setAttribute('checked', '');
            group.append(late);
            await waitFor(() => expect(externalWarnings('4')).toHaveLength(1));
            expect(late.checked, 'the group still owns checked').toBe(false);
          }
        );

        await step(
          'appending the selected value checked does not warn',
          async () => {
            warnCalls.length = 0;
            group.selected = '5';
            await group.updateComplete;
            const matching = document.createElement('swc-radio') as Radio;
            matching.value = '5';
            matching.setAttribute('checked', '');
            group.append(matching);
            // The slot sync checks for outside changes before it sets
            // positions, and the radio's own update reflects `checked`.
            await waitFor(() => expect(matching.posInSet).toBe(5));
            await matching.updateComplete;
            expect(externalWarnings()).toEqual([]);
          }
        );
      } finally {
        group.parentElement?.remove();
      }
    });
  },
};

export const KeyboardPressedStateTest: Story = {
  render: () => html`
    <swc-radio-group>
      <span slot="label">Shipping method</span>
      <swc-radio value="standard"><span slot="label">Standard</span></swc-radio>
      <swc-radio value="disabled" disabled>
        <span slot="label">Unavailable</span>
      </swc-radio>
    </swc-radio-group>
  `,
  play: async ({ canvasElement, step }) => {
    const group = await getComponent<RadioGroup>(
      canvasElement,
      'swc-radio-group'
    );
    const [enabled, disabled] = await getComponents<Radio>(group, 'swc-radio');
    const buttonOf = (radio: Radio): HTMLElement =>
      radio.shadowRoot!.querySelector('.swc-Radio-button') as HTMLElement;
    const keyEvent = (
      type: 'keydown' | 'keyup',
      key: string,
      init: KeyboardEventInit = {}
    ): KeyboardEvent =>
      new KeyboardEvent(type, {
        key,
        bubbles: true,
        composed: true,
        cancelable: true,
        ...init,
      });

    await step(
      'Space sets :state(pressed) on keydown and clears on keyup',
      () => {
        enabled.focus();
        enabled.dispatchEvent(keyEvent('keydown', ' '));
        expect(
          enabled.matches(':state(pressed)'),
          'radio matches :state(pressed) during Space press'
        ).toBe(true);
        expect(
          getComputedStyle(buttonOf(enabled)).transform,
          'down-state press transform applies'
        ).not.toBe('none');

        enabled.dispatchEvent(keyEvent('keyup', ' '));
        expect(
          enabled.matches(':state(pressed)'),
          'radio clears :state(pressed) on keyup'
        ).toBe(false);
      }
    );

    await step(
      'Enter and modified Space do not trigger pressed state on a radio',
      async () => {
        group.selected = '';
        await group.updateComplete;
        await enabled.updateComplete;

        enabled.dispatchEvent(keyEvent('keydown', 'Enter'));
        expect(enabled.matches(':state(pressed)')).toBe(false);

        enabled.dispatchEvent(keyEvent('keydown', ' ', { shiftKey: true }));
        expect(enabled.matches(':state(pressed)')).toBe(false);
        enabled.dispatchEvent(keyEvent('keyup', ' ', { shiftKey: true }));
        expect(
          enabled.checked,
          'modified Space does not select the radio'
        ).toBe(false);

        // Modifier released before Space (Ctrl+Space keydown, then unmodified
        // Space keyup) must also not select the radio.
        enabled.dispatchEvent(keyEvent('keydown', ' ', { ctrlKey: true }));
        enabled.dispatchEvent(keyEvent('keyup', ' '));
        expect(
          enabled.checked,
          'Space keyup after modified keydown does not select the radio'
        ).toBe(false);
      }
    );

    await step('blur clears :state(pressed) mid-press', () => {
      enabled.focus();
      enabled.dispatchEvent(keyEvent('keydown', ' '));
      expect(enabled.matches(':state(pressed)')).toBe(true);

      enabled.blur();
      expect(enabled.matches(':state(pressed)')).toBe(false);
    });

    await step(
      'disabled and group-disabled radios suppress :state(pressed)',
      async () => {
        disabled.dispatchEvent(keyEvent('keydown', ' '));
        expect(disabled.matches(':state(pressed)')).toBe(false);

        group.fieldStatus = 'disabled';
        await group.updateComplete;
        await enabled.updateComplete;

        enabled.dispatchEvent(keyEvent('keydown', ' '));
        expect(enabled.matches(':state(pressed)')).toBe(false);

        group.fieldStatus = undefined;
        await group.updateComplete;
      }
    );

    await step(
      'disabling and re-enabling or reconnecting mid-press disarms Space activation',
      async () => {
        group.selected = '';
        await group.updateComplete;
        await enabled.updateComplete;

        enabled.focus();
        enabled.dispatchEvent(keyEvent('keydown', ' '));
        expect(enabled.matches(':state(pressed)')).toBe(true);

        enabled.disabled = true;
        await enabled.updateComplete;
        expect(enabled.matches(':state(pressed)')).toBe(false);

        enabled.disabled = false;
        await enabled.updateComplete;
        enabled.dispatchEvent(keyEvent('keyup', ' '));
        expect(
          enabled.checked,
          'disabling mid-press disarms Space activation on release'
        ).toBe(false);

        enabled.focus();
        enabled.dispatchEvent(keyEvent('keydown', ' '));
        expect(enabled.matches(':state(pressed)')).toBe(true);

        enabled.remove();
        group.append(enabled);
        await group.updateComplete;
        await enabled.updateComplete;
        enabled.dispatchEvent(keyEvent('keyup', ' '));
        expect(
          enabled.checked,
          'disconnecting mid-press disarms Space activation on release'
        ).toBe(false);
      }
    );

    await step(
      'connected-upgrade radios show :state(pressed) and activate on Space',
      async () => {
        const tagName = `upgrade-radio-${Math.random().toString(36).slice(2, 8)}`;
        const upgradeGroup = document.createElement(
          'swc-radio-group'
        ) as RadioGroup;
        upgradeGroup.innerHTML = `
          <span slot="label">Upgrade test</span>
          <${tagName} value="one"><span slot="label">One</span></${tagName}>
        `;
        canvasElement.append(upgradeGroup);
        await upgradeGroup.updateComplete;

        customElements.define(tagName, class extends Radio {});
        const upgraded = upgradeGroup.querySelector<Radio>(tagName)!;
        await upgraded.updateComplete;

        upgraded.focus();
        upgraded.dispatchEvent(keyEvent('keydown', ' '));
        expect(
          upgraded.matches(':state(pressed)'),
          'upgraded radio matches :state(pressed)'
        ).toBe(true);

        upgraded.dispatchEvent(keyEvent('keyup', ' '));
        expect(upgraded.matches(':state(pressed)')).toBe(false);
        expect(
          upgradeGroup.selected,
          'upgraded radio selects on Space keyup'
        ).toBe('one');

        upgradeGroup.remove();
      }
    );
  },
};
