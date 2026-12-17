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
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';

import { MenuItemLinkBase } from '@adobe/spectrum-wc-core/components/menu-item-link/MenuItemLink.base.js';
import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers/slot-presence-controller.js';

import { UiIcon } from '../ui-icons/UiIcon.js';

import visuallyHiddenStyles from '../../stylesheets/_lit-styles/visually-hidden.css';
import itemStyles from '../menu-item/menu-item.css';
import linkStyles from './menu-item-link.css';

/**
 * A navigation link row inside a menu. Renders a real `<a role="menuitem">`
 * inside shadow DOM so browser link behavior (single native activation on
 * Enter and pointer click, modified clicks, middle-click, and context-menu
 * actions) is preserved while participating in `swc-menu`'s roving tabindex.
 *
 * The behavior (link attributes, disabled inertness, `Space` activation,
 * `current`, and anchor ARIA wiring) lives in `MenuItemLinkBase`; this class
 * supplies the anchor template, external-link indicator, and styles.
 *
 * @element swc-menu-item-link
 * @since next
 *
 * @example
 * <swc-button id="help">Help</swc-button>
 * <swc-menu for="help">
 *   <swc-menu-item-link href="/docs" current>
 *     <span slot="label">Documentation</span>
 *   </swc-menu-item-link>
 *   <swc-menu-item-link href="https://adobe.com" target="_blank" rel="noopener noreferrer">
 *     <span slot="label">Adobe</span>
 *   </swc-menu-item-link>
 * </swc-menu>
 *
 * @slot label - Required text of the row; provides the anchor's accessible name.
 * @slot description - Optional supporting text below the label; provides the anchor's accessible description.
 * @slot secondary - Optional trailing text; appended to the accessible description after `description`.
 * @slot visual - Optional leading icon or thumbnail.
 *
 * @cssprop --swc-menu-item-min-block-size - Minimum height of the row.
 * @cssprop --swc-menu-item-padding-block - Block padding of the row.
 * @cssprop --swc-menu-item-padding-inline - Inline padding of the row.
 * @cssprop --swc-menu-item-gap - Horizontal gap between menu item elements.
 * @cssprop --swc-menu-item-corner-radius - Corner radius of the row.
 * @cssprop --swc-menu-item-background-color - Background color in the default state.
 * @cssprop --swc-menu-item-background-color-hover - Background color on hover.
 * @cssprop --swc-menu-item-background-color-focus - Background color when keyboard focused.
 * @cssprop --swc-menu-item-background-color-down - Background color when pressed.
 * @cssprop --swc-menu-item-label-color - Color of the label.
 * @cssprop --swc-menu-item-label-font-size - Font size of the label.
 * @cssprop --swc-menu-item-label-line-height - Line height of the label.
 * @cssprop --swc-menu-item-text-gap - Gap between the label and the description.
 * @cssprop --swc-menu-item-description-color - Color of the description.
 * @cssprop --swc-menu-item-description-font-size - Font size of the description.
 * @cssprop --swc-menu-item-description-line-height - Line height of the description.
 * @cssprop --swc-menu-item-secondary-color - Color of the secondary text.
 * @cssprop --swc-menu-item-icon-size - Size of a slotted icon, inline and block.
 * @cssprop --swc-menu-item-thumbnail-size - Size of a slotted `swc-thumbnail`, inline and block.
 * @cssprop --swc-menu-item-link-out-icon-color-default - Color of the trailing external-link icon in the default state.
 * @cssprop --swc-menu-item-link-out-icon-color-hover - Color of the trailing external-link icon on hover.
 * @cssprop --swc-menu-item-link-out-icon-color-focus - Color of the trailing external-link icon when keyboard focused.
 * @cssprop --swc-menu-item-link-out-icon-color-down - Color of the trailing external-link icon when pressed.
 * @cssprop --swc-menu-item-link-out-icon-color-disabled - Color of the trailing external-link icon when disabled.
 */
export class MenuItemLink extends MenuItemLinkBase {
  public static override readonly tagName = 'swc-menu-item-link';
  public static override readonly dependencies = [UiIcon];

  public static override get styles(): CSSResultArray {
    return [visuallyHiddenStyles, itemStyles, linkStyles];
  }

  private static readonly THUMBNAIL_SELECTOR = 'swc-thumbnail[slot="visual"]';

  private static readonly DESCRIPTION_SELECTOR = '[slot="description"]';

  private readonly slotPresence = new SlotPresenceController(this, [
    MenuItemLink.THUMBNAIL_SELECTOR,
    MenuItemLink.DESCRIPTION_SELECTOR,
  ]);

  // Plain querySelector, not a cached @query, so it resolves fresh each read.
  protected override get newTabHintElement(): HTMLElement | null {
    return (
      this.shadowRoot?.querySelector<HTMLElement>(
        '.swc-MenuItemLink-newTabHint'
      ) ?? null
    );
  }

  protected override render(): TemplateResult {
    const showLinkOut = this.target === '_blank' && !this.hideLinkOutIcon;
    return html`
      <a
        class="swc-MenuItem"
        role="menuitem"
        tabindex="-1"
        href=${ifDefined(this.disabled ? undefined : this.href)}
        target=${ifDefined(this.target)}
        rel=${ifDefined(this.rel)}
        download=${ifDefined(this.download)}
        referrerpolicy=${ifDefined(this.referrerPolicy)}
        hreflang=${ifDefined(this.hreflang)}
        ping=${ifDefined(this.ping)}
        aria-disabled=${ifDefined(this.disabled ? 'true' : undefined)}
        aria-current=${ifDefined(this.current ? 'page' : undefined)}
      >
        <div
          class=${classMap({
            'swc-MenuItem-content': true,
            'swc-MenuItem-content--hasThumbnail': this.slotPresence.getPresence(
              MenuItemLink.THUMBNAIL_SELECTOR
            ),
            'swc-MenuItem-content--hasDescription':
              this.slotPresence.getPresence(MenuItemLink.DESCRIPTION_SELECTOR),
          })}
        >
          <slot name="visual"></slot>
          <slot name="label" @slotchange=${this.handleTextSlotChange}></slot>
          <slot
            name="description"
            @slotchange=${this.handleTextSlotChange}
          ></slot>
          <slot
            name="secondary"
            @slotchange=${this.handleTextSlotChange}
          ></slot>
        </div>
        ${showLinkOut
          ? html`
              <span class="swc-MenuItemLink-decorator" aria-hidden="true">
                <swc-ui-icon
                  icon="link-out"
                  .size=${this.resolvedSize}
                ></swc-ui-icon>
              </span>
            `
          : nothing}
      </a>
      ${this.target === '_blank'
        ? html`
            <span class="swc-VisuallyHidden swc-MenuItemLink-newTabHint">
              Opens in a new tab
            </span>
          `
        : nothing}
    `;
  }
}
