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

import { assertNever } from '../../utils/assert.js';

// ─────────────────────────────────────────────
//     ACTIVATION-KEY GUARD
// ─────────────────────────────────────────────

/**
 * The menu's activation-key guard. After a row is activated with Enter or
 * Space, the menu closes and focus returns to the trigger, so the rest of
 * that key press (auto-repeats and the keyup) must not toggle the trigger.
 *
 * - `idle`: the trigger is not guarded.
 * - `held`: the activating `key` is down; the trigger is guarded, and its
 *   keyup is watched.
 * - `releasing`: the key came up; the trigger stays guarded until the release
 *   timer fires, after the key's own default action (a Space keyup click).
 * - `watching`: the key is watched but the trigger is not guarded. Reached
 *   only when a release timer from an earlier press fires after a new press
 *   began; kept so the reducer matches the shipped behavior exactly.
 */
export type ActivationGuardState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'held'; readonly key: string }
  | { readonly phase: 'releasing' }
  | { readonly phase: 'watching'; readonly key: string };

export type ActivationGuardEvent =
  /** Enter or Space activated a row. */
  | { readonly type: 'activation-keydown'; readonly key: string }
  /** A keyup reached the document (capture phase). */
  | { readonly type: 'keyup'; readonly key: string }
  /** The release timer started on the guarded keyup fired. */
  | { readonly type: 'release-timer' }
  /** The window lost focus or the menu disconnected: no keyup is coming. */
  | { readonly type: 'release-now' };

/** Side effects for the host to run, in order. */
export type ActivationGuardEffect =
  | 'watch-key'
  | 'unwatch-key'
  | 'start-release-timer'
  | 'cancel-release-timer';

export interface ActivationGuardTransition {
  readonly state: ActivationGuardState;
  readonly effects: readonly ActivationGuardEffect[];
}

export const ACTIVATION_GUARD_IDLE: ActivationGuardState = { phase: 'idle' };

/** Whether the trigger must ignore its toggle in `state`. */
export function isActivationGuarded(state: ActivationGuardState): boolean {
  return state.phase === 'held' || state.phase === 'releasing';
}

/** The pure transition function of the menu's activation-key guard. */
export function reduceActivationGuard(
  state: ActivationGuardState,
  event: ActivationGuardEvent
): ActivationGuardTransition {
  switch (event.type) {
    case 'activation-keydown':
      return {
        state: { phase: 'held', key: event.key },
        effects: ['watch-key'],
      };
    case 'keyup':
      if (
        (state.phase !== 'held' && state.phase !== 'watching') ||
        event.key !== state.key
      ) {
        return { state, effects: [] };
      }
      // `watching` is already unguarded; its timer only re-clears the guard.
      return {
        state:
          state.phase === 'held'
            ? { phase: 'releasing' }
            : ACTIVATION_GUARD_IDLE,
        effects: ['unwatch-key', 'start-release-timer'],
      };
    case 'release-timer':
      switch (state.phase) {
        case 'releasing':
          return { state: ACTIVATION_GUARD_IDLE, effects: [] };
        case 'held':
          // A timer from an earlier press: it clears the guard, and the new
          // press's key stays watched.
          return { state: { phase: 'watching', key: state.key }, effects: [] };
        case 'idle':
        case 'watching':
          return { state, effects: [] };
        default:
          return assertNever(state);
      }
    case 'release-now':
      return {
        state: ACTIVATION_GUARD_IDLE,
        effects: ['unwatch-key', 'cancel-release-timer'],
      };
    default:
      return assertNever(event);
  }
}

// ─────────────────────────────────────────────
//     TYPEAHEAD BUFFER
// ─────────────────────────────────────────────

/** The typeahead search prefix; empty when no search is in progress. */
export interface TypeaheadState {
  readonly prefix: string;
}

export type TypeaheadEvent =
  /** A printable character was typed. */
  | { readonly type: 'character'; readonly character: string }
  /** The buffer timeout fired. */
  | { readonly type: 'timeout' }
  /** The menu closed or disconnected. */
  | { readonly type: 'clear' };

export interface TypeaheadTransition {
  readonly state: TypeaheadState;
  /** Whether the host restarts the buffer timeout. */
  readonly restartTimer: boolean;
  /** Whether the host cancels the buffer timeout. */
  readonly cancelTimer: boolean;
  /** The prefix to search for, if this event starts a search. */
  readonly search: string | null;
}

export const TYPEAHEAD_EMPTY: TypeaheadState = { prefix: '' };

/** The pure transition function of the menu's typeahead buffer. */
export function reduceTypeahead(
  state: TypeaheadState,
  event: TypeaheadEvent
): TypeaheadTransition {
  switch (event.type) {
    case 'character': {
      const prefix = state.prefix + event.character;
      return {
        state: { prefix },
        restartTimer: true,
        cancelTimer: false,
        search: prefix,
      };
    }
    case 'timeout':
      return {
        state: TYPEAHEAD_EMPTY,
        restartTimer: false,
        cancelTimer: false,
        search: null,
      };
    case 'clear':
      return {
        state: TYPEAHEAD_EMPTY,
        restartTimer: false,
        cancelTimer: true,
        search: null,
      };
    default:
      return assertNever(event);
  }
}
