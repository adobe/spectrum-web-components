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

import { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';

import { MenuItemBase } from './MenuItem.base.js';

/**
 * Abstract base class for selectable menu rows (`swc-menu-item-checkbox` and
 * `swc-menu-item-radio`). Manages `checked`, `aria-checked` synchronization,
 * click-driven toggling, and non-cancelable `change` event dispatch.
 *
 * Subclasses override {@link itemRole} with `menuitemcheckbox` or
 * `menuitemradio` and implement {@link toggle} to apply their selection rule.
 *
 * @fires change - Dispatched when `checked` changes due to user interaction.
 */
export abstract class MenuItemSelectableBase extends MenuItemBase {
  /**
   * Whether the menu item is currently checked.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public checked = false;

  // ──────────────────────
  //     IMPLEMENTATION
  // ──────────────────────

  public override connectedCallback(): void {
    super.connectedCallback();
    // Sync immediately on connect so `swc-menu` can inspect `aria-checked`
    // before the row's first Lit update completes.
    this.setAttribute('aria-checked', String(this.checked));
    this.addEventListener('click', this.handleSelectClick);
  }

  public override disconnectedCallback(): void {
    this.removeEventListener('click', this.handleSelectClick);
    super.disconnectedCallback();
  }

  /**
   * Applies the subclass selection rule on user activation. Returns `true`
   * when `checked` changed and a `change` event should be dispatched.
   */
  protected abstract toggle(): boolean;

  private readonly handleSelectClick = (): void => {
    if (this.disabled) {
      return;
    }
    if (this.toggle()) {
      this.setAttribute('aria-checked', String(this.checked));
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true })
      );
    }
  };

  protected override update(changedProperties: PropertyValues): void {
    super.update(changedProperties);
    if (changedProperties.has('checked')) {
      this.setAttribute('aria-checked', String(this.checked));
    }
  }
}
