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

import { MenuSectionBase } from '@adobe/spectrum-wc-core/components/menu-section/MenuSection.base.js';
import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers.js';

import styles from './menu-section.css';

/**
 * A labeled or `aria-label`-named group of menu item rows inside `swc-menu`.
 * Sections organize related actions and let a single menu combine different
 * selection types (such as command items and checkbox items) in separate groups.
 *
 * The behavior (`role="group"`, accessible naming/description, size propagation
 * to slotted rows, and slot validation) lives in `MenuSectionBase`; this class
 * supplies the styles and the render template.
 *
 * @element swc-menu-section
 * @since next
 *
 * @example
 * <swc-button id="publish">Publish</swc-button>
 * <swc-menu for="publish">
 *   <swc-menu-section>
 *     <span slot="label">Export</span>
 *     <span slot="description">Save to your device</span>
 *     <swc-menu-item><span slot="label">Image</span></swc-menu-item>
 *     <swc-menu-item><span slot="label">Video</span></swc-menu-item>
 *   </swc-menu-section>
 * </swc-menu>
 *
 * @slot label - Optional heading text for the section; provides its accessible name.
 * @slot description - Optional supporting text below the heading; provides its accessible description.
 * @slot - Menu item rows belonging to this section (`swc-menu-item` or `swc-menu-item-checkbox`).
 *
 * @cssprop --swc-menu-section-header-min-block-size - Minimum height of the section header region.
 * @cssprop --swc-menu-section-header-padding-block - Block padding of the section header region.
 * @cssprop --swc-menu-section-header-padding-inline - Inline padding of the section header region; inherits `--swc-menu-item-padding-inline` by default.
 * @cssprop --swc-menu-section-label-color - Color of the section heading.
 * @cssprop --swc-menu-section-label-font-size - Font size of the section heading.
 * @cssprop --swc-menu-section-label-font-weight - Font weight of the section heading.
 * @cssprop --swc-menu-section-label-line-height - Line height of the section heading.
 * @cssprop --swc-menu-section-text-gap - Vertical gap between the section heading and description.
 * @cssprop --swc-menu-section-description-color - Color of the section description.
 * @cssprop --swc-menu-section-description-font-size - Font size of the section description.
 * @cssprop --swc-menu-section-description-line-height - Line height of the section description.
 */
export class MenuSection extends MenuSectionBase {
  public static override readonly tagName = 'swc-menu-section';

  public static override get styles(): CSSResultArray {
    return [styles];
  }

  private static readonly LABEL_SELECTOR = '[slot="label"]';

  private static readonly DESCRIPTION_SELECTOR = '[slot="description"]';

  private readonly slotPresence = new SlotPresenceController(this, [
    MenuSection.LABEL_SELECTOR,
    MenuSection.DESCRIPTION_SELECTOR,
  ]);

  protected override render(): TemplateResult {
    const hasLabel = this.slotPresence.getPresence(MenuSection.LABEL_SELECTOR);
    const hasDescription = this.slotPresence.getPresence(
      MenuSection.DESCRIPTION_SELECTOR
    );
    const hasHeader = hasLabel || hasDescription;

    return html`
      <div class="swc-MenuSection">
        <div class="swc-MenuSection-header" ?hidden=${!hasHeader}>
          <div
            class="swc-MenuSection-label"
            role="presentation"
            ?hidden=${!hasLabel}
          >
            <slot name="label" @slotchange=${this.handleTextSlotChange}></slot>
          </div>
          <div
            class="swc-MenuSection-description"
            role="presentation"
            ?hidden=${!hasDescription}
          >
            <slot
              name="description"
              @slotchange=${this.handleTextSlotChange}
            ></slot>
          </div>
        </div>
        <slot @slotchange=${this.handleDefaultSlotChange}></slot>
      </div>
    `;
  }
}
