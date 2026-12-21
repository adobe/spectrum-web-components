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

import { CSSResultArray, html, PropertyValues, TemplateResult } from 'lit';
import { unsafeSVG } from 'lit/directives/unsafe-svg.js';

import { RadioGroupBase } from '@adobe/spectrum-wc-core/components/radio-group/RadioGroup.base.js';
import { DEFAULT_NECESSITY_INDICATOR_TEXT } from '@adobe/spectrum-wc-core/types.js';
import { Icon_AlertTriangle } from '@adobe/spectrum-wc-icons/AlertTriangle.js';

import { Icon } from '../icon/Icon.js';
import { UiIcon } from '../ui-icons/UiIcon.js';
import { Radio } from './Radio.js';

import formFieldStyles from '../../stylesheets/_lit-styles/form-fields.css';
import styles from './radio-group.css';

/** The id of the rendered group label, the slotted-label name fallback. */
const LABEL_ID = 'swc-radio-group-label';

/**
 * Coordinates a set of `swc-radio` items as a single mutually-exclusive selection.
 *
 * @element swc-radio-group
 * @status experimental
 * @since 2.0.0-beta.8
 *
 * @slot - The `swc-radio` items to manage.
 * @slot label - Visible group label.
 * @slot description - Group-level guidance text.
 * @slot error-text - Error message shown while `field-status="invalid"`; also the validation message.
 *
 * @fires change - User selection only, not `selected` changes in code. Cancelable; `preventDefault()` reverts it.
 *
 * @cssprop --swc-radio-group-item-gap - Space between items, or between wrapped rows when horizontal. Changes by size.
 * @cssprop --swc-radio-group-side-label-gap - Space between a side label and the items. Changes by size.
 * @cssprop --swc-radio-group-row-gap - Space between the label, items, and description. Changes by size.
 * @cssprop --swc-field-label-max-inline-size - `label-position="side"` only: max inline size of the label's grid column. Defaults to 25ch.
 * @cssprop --swc-form-field-label-font-size - Font size of the visible group label. Changes by size.
 * @cssprop --swc-form-field-description-font-size - Font size of the description and error text. Changes by size.
 * @cssprop --swc-form-field-necessity-gap - Space between the label text and the necessity indicator. Changes by size.
 * @cssprop --swc-form-field-invalid-icon-gap - Space between the error icon and the error message. Changes by size.
 *
 * @example
 * <swc-radio-group name="shipping">
 *   <span slot="label">Shipping method</span>
 *   <swc-radio value="standard"><span slot="label">Standard</span></swc-radio>
 *   <swc-radio value="express"><span slot="label">Express</span></swc-radio>
 * </swc-radio-group>
 */
export class RadioGroup extends RadioGroupBase {
  public static override readonly tagName = 'swc-radio-group';
  public static override readonly dependencies = [Radio, UiIcon, Icon];

  public static override get styles(): CSSResultArray {
    return [formFieldStyles, styles];
  }

  public override get roleElement(): Element | null {
    return this.renderRoot.querySelector('.swc-RadioGroup');
  }

  protected override willUpdate(changedProperties: PropertyValues): void {
    super.willUpdate(changedProperties);
    const target = this.roleElement;
    if (target?.getAttribute('aria-labelledby') === LABEL_ID) {
      target.removeAttribute('aria-labelledby');
    }
  }

  protected override updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);
    // Must run after `super.updated()` so explicit accessible-name properties
    // take precedence over the visible slotted-label fallback.
    const target = this.roleElement as
      | (Element & {
          ariaLabelledByElements: Element[] | null;
        })
      | null;
    if (!target) {
      return;
    }
    if (target.ariaLabelledByElements?.length || this.accessibleLabel) {
      return;
    }
    const label = this.renderRoot.querySelector('.swc-FormFieldLabel');
    if (label) {
      label.id = LABEL_ID;
      target.setAttribute('aria-labelledby', label.id);
    } else {
      target.removeAttribute('aria-labelledby');
    }
  }

  protected override render(): TemplateResult {
    // Keep `role="radiogroup"` on this outer element: other placements break
    // item position or group name announcements in some browser/AT
    // combinations. A `div` can't use `<label for>`, so `updated()` wires the
    // slotted label.
    const invalid = this.fieldStatus === 'invalid';
    // Read-only groups are barred from validation, so `required` has no effect
    // and isn't exposed to assistive technology or shown as a necessity
    // indicator.
    const readOnly = this.fieldStatus === 'readonly';
    return html`
      <div
        class="swc-FormField swc-RadioGroup"
        role="radiogroup"
        tabindex="-1"
        aria-required=${this.required && !readOnly ? 'true' : 'false'}
        aria-invalid=${invalid ? 'true' : 'false'}
        aria-readonly=${readOnly ? 'true' : 'false'}
      >
        ${this.renderLabel(
          undefined,
          readOnly
            ? undefined
            : {
                required: this.required,
                necessityIndicator: this.necessityIndicator,
                necessityIndicatorText: DEFAULT_NECESSITY_INDICATOR_TEXT,
                necessityIcon: html`
                  <swc-ui-icon
                    icon="asterisk"
                    size=${this.resolvedSize}
                  ></swc-ui-icon>
                `,
              }
        )}
        <div class="swc-RadioGroup-items">
          <slot></slot>
        </div>
        ${this.renderFieldDescription({
          invalid,
          errorIcon: this.effectiveDisabled
            ? undefined
            : html`
                <swc-icon>${unsafeSVG(Icon_AlertTriangle())}</swc-icon>
              `,
        })}
      </div>
    `;
  }
}
