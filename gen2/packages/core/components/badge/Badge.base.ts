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

import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers/slot-presence-controller.js';
import { SlotTextController } from '@adobe/spectrum-wc-core/controllers/slot-text-controller.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element.js';
import { SizedMixin } from '@adobe/spectrum-wc-core/mixins.js';
import {
  isDebug,
  validateEnum,
  warnIf,
} from '@adobe/spectrum-wc-core/utils.js';

import {
  BADGE_VALID_SIZES,
  BADGE_VARIANTS_SEMANTIC,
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
 * @attribute {string} accessible-label - Accessible name for an icon-only badge.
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

  // ─────────────────────────
  //     API TO OVERRIDE
  // ─────────────────────────

  /**
   * @internal
   *
   * A readonly array of the valid color variants for the badge.
   *
   * This is an actual internal property, intended not for customer use
   * but for use in internal validation logic, stories, tests, etc.
   *
   * Because S1 and S2 support different color variants, the value of this
   * property must be set in each subclass.
   */
  static readonly VARIANTS_COLOR: readonly string[];

  /**
   * @internal
   *
   * A readonly array of all valid variants for the badge.
   *
   * This is an actual internal property, intended not for customer use
   * but for use in internal validation logic, stories, tests, etc.
   *
   * Because S1 and S2 support different variants, the value of this
   * property must be set in each subclass.
   */
  static readonly VARIANTS: readonly string[];

  /**
   * @internal
   *
   * The variant of the badge.
   *
   * This is a public property, but its valid values vary between S1 and S2,
   * so the property (and its docs) need to be redefined in each subclass.
   *
   * The type declared here is a union of the valid values for S1 and S2,
   * and should be narrowed in each subclass.
   */
  @property({ type: String, reflect: true })
  public variant: BadgeVariant = 'neutral';

  // ──────────────────
  //     SHARED API
  // ──────────────────

  /**
   * @internal
   */
  static readonly FIXED_VALUES: readonly string[] = FIXED_VALUES;

  /**
   * @internal
   */
  static readonly VARIANTS_SEMANTIC: readonly string[] =
    BADGE_VARIANTS_SEMANTIC;

  /**
   * The fixed position of the badge.
   */
  @property({ type: String, reflect: true })
  public fixed?: FixedValues;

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

  /**
   * Accessible name for an icon-only badge.
   *
   * Ignored when the badge has visible text, or when `aria-label` or
   * `aria-labelledby` is set on the element.
   */
  @property({ type: String, attribute: 'accessible-label' })
  public accessibleLabel: string = '';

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

  /** @internal */
  public static override get observedAttributes(): string[] {
    return [
      ...super.observedAttributes,
      'role',
      'aria-label',
      'aria-labelledby',
    ];
  }

  /** Whether the badge, not the consumer, set the current `role`. */
  private _ownsRole = false;

  /** Whether the badge, not the consumer, set the current `aria-label`. */
  private _ownsLabel = false;

  private _isApplyingSemantics = false;

  /** @internal */
  public override attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    super.attributeChangedCallback(name, oldValue, newValue);
    if (this._isApplyingSemantics) {
      return;
    }
    // This also runs when a consumer writes the value the badge already set,
    // so the attribute becomes theirs from then on.
    if (name === 'role') {
      this._ownsRole = false;
      this.requestUpdate();
    } else if (name === 'aria-label') {
      this._ownsLabel = false;
      this.requestUpdate();
    } else if (name === 'aria-labelledby') {
      this.requestUpdate();
    }
  }

  /**
   * Exposes a named icon-only badge as an image. Without a name on the badge,
   * no role is set, because `role="img"` would hide a name on the icon. Only
   * attributes the badge set itself are changed or removed, so a consumer's
   * `role` and `aria-label` always win.
   */
  private updateHostSemantics(): void {
    const { isIconOnly } = this;

    this._isApplyingSemantics = true;
    // A valid `aria-labelledby` wins over `aria-label` in the browser, so the
    // label can stay as a fallback for a reference that doesn't resolve.
    this._ownsLabel = this.applyAttribute(
      'aria-label',
      isIconOnly ? this.accessibleLabel?.trim() : '',
      this._ownsLabel
    );
    this._ownsRole = this.applyAttribute(
      'role',
      isIconOnly && this.hasHostName() ? 'img' : '',
      this._ownsRole
    );
    this._isApplyingSemantics = false;

    if (isDebug() && isIconOnly) {
      // `slotchange` can report new text just after this update.
      queueMicrotask(() => this.warnIfUnnamed());
    }
  }

  private get isIconOnly(): boolean {
    return this.hasIcon && !this.slotHasContent;
  }

  private hasHostName(): boolean {
    if (this.getAttribute('aria-label')?.trim()) {
      return true;
    }
    const root = this.getRootNode() as Document | ShadowRoot;
    const ids = this.getAttribute('aria-labelledby')?.trim().split(/\s+/) ?? [];
    return ids.some((id) => !!id && !!root.getElementById?.(id));
  }

  private warnIfUnnamed(): void {
    warnIf(
      this,
      this.isConnected &&
        this.isIconOnly &&
        !this.hasHostName() &&
        !this.iconHasName() &&
        !this.closest('[aria-hidden="true"]'),
      `<${this.localName}> requires an accessible name when it only has an icon: set "accessible-label" on <${this.localName}>, or add visible text.`,
      'https://spectrum-web-components.adobe.com/?path=/docs/components-badge--docs',
      { type: 'accessibility', issues: ['accessible-label'] }
    );
  }

  private iconHasName(): boolean {
    const attributes = [
      'accessible-label',
      'aria-label',
      'aria-labelledby',
      'alt',
      'title',
    ];
    return [...this.querySelectorAll('[slot="icon"], [slot="icon"] *')].some(
      (element) =>
        // `<swc-icon>` doesn't reflect a name set as a property.
        !!(element as { accessibleLabel?: string }).accessibleLabel?.trim() ||
        (!element.closest('[aria-hidden="true"]') &&
          (attributes.some((name) => element.getAttribute(name)?.trim()) ||
            // Covers an SVG `<title>` and visually hidden text.
            [...element.childNodes].some(
              (node) =>
                node.nodeType === Node.TEXT_NODE && !!node.textContent?.trim()
            )))
    );
  }

  /** Returns whether the badge owns the attribute afterward. */
  private applyAttribute(
    name: string,
    value: string | undefined,
    isOwned: boolean
  ): boolean {
    const current = this.getAttribute(name);
    if (current !== null && !isOwned) {
      return false;
    }
    if (!value) {
      this.removeAttribute(name);
      return false;
    }
    if (current !== value) {
      this.setAttribute(name, value);
    }
    return true;
  }

  protected override updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);
    this.updateHostSemantics();
  }

  protected override update(changedProperties: PropertyValues): void {
    const constructor = this.constructor as typeof BadgeBase;
    validateEnum(this, {
      prop: 'variant',
      value: this.variant,
      valid: constructor.VARIANTS,
      url: 'https://spectrum-web-components.adobe.com/?path=/docs/components-badge--docs',
    });
    // `fixed` is optional; unset means the badge is not fixed.
    if (this.fixed) {
      validateEnum(this, {
        prop: 'fixed',
        value: this.fixed,
        valid: constructor.FIXED_VALUES,
        url: 'https://spectrum-web-components.adobe.com/?path=/docs/components-badge--docs',
      });
    }
    // Check outline property if it exists (S2 only)
    warnIf(
      this,
      'outline' in this &&
        (this as { outline: boolean }).outline === true &&
        !constructor.VARIANTS_SEMANTIC.includes(this.variant),
      `<${this.localName}> element only supports the outline styling if the variant is a semantic color variant.`,
      'https://spectrum-web-components.adobe.com/?path=/docs/components-badge--docs',
      { issues: [...constructor.VARIANTS_SEMANTIC] }
    );
    super.update(changedProperties);
  }
}
