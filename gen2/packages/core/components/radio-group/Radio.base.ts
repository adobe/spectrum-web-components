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

import { PressController } from '@adobe/spectrum-wc-core/controllers/press-controller.js';
import { SlotPresenceController } from '@adobe/spectrum-wc-core/controllers/slot-presence-controller.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element.js';
import { warnIf } from '@adobe/spectrum-wc-core/utils.js';

const DOCS_URL =
  'https://spectrum-web-components.adobe.com/?path=/docs/components-radio-group--docs';

/**
 * A single selectable option within a `swc-radio-group`. Rendering lives in `swc-radio`.
 *
 * Role and state (`role="radio"`, `aria-checked`, `aria-disabled`,
 * `aria-posinset`/`aria-setsize`) are reflected as host attributes so the
 * browser exposes them consistently in the accessibility tree. There is no
 * nested `<input type="radio">` because each item has its own shadow root, so a
 * native input never successfully announces a real group position.
 * Do not add `aria-describedby` for the `description` slot; it is already part
 * of the accessible name.
 *
 * `size` and `emphasized` styling state is set as attributes by the
 * enclosing `swc-radio-group`; they are not properties of the item.
 *
 * @slot label - Visible label content.
 * @slot description - Optional secondary/help text for this item.
 */
export abstract class RadioBase extends SpectrumElement {
  constructor() {
    super();
    this.addEventListener('click', this.handleActivate);
    this.addEventListener('keydown', this.handleKeydown);
    this.addEventListener('keyup', this.handleKeyup);
    this.addEventListener('blur', this.handleBlur);
  }

  /**
   * Identifies this option as the group's selected value. Plain content
   * attribute, not ARIA.
   */
  @property({ type: String, reflect: true })
  public value = '';

  /**
   * Kept in sync with the enclosing group's `selected`; never emits `"mixed"`.
   */
  @property({ type: Boolean, reflect: true })
  public checked = false;

  /**
   * The item's own disabled state. A disabled group also disables the item
   * without changing this property, so the item's own state returns when the
   * group is enabled.
   */
  @property({ type: Boolean, reflect: true })
  public disabled = false;

  /**
   * Set by the enclosing group while it is disabled.
   *
   * @internal
   */
  @property({ type: Boolean, attribute: false })
  public groupDisabled = false;

  /**
   * Whether the item is disabled by itself or by its group.
   *
   * @internal
   */
  public get effectiveDisabled(): boolean {
    return this.disabled || this.groupDisabled;
  }

  /**
   * This item's 1-based position, for `aria-posinset`. Set by the enclosing
   * group because the browser can't compute it across separate shadow roots.
   *
   * @internal
   */
  @property({ type: Number })
  public posInSet = 1;

  /**
   * The total number of items in the enclosing group, for `aria-setsize`.
   * See `posInSet`.
   *
   * @internal
   */
  @property({ type: Number })
  public setSize = 1;

  protected readonly internals = this.attachInternals();

  /** @internal */
  protected readonly press = new PressController(this, this.internals, {
    keys: [' '],
    isDisabled: () => this.effectiveDisabled,
  });

  /**
   * Whether the `description` slot has content. Consumed by `swc-radio`'s
   * `render()` to gate the description container.
   *
   * @internal
   */
  private readonly descriptionPresence = new SlotPresenceController(
    this,
    '[slot="description"]'
  );

  protected get hasDescription(): boolean {
    return this.descriptionPresence.isPresent;
  }

  private spacePressArmed = false;

  private readonly handleActivate = (): void => {
    if (this.effectiveDisabled) {
      return;
    }
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  // Space scrolls the page on keydown; there is no native input to prevent it.
  // Arm activation here on unmodified Space so modified shortcuts (even when
  // the modifier is released before Space) and orphan keyups cannot select.
  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (
      event.key === ' ' &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey
    ) {
      event.preventDefault();
      if (!event.repeat && !this.effectiveDisabled && event.target === this) {
        this.spacePressArmed = true;
      }
    }
  };

  // Activate on keyup, matching native radio behavior.
  private readonly handleKeyup = (event: KeyboardEvent): void => {
    if (event.key === ' ' && this.spacePressArmed) {
      this.spacePressArmed = false;
      this.handleActivate();
    }
  };

  private readonly handleBlur = (): void => {
    this.spacePressArmed = false;
  };

  protected override firstUpdated(changedProperties: PropertyValues): void {
    super.firstUpdated(changedProperties);
    this.setAttribute('role', 'radio');
    if (!this.hasAttribute('tabindex')) {
      // Roving tabindex is owned by the enclosing group's
      // `FocusgroupNavigationController`, which assigns 0/-1 directly.
      this.tabIndex = -1;
    }
    warnIf(
      this,
      this.parentElement?.localName !== 'swc-radio-group',
      `<${this.localName}> is not supported as a standalone control; it must be used inside a <swc-radio-group>.`,
      DOCS_URL,
      { type: 'api' }
    );
  }

  protected override updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);
    this.setAttribute('aria-checked', this.checked ? 'true' : 'false');
    if (this.effectiveDisabled) {
      this.setAttribute('aria-disabled', 'true');
    } else {
      this.removeAttribute('aria-disabled');
    }
    this.setAttribute('aria-posinset', String(this.posInSet));
    this.setAttribute('aria-setsize', String(this.setSize));
  }
}
