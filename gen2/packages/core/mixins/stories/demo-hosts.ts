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

import { css, html, LitElement, type TemplateResult } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';

import { FieldDescriptionMixin, LabellingMixin } from '../../mixins.js';

declare global {
  interface HTMLElementTagNameMap {
    'demo-field-description-host': DemoFieldDescriptionHost;
    'demo-labelling-host': DemoLabellingHost;
  }
}

const DEMO_STYLES = css`
  :host {
    --_swc-demo-negative-color: #d7373f;

    display: inline-flex;
    flex-direction: column;
    gap: 4px;
    font: inherit;
  }

  input {
    box-sizing: border-box;
    padding: 6px 8px;
    font: inherit;
    border: 1px solid var(--swc-gray-500);
    border-radius: 4px;
  }

  :host([invalid]) input {
    border-color: var(--_swc-demo-negative-color);
  }

  .swc-FormFieldDescription,
  .swc-FormFieldErrorText {
    font-size: smaller;
  }

  .swc-FormFieldErrorText,
  .swc-FormFieldDescription--invalid {
    color: var(--_swc-demo-negative-color);
  }
`;

/**
 * @internal
 *
 * Storybook-only host that consumes {@link FieldDescriptionMixin} directly. Exposes a
 * plain `invalid` property so the demo can show `error-text` gating.
 */
@customElement('demo-field-description-host')
export class DemoFieldDescriptionHost extends FieldDescriptionMixin(
  LitElement
) {
  static override styles = DEMO_STYLES;

  private get _inputId(): string {
    return 'demo-field-description-host-input';
  }

  /** Whether the demo field is in an invalid state. */
  @property({ type: Boolean, reflect: true })
  public invalid = false;

  /** Passes a decorative `errorIcon` to `renderFieldDescription()`. */
  @property({ type: Boolean, attribute: 'show-error-icon' })
  public showErrorIcon = false;

  public override get roleElement(): HTMLInputElement | null {
    return this.renderRoot.querySelector('input');
  }

  protected override render(): TemplateResult {
    return html`
      <label for=${this._inputId}>Description</label>
      <input
        id=${this._inputId}
        aria-invalid=${ifDefined(this.invalid ? 'true' : undefined)}
      />
      ${this.renderFieldDescription({
        errorIcon: this.showErrorIcon
          ? html`
              <span class="demo-error-icon"></span>
            `
          : undefined,
      })}
    `;
  }
}

/**
 * @internal
 *
 * Storybook-only host that consumes {@link LabellingMixin} directly, the way
 * a non-text-field component would: it renders a bare `<input>` as its role
 * element and calls `renderLabel()` in its own template.
 */
@customElement('demo-labelling-host')
export class DemoLabellingHost extends LabellingMixin(LitElement) {
  static override styles = DEMO_STYLES;

  private get _inputId(): string {
    return 'demo-labelling-host-input';
  }

  /**
   * Optional placeholder forwarded to the inner `<input>`. Exposed so stories
   * can demonstrate the mixin's placeholder-only-name dev-mode warning.
   */
  @property({ type: String })
  public override placeholder?: string;

  /** Renders the label with no `for` target, as a group with no labelable control would. */
  @property({ type: Boolean, attribute: 'no-control' })
  public noControl = false;

  public override get roleElement(): HTMLInputElement | null {
    return this.renderRoot.querySelector('input');
  }

  protected override render(): TemplateResult {
    return html`
      ${this.renderLabel(this.noControl ? undefined : this._inputId)}
      <input id=${this._inputId} placeholder=${ifDefined(this.placeholder)} />
    `;
  }
}
