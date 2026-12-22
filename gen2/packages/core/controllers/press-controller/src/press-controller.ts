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

import type { ReactiveController, ReactiveControllerHost } from 'lit';

// ─────────────────────────
//     TYPES
// ─────────────────────────

/** Default keyboard keys that enter the pressed state. */
const DEFAULT_PRESS_KEYS: readonly string[] = ['Enter', ' '];

/** Configuration options for {@link PressController}. */
export interface PressControllerOptions {
  /**
   * Keyboard `event.key` values that trigger the `:state(pressed)` custom state.
   *
   * @default ['Enter', ' ']
   */
  keys?: readonly string[];

  /**
   * Returns whether the host is currently disabled and should ignore presses.
   *
   * When omitted, falls back to checking the host's `disabled` property and
   * `aria-disabled="true"` attribute.
   */
  isDisabled?: () => boolean;

  /**
   * Called when an active press is cancelled before its matching `keyup`
   * (for example on host/window blur, disconnect, becoming disabled, or
   * macOS `Meta` keyup). Not called for normal matching key releases.
   */
  onCancel?: () => void;
}

// ─────────────────────────
//     CONTROLLER
// ─────────────────────────

/**
 * Tracks keyboard pressed state on a host-focused custom element and reflects
 * it to `ElementInternals.states` as `'pressed'`, enabling CSS styling via
 * `:host(:state(pressed))` alongside native pointer `:host(:active)`.
 *
 * Browsers only match `:active` during keyboard activation (`Space` / `Enter`)
 * for native interactive elements (`<button>`, `<input>`, `<a>`), not for
 * custom elements using `tabindex` + `keydown` handlers. This controller
 * bridges that gap for keyboard presses while leaving pointer presses to
 * native `:active`.
 *
 * The host owns `attachInternals()` (which may only be called once per
 * element) and passes the resulting `ElementInternals` into the constructor.
 *
 * @example
 * ```ts
 * class MyItem extends LitElement {
 *   @property({ type: Boolean, reflect: true }) disabled = false;
 *   protected readonly internals = this.attachInternals();
 *   private readonly _press = new PressController(this, this.internals);
 * }
 * ```
 */
export class PressController implements ReactiveController {
  private readonly host: ReactiveControllerHost & HTMLElement;
  private readonly internals: ElementInternals;
  private readonly keys: ReadonlySet<string>;
  private readonly isDisabledOption?: () => boolean;
  private readonly onCancelOption?: () => void;

  private activeKey: string | null = null;
  private activeCode = '';
  private _pressed = false;
  private isAttached = false;
  private windowBlurAbort: AbortController | null = null;

  public constructor(
    host: ReactiveControllerHost & HTMLElement,
    internals: ElementInternals,
    options: PressControllerOptions = {}
  ) {
    this.host = host;
    this.internals = internals;
    this.keys = new Set(options.keys ?? DEFAULT_PRESS_KEYS);
    this.isDisabledOption = options.isDisabled;
    this.onCancelOption = options.onCancel;
    host.addController(this);
    if (host.isConnected) {
      this.attach();
    }
  }

  /** Whether the host is currently in the keyboard-pressed state. */
  public get pressed(): boolean {
    return this._pressed;
  }

  /** Clears the pressed state immediately. Safe to call when not pressed. */
  public release(): void {
    this.activeKey = null;
    this.activeCode = '';
    this.windowBlurAbort?.abort();
    this.windowBlurAbort = null;
    if (!this._pressed) {
      return;
    }
    this._pressed = false;
    this.internals.states.delete('pressed');
  }

  public hostConnected(): void {
    this.attach();
  }

  public hostDisconnected(): void {
    this.detach();
    this.cancel();
  }

  public hostUpdated(): void {
    if (this._pressed && this.isDisabled()) {
      this.cancel();
    }
  }

  // ─────────────────────────
  //     IMPLEMENTATION
  // ─────────────────────────

  private attach(): void {
    if (this.isAttached) {
      return;
    }
    this.isAttached = true;
    this.host.addEventListener('keydown', this.handleKeyDown);
    this.host.addEventListener('keyup', this.handleKeyUp);
    this.host.addEventListener('blur', this.handleBlur);
  }

  private detach(): void {
    if (!this.isAttached) {
      return;
    }
    this.isAttached = false;
    this.host.removeEventListener('keydown', this.handleKeyDown);
    this.host.removeEventListener('keyup', this.handleKeyUp);
    this.host.removeEventListener('blur', this.handleBlur);
  }

  private isDisabled(): boolean {
    if (this.isDisabledOption) {
      return this.isDisabledOption();
    }
    const host = this.host as HTMLElement & { disabled?: boolean };
    return (
      Boolean(host.disabled) || host.getAttribute('aria-disabled') === 'true'
    );
  }

  private cancel(): void {
    if (!this._pressed) {
      return;
    }
    this.release();
    this.onCancelOption?.();
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const origin = event.composedPath?.()[0] ?? event.target;
    if (
      origin !== this.host ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      this._pressed ||
      !this.keys.has(event.key) ||
      this.isDisabled()
    ) {
      return;
    }
    this.activeKey = event.key;
    this.activeCode = event.code;
    this._pressed = true;
    this.internals.states.add('pressed');
    this.windowBlurAbort?.abort();
    this.windowBlurAbort = new AbortController();
    this.host.ownerDocument.defaultView?.addEventListener(
      'blur',
      this.handleBlur,
      { signal: this.windowBlurAbort.signal }
    );
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (!this._pressed) {
      return;
    }
    if (
      event.key === this.activeKey ||
      (this.activeCode !== '' && event.code === this.activeCode)
    ) {
      this.release();
      return;
    }
    // Also cancel on `Meta` keyup: on macOS, releasing a key while Cmd is held
    // suppresses that key's own `keyup`, leaving only `Meta`'s `keyup`.
    if (event.key === 'Meta') {
      this.cancel();
    }
  };

  private readonly handleBlur = (): void => {
    this.cancel();
  };
}
