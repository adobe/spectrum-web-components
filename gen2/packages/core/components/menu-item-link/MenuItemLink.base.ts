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
import { property, query } from 'lit/decorators.js';

import { SpectrumElement } from '@adobe/spectrum-wc-core/element.js';
import { SizedMixin } from '@adobe/spectrum-wc-core/mixins.js';
import { validateRequiredSlot } from '@adobe/spectrum-wc-core/utils.js';

import {
  blockClickWhenDisabled,
  getMenuItemLabelText,
  resolveMenuItemTextSlots,
} from '../menu-item/MenuItem.base.js';
import {
  MENU_ITEM_VALID_SIZES,
  type MenuItemSize,
} from '../menu-item/MenuItem.types.js';

const DOCS_URL =
  'https://spectrum-web-components.adobe.com/?path=/docs/components-menu-menu-item-link--docs';

// Element-reference IDL, Baseline but not yet in every TypeScript DOM lib.
interface ARIAElementReferences {
  ariaLabelledByElements?: readonly Element[] | null;
  ariaDescribedByElements?: readonly Element[] | null;
}

/**
 * Base class for a navigation link row inside `swc-menu`.
 *
 * Unlike `MenuItemBase`, the semantic `role="menuitem"`, roving `tabindex`,
 * `aria-disabled`, `aria-current`, accessible name/description references, and
 * real DOM focus live on the shadow-internal `<a>` element rather than on the
 * custom-element host. This preserves native browser link behavior (single
 * activation on Enter and pointer click, modified clicks, middle-click, and
 * context-menu actions) without a host-to-anchor click proxy.
 *
 * @attribute {MenuItemSize} size - Size of the row. Set by the owning
 *   `swc-menu`, which propagates its own size to every row it slots.
 *
 * @slot label - Required text of the row; provides the anchor's accessible name.
 * @slot visual - Optional leading icon or thumbnail.
 * @slot description - Optional supporting text below the label; provides the anchor's accessible description.
 * @slot secondary - Optional trailing text; appended to the accessible description after `description`.
 */
export abstract class MenuItemLinkBase extends SizedMixin(SpectrumElement, {
  validSizes: MENU_ITEM_VALID_SIZES,
}) {
  public static override shadowRootOptions: ShadowRootInit = {
    ...SpectrumElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /**
   * The size of the menu item link.
   *
   * @default m
   */
  declare public size: MenuItemSize;

  /**
   * Whether the destination is unavailable for interaction.
   *
   * Exposed as `aria-disabled="true"` on the internal anchor while omitting
   * `href`, so the row stays discoverable in the menu's roving tabindex
   * sequence without allowing navigation through any input or browser link
   * affordance.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public disabled = false;

  /**
   * The URL that the menu item link points to. Omitted from the internal
   * anchor while `disabled` is true.
   */
  @property({ type: String })
  public href?: string;

  /**
   * Where to display the linked URL, as the name for a browsing context
   * (for example `_blank`, `_self`, `_parent`, or `_top`).
   */
  @property({ type: String })
  public target?: string;

  /**
   * The relationship of the linked URL as space-separated link types.
   */
  @property({ type: String })
  public rel?: string;

  /**
   * Causes the browser to treat the linked URL as a download, with an
   * optional suggested filename.
   */
  @property({ type: String })
  public download?: string;

  /**
   * How much of the referrer to send when following the link.
   */
  @property({ type: String, attribute: 'referrerpolicy' })
  public referrerPolicy?: ReferrerPolicy;

  /**
   * Hints at the human language of the linked URL.
   */
  @property({ type: String })
  public hreflang?: string;

  /**
   * A space-separated list of URLs to notify when the link is followed.
   */
  @property({ type: String })
  public ping?: string;

  /**
   * Whether this link represents the current page. Exposed as
   * `aria-current="page"` on the internal anchor.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public current = false;

  /**
   * Hides the automatic trailing external-link icon when `target="_blank"`.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'hide-link-out-icon' })
  public hideLinkOutIcon = false;

  /**
   * Whether the pointer, rather than the keyboard, last moved focus to this
   * row. Suppresses the focus ring while it is set.
   *
   * @internal Set by the owning menu; not part of the row's public API.
   */
  @property({ type: Boolean, reflect: true, attribute: 'pointer-focus' })
  public pointerFocus = false;

  @query('a[role="menuitem"]')
  protected anchorElement?: HTMLAnchorElement;

  @query('slot[name="label"]')
  private labelSlot?: HTMLSlotElement;

  @query('slot[name="description"]')
  private descriptionSlot?: HTMLSlotElement;

  @query('slot[name="secondary"]')
  private secondarySlot?: HTMLSlotElement;

  // Visually-hidden new-tab hint element. Null in the base class; the SWC
  // rendering layer overrides this when `target="_blank"`.
  protected get newTabHintElement(): HTMLElement | null {
    return null;
  }

  /**
   * The semantic `menuitem` anchor that receives actual DOM focus and roving
   * `tabindex` from the owning `swc-menu`.
   */
  public get focusElement(): HTMLAnchorElement | null {
    return this.anchorElement ?? null;
  }

  /**
   * Text of the row's `label` slot, used by the owning `swc-menu` for
   * typeahead matching.
   */
  public get labelText(): string {
    return getMenuItemLabelText(this.labelSlot);
  }

  // ──────────────────────
  //     IMPLEMENTATION
  // ──────────────────────

  public constructor() {
    super();
    // Capture-phase guard ensures a disabled row swallows primary and middle
    // clicks before any consumer listener or the owning menu's dismissal
    // handler runs.
    this.addEventListener('click', this.handleClickCapture, { capture: true });
    this.addEventListener('auxclick', this.handleClickCapture, {
      capture: true,
    });
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.handleKeyDown);
    this.addEventListener('keyup', this.handleKeyUp);
  }

  public override disconnectedCallback(): void {
    this.removeEventListener('keydown', this.handleKeyDown);
    this.removeEventListener('keyup', this.handleKeyUp);
    super.disconnectedCallback();
  }

  /**
   * Forwards programmatic `click()` calls on the host to the internal anchor
   * while respecting `disabled`.
   */
  public override click(): void {
    if (this.disabled) {
      return;
    }
    this.anchorElement?.click();
  }

  // Native Enter activates the `<a href>` directly without a synthetic click.
  // Repeat Enter is prevented so holding Enter on the menu trigger cannot
  // immediately navigate to the first focused link (for example in WebKit).
  // Space follows the APG navigation menu button example: prevent page scroll
  // and activate the enabled anchor once.
  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      if (event.repeat || this.disabled) {
        return;
      }
      this.anchorElement?.click();
      return;
    }
    if (event.key === 'Enter' && (event.repeat || this.disabled)) {
      event.preventDefault();
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
    }
  };

  private readonly handleClickCapture = (event: Event): void => {
    blockClickWhenDisabled(event, this.disabled);
  };

  protected override firstUpdated(changedProperties: PropertyValues): void {
    super.firstUpdated(changedProperties);
    this.handleTextSlotChange();
  }

  protected override updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);
    if (changedProperties.has('target')) {
      this.syncAnchorAria();
    }
  }

  /**
   * Synchronizes the internal anchor's `ariaLabelledByElements` and
   * `ariaDescribedByElements` from the slotted text elements and, when
   * `target="_blank"` without an authored `description` slot, the visually
   * hidden new-tab hint.
   */
  protected syncAnchorAria(): void {
    const { label, description: slotDescription } = resolveMenuItemTextSlots({
      label: this.labelSlot,
      description: this.descriptionSlot,
      secondary: this.secondarySlot,
    });
    const hasAuthoredDescription =
      (this.descriptionSlot?.assignedElements({ flatten: true }).length ?? 0) >
      0;
    const description =
      this.target === '_blank' &&
      !hasAuthoredDescription &&
      this.newTabHintElement
        ? [this.newTabHintElement, ...slotDescription]
        : slotDescription;
    const anchor = this.anchorElement as
      | (HTMLAnchorElement & ARIAElementReferences)
      | undefined;
    if (anchor) {
      anchor.ariaLabelledByElements = label.length > 0 ? label : null;
      anchor.ariaDescribedByElements =
        description.length > 0 ? description : null;
    }
  }

  /**
   * Names the internal anchor from its `label` slot and describes it from its
   * `description` slot (or default new-tab hint when `target="_blank"`)
   * followed by its `secondary` slot. Wire this to all three slots'
   * `slotchange` event in the SWC render().
   */
  protected handleTextSlotChange(): void {
    this.syncAnchorAria();
    validateRequiredSlot(this, this.labelSlot, 'label', DOCS_URL, {
      type: 'accessibility',
    });
  }
}
