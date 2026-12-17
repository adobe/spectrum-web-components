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

import { MenuItemRadioBase } from '@adobe/spectrum-wc-core/components/menu-item-radio/MenuItemRadio.base.js';
import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers/slot-presence-controller.js';

import {
  MENU_ITEM_DESCRIPTION_SELECTOR,
  MENU_ITEM_THUMBNAIL_SELECTOR,
  renderMenuItemRow,
} from '../menu-item/menu-item-template.js';
import { UiIcon } from '../ui-icons/UiIcon.js';

import itemStyles from '../menu-item/menu-item.css';
import radioStyles from './menu-item-radio.css';

/**
 * A single-selection row inside a menu, representing one choice in a mutually
 * exclusive set of settings.
 *
 * The behavior (fixed `menuitemradio` role, `checked` / `aria-checked`,
 * direct-sibling mutual exclusion, disabled semantics, and `change` event)
 * lives in `MenuItemRadioBase`; this class supplies the checkmark indicator,
 * styles, and render template.
 *
 * @element swc-menu-item-radio
 * @since next
 *
 * @example
 * <swc-button id="sort">Sort by</swc-button>
 * <swc-menu for="sort">
 *   <swc-menu-item-radio checked><span slot="label">Name</span></swc-menu-item-radio>
 *   <swc-menu-item-radio><span slot="label">Date</span></swc-menu-item-radio>
 *   <swc-menu-item-radio><span slot="label">Size</span></swc-menu-item-radio>
 * </swc-menu>
 *
 * @slot label - Required text of the row; provides its accessible name.
 * @slot description - Optional supporting text below the label; provides the accessible description.
 * @slot secondary - Optional trailing text, such as a keyboard shortcut; appended to the accessible description after `description`.
 * @slot visual - Optional leading icon or thumbnail.
 *
 * @cssprop --swc-menu-item-radio-size - Inline and block size of the reserved selection indicator area.
 * @cssprop --swc-menu-item-radio-checkmark-color-default - Color of the checkmark glyph in the default state.
 * @cssprop --swc-menu-item-radio-checkmark-color-hover - Color of the checkmark glyph on hover.
 * @cssprop --swc-menu-item-radio-checkmark-color-focus - Color of the checkmark glyph when keyboard focused.
 * @cssprop --swc-menu-item-radio-checkmark-color-down - Color of the checkmark glyph when pressed.
 * @cssprop --swc-menu-item-radio-checkmark-color-disabled - Color of the checkmark glyph when disabled.
 */
export class MenuItemRadio extends MenuItemRadioBase {
  public static override readonly tagName = 'swc-menu-item-radio';
  public static override readonly dependencies = [UiIcon];

  public static override get styles(): CSSResultArray {
    return [itemStyles, radioStyles];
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
          class="swc-MenuItem-selection swc-MenuItemRadio-indicator"
          aria-hidden="true"
        >
          ${this.checked
            ? html`
                <swc-ui-icon
                  class="swc-MenuItemRadio-checkmark"
                  icon="checkmark"
                  size=${this.resolvedSize}
                ></swc-ui-icon>
              `
            : nothing}
        </span>
      `,
    });
  }
}
