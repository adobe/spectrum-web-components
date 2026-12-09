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

import { type Clock, defaultClock } from './clock.js';

/**
 * Extra time the {@link runAfterTransition} fallback timer waits past the
 * longest declared `transition-duration`, in milliseconds.
 */
export const TRANSITION_FALLBACK_BUFFER_MS = 100;

/**
 * Parse an element's computed `transition-duration` into milliseconds per entry.
 * The value is comma-separated when multiple properties transition (for example
 * `"0.2s, 0.2s, 0s"`), so each entry is parsed independently rather than reading
 * only the first (which `parseFloat` of the whole string would do).
 */
function transitionDurationsMs(element: Element): number[] {
  return getComputedStyle(element)
    .transitionDuration.split(',')
    .map((entry) => {
      const trimmed = entry.trim();
      const value = parseFloat(trimmed);
      if (Number.isNaN(value)) {
        return 0;
      }
      return trimmed.endsWith('ms') ? value : value * 1000;
    });
}

/**
 * Whether the element has an active CSS transition: at least one
 * `transition-duration` entry is non-zero. Returns `false` when no transition
 * will run (none declared, or reduced motion has zeroed it out), in which case
 * `transitionend` will not fire and callers should run their completion logic
 * immediately instead of waiting for it.
 *
 * @param element - The element whose computed `transition-duration` is read.
 */
export function hasActiveTransition(element: Element): boolean {
  return transitionDurationsMs(element).some((ms) => ms > 0);
}

/**
 * The longest `transition-duration` on the element, in milliseconds. Useful as a
 * fallback timeout for browsers that do not fire `transitionend` for
 * `transition-behavior: allow-discrete` discrete properties.
 *
 * @param element - The element whose computed `transition-duration` is read.
 */
export function maxTransitionDurationMs(element: Element): number {
  return Math.max(0, ...transitionDurationsMs(element));
}

/** Whether a CSS transition is running on the element itself. */
function hasRunningTransition(element: Element): boolean {
  return element
    .getAnimations()
    .some(
      (animation) =>
        animation instanceof CSSTransition && animation.playState === 'running'
    );
}

/**
 * Run `callback` once `element`'s CSS transition settles, or synchronously when
 * no transition will run (none declared, or reduced motion) since neither
 * `transitionend` nor `transitioncancel` will fire in that case. A
 * `transitioncancel` (interrupted transition) settles the callback as promptly
 * as a normal `transitionend`, unless a replacement transition is running
 * (e.g. a close interrupting the entrance).
 *
 * When `fallback` is `true` (the default) a timer (the longest declared duration
 * plus a small buffer) also settles the callback, covering browsers that skip
 * both transition events for `transition-behavior: allow-discrete` properties
 * (e.g. Firefox). Pass `fallback: false` when no completion-gated work depends on
 * the callback (e.g. an open transition, where a delayed `transitionend` should
 * not be pre-empted by the timer). The listeners and the timer are mutually
 * cancelling, so the callback runs exactly once.
 *
 * @param element - The element whose transition completion is awaited.
 * @param callback - Invoked once when the transition settles.
 * @param options - Optional settings.
 * @param options.fallback - Arm the fallback timer. Defaults to `true`.
 * @param options.clock - Timer source for the fallback. Defaults to the
 *   platform clock; tests pass a manual clock.
 * @returns A cancel function that removes the listeners and clears the timer
 *   **without** running the callback. Call it to supersede a pending run (for
 *   example a new open/close cycle) or to clean up on disconnect.
 */
export function runAfterTransition(
  element: Element,
  callback: () => void,
  options: { fallback?: boolean; clock?: Clock } = {}
): () => void {
  const { fallback = true, clock = defaultClock } = options;
  if (!hasActiveTransition(element)) {
    callback();
    return () => {};
  }

  // `event` is present for the transition events and absent for the fallback
  // timer. Ignore transitions bubbling up from descendants (e.g. slotted
  // content) so only the element's own transition settles the callback.
  const settle = (event?: TransitionEvent): void => {
    if (event && event.target !== element) {
      return;
    }
    // Cancelled by a replacement transition: wait for that one instead.
    if (event?.type === 'transitioncancel' && hasRunningTransition(element)) {
      return;
    }
    cancel();
    callback();
  };
  const cancel = (): void => {
    if (timer !== undefined) {
      clock.clearTimeout(timer);
    }
    element.removeEventListener('transitionend', settle as EventListener);
    element.removeEventListener('transitioncancel', settle as EventListener);
  };

  const timer = fallback
    ? clock.setTimeout(
        () => settle(),
        maxTransitionDurationMs(element) + TRANSITION_FALLBACK_BUFFER_MS
      )
    : undefined;
  element.addEventListener('transitionend', settle as EventListener);
  element.addEventListener('transitioncancel', settle as EventListener);

  return cancel;
}
