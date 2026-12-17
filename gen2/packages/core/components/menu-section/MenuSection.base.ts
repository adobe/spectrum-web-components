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
import { query } from 'lit/decorators.js';

import { SlotAttributePropagationController } from '@adobe/spectrum-wc-core/controllers.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element.js';
import { SizedMixin } from '@adobe/spectrum-wc-core/mixins.js';
import {
  isDebug,
  validateAllowedChildren,
  warnIf,
} from '@adobe/spectrum-wc-core/utils.js';

import { warnIfMixedSelection } from '../menu/Menu.base.js';
import {
  MENU_ITEM_TAGS,
  MENU_VALID_SIZES,
  type MenuSize,
} from '../menu/Menu.types.js';

const DOCS_URL =
  'https://spectrum-web-components.adobe.com/?path=/docs/components-menu-menu-section--docs';

const MENU_ITEM_SELECTOR = MENU_ITEM_TAGS.join(', ');

/**
 * Internal bubbling event name dispatched when a section's default slot
 * changes, so an owning `swc-menu` refreshes its roving-tabindex item list.
 *
 * @internal
 */
export const MENU_SECTION_SLOTCHANGE_EVENT = 'swc-menu-section-slotchange';

/**
 * Base class for a menu section (`role="group"`). Groups related menu items
 * inside `swc-menu` under an optional visible `label` and `description`, or
 * an `aria-label` when headerless.
 *
 * Does not extend `MenuBase` and does not own keyboard navigation, roving
 * tabindex, or selection state; the owning `swc-menu` handles all of those
 * across section boundaries.
 *
 * @attribute {MenuSize} size - Size of the section header and propagated to
 *   slotted menu items. Normally set by the owning `swc-menu`.
 *
 * @slot label - Optional heading text for the section; provides its accessible name.
 * @slot description - Optional supporting text below the heading; provides its accessible description.
 * @slot - Menu item rows belonging to this section (`swc-menu-item` or `swc-menu-item-checkbox`).
 */
export abstract class MenuSectionBase extends SizedMixin(SpectrumElement, {
  validSizes: MENU_VALID_SIZES,
}) {
  /**
   * The size of the menu section.
   *
   * @default m
   */
  declare public size: MenuSize;

  /**
   * Carries the section's name and description references. Written on
   * `internals` so a consumer's own `aria-label` or `aria-labelledby` on the
   * host still takes effect when no `label` slot is provided.
   */
  protected readonly internals = this.attachInternals();

  @query('slot[name="label"]')
  private labelSlot?: HTMLSlotElement;

  @query('slot[name="description"]')
  private descriptionSlot?: HTMLSlotElement;

  // Propagates the section's resolved size down to every slotted menu item
  // row, completing the `swc-menu` -> `swc-menu-section` -> row chain.
  private readonly _sizePropagation = new SlotAttributePropagationController(
    this,
    {
      attribute: 'size',
      getValue: () => this.resolvedSize,
      selector: MENU_ITEM_SELECTOR,
    }
  );

  // ──────────────────────
  //     IMPLEMENTATION
  // ──────────────────────

  public override connectedCallback(): void {
    super.connectedCallback();
    // Set on connect so the role exists before first paint and before an
    // owning `swc-menu` inspects its children.
    this.setAttribute('role', 'group');
  }

  protected override firstUpdated(changedProperties: PropertyValues): void {
    super.firstUpdated(changedProperties);
    this.handleTextSlotChange();
  }

  /**
   * Names the section from its `label` slot and describes it from its
   * `description` slot. Wire this to both slots' `slotchange` event in the
   * SWC render().
   */
  protected handleTextSlotChange(): void {
    const label = this.labelSlot?.assignedElements({ flatten: true }) ?? [];
    const description =
      this.descriptionSlot?.assignedElements({ flatten: true }) ?? [];

    this.internals.ariaLabelledByElements = label.length > 0 ? label : null;
    this.internals.ariaDescribedByElements =
      description.length > 0 ? description : null;

    if (isDebug()) {
      const hasName =
        label.length > 0 ||
        Boolean(this.getAttribute('aria-label')?.trim()) ||
        Boolean(this.getAttribute('aria-labelledby')?.trim());
      warnIf(
        this,
        !hasName,
        `<${this.localName}> requires an accessible name. Provide a "label" slot or set "aria-label" / "aria-labelledby".`,
        DOCS_URL,
        { type: 'accessibility' }
      );
    }
  }

  /**
   * Validates that only menu item rows are slotted into the section, warns
   * when different item selection kinds are mixed within one section,
   * propagates `size` to slotted rows, and notifies an owning `swc-menu` to
   * refresh roving focus. Wire this to the default `<slot>`'s `slotchange`
   * event in the SWC render().
   */
  protected handleDefaultSlotChange(event: Event): void {
    const slot = event.target as HTMLSlotElement;
    validateAllowedChildren(this, slot, MENU_ITEM_TAGS, 'default', DOCS_URL);
    if (isDebug()) {
      const rows = slot
        .assignedElements({ flatten: true })
        .filter((el): el is HTMLElement =>
          (MENU_ITEM_TAGS as readonly string[]).includes(el.localName)
        );
      warnIfMixedSelection(this, rows, DOCS_URL);
    }
    this._sizePropagation.propagate();
    this.dispatchEvent(
      new Event(MENU_SECTION_SLOTCHANGE_EVENT, { bubbles: true })
    );
  }
}
