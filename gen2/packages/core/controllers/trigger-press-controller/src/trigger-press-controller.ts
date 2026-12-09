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

import {
  reduceTriggerPress,
  TRIGGER_PRESS_IDLE,
  type TriggerPressEvent,
  type TriggerPressState,
} from './trigger-press.machine.js';

/**
 * Options for {@link TriggerPressController.attach}.
 */
export interface TriggerPressControllerOptions {
  /**
   * Called on a trigger click that is not consumed as a same-gesture reopen
   * guard (see {@link TriggerPressController} for when a click is
   * consumed instead). Typically flips the host's own `open` property.
   */
  onToggle: () => void;
}

/**
 * **TriggerPressController** — click-to-toggle wiring for a trigger that
 * opens a native light-dismissible surface (`popover="auto"`, a non-modal
 * `<dialog>`, or anything else the platform can close on its own), without
 * the surface reopening on the same click that was meant to close it.
 *
 * ### The bug this prevents
 *
 * A naive click-to-toggle handler (`trigger.onclick = () => (open = !open)`)
 * looks correct, but breaks the moment the surface can close itself: pressing
 * the trigger again while the surface is open is, from the surface's own
 * perspective, a press *outside* it. The platform's light-dismiss closes the
 * surface **before** the trailing `click` event fires on the trigger. By the
 * time that `click` handler runs, `open` already reads `false` (synced down
 * by the dismissal), so `!open` flips it back to `true` — the surface
 * silently reopens on the very click that should have closed it.
 *
 * ### How it's fixed
 *
 * A capturing `pointerdown`/`touchstart` listener on the trigger opens a
 * short "gesture window" before the platform gets a chance to light-dismiss.
 * The consumer calls {@link TriggerPressController.noteNativeDismiss}
 * from its own native-close handler (for example a `popover` element's
 * `beforetoggle` reaction) whenever it observes a close that was **not**
 * driven by its own `open` setter. If that close lands inside the gesture
 * window, the controller remembers it, and the trailing `click` — read by
 * this controller's own listener — is consumed instead of calling
 * {@link TriggerPressControllerOptions.onToggle}. A close observed
 * outside the gesture window (Escape, an outside click elsewhere, a
 * programmatic close) is not affected.
 *
 * This is a JS-only fix because a custom element's shadow-internal surface
 * cannot be associated with an external trigger via the native
 * `popovertarget` attribute (that attribute cannot reach across shadow
 * boundaries), so the platform has no way to know the trigger and the
 * surface belong together.
 *
 * ### Usage
 *
 * Construct once per host, then call {@link TriggerPressController.attach}
 * every time the resolved trigger element changes (attaching the same
 * element again is a no-op for the listeners, but still updates the
 * {@link TriggerPressControllerOptions.onToggle} callback). Call
 * {@link TriggerPressController.noteNativeDismiss} from the surface's own
 * native-close reaction, guarded by whatever the host already uses to tell a
 * genuine native dismissal apart from its own programmatic close (typically:
 * the close reaction fires while the host's `open` property is still `true`).
 *
 * @example
 * ```typescript
 * class MyToggle extends LitElement {
 *   @property({ type: Boolean, reflect: true }) open = false;
 *
 *   private readonly pressGuard = new TriggerPressController(this);
 *
 *   private wireTrigger(trigger: HTMLElement | null): void {
 *     this.pressGuard.attach(trigger, {
 *       onToggle: () => (this.open = !this.open),
 *     });
 *   }
 *
 *   // Bound to the surface's `beforetoggle` in render().
 *   private onBeforeToggle = (event: ToggleEvent): void => {
 *     if (event.newState === 'open') {
 *       return;
 *     }
 *     if (this.open) {
 *       // Not already closed via our own setter, so this is a genuine
 *       // native dismissal (Escape, outside click, ...).
 *       this.pressGuard.noteNativeDismiss();
 *     }
 *     this.open = false;
 *   };
 * }
 * ```
 */
export class TriggerPressController implements ReactiveController {
  /** The element currently carrying the press/click listeners. */
  private trigger: HTMLElement | null = null;

  private options: TriggerPressControllerOptions | null = null;

  /**
   * Gesture state, advanced only by {@link reduceTriggerPress}. A press is in
   * flight between a trigger press start (`pointerdown`/`touchstart`) and its
   * `click`, so a native dismissal observed inside that window is attributed
   * to the press and the trailing `click` of that same gesture is read as the
   * close rather than a reopen.
   */
  private state: TriggerPressState = TRIGGER_PRESS_IDLE;

  /** Cancels the pending press-end listeners armed in {@link onPressStart}. */
  private pressEndAbort: AbortController | null = null;

  /**
   * Registers this controller on `host` via `addController`.
   *
   * @param host - Reactive element whose trigger this controller wires.
   */
  constructor(host: ReactiveControllerHost) {
    host.addController(this);
  }

  /**
   * Wires (or rewires) the click-to-toggle and press-tracking listeners.
   *
   * A no-op for the listeners themselves when `trigger` is the same element
   * already attached — safe to call on every re-resolution of the trigger
   * (for example from a Lit `updated()` reacting to `for`/`triggerElement`
   * changes) without needing to compare against the previous element
   * yourself. `options` is always updated, even when `trigger` is unchanged.
   *
   * @param trigger - Element to wire, or `null` to only detach.
   * @param options - Callback invoked on an un-consumed click.
   */
  public attach(
    trigger: HTMLElement | null,
    options: TriggerPressControllerOptions
  ): void {
    this.options = options;
    if (trigger === this.trigger) {
      return;
    }
    this.detach();
    this.trigger = trigger;
    if (trigger) {
      trigger.addEventListener('pointerdown', this.onPressStart, {
        capture: true,
      });
      trigger.addEventListener('touchstart', this.onPressStart, {
        capture: true,
      });
      trigger.addEventListener('click', this.onClick);
    }
  }

  /**
   * Removes the currently-wired listeners (if any) and resets gesture state.
   * Safe to call multiple times. Also called automatically by
   * {@link hostDisconnected}.
   */
  public detach(): void {
    this.trigger?.removeEventListener('pointerdown', this.onPressStart, {
      capture: true,
    });
    this.trigger?.removeEventListener('touchstart', this.onPressStart, {
      capture: true,
    });
    this.trigger?.removeEventListener('click', this.onClick);
    this.trigger = null;
    this.pressEndAbort?.abort();
    this.pressEndAbort = null;
    this.dispatch({ type: 'detach' });
  }

  /**
   * Call from the surface's own native-close reaction when the close was
   * **not** driven by the host's own `open` setter (a genuine native
   * dismissal: Escape, an outside click, or the platform closing it for any
   * other reason). No-op unless a press on the attached trigger is currently
   * in flight; that gesture window is the only time a dismissal needs to be
   * correlated with the trailing click.
   */
  public noteNativeDismiss(): void {
    this.dispatch({ type: 'native-dismiss' });
  }

  /**
   * Lit `ReactiveController` hook: tears down listeners when the host
   * disconnects.
   */
  public hostDisconnected(): void {
    this.detach();
  }

  // ─────────────────────────
  //     IMPLEMENTATION
  // ─────────────────────────

  // Capture phase, before a native light-dismiss (which runs on the same
  // press) gets a chance to close the surface first.
  /** Advances the gesture state; returns whether the consumer toggles. */
  private dispatch(event: TriggerPressEvent): boolean {
    const { state, toggle } = reduceTriggerPress(this.state, event);
    this.state = state;
    return toggle;
  }

  private readonly onPressStart = (): void => {
    this.dispatch({ type: 'press-start' });
    // A touch gesture fires both `pointerdown` and `touchstart` on the same
    // trigger, so this runs twice per press. Without aborting the previous
    // controller first, the second `addEventListener` below is a no-op (the
    // DOM dedupes on type/listener/capture, ignoring the new `signal`), so
    // `pressEndAbort` would end up pointing at a controller with nothing
    // attached to it while the real listeners stay tied to the first one.
    this.pressEndAbort?.abort();
    // Catches a press that ends without a click (drag off the trigger, or a
    // cancelled gesture), which would otherwise leave the flag stuck true.
    this.pressEndAbort = new AbortController();
    const { signal } = this.pressEndAbort;
    document.addEventListener('pointerup', this.onPressEnd, {
      capture: true,
      once: true,
      signal,
    });
    document.addEventListener('pointercancel', this.onPressEnd, {
      capture: true,
      once: true,
      signal,
    });
  };

  private readonly onPressEnd = (event: PointerEvent): void => {
    this.pressEndAbort?.abort();
    // A same-target pointerup still gets its own click, which reads and
    // clears the noted dismissal itself; clearing it here too would race that
    // read. Any other press end (pointercancel, or a pointerup that lands off
    // the trigger) means no click is coming for this gesture, so the state
    // returns to idle here instead — otherwise a dismissal noted during a
    // press that never resolves to a click would incorrectly consume the
    // next, unrelated click on the trigger.
    this.dispatch({
      type: 'press-end',
      onTrigger:
        event.type === 'pointerup' &&
        this.trigger !== null &&
        event.composedPath().includes(this.trigger),
    });
  };

  // If a native dismissal already consumed this gesture (recorded via
  // `noteNativeDismiss`), consume this click so it does not toggle back
  // open; otherwise call the consumer's own toggle.
  private readonly onClick = (): void => {
    if (this.dispatch({ type: 'click' })) {
      this.options?.onToggle();
    }
  };
}
