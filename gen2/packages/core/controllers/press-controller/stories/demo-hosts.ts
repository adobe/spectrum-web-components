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

import { css, html, LitElement, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';

import { PressController } from '../../press-controller.js';

const sharedStyles = css`
  :host {
    display: inline-block;
    outline: none;
  }

  .surface {
    display: inline-flex;
    align-items: center;
    padding: 8px 16px;
    border: 2px solid #292929;
    border-radius: 6px;
    background: #ffffff;
    color: #222222;
    font:
      600 14px / 1.4 system-ui,
      sans-serif;
    cursor: default;
    user-select: none;
    transition:
      transform 100ms ease-in-out,
      background-color 100ms ease-in-out;
  }

  :host(:focus-visible) .surface {
    outline: 2px solid #1473e6;
    outline-offset: 2px;
  }

  :host(:active:not([disabled])) .surface,
  :host(:state(pressed):not([disabled])) .surface {
    background: #d5d5d5;
    transform: scale(0.96);
  }

  :host([disabled]) .surface {
    border-color: #767676;
    color: #595959;
    background: #f5f5f5;
  }
`;

export class DemoPressHost extends LitElement {
  static override styles = sharedStyles;

  @property({ type: Boolean, reflect: true })
  public disabled = false;

  @property({ type: String })
  public label = 'Focus and hold Space or Enter';

  protected readonly internals = this.attachInternals();
  protected readonly press: PressController;

  public constructor() {
    super();
    this.press = this.createPressController();
  }

  protected createPressController(): PressController {
    return new PressController(this, this.internals);
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'button');
    }
    if (!this.hasAttribute('tabindex')) {
      this.tabIndex = 0;
    }
    this.addEventListener('keydown', this.handleKeyDown);
  }

  public override disconnectedCallback(): void {
    this.removeEventListener('keydown', this.handleKeyDown);
    super.disconnectedCallback();
  }

  protected override updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);
    if (changedProperties.has('disabled')) {
      if (this.disabled) {
        this.setAttribute('aria-disabled', 'true');
      } else {
        this.removeAttribute('aria-disabled');
      }
    }
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === ' ') {
      event.preventDefault();
    }
  };

  protected override render() {
    return html`
      <span class="surface">${this.label}</span>
    `;
  }
}

export class DemoSpaceOnlyPressHost extends DemoPressHost {
  public constructor() {
    super();
    this.label = 'Focus and hold Space only';
  }

  protected override createPressController(): PressController {
    return new PressController(this, this.internals, {
      keys: [' '],
    });
  }
}

if (!customElements.get('demo-press-host')) {
  customElements.define('demo-press-host', DemoPressHost);
}

if (!customElements.get('demo-space-only-press-host')) {
  customElements.define('demo-space-only-press-host', DemoSpaceOnlyPressHost);
}
