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

import { assertNever } from '../../../utils/assert.js';

/**
 * Gesture state of {@link TriggerPressController}, as a discriminated union so
 * "dismissed by a press that is not in flight" can't be represented.
 *
 * - `idle`: no press on the trigger is in flight.
 * - `pressing`: a press started on the trigger and has not resolved to a
 *   click or ended elsewhere.
 * - `pressing-dismissed`: as `pressing`, and the surface was natively
 *   dismissed during the press, so the trailing click is consumed.
 */
export type TriggerPressState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'pressing' }
  | { readonly phase: 'pressing-dismissed' };

/** Inputs to {@link reduceTriggerPress}, one per DOM or consumer signal. */
export type TriggerPressEvent =
  /** `pointerdown` or `touchstart` on the trigger (capture phase). */
  | { readonly type: 'press-start' }
  /** The consumer saw a native dismissal (`noteNativeDismiss()`). */
  | { readonly type: 'native-dismiss' }
  /** `pointerup`/`pointercancel`; `onTrigger` if a `pointerup` hit the trigger. */
  | { readonly type: 'press-end'; readonly onTrigger: boolean }
  /** `click` on the trigger. */
  | { readonly type: 'click' }
  /** The trigger was detached or the host disconnected. */
  | { readonly type: 'detach' };

export interface TriggerPressTransition {
  readonly state: TriggerPressState;
  /** Whether the consumer's `onToggle` runs for this event. */
  readonly toggle: boolean;
}

export const TRIGGER_PRESS_IDLE: TriggerPressState = { phase: 'idle' };
const PRESSING: TriggerPressState = { phase: 'pressing' };
const PRESSING_DISMISSED: TriggerPressState = { phase: 'pressing-dismissed' };

const stay = (state: TriggerPressState): TriggerPressTransition => ({
  state,
  toggle: false,
});

/**
 * The pure transition function of {@link TriggerPressController}. A click is
 * consumed (no toggle) exactly when the surface was natively dismissed during
 * the same press; every other click toggles.
 */
export function reduceTriggerPress(
  state: TriggerPressState,
  event: TriggerPressEvent
): TriggerPressTransition {
  switch (event.type) {
    case 'press-start':
      // A touch fires both `pointerdown` and `touchstart`, so a second start
      // keeps a dismissal noted by the first.
      return stay(state.phase === 'idle' ? PRESSING : state);
    case 'native-dismiss':
      return stay(state.phase === 'idle' ? state : PRESSING_DISMISSED);
    case 'press-end':
      // A same-target `pointerup` still gets its own click, which reads the
      // state; anything else means no click is coming for this press.
      return stay(event.onTrigger ? state : TRIGGER_PRESS_IDLE);
    case 'click':
      return {
        state: TRIGGER_PRESS_IDLE,
        toggle: state.phase !== 'pressing-dismissed',
      };
    case 'detach':
      return stay(TRIGGER_PRESS_IDLE);
    default:
      return assertNever(event);
  }
}
