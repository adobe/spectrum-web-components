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
import {
  CSSResultArray,
  html,
  nothing,
  PropertyValues,
  TemplateResult,
} from 'lit';
import { property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';

import { ToastQueue } from '@adobe/spectrum-wc-core/components/toast/ToastQueue.js';
import { ToastRegionBase } from '@adobe/spectrum-wc-core/components/toast/ToastRegion.base.js';
import type { ToastQueueEntry } from '@adobe/spectrum-wc-core/components/toast/ToastRegion.types.js';

import { uniqueId } from '../../utils/id.js';
import { ActionButton } from '../action-button/ActionButton.js';
import { Toast } from './Toast.js';

import visuallyHiddenStyles from '../../stylesheets/_lit-styles/visually-hidden.css';
import styles from './toast-region.css';

// Only the layers nearest the front toast render, however many are queued.
const VISIBLE_LAYER_COUNT = 2;

/**
 * Renders queued notifications in a named region: the front toast with a
 * stack behind it, or every toast in a modal list while expanded.
 *
 * @element swc-toast-region
 * @since 2.0.0
 */
export class ToastRegion extends ToastRegionBase {
  public static override readonly tagName = 'swc-toast-region';
  public static override readonly dependencies = [ActionButton, Toast];

  /**
   * @internal
   *
   * TEMPORARY accessibility experiment; remove once a pattern is chosen.
   * How a toast that arrives while the stack is expanded is announced:
   * `alert` keeps the current grid cell with an inner alert, `alertdialog`
   * makes the new toast an alertdialog, `live` makes the grid
   * `aria-live="assertive"` with no alert in the new toast, and `announcer`
   * puts only the new toast's message in a separate, visually hidden live
   * region.
   *
   * @todo SWC-2654: Once a mode is chosen, finish the expanded-stack accessibility work:
   * - Remove this property, the other modes, `_arrivedWhileExpanded` or `_announcement` if unused, and the story control.
   * - Add tests for how a toast that arrives while expanded is announced; they wait on the chosen mode.
   * - Check whether row names, computed from their content, make screen readers repeat each message.
   * - Decide whether Tab loops inside the expanded view, as React Spectrum's does, or may leave it (F9).
   * - Update the accessibility specification (it quotes React Spectrum's "no arrow keys") and the docs.
   */
  @property({ attribute: 'new-toast-announcement' })
  public newToastAnnouncement: 'alert' | 'alertdialog' | 'live' | 'announcer' =
    'alert';

  // ────────────────────
  //     API OVERRIDES
  // ────────────────────

  protected override get currentToast(): Toast | undefined {
    const key = this.frontEntry?.key;
    return key ? this._toasts.get(key) : undefined;
  }

  protected override get renderedToasts(): ReadonlyMap<string, Toast> {
    return this._toasts;
  }

  protected override get region(): HTMLElement | undefined {
    return (
      this.renderRoot.querySelector<HTMLElement>('.swc-ToastRegion') ??
      undefined
    );
  }

  // ──────────────────────────────
  //     RENDERING & STYLING
  // ──────────────────────────────

  public static override get styles(): CSSResultArray {
    return [visuallyHiddenStyles, styles];
  }

  // The toast elements to render, by queue key, in queue order.
  private _toasts = new Map<string, Toast>();
  // TEMPORARY: toasts added while expanded, for the `newToastAnnouncement` experiment.
  private readonly _arrivedWhileExpanded = new Set<Toast>();
  // TEMPORARY: the `announcer` experiment's text for a toast that arrived while expanded.
  private _announcement = '';
  private _shownKey?: string;

  protected override willUpdate(changes: PropertyValues): void {
    super.willUpdate(changes);
    const entries = ToastQueue.entries;
    const front = entries[0];
    // Collapsed, only the front entry is a real toast; the layers behind it are empty (Q14).
    const shown = this.expanded ? entries : entries.slice(0, 1);
    const toasts = new Map<string, Toast>();
    for (const entry of shown) {
      // Only the front toast announces. The others in the expanded list were announced when they were in front.
      const existing = this._toasts.get(entry.key);
      const arrived = this.expanded && entry === front && !existing;
      const silentArrival =
        arrived &&
        (this.newToastAnnouncement === 'live' ||
          this.newToastAnnouncement === 'announcer');
      const toast =
        existing ?? this.createToast(entry, entry === front && !silentArrival);
      if (arrived) {
        this._arrivedWhileExpanded.add(toast);
        if (this.newToastAnnouncement === 'announcer') {
          // @todo SWC-2654: If `announcer` is chosen, include the variant icon label ("Success, …") to match the collapsed alert.
          this._announcement = entry.message;
        }
      }
      toasts.set(entry.key, toast);
    }
    this._toasts = toasts;
    if (!this.expanded) {
      this._arrivedWhileExpanded.clear();
      this._announcement = '';
    }
    for (const [key, toast] of toasts) {
      // A toast pushed back from the front stops being a live region. The reverse is never done:
      // giving an existing toast `role="alert"` can make screen readers announce it again.
      // Expanded, the front toast was already announced in the stack, so it stops too;
      // only a toast that arrives while expanded still announces.
      // @todo SWC-2654: After the experiment, fold this, `createToast`'s `announces` argument, and `_arrivedWhileExpanded` into one rule.
      const announced =
        key !== front?.key ||
        (this.expanded && !this._arrivedWhileExpanded.has(toast));
      if (announced && toast.announces) {
        toast.announces = false;
        toast.requestUpdate();
      }
      toast.gridCell =
        this.expanded &&
        !(
          this.newToastAnnouncement === 'alertdialog' &&
          this._arrivedWhileExpanded.has(toast)
        );
      // Collapsed, the front toast is a Tab stop. Expanded, the grid has one Tab stop that arrow keys move.
      if (!this.expanded) {
        toast.tabIndex = 0;
      } else if (!toast.hasAttribute('tabindex')) {
        toast.tabIndex = -1;
      }
      toast.showAllLabel =
        !this.expanded && key === front?.key && entries.length > 1
          ? this.showAllLabel
          : undefined;
      // The list opens away from the anchored edge.
      toast.showAllDirection = this.placement.startsWith('top') ? 'down' : 'up';
    }
    // The toast that was the Tab stop can leave the list, so the front toast takes over.
    const cells = [...toasts.values()];
    if (
      this.expanded &&
      cells.length > 0 &&
      !cells.some((toast) => toast.tabIndex === 0)
    ) {
      cells[0].tabIndex = 0;
    }
  }

  protected override updated(changes: PropertyValues): void {
    const region = this.region;
    const frontKey = this.frontEntry?.key;
    // The expanded view is a modal dialog, which the base class shows.
    if (region && !this.expanded && this.isConnected) {
      // Re-showing moves the region to the end of the top layer, above anything opened since.
      if (region.matches(':popover-open') && this._shownKey !== frontKey) {
        region.hidePopover();
      }
      if (!region.matches(':popover-open')) {
        region.showPopover();
      }
    }
    this._shownKey = region && !this.expanded ? frontKey : undefined;
    // The base class opens the toasts, so the surface must be shown first (a hidden popover is display: none).
    super.updated(changes);
  }

  protected override render(): TemplateResult | typeof nothing {
    if (this._toasts.size === 0) {
      return nothing;
    }
    return this.expanded ? this.renderExpanded() : this.renderCollapsed();
  }

  private createToast(entry: ToastQueueEntry, announces: boolean): Toast {
    const toast = this.ownerDocument.createElement('swc-toast', {
      customElementRegistry:
        this.shadowRoot?.customElementRegistry ??
        this.customElementRegistry ??
        undefined,
    });
    toast.announces = announces;
    toast.variant = entry.variant ?? 'neutral';
    toast.iconLabel = entry.iconLabel;
    toast.closeLabel = entry.closeLabel;
    toast.actionLabel = entry.actionLabel;
    toast.timeout = entry.timeout ?? null;
    const message = this.ownerDocument.createElement('span');
    message.id = uniqueId('toast-message');
    message.textContent = entry.message;
    toast.append(message);
    return toast;
  }

  // Focus inside a toast, including on its buttons, makes that toast the grid's Tab stop.
  private readonly handleGridFocusIn = (event: FocusEvent): void => {
    const cells = [...this._toasts.values()];
    const focused = event.target as Toast;
    if (!cells.includes(focused)) {
      return;
    }
    for (const toast of cells) {
      toast.tabIndex = toast === focused ? 0 : -1;
    }
  };

  // Up and Down move between toasts as they appear on screen and wrap at the ends.
  // Only a focused toast moves; on its buttons, arrow keys do nothing here.
  private readonly handleGridKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return;
    }
    const cells = [...this._toasts.values()];
    const index = cells.indexOf(event.composedPath()[0] as Toast);
    if (index === -1) {
      return;
    }
    event.preventDefault();
    // The front toast sits at the anchored edge, so Down moves toward it only at the bottom.
    const towardFront =
      (event.key === 'ArrowDown') !== this.placement.startsWith('top');
    const step = towardFront ? -1 : 1;
    cells[(index + step + cells.length) % cells.length].focus();
  };

  private renderCollapsed(): TemplateResult {
    const layers = this.layerEntries.slice(0, VISIBLE_LAYER_COUNT);
    return html`
      <div
        class=${classMap({
          ['swc-ToastRegion']: true,
          [`swc-ToastRegion--${this.placement}`]: true,
          ['swc-ToastRegion--stacked']: layers.length > 0,
        })}
        role="region"
        popover="manual"
        tabindex="-1"
        aria-label=${this.getRegionLabel(ToastQueue.entries.length)}
        @click=${this.handleRegionClick}
        @pointerenter=${this.handlePointerEnter}
        @pointerleave=${this.handlePointerLeave}
        @pointerdown=${this.handlePointerDown}
        @keydown=${this.handleKeyDown}
        @focusin=${this.handleFocusIn}
        @focusout=${this.handleFocusOut}
        @swc-close=${this.handleClose}
        @swc-after-close=${this.handleAfterClose}
        @swc-toast-action=${this.handleAction}
        @swc-toast-expand=${this.handleExpand}
      >
        ${layers.map((entry, index) => {
          const depth = index + 1;
          return html`
            <div
              class=${classMap({
                ['swc-ToastRegion-layer']: true,
                [`swc-ToastRegion-layer--${entry.variant}`]:
                  entry.variant != null && entry.variant !== 'neutral',
              })}
              role="presentation"
              style=${styleMap({
                '--_swc-toast-region-layer-index': depth,
              })}
            ></div>
          `;
        })}
        ${this.currentToast}
      </div>
    `;
  }

  private renderExpanded(): TemplateResult {
    return html`
      <dialog
        class=${classMap({
          ['swc-ToastRegion']: true,
          [`swc-ToastRegion--${this.placement}`]: true,
          ['swc-ToastRegion--expanded']: true,
        })}
        role="alertdialog"
        aria-label=${this.getRegionLabel(ToastQueue.entries.length)}
        @cancel=${this.handleCancel}
        @close=${this.handleDialogClose}
        @pointerdown=${this.handleDialogPointerDown}
        @keydown=${this.handleKeyDown}
        @focusin=${this.handleFocusIn}
        @focusout=${this.handleFocusOut}
        @swc-close=${this.handleClose}
        @swc-after-close=${this.handleAfterClose}
        @swc-toast-action=${this.handleAction}
      >
        <div
          class="swc-ToastRegion-list"
          role="grid"
          aria-live=${ifDefined(
            this.newToastAnnouncement === 'live' ? 'assertive' : undefined
          )}
          @focusin=${this.handleGridFocusIn}
          @keydown=${this.handleGridKeyDown}
        >
          ${repeat(
            this._toasts,
            ([key]) => key,
            ([, toast]) => html`
              <div class="swc-ToastRegion-row" role="row">${toast}</div>
            `
          )}
        </div>
        ${this.newToastAnnouncement === 'announcer'
          ? html`
              <div class="swc-VisuallyHidden" aria-live="assertive">
                ${this._announcement}
              </div>
            `
          : nothing}
        <div class="swc-ToastRegion-controls">
          <swc-action-button size="s" @click=${this.handleClearAllClick}>
            ${this.clearAllLabel}
          </swc-action-button>
          <swc-action-button size="s" @click=${this.handleCollapseClick}>
            ${this.collapseLabel}
          </swc-action-button>
        </div>
      </dialog>
    `;
  }
}
