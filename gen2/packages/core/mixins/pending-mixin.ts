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

import type { PropertyValues, ReactiveElement } from 'lit';
import { property } from 'lit/decorators.js';

import { PendingController } from '../controllers/pending-controller/index.js';
import type { PendingSpinnerResult } from '../directives/pending-spinner/index.js';
import { componentDocsHref, warnIf } from '../utils/index.js';

// Abstract-capable so the mixin can be applied over abstract base classes such
// as `ButtonBase`; `new` alone cannot construct an abstract class.
type Constructor<T = Record<string, unknown>> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- TypeScript requires `any[]` constructor arguments for a mixin base class (TS2545)
  abstract new (...args: any[]) => T;

/** The API {@link PendingMixin} adds to its host. */
export interface PendingInterface {
  pending: boolean;
  pendingLabel?: string | undefined;
  readonly pendingActive: boolean;
  getPendingAccessibleName(): string;
  renderPendingState(): PendingSpinnerResult;
}

/**
 * A mixin that adds the pending (busy) state to a host: the reactive `pending`
 * and `pending-label` properties, a {@link PendingController} for the delayed
 * visual / inline-size freeze / accessible-name derivation, and capture-phase
 * click suppression so activation is blocked while pending.
 *
 * The host stays focusable while pending; the mixin never sets the native
 * `disabled` attribute. The host's template is responsible for applying
 * `aria-disabled` and the pending `aria-label` (read from
 * {@link PendingInterface.getPendingAccessibleName}), and for rendering the
 * spinner with the `renderPendingSpinner` directive.
 *
 * The busy accessible name is derived from the host's optional
 * `accessibleLabel` when present, otherwise from trimmed `textContent`.
 *
 * @example
 * ```typescript
 * class MyButton extends PendingMixin(SpectrumElement) {
 *   render() {
 *     return html`<button
 *       aria-disabled=${ifDefined(this.pending ? 'true' : undefined)}
 *       aria-label=${ifDefined(this.pending ? this.getPendingAccessibleName() : this.accessibleLabel)}
 *     >
 *       <slot></slot>
 *       ${this.renderPendingState()}
 *     </button>`;
 *   }
 * }
 * ```
 */
export function PendingMixin<
  T extends Constructor<
    ReactiveElement & { accessibleLabel?: string | undefined }
  >,
>(constructor: T): T & Constructor<PendingInterface> {
  abstract class PendingElement
    extends constructor
    implements PendingInterface
  {
    /**
     * Whether the element is in a pending (busy) state. The element remains
     * focusable but activation is suppressed.
     */
    @property({ type: Boolean, reflect: true })
    public pending = false;

    /**
     * Custom accessible label used during the pending state. When omitted, the
     * pending label is derived from the resolved non-busy accessible name plus
     * a busy suffix (e.g. "Save, busy").
     */
    @property({ type: String, attribute: 'pending-label' })
    public pendingLabel?: string | undefined;

    private _pendingController = new PendingController(this, {
      resolveAccessibleName: () =>
        this.accessibleLabel ?? (this.textContent?.trim() || null),
    });

    /**
     * Whether the delayed busy visual is active. Read this in `render()` to
     * apply the busy styling.
     */
    public get pendingActive(): boolean {
      return this._pendingController.pendingActive;
    }

    /** Derives the pending-state accessible label. */
    public getPendingAccessibleName(): string {
      return this._pendingController.getPendingAccessibleName();
    }

    /**
     * Renders the pending spinner for the current state, via the controller.
     * Lets hosts render the indicator with `${this.renderPendingState()}` and no
     * separate directive import.
     */
    public renderPendingState(): PendingSpinnerResult {
      return this._pendingController.renderPendingState();
    }

    /**
     * Suppresses click activation while pending. Capture phase so slotted
     * light-DOM clicks are suppressed before host listeners run.
     */
    private readonly _suppressPendingActivation = (event: Event): void => {
      if (this.pending) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };

    public override connectedCallback(): void {
      super.connectedCallback();
      this.addEventListener('click', this._suppressPendingActivation, true);
    }

    public override disconnectedCallback(): void {
      this.removeEventListener('click', this._suppressPendingActivation, true);
      super.disconnectedCallback();
    }

    protected override update(changedProperties: PropertyValues): void {
      super.update(changedProperties);
      if (process.env.NODE_ENV !== 'production') {
        // Guard the `disabled` read with an `in` check rather than a cast: not
        // every host that applies this mixin necessarily has a `disabled`
        // property.
        const hasDisabled = 'disabled' in this && this.disabled === true;
        warnIf(
          this,
          this.pending && hasDisabled,
          `<${this.localName}> should not set both "pending" and "disabled" simultaneously. Use "pending" to keep the element focusable while unavailable, or "disabled" to fully remove it from the tab order.`,
          componentDocsHref(this),
          {
            issues: ['pending + disabled'],
            code: 'SWC-ATTRIBUTE-CONFLICT',
            subject: 'pending',
          }
        );
      }
    }
  }
  return PendingElement as unknown as T & Constructor<PendingInterface>;
}
