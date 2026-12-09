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

import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers/slot-presence-controller/index.js';
import { SlotTextController } from '@adobe/spectrum-wc-core/controllers/slot-text-controller/index.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element/index.js';
import { SizedMixin } from '@adobe/spectrum-wc-core/mixins/index.js';
import {
  constructorOf,
  docsUrl,
  validateEnum,
  warnIf,
} from '@adobe/spectrum-wc-core/utils/index.js';

import {
  BADGE_VALID_SIZES,
  BADGE_VARIANTS,
  BADGE_VARIANTS_COLOR,
  BADGE_VARIANTS_SEMANTIC,
  type BadgeColorVariant,
  type BadgeSemanticVariant,
  type BadgeSize,
  type BadgeVariant,
  FIXED_VALUES,
  type FixedValues,
} from './Badge.types.js';

/**
 * A badge component that displays short, descriptive information about an element.
 * Badges are typically used to indicate status, categories, or provide supplementary information.
 *
 * @attribute {ElementSize} size - The size of the badge.
 *
 * @slot - Text label of the badge.
 * @slot icon - Optional icon that appears to the left of the label
 */
export abstract class BadgeBase extends SizedMixin(SpectrumElement, {
  validSizes: BADGE_VALID_SIZES,
  defaultSize: 's',
}) {
  /**
   * The size of the badge.
   *
   * @default s
   */
  declare public size: BadgeSize;

  // ──────────────────
  //     SHARED API
  // ──────────────────

  /**
   * @internal
   *
   * All valid variants for the badge, for validation, stories, and tests.
   */
  static readonly VARIANTS: readonly BadgeVariant[] = BADGE_VARIANTS;

  /**
   * @internal
   *
   * The valid color (non-semantic) variants for the badge.
   */
  static readonly VARIANTS_COLOR: readonly BadgeColorVariant[] =
    BADGE_VARIANTS_COLOR;

  /**
   * @internal
   *
   * The valid semantic variants for the badge. Only these support `outline`.
   */
  static readonly VARIANTS_SEMANTIC: readonly BadgeSemanticVariant[] =
    BADGE_VARIANTS_SEMANTIC;

  /**
   * @internal
   *
   * The valid values for `fixed`.
   */
  static readonly FIXED_VALUES: readonly FixedValues[] = FIXED_VALUES;

  /**
   * The semantic or non-semantic color variant of the badge.
   *
   * @default neutral
   */
  @property({ type: String, reflect: true })
  public variant: BadgeVariant = 'neutral';

  /**
   * The fixed position of the badge.
   */
  @property({ type: String, reflect: true })
  public fixed?: FixedValues | undefined;

  /**
   * Whether the badge is subtle.
   */
  @property({ type: Boolean, reflect: true })
  public subtle: boolean = false;

  /**
   * Whether the badge is outlined.
   *
   * Can only be used with semantic variants.
   */
  @property({ type: Boolean, reflect: true })
  public outline: boolean = false;

  // ──────────────────────
  //     CONTROLLERS
  // ──────────────────────

  /**
   * Observes whether an icon is slotted into `[slot="icon"]`.
   *
   * @internal
   */
  protected slotPresence = new SlotPresenceController(this, '[slot="icon"]');

  /**
   * Observes whether the default slot has meaningful text content. The default
   * slot must bind `@slotchange=${this.slotText.handleSlotChange}` for changes
   * after the first render to be tracked.
   *
   * @internal
   */
  protected slotText = new SlotTextController(this);

  // ──────────────────────
  //     IMPLEMENTATION
  // ──────────────────────

  /**
   * @internal
   *
   * Used for rendering gap when the badge has an icon.
   */
  protected get hasIcon(): boolean {
    return this.slotPresence.isPresent;
  }

  /**
   * Whether the default slot has meaningful text content. Consumed by the
   * concrete element's `render()` to toggle icon-only presentation (the
   * `swc-Badge--no-label` class and its icon-only padding tokens).
   *
   * @internal
   */
  protected get slotHasContent(): boolean {
    return this.slotText.hasContent;
  }

  protected override update(changedProperties: PropertyValues): void {
    const constructor = constructorOf(this, BadgeBase);
    if (process.env.NODE_ENV !== 'production') {
      validateEnum(this, {
        property: 'variant',
        valid: constructor.VARIANTS,
        url: docsUrl('components-badge'),
      });
      // `fixed` is optional; unset means the badge is not fixed.
      if (this.fixed) {
        validateEnum(this, {
          property: 'fixed',
          valid: constructor.FIXED_VALUES,
          url: docsUrl('components-badge'),
        });
      }
    }
    const semantic: readonly BadgeVariant[] = constructor.VARIANTS_SEMANTIC;
    if (process.env.NODE_ENV !== 'production') {
      warnIf(
        this,
        this.outline && !semantic.includes(this.variant),
        `<${this.localName}> element only supports the outline styling if the variant is a semantic color variant.`,
        docsUrl('components-badge'),
        {
          issues: [...constructor.VARIANTS_SEMANTIC],
          code: 'SWC-ATTRIBUTE-CONFLICT',
          subject: 'outline',
        }
      );
    }
    super.update(changedProperties);
  }
}
