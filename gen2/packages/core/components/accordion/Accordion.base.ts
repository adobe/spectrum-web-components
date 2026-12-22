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
import { property } from 'lit/decorators.js';

import { LiveSelectionController } from '@adobe/spectrum-wc-core/controllers.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element.js';
import { SizedMixin } from '@adobe/spectrum-wc-core/mixins.js';
import {
  numberAttribute,
  parseNumericText,
  stringAttribute,
  validateEnum,
} from '@adobe/spectrum-wc-core/utils.js';

import {
  ACCORDION_DEFAULT_HEADING_LEVEL,
  ACCORDION_DENSITIES,
  ACCORDION_HEADING_LEVELS,
  ACCORDION_VALID_SIZES,
  type AccordionDensity,
  type AccordionHeadingLevel,
  type AccordionSize,
  SWC_ACCORDION_ITEM_TOGGLE_EVENT,
} from './Accordion.types.js';
import { AccordionItemBase } from './AccordionItem.base.js';

/**
 * Base class for accordion components. Manages item propagation, heading
 * level, density, and the exclusive-open constraint.
 *
 * @attribute {boolean} allowMultiple - Reflected as `allow-multiple`. When set,
 *   multiple items may be open at the same time.
 * @attribute {number} level - Heading level (2–6) applied to every item header.
 *   Other values are kept as set and warn in dev mode; other numbers render
 *   the nearest level (rounded, then clamped to 2–6), and non-numbers render
 *   the default (3).
 * @attribute {AccordionSize} size - Size applied to all items.
 * @attribute {AccordionDensity} density - Vertical spacing between items.
 * @attribute {boolean} quiet - Renders the accordion in its quiet visual variant.
 * @attribute {boolean} disabled - Disables all items in the accordion.
 *
 * @slot - One or more `swc-accordion-item` elements.
 */
export abstract class AccordionBase extends SizedMixin(SpectrumElement, {
  validSizes: ACCORDION_VALID_SIZES,
  defaultSize: 'm',
}) {
  // ──────────────────
  //     PUBLIC API
  // ──────────────────

  /**
   * When set, multiple items may be open at the same time. By default only
   * one item can be open.
   */
  @property({ type: Boolean, reflect: true, attribute: 'allow-multiple' })
  public allowMultiple: boolean = false;

  /**
   * Heading level applied to every item header (2–6). Defaults to 3.
   * Other values are kept as set and warn in dev mode. Other numbers render
   * the nearest level, rounded and then clamped (`1` renders `h2`, `7` renders
   * `h6`, `4.6` renders `h5`), so the page outline keeps the intended depth;
   * non-numbers render the default.
   */
  @property({
    type: Number,
    reflect: true,
    // A removed attribute resets to the default; non-numeric text is kept
    // so reflection never writes `NaN` over the consumer's markup.
    converter: numberAttribute(ACCORDION_DEFAULT_HEADING_LEVEL),
  })
  public level: AccordionHeadingLevel = ACCORDION_DEFAULT_HEADING_LEVEL;

  /**
   * Size applied to all items. Defaults to `m`.
   */
  declare public size: AccordionSize;

  /** @internal */
  declare public readonly resolvedSize: AccordionSize;

  /**
   * Controls vertical spacing between items.
   *
   * @default regular
   */
  @property({
    type: String,
    reflect: true,
    // A removed attribute resets to the default rather than `null`.
    converter: stringAttribute('regular'),
  })
  public density: AccordionDensity = 'regular';

  /**
   * Renders the accordion in its quiet (no-border) visual variant.
   */
  @property({ type: Boolean, reflect: true })
  public quiet: boolean = false;

  /**
   * Disables all items in the accordion. Individual items may also be
   * disabled independently.
   */
  @property({ type: Boolean, reflect: true })
  public disabled: boolean = false;

  // ──────────────────────
  //     IMPLEMENTATION
  // ──────────────────────

  private assignedItems(): AccordionItemBase[] {
    const slot = this.renderRoot?.querySelector('slot');
    if (!slot) {
      return [];
    }
    return slot
      .assignedElements({ flatten: true })
      .filter((el): el is AccordionItemBase => el instanceof AccordionItemBase);
  }

  // LiveSelectionController observes swc-accordion-item-toggle events and
  // enforces the exclusive-open constraint when allowMultiple is false. Items
  // own their own open state; the controller only closes siblings.
  private readonly selectionController = new LiveSelectionController(this, {
    getItems: () => this.assignedItems(),
    readSelected: (item) => item.open,
    deselect: (item) => {
      item.open = false;
    },
    observeEvent: SWC_ACCORDION_ITEM_TOGGLE_EVENT,
    mode: () => (this.allowMultiple ? 'multiple' : 'single'),
  });

  /** Items slotted at the last slot change, to tell newly added ones apart. */
  private knownItems = new Set<AccordionItemBase>();

  protected override firstUpdated(changedProperties: PropertyValues): void {
    super.firstUpdated(changedProperties);
    // The controller is event-driven and won't catch items that start open via
    // HTML attributes; read the initial DOM state and enforce the constraint now.
    this.selectionController.refresh();
    this.knownItems = new Set(this.assignedItems());
  }

  /**
   * @internal
   *
   * The heading level rendered by every item. Invalid values are kept on
   * `level` as set; a number, including `Infinity`, resolves to the nearest
   * valid level, and `NaN` or anything else to the default.
   */
  protected get resolvedLevel(): AccordionHeadingLevel {
    const level = parseNumericText(this.level);
    if (typeof level !== 'number' || Number.isNaN(level)) {
      return ACCORDION_DEFAULT_HEADING_LEVEL;
    }
    const min = ACCORDION_HEADING_LEVELS[0];
    const max = ACCORDION_HEADING_LEVELS[ACCORDION_HEADING_LEVELS.length - 1];
    return Math.min(
      max,
      Math.max(min, Math.round(level))
    ) as AccordionHeadingLevel;
  }

  protected syncAccordionItems(): void {
    for (const item of this.assignedItems()) {
      item.setManagedHeading(this.resolvedLevel);
      item.size = this.resolvedSize;
      item.setManagedParentDisabled(this.disabled);
    }
  }

  /**
   * Syncs slotted items when the default slot changes. An item added after
   * the first render can arrive open, with no toggle event for the controller
   * to observe. Without `allow-multiple`, it closes if another item is
   * already open, as on the first render. Items that were already slotted
   * are left alone, so a toggle in progress keeps its result.
   */
  protected handleItemsSlotChange(): void {
    this.syncAccordionItems();
    // An added item can also be toggled before this event fires. Wait for the
    // controller to settle that toggle, then read the final open states.
    queueMicrotask(() => this.closeAddedOpenItems());
  }

  private closeAddedOpenItems(): void {
    const items = this.assignedItems();
    const added = items.filter((item) => !this.knownItems.has(item));
    let hasOpen = items.some((item) => this.knownItems.has(item) && item.open);
    this.knownItems = new Set(items);
    if (!this.hasUpdated || this.allowMultiple) {
      return;
    }
    for (const item of added) {
      if (!item.open) {
        continue;
      }
      if (hasOpen) {
        item.open = false;
      } else {
        hasOpen = true;
      }
    }
  }

  protected override update(changedProperties: PropertyValues): void {
    validateEnum(this, {
      prop: 'level',
      value: parseNumericText(this.level),
      valid: ACCORDION_HEADING_LEVELS,
      url: 'https://spectrum-web-components.adobe.com/?path=/docs/components-accordion--docs',
    });
    validateEnum(this, {
      prop: 'density',
      value: this.density,
      valid: ACCORDION_DENSITIES,
      url: 'https://spectrum-web-components.adobe.com/?path=/docs/components-accordion--docs',
    });
    if (
      changedProperties.has('level') ||
      changedProperties.has('size') ||
      changedProperties.has('disabled')
    ) {
      this.syncAccordionItems();
    }
    // When allow-multiple is removed, enforce the stricter single-select
    // constraint over the current DOM state.
    if (
      changedProperties.has('allowMultiple') &&
      changedProperties.get('allowMultiple') === true &&
      !this.allowMultiple
    ) {
      this.selectionController.refresh();
    }
    // When the accordion is re-enabled after being disabled, enforce
    // exclusive-open so items that were opened while disabled are corrected.
    if (
      changedProperties.has('disabled') &&
      changedProperties.get('disabled') === true &&
      !this.disabled &&
      !this.allowMultiple
    ) {
      this.selectionController.refresh();
    }
    super.update(changedProperties);
  }
}
