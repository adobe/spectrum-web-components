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

import { assertNever } from '@adobe/spectrum-wc-core/utils/index.js';

import type { PopoverCloseSource } from './Popover.types.js';

/**
 * Pure decisions of the Popover open/close lifecycle. `PopoverBase` calls the
 * native show and hide APIs and runs the effects; these functions decide
 * which effects run, so the top-layer contract in
 * `gen2/formal/specs/top-layer.qnt` maps to one place in code.
 */

/** Which native surface the popover renders. */
export type PopoverMode = 'modal' | 'default';

/** Result of entering the top layer with `showModal()` or `showPopover()`. */
export type NativeShowResult =
  /** The surface was already open, or the show call succeeded. */
  | 'shown'
  /** The show call threw (the element is disconnected, or open in the other mode). */
  | 'failed';

/** A side effect of a successful show, run in order by `PopoverBase`. */
export type PopoverShowEffect =
  | 'remove-escape-listener'
  | 'add-escape-listener'
  | 'lock-scroll'
  | 'unlock-scroll'
  | 'register-dismissible'
  | 'dispatch-open'
  | 'focus-after-placement'
  | 'start-positioning';

export interface PopoverShowInput {
  readonly mode: PopoverMode;
  readonly result: NativeShowResult;
  /** Re-showing an already-open popover after a `modal` toggle. */
  readonly reShow: boolean;
  /** The first render is done, so an open may move focus. */
  readonly hasCompletedFirstUpdate: boolean;
}

/**
 * The plan for a show. `failed` runs no effects and leaves `open` true: known
 * bug F6, see the agent-reliability audit. The Quint model records it as a
 * known violation of `OpenMatchesNative`; fixing F6 changes this branch.
 */
export type PopoverShowPlan =
  | { readonly kind: 'failed' }
  | { readonly kind: 'shown'; readonly effects: readonly PopoverShowEffect[] };

/** Decides the effects of a show from the native result. */
export function planPopoverShow(input: PopoverShowInput): PopoverShowPlan {
  if (input.result === 'failed') {
    return { kind: 'failed' };
  }
  switch (input.mode) {
    case 'modal':
      return {
        kind: 'shown',
        effects: [
          // Modal mode uses the native `<dialog>` Escape (`cancel`).
          'remove-escape-listener',
          'lock-scroll',
          'register-dismissible',
          // `<dialog>` has no native open event, so dispatch here, unless this
          // re-shows a popover that never closed.
          ...(input.reShow ? [] : (['dispatch-open'] as const)),
          'start-positioning',
        ],
      };
    case 'default':
      return {
        kind: 'shown',
        effects: [
          // Default mode never locks scroll; release a lock left from modal.
          'unlock-scroll',
          'register-dismissible',
          'add-escape-listener',
          // `swc-open` comes from `beforetoggle`. Focus moves in once the
          // surface is anchored, never on the initial render.
          ...(input.hasCompletedFirstUpdate
            ? (['focus-after-placement'] as const)
            : []),
          'start-positioning',
        ],
      };
    default:
      return assertNever(input.mode);
  }
}

/**
 * The close source reported in `swc-close` when no handler recorded one:
 * a default-mode `beforetoggle` close with no recorded source is a native
 * light-dismiss (`outside`), and a modal `close` with none is `programmatic`.
 */
export function resolveCloseSource(
  recorded: PopoverCloseSource | null,
  mode: PopoverMode
): PopoverCloseSource {
  if (recorded !== null) {
    return recorded;
  }
  switch (mode) {
    case 'default':
      return 'outside';
    case 'modal':
      return 'programmatic';
    default:
      return assertNever(mode);
  }
}
