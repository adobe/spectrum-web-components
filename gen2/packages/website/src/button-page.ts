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
import { html, LitElement, nothing } from 'lit';

import { TextField } from '@adobe/spectrum-wc/components/text-field';
import {
  BUTTON_FILL_STYLES,
  BUTTON_VALID_SIZES,
  BUTTON_VARIANTS,
  type ButtonFillStyle,
  type ButtonSize,
  type ButtonVariant,
} from '@adobe/spectrum-wc-core/components/button';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';

interface AttributeDoc {
  name: string;
  description?: string;
  default?: string;
  type?: { text: string };
  parsedType?: { text: string };
}

declare const __SWC_BUTTON_ATTRIBUTES__: AttributeDoc[];

const attributes = __SWC_BUTTON_ATTRIBUTES__;

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

class WebsiteButtonPage extends LitElement {
  public static override properties = {
    label: { state: true },
    variant: { state: true },
    fillStyle: { state: true },
    size: { state: true },
    disabled: { state: true },
    pending: { state: true },
    activations: { state: true },
    message: { state: true },
    copyError: { state: true },
  };

  private label = 'Make something great';
  private variant: ButtonVariant = 'accent';
  private fillStyle: ButtonFillStyle = 'fill';
  private size: ButtonSize = 'l';
  private disabled = false;
  private pending = false;
  private activations = 0;
  private message = '';
  private copyError = '';

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  private get fillOnly(): boolean {
    return this.variant === 'accent' || this.variant === 'negative';
  }

  private get source(): string {
    const state = this.disabled ? ' disabled' : this.pending ? ' pending' : '';
    const name = this.label.trim() ? '' : ' accessible-label="Example button"';
    return `<swc-button variant="${this.variant}" fill-style="${this.fillStyle}" size="${this.size}"${state}${name}>\n  ${escapeHtml(this.label)}\n</swc-button>`;
  }

  private updateLabel(event: Event): void {
    if (event.currentTarget instanceof TextField) {
      this.label = event.currentTarget.value;
    }
  }

  private updateOption(event: Event): void {
    if (!(event.currentTarget instanceof HTMLSelectElement)) {
      throw new TypeError('Expected a playground select control.');
    }
    const { name, value } = event.currentTarget;
    if (name === 'variant') {
      const variant = BUTTON_VARIANTS.find((option) => option === value);
      if (!variant) {
        throw new Error(`Unknown button variant: ${value}`);
      }
      this.variant = variant;
      if (this.fillOnly) {
        this.fillStyle = 'fill';
      }
    } else if (name === 'fill-style') {
      const fillStyle = BUTTON_FILL_STYLES.find((option) => option === value);
      if (!fillStyle) {
        throw new Error(`Unknown button fill style: ${value}`);
      }
      this.fillStyle = fillStyle;
    } else if (name === 'size') {
      const size = BUTTON_VALID_SIZES.find((option) => option === value);
      if (!size) {
        throw new Error(`Unknown button size: ${value}`);
      }
      this.size = size;
    }
  }

  private updateState(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) {
      throw new TypeError('Expected a playground state checkbox.');
    }
    const { name, checked } = event.currentTarget;
    if (name === 'disabled') {
      this.disabled = checked;
      if (checked) {
        this.pending = false;
      }
    } else {
      this.pending = checked;
      if (checked) {
        this.disabled = false;
      }
    }
  }

  private activate(): void {
    this.activations += 1;
    this.message = `Button activated ${this.activations} ${this.activations === 1 ? 'time' : 'times'}.`;
  }

  private async copySource(): Promise<void> {
    this.message = '';
    this.copyError = '';
    try {
      await navigator.clipboard.writeText(this.source);
      this.message = 'HTML copied. Include the setup imports shown below.';
    } catch (error) {
      console.error('Could not copy the Button example.', error);
      this.copyError =
        'Could not copy HTML. Select and copy the code below instead.';
    }
  }

  protected override render() {
    return html`
      <div class="docs-layout">
        <aside class="docs-sidebar">
          <a class="text-link" href="#/">
            <span aria-hidden="true">&larr;</span>
            Back to the playground
          </a>
          <p class="eyebrow">Components</p>
          <nav aria-label="Component documentation">
            <a
              class="docs-active"
              href="#/components/button"
              aria-current="page"
            >
              Button
            </a>
          </nav>
          <p class="sidebar-note">
            One component, fully explored.
            <br />
            More to come as this prototype grows.
          </p>
        </aside>
        <article class="docs-content">
          <p class="eyebrow">Components / Actions</p>
          <h1 tabindex="-1">Button</h1>
          <p class="docs-lead">
            A small invitation to do something. Buttons turn intent into action,
            from saving an idea to starting something new.
          </p>
          <div class="component-meta">
            <code>&lt;swc-button&gt;</code>
            <span>Gen2</span>
            <a
              href="https://github.com/adobe/spectrum-web-components/tree/main/gen2/packages/swc/components/button"
            >
              View source
              <span aria-hidden="true">&nearr;</span>
            </a>
          </div>
          <section aria-labelledby="playground-heading">
            <h2 id="playground-heading">Make it yours</h2>
            <p>Change a property. Try the button. Take the HTML with you.</p>
            <div class="playground">
              <div
                class="button-preview"
                role="group"
                aria-label="Button preview"
              >
                <span class="preview-label">Live preview</span>
                <swc-button
                  variant=${this.variant}
                  fill-style=${this.fillStyle}
                  size=${this.size}
                  ?disabled=${this.disabled}
                  ?pending=${this.pending}
                  accessible-label=${this.label.trim()
                    ? nothing
                    : 'Example button'}
                  @click=${this.activate}
                >
                  ${this.label}
                </swc-button>
                <span class="preview-hint">
                  A real web component. Go ahead, press it.
                </span>
              </div>
              <div
                class="playground-controls"
                role="group"
                aria-label="Button controls"
              >
                <swc-text-field
                  .value=${this.label}
                  @input=${this.updateLabel}
                  maxlength="100"
                >
                  <span slot="label">Button label</span>
                </swc-text-field>
                <label class="control-label">
                  Variant
                  <select name="variant" @change=${this.updateOption}>
                    ${BUTTON_VARIANTS.map(
                      (variant) => html`
                        <option
                          value=${variant}
                          ?selected=${variant === this.variant}
                        >
                          ${variant}
                        </option>
                      `
                    )}
                  </select>
                </label>
                <label class="control-label">
                  Fill style
                  <select
                    name="fill-style"
                    ?disabled=${this.fillOnly}
                    @change=${this.updateOption}
                  >
                    ${BUTTON_FILL_STYLES.map(
                      (fill) => html`
                        <option
                          value=${fill}
                          ?selected=${fill === this.fillStyle}
                        >
                          ${fill}
                        </option>
                      `
                    )}
                  </select>
                </label>
                <label class="control-label">
                  Size
                  <select name="size" @change=${this.updateOption}>
                    ${BUTTON_VALID_SIZES.map(
                      (size) => html`
                        <option value=${size} ?selected=${size === this.size}>
                          ${size}
                        </option>
                      `
                    )}
                  </select>
                </label>
                <p class="control-help">
                  Accent and negative variants use a fill. Disabled and pending
                  are mutually exclusive here.
                </p>
                <div class="state-controls">
                  <label>
                    <input
                      type="checkbox"
                      name="disabled"
                      .checked=${this.disabled}
                      @change=${this.updateState}
                    />
                    Disabled
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="pending"
                      .checked=${this.pending}
                      @change=${this.updateState}
                    />
                    Pending
                  </label>
                </div>
              </div>
            </div>
            <div class="code-toolbar">
              <span>HTML</span>
              <swc-button
                variant="secondary"
                fill-style="outline"
                size="s"
                @click=${this.copySource}
              >
                Copy HTML
              </swc-button>
            </div>
            <pre
              class="source-panel"
              tabindex="0"
              aria-label="Button HTML"
            ><code id="button-source">${this.source}</code></pre>
            <p class="playground-status" role="status">${this.message}</p>
            ${this.copyError
              ? html`
                  <p class="error-message" role="alert">${this.copyError}</p>
                `
              : nothing}
          </section>
          <section class="docs-section" aria-labelledby="setup-heading">
            <h2 id="setup-heading">Bring it into your project</h2>
            <p>
              Install
              <code>@adobe/spectrum-wc</code>
              , then import the theme styles and register the component before
              using the HTML above. Your bundler must support CSS imports.
            </p>
            <pre
              class="source-panel"
              tabindex="0"
              aria-label="Button setup imports"
            ><code>import '@adobe/spectrum-wc/swc.css';
import '@adobe/spectrum-wc/components/button/swc-button.js';</code></pre>
            <p>
              The theme follows
              <code>color-scheme</code>
              . Use the
              <code>swc-theme--light</code>
              ,
              <code>swc-theme--dark</code>
              , or
              <code>swc-theme--adaptive</code>
              class on your document element.
            </p>
            <h3>Listen for an action</h3>
            <p>
              Use a standard
              <code>click</code>
              listener. Keyboard activation also dispatches this event; disabled
              and pending buttons suppress it.
            </p>
            <pre
              class="source-panel"
              tabindex="0"
              aria-label="Button event example"
            ><code>const button = document.querySelector('swc-button');
button.addEventListener('click', () =&gt; {
  console.log('Ready for your application logic.');
});</code></pre>
          </section>
          <section class="docs-section" aria-labelledby="api-heading">
            <h2 id="api-heading">Attribute reference</h2>
            <p>
              Read directly from the component's generated Custom Elements
              Manifest.
            </p>
            <div
              class="api-scroll"
              tabindex="0"
              role="region"
              aria-label="Scrollable Button attributes"
            >
              <table class="api-table" aria-label="Button attributes">
                <thead>
                  <tr>
                    <th scope="col">Attribute</th>
                    <th scope="col">Type / default</th>
                    <th scope="col">Description</th>
                  </tr>
                </thead>
                <tbody>
                  ${attributes.map(
                    (attribute) => html`
                      <tr>
                        <td><code>${attribute.name}</code></td>
                        <td>
                          <code>
                            ${attribute.parsedType?.text ??
                            attribute.type?.text ??
                            'See component source'}
                          </code>
                          ${attribute.default
                            ? html`
                                <span class="api-default">
                                  Default: ${attribute.default}
                                </span>
                              `
                            : nothing}
                        </td>
                        <td>${attribute.description?.split('\n\n')[0]}</td>
                      </tr>
                    `
                  )}
                </tbody>
              </table>
            </div>
          </section>
          <section
            class="docs-section accessibility-note"
            aria-labelledby="a11y-heading"
          >
            <h2 id="a11y-heading">A few thoughtful details</h2>
            <p>
              Use a clear action label. Icon-only buttons need an
              <code>accessible-label</code>
              . Pending buttons stay focusable while work is in progress;
              disabled buttons leave the tab order.
            </p>
            <p>
              Try
              <kbd>Tab</kbd>
              to focus the preview, then
              <kbd>Enter</kbd>
              or
              <kbd>Space</kbd>
              to activate it. An empty preview label uses the accessible name
              "Example button".
            </p>
          </section>
        </article>
      </div>
    `;
  }
}

customElements.define('website-button-page', WebsiteButtonPage);
