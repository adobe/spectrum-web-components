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

import { html, nothing, TemplateResult } from 'lit';
import { classMap } from 'lit/directives/class-map.js';

/**
 * Selector matching a slotted thumbnail in the `visual` slot. Matched by tag
 * as well as slot because a thumbnail uses a different grid layout from an
 * icon in the same slot.
 */
export const MENU_ITEM_THUMBNAIL_SELECTOR = 'swc-thumbnail[slot="visual"]';

/**
 * Selector matching slotted description content.
 */
export const MENU_ITEM_DESCRIPTION_SELECTOR = '[slot="description"]';

/**
 * Options for {@link renderMenuItemContent}.
 */
export interface MenuItemContentOptions {
  /** Whether a thumbnail is slotted in `visual`. */
  hasThumbnail: boolean;

  /** Whether content is slotted in `description`. */
  hasDescription: boolean;

  /** Bound to `label`, `description`, and `secondary` slotchange events. */
  onTextSlotChange: () => void;
}

/**
 * Options for {@link renderMenuItemRow}.
 */
export interface MenuItemRowOptions extends MenuItemContentOptions {
  /** Optional leading selection indicator (e.g. checkbox or radio checkmark). */
  renderSelection?: () => TemplateResult | typeof nothing;

  /** Optional trailing decorator (e.g. submenu chevron). */
  renderDecorator?: () => TemplateResult | typeof nothing;
}

/**
 * Shared menu-item content block (`visual`, `label`, `description`, and
 * `secondary` slots). Reused directly inside `<a>` by link rows and via
 * {@link renderMenuItemRow} by standard, checkbox, and radio rows.
 */
export function renderMenuItemContent({
  hasThumbnail,
  hasDescription,
  onTextSlotChange,
}: MenuItemContentOptions): TemplateResult {
  return html`
    <div
      class=${classMap({
        'swc-MenuItem-content': true,
        'swc-MenuItem-content--hasThumbnail': hasThumbnail,
        'swc-MenuItem-content--hasDescription': hasDescription,
      })}
    >
      <slot name="visual"></slot>
      <slot name="label" @slotchange=${onTextSlotChange}></slot>
      <slot name="description" @slotchange=${onTextSlotChange}></slot>
      <slot name="secondary" @slotchange=${onTextSlotChange}></slot>
    </div>
  `;
}

/**
 * Shared `.swc-MenuItem` row wrapper combining optional selection and
 * decorator regions around {@link renderMenuItemContent}.
 */
export function renderMenuItemRow({
  hasThumbnail,
  hasDescription,
  onTextSlotChange,
  renderSelection = () => nothing,
  renderDecorator = () => nothing,
}: MenuItemRowOptions): TemplateResult {
  return html`
    <div class="swc-MenuItem">
      ${renderSelection()}
      ${renderMenuItemContent({
        hasThumbnail,
        hasDescription,
        onTextSlotChange,
      })}
      ${renderDecorator()}
    </div>
  `;
}
