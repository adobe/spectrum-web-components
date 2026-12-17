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

import { CSSResultArray, html, TemplateResult } from 'lit';

import { MenuBase } from '@adobe/spectrum-wc-core/components/menu/Menu.base.js';

import { MenuItem } from '../menu-item/MenuItem.js';
import { MenuItemRadio } from '../menu-item-radio/MenuItemRadio.js';
import { MenuSeparator } from '../menu-separator/MenuSeparator.js';

import anchoredOverlayStyles from '../../stylesheets/_lit-styles/anchored-overlay.css';
import styles from './menu.css';

/**
 * A menu is a list of actions or options anchored to an externally-referenced
 * trigger, following the menu-button pattern. `swc-menu-item` rows and
 * `swc-menu-separator` lines (`swc-menu-group` joins in a later migration
 * phase) render in a shadow-internal `role="menu"` surface.
 *
 * The behavior (trigger and ARIA wiring, positioning, keyboard navigation,
 * and event dispatch) lives in `MenuBase`; this class supplies only the
 * styles, the render template, and the shadow-DOM element getter it
 * overrides.
 *
 * @element swc-menu
 * @since 2.0.0-beta.4
 *
 * @example
 * <swc-menu>
 *   <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
 *   <swc-menu-item><span slot="label">Copy</span></swc-menu-item>
 *   <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
 * </swc-menu>
 *
 * @slot - `swc-menu-item`, `swc-menu-item-radio`, and `swc-menu-separator` elements.
 *
 * @cssprop --swc-menu-item-padding-inline - Inline padding of each row and inline inset of each separator. Set on the host; defaults per `size`.
 *
 * @fires swc-open - Dispatched when the menu begins opening.
 * @fires swc-after-open - Dispatched after the open transition completes.
 * @fires swc-close - Dispatched when the menu begins closing.
 * @fires swc-after-close - Dispatched after the close transition completes.
 */
export class Menu extends MenuBase {
  public static override readonly tagName = 'swc-menu';
  public static override readonly dependencies = [
    MenuItem,
    MenuItemRadio,
    MenuSeparator,
  ];

  public static override get styles(): CSSResultArray {
    return [anchoredOverlayStyles, styles];
  }

  // Plain querySelector, not a cached @query, so it resolves fresh each read.
  protected override get surfaceElement(): HTMLElement | null {
    return this.shadowRoot?.querySelector('.swc-Menu') ?? null;
  }

  protected override render(): TemplateResult {
    return html`
      <div
        class="swc-Menu swc-AnchoredOverlay"
        popover="auto"
        role="menu"
        @beforetoggle=${this._onBeforeToggle}
      >
        <slot @slotchange=${this.handleDefaultSlotChange}></slot>
      </div>
    `;
  }
}
