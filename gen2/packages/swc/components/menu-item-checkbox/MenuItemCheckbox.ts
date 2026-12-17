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

import { CSSResultArray, html, nothing, TemplateResult } from 'lit';

import type { IconSize } from '@adobe/spectrum-wc-core/components/icon/Icon.types.js';
import { MenuItemCheckboxBase } from '@adobe/spectrum-wc-core/components/menu-item-checkbox/MenuItemCheckbox.base.js';
import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers/slot-presence-controller.js';
import type { ElementSize } from '@adobe/spectrum-wc-core/mixins.js';

import {
  MENU_ITEM_DESCRIPTION_SELECTOR,
  MENU_ITEM_THUMBNAIL_SELECTOR,
  renderMenuItemRow,
} from '../menu-item/menu-item-template.js';
import { UiIcon } from '../ui-icons/UiIcon.js';

import itemStyles from '../menu-item/menu-item.css';
import checkboxStyles from './menu-item-checkbox.css';

// Checkmark glyph sits inside the checkbox box, one optical step smaller than
// the row size, matching Spectrum 2 checkbox sizing (`s` -> 50, `m` -> 75,
// `l` -> 100, `xl` -> 200).
const CHECKMARK_ICON_SIZE: Partial<Record<ElementSize, IconSize>> = {
  s: 'xs',
  m: 's',
  l: 'm',
  xl: 'l',
};

/**
 * A checkable row inside a menu, representing an independently toggled setting.
 *
 * The behavior (fixed `menuitemcheckbox` role, `checked` / `aria-checked`,
 * disabled semantics, and `change` event) lives in `MenuItemCheckboxBase`; this
 * class supplies the checkbox indicator, styles, and render template.
 *
 * @element swc-menu-item-checkbox
 * @since next
 *
 * @example
 * <swc-button id="view">View</swc-button>
 * <swc-menu for="view">
 *   <swc-menu-item-checkbox checked><span slot="label">Show rulers</span></swc-menu-item-checkbox>
 *   <swc-menu-item-checkbox><span slot="label">Show grid</span></swc-menu-item-checkbox>
 * </swc-menu>
 *
 * @slot label - Required text of the row; provides its accessible name.
 * @slot description - Optional supporting text below the label; provides the accessible description.
 * @slot secondary - Optional trailing text, such as a keyboard shortcut; appended to the accessible description after `description`.
 * @slot visual - Optional leading icon or thumbnail.
 *
 * @cssprop --swc-menu-item-checkbox-size - Inline and block size of the checkbox indicator box.
 * @cssprop --swc-menu-item-checkbox-corner-radius - Corner radius of the checkbox indicator box.
 * @cssprop --swc-menu-item-checkbox-border-color-default - Border color of the unchecked indicator box at rest.
 * @cssprop --swc-menu-item-checkbox-border-color-hover - Border color of the unchecked indicator box on hover.
 * @cssprop --swc-menu-item-checkbox-border-color-focus - Border color of the unchecked indicator box on keyboard focus.
 * @cssprop --swc-menu-item-checkbox-border-color-down - Border color of the unchecked indicator box when pressed.
 * @cssprop --swc-menu-item-checkbox-border-color-disabled - Border color of the unchecked indicator box when disabled.
 * @cssprop --swc-menu-item-checkbox-background-color-checked-default - Background fill color of the checked indicator box at rest.
 * @cssprop --swc-menu-item-checkbox-background-color-checked-hover - Background fill color of the checked indicator box on hover.
 * @cssprop --swc-menu-item-checkbox-background-color-checked-focus - Background fill color of the checked indicator box on keyboard focus.
 * @cssprop --swc-menu-item-checkbox-background-color-checked-down - Background fill color of the checked indicator box when pressed.
 * @cssprop --swc-menu-item-checkbox-background-color-checked-disabled - Background fill color of the checked indicator box when disabled.
 * @cssprop --swc-menu-item-checkbox-checkmark-color - Color of the checkmark glyph inside the checked box.
 */
export class MenuItemCheckbox extends MenuItemCheckboxBase {
  public static override readonly tagName = 'swc-menu-item-checkbox';
  public static override readonly dependencies = [UiIcon];

  public static override get styles(): CSSResultArray {
    return [itemStyles, checkboxStyles];
  }

  private readonly slotPresence = new SlotPresenceController(this, [
    MENU_ITEM_THUMBNAIL_SELECTOR,
    MENU_ITEM_DESCRIPTION_SELECTOR,
  ]);

  protected override render(): TemplateResult {
    return renderMenuItemRow({
      hasThumbnail: this.slotPresence.getPresence(MENU_ITEM_THUMBNAIL_SELECTOR),
      hasDescription: this.slotPresence.getPresence(
        MENU_ITEM_DESCRIPTION_SELECTOR
      ),
      onTextSlotChange: this.handleTextSlotChange,
      renderSelection: () => html`
        <span
          class="swc-MenuItem-selection swc-MenuItemCheckbox-box"
          aria-hidden="true"
        >
          ${this.checked
            ? html`
                <swc-ui-icon
                  class="swc-MenuItemCheckbox-checkmark"
                  icon="checkmark"
                  size=${CHECKMARK_ICON_SIZE[this.resolvedSize] ?? 's'}
                ></swc-ui-icon>
              `
            : nothing}
        </span>
      `,
    });
  }
}
