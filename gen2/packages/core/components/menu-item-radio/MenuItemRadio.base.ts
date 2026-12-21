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

import { PropertyDeclaration } from 'lit';

import { MenuItemSelectableBase } from '../menu-item/MenuItemSelectable.base.js';

/**
 * Base class for a single-selection menu row. Implements the fixed
 * `menuitemradio` role inside `swc-menu`, enforcing mutual exclusion among
 * direct sibling radio items in the same parent container without form
 * association.
 *
 * @attribute {MenuItemSize} size - Size of the row. Set by the owning
 *   `swc-menu`, which propagates its own size to every row it slots.
 *
 * @slot label - Required text of the row; provides its accessible name.
 * @slot visual - Optional leading icon or thumbnail.
 * @slot description - Optional supporting text below the label; provides the accessible description.
 * @slot secondary - Optional trailing text, such as a keyboard shortcut; appended to the accessible description after `description`.
 *
 * @fires change - Dispatched when user interaction checks an unchecked item.
 */
export abstract class MenuItemRadioBase extends MenuItemSelectableBase {
  // ──────────────────────
  //     IMPLEMENTATION
  // ──────────────────────

  protected override get itemRole(): string {
    return 'menuitemradio';
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    if (this.checked) {
      this.uncheckSiblings();
    }
  }

  private uncheckSiblings(): void {
    const parent = this.parentElement;
    if (!parent) {
      return;
    }
    for (const child of Array.from(parent.children)) {
      if (
        child === this ||
        (child.getAttribute('role') !== 'menuitemradio' &&
          child.localName !== this.localName)
      ) {
        continue;
      }
      const radioSibling = child as HTMLElement & { checked?: boolean };
      if (radioSibling.checked) {
        radioSibling.checked = false;
      } else if (
        typeof radioSibling.checked !== 'boolean' &&
        child.hasAttribute('checked')
      ) {
        child.removeAttribute('checked');
      }
    }
  }

  protected override toggle(): boolean {
    if (this.checked) {
      return false;
    }
    this.checked = true;
    return true;
  }

  public override requestUpdate(
    name?: PropertyKey,
    oldValue?: unknown,
    options?: PropertyDeclaration
  ): void {
    super.requestUpdate(name, oldValue, options);
    if (name === 'checked' && this.checked && !oldValue) {
      this.uncheckSiblings();
    }
  }
}
