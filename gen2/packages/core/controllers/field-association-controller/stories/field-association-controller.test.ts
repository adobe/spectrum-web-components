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
 * These Storybook play tests exercise `FieldAssociationController` through the
 * three dedicated harnesses (`demo-field-text`, `demo-field-radio`,
 * `demo-field-combobox`), so a failure isolates to the controller rather than a
 * full `swc-*` component. Values are read back through the native
 * `new FormData(form)`, which includes form-associated custom elements.
 */

import { expect, fn } from 'storybook/test';

import './demo-hosts.js';

import preview from '../../../../swc/.storybook/preview';
import type {
  DemoFieldCombobox,
  DemoFieldHostBase,
  DemoFieldRadio,
  DemoFieldStatus,
  DemoFieldText,
} from './demo-hosts.js';
import { meta as fieldMeta } from './field-association-controller.stories.js';
import {
  DefaultValueReset,
  DisabledCascade,
  Exclusion,
  FieldStatusBarring,
  FormValue,
  Validity,
} from './field-association-controller.stories.js';

// ─────────────────────────
//     HELPERS
// ─────────────────────────

/** Resolves the form and requires it to exist. */
function getForm(canvasElement: HTMLElement): HTMLFormElement {
  const form = canvasElement.querySelector('form');
  if (!form) {
    throw new Error('form not found');
  }
  return form;
}

/** Requires a harness of the given tag inside the form. */
function getHost<T extends DemoFieldHostBase>(
  form: HTMLFormElement,
  tag: string
): T {
  const host = form.querySelector<T>(tag);
  if (!host) {
    throw new Error(`${tag} not found`);
  }
  return host;
}

// ─────────────────────────
//     META
// ─────────────────────────

const meta = preview.meta({
  ...fieldMeta.input,
  title: 'Controllers/Field association controller/Tests',
  parameters: {
    ...fieldMeta.input.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
});

// A non-null value is included in FormData.
export const FormValueTest = meta.story({
  name: 'Form value included (test)',
  ...FormValue.input,
  play: async ({ canvasElement, step }) => {
    const form = getForm(canvasElement);
    const host = getHost<DemoFieldText>(form, 'demo-field-text');
    await host.updateComplete;

    await step('the value is submitted under the field name', () => {
      expect(new FormData(form).get('username')).toBe('Example');
    });

    await step('form and willValidate pass through to the host', () => {
      expect(host.form, 'form resolves to the owning form').toBe(form);
      expect(host.willValidate, 'the field is validation-eligible').toBe(true);
    });
  },
});

// setValue(null) excludes an unselected field.
export const ExclusionTest = meta.story({
  name: 'Excluded when unselected (test)',
  ...Exclusion.input,
  play: async ({ canvasElement, step }) => {
    const form = getForm(canvasElement);
    const host = getHost<DemoFieldCombobox>(form, 'demo-field-combobox');
    await host.updateComplete;

    await step('unselected combobox is excluded from FormData', () => {
      expect(new FormData(form).has('color')).toBe(false);
    });

    await step('selecting a value includes it', async () => {
      host.value = 'Red';
      await host.updateComplete;
      expect(new FormData(form).get('color')).toBe('Red');
    });
  },
});

// formResetCallback restores the field to its authored value attribute.
export const DefaultValueResetTest = meta.story({
  name: 'Default value restored on reset (test)',
  ...DefaultValueReset.input,
  play: async ({ canvasElement, step }) => {
    const form = getForm(canvasElement);
    const host = getHost<DemoFieldText>(form, 'demo-field-text');
    await host.updateComplete;

    await step('a changed value is submitted', async () => {
      host.value = 'Updated';
      await host.updateComplete;
      expect(new FormData(form).get('nickname')).toBe('Updated');
    });

    await step(
      'native reset restores the value attribute default',
      async () => {
        form.reset();
        await host.updateComplete;
        expect(host.value, 'value restored to the initial attribute').toBe(
          'Example'
        );
        expect(new FormData(form).get('nickname')).toBe('Example');
      }
    );
  },
});

// <fieldset disabled> cascades and fires onDisabledChange once per change.
export const DisabledCascadeTest = meta.story({
  name: 'Disabled cascade (test)',
  ...DisabledCascade.input,
  play: async ({ canvasElement, step }) => {
    const form = getForm(canvasElement);
    const fieldset = form.querySelector('fieldset');
    if (!fieldset) {
      throw new Error('fieldset not found');
    }
    const textHost = getHost<DemoFieldText>(form, 'demo-field-text');
    const radioHost = getHost<DemoFieldRadio>(form, 'demo-field-radio');
    await textHost.updateComplete;
    await radioHost.updateComplete;

    // The story renders `<fieldset disabled>`, so both fields start cascaded
    // off. Assert cascade counts as deltas from that settled baseline.
    const textBaseline = textHost.disabledChangeCount;
    const radioBaseline = radioHost.disabledChangeCount;

    await step('both fields start excluded under the disabled fieldset', () => {
      expect(
        textHost.shadowRoot?.querySelector('input')?.disabled,
        'inner text control starts disabled'
      ).toBe(true);
      const data = new FormData(form);
      expect(data.has('first'), 'text excluded while disabled').toBe(false);
      expect(data.has('subscribe'), 'radio excluded while disabled').toBe(
        false
      );
    });

    await step(
      'enabling the fieldset recovers participation and fires once',
      async () => {
        fieldset.disabled = false;
        await textHost.updateComplete;
        await radioHost.updateComplete;

        expect(
          textHost.disabledChangeCount - textBaseline,
          'text cascade fired once'
        ).toBe(1);
        expect(
          radioHost.disabledChangeCount - radioBaseline,
          'radio cascade fired once'
        ).toBe(1);

        const data = new FormData(form);
        expect(data.get('first')).toBe('Example');
        expect(data.get('subscribe')).toBe('yes');
      }
    );

    await step(
      'disabling again cascades, excludes both, and fires once more',
      async () => {
        fieldset.disabled = true;
        await textHost.updateComplete;
        await radioHost.updateComplete;

        expect(
          textHost.disabledChangeCount - textBaseline,
          'text cascade fired twice total'
        ).toBe(2);
        expect(
          radioHost.disabledChangeCount - radioBaseline,
          'radio cascade fired twice total'
        ).toBe(2);
        expect(
          textHost.shadowRoot?.querySelector('input')?.disabled,
          'inner text control is disabled again'
        ).toBe(true);

        const data = new FormData(form);
        expect(data.has('first'), 'text excluded again').toBe(false);
        expect(data.has('subscribe'), 'radio excluded again').toBe(false);
      }
    );
  },
});

// validity, validationMessage, checkValidity pass through to internals.
export const ValidityTest = meta.story({
  name: 'Validity pass-throughs (test)',
  ...Validity.input,
  play: async ({ canvasElement, step }) => {
    const form = getForm(canvasElement);
    const host = getHost<DemoFieldText>(form, 'demo-field-text');
    await host.updateComplete;
    const input = host.shadowRoot?.querySelector('input');
    if (!input) {
      throw new Error('inner input not found');
    }

    await step(
      'required-but-empty is invalid through the pass-throughs',
      () => {
        expect(host.willValidate, 'field is validation-eligible').toBe(true);
        expect(host.checkValidity(), 'checkValidity reflects invalid').toBe(
          false
        );
        expect(host.validity.valid, 'validity.valid is false').toBe(false);
        expect(host.validity.valueMissing, 'valueMissing is true').toBe(true);
        expect(
          host.validity.valueMissing,
          'host validity matches the inner control'
        ).toBe(input.validity.valueMissing);
        expect(
          host.validationMessage.length,
          'validationMessage is non-empty'
        ).toBeGreaterThan(0);
      }
    );

    await step('a valid value clears the invalid state', async () => {
      host.value = 'ada@example.com';
      await host.updateComplete;
      expect(host.checkValidity(), 'checkValidity reflects valid').toBe(true);
      expect(host.validity.valid, 'validity.valid is true').toBe(true);
      expect(host.reportValidity(), 'reportValidity passes through').toBe(true);
    });
  },
});

// getStatus drives disabled, barred, the custom state, and click suppression.
export const FieldStatusBarringTest = meta.story({
  name: 'Field status barring (test)',
  ...FieldStatusBarring.input,
  play: async ({ canvasElement, step }) => {
    const form = getForm(canvasElement);
    const [locked, viewOnly] = [
      ...form.querySelectorAll<DemoFieldStatus>('demo-field-status'),
    ];
    await locked.updateComplete;
    await viewOnly.updateComplete;

    await step('disabled status bars, sets the state, drops the value', () => {
      expect(locked.barred, 'disabled is barred').toBe(true);
      expect(locked.willValidate, 'disabled does not validate').toBe(false);
      expect(locked.matches(':state(disabled)')).toBe(true);
      expect(new FormData(form).has('locked')).toBe(false);
    });

    await step('readonly bars validation without the disabled state', () => {
      expect(viewOnly.barred, 'readonly is barred').toBe(true);
      expect(viewOnly.willValidate, 'readonly does not validate').toBe(false);
      expect(viewOnly.matches(':state(disabled)')).toBe(false);
    });

    await step('clicks are suppressed only while disabled', async () => {
      let lockedClicks = 0;
      let viewOnlyClicks = 0;
      locked.addEventListener('click', () => (lockedClicks += 1));
      viewOnly.addEventListener('click', () => (viewOnlyClicks += 1));
      locked.click();
      viewOnly.click();
      expect(lockedClicks, 'disabled click dropped').toBe(0);
      expect(viewOnlyClicks, 'readonly click delivered').toBe(1);
    });

    await step('clicks in slotted text content are not suppressed', () => {
      const description = document.createElement('span');
      description.slot = 'description';
      const link = document.createElement('a');
      description.append(link);
      const control = document.createElement('span');
      locked.append(description, control);
      const linkClick = fn();
      const controlClick = fn();
      link.addEventListener('click', linkClick);
      control.addEventListener('click', controlClick);
      link.click();
      control.click();
      description.remove();
      control.remove();
      expect(linkClick, 'description link click delivered').toHaveBeenCalled();
      expect(
        controlClick,
        'default-slot child click dropped'
      ).not.toHaveBeenCalled();
    });

    await step('clearing the status restores everything', async () => {
      locked.fieldStatus = undefined;
      await locked.updateComplete;
      expect(locked.barred).toBe(false);
      expect(locked.willValidate).toBe(true);
      expect(locked.matches(':state(disabled)')).toBe(false);
      expect(new FormData(form).get('locked')).toBe('Example');
    });
  },
});
