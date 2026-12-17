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

import { MenuItemSelectableBase } from '../menu-item/MenuItemSelectable.base.js';

/**
 * Base class for a checkable menu row. Implements the fixed `menuitemcheckbox`
 * role inside `swc-menu`, allowing independent on/off toggling of multiple
 * settings without form association.
 *
 * @attribute {MenuItemSize} size - Size of the row. Set by the owning
 *   `swc-menu`, which propagates its own size to every row it slots.
 *
 * @slot label - Required text of the row; provides its accessible name.
 * @slot visual - Optional leading icon or thumbnail.
 * @slot description - Optional supporting text below the label; provides the accessible description.
 * @slot secondary - Optional trailing text, such as a keyboard shortcut; appended to the accessible description after `description`.
 *
 * @fires change - Dispatched when user interaction toggles `checked`.
 */
export abstract class MenuItemCheckboxBase extends MenuItemSelectableBase {
  protected override get itemRole(): string {
    return 'menuitemcheckbox';
  }

  protected override toggle(): boolean {
    this.checked = !this.checked;
    return true;
  }
}
