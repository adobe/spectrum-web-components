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

/**
 * Tests for the pure state machines behind TriggerPressController, the menu
 * keyboard guards, and the Popover show plan. Each machine replaced hand-kept
 * booleans; the oracles below are copies of the boolean code it replaced, and
 * fast-check checks that the reducer behaves the same on every generated
 * event sequence. The `@ts-expect-error` lines prove that the types reject
 * the illegal states the booleans allowed.
 */

import fc from 'fast-check';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  ACTIVATION_GUARD_IDLE,
  type ActivationGuardEvent,
  type ActivationGuardState,
  isActivationGuarded,
  reduceActivationGuard,
  reduceTypeahead,
  TYPEAHEAD_EMPTY,
  type TypeaheadEvent,
} from '../../packages/core/components/menu/menu-keyboard.machine.js';
import {
  planPopoverShow,
  type PopoverShowInput,
  resolveCloseSource,
} from '../../packages/core/components/popover/popover-lifecycle.js';
import {
  reduceTriggerPress,
  TRIGGER_PRESS_IDLE,
  type TriggerPressEvent,
  type TriggerPressState,
} from '../../packages/core/controllers/trigger-press-controller/src/trigger-press.machine.js';
import { FC_PARAMS } from './helpers.js';

// @ts-expect-error: a dismissal noted outside a press is not a state.
const dismissedWithoutPress: TriggerPressState = { phase: 'dismissed' };
// @ts-expect-error: a held guard always names its key.
const heldWithoutKey: ActivationGuardState = { phase: 'held' };
void dismissedWithoutPress;
void heldWithoutKey;

describe('reduceTriggerPress', () => {
  /** The two booleans TriggerPressController kept before the reducer. */
  class BooleanOracle {
    pointerActive = false;
    dismissedByPress = false;
    apply(event: TriggerPressEvent): boolean {
      switch (event.type) {
        case 'press-start':
          this.pointerActive = true;
          return false;
        case 'native-dismiss':
          if (this.pointerActive) {
            this.dismissedByPress = true;
          }
          return false;
        case 'press-end':
          if (!event.onTrigger) {
            this.pointerActive = false;
            this.dismissedByPress = false;
          }
          return false;
        case 'click': {
          const dismissed = this.dismissedByPress;
          this.pointerActive = false;
          this.dismissedByPress = false;
          return !dismissed;
        }
        case 'detach':
          this.pointerActive = false;
          this.dismissedByPress = false;
          return false;
      }
    }
  }

  const event: fc.Arbitrary<TriggerPressEvent> = fc.oneof(
    fc.constant({ type: 'press-start' } as const),
    fc.constant({ type: 'native-dismiss' } as const),
    fc
      .boolean()
      .map((onTrigger) => ({ type: 'press-end', onTrigger }) as const),
    fc.constant({ type: 'click' } as const),
    fc.constant({ type: 'detach' } as const)
  );

  it('matches the boolean implementation it replaced', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 30 }), (events) => {
        const oracle = new BooleanOracle();
        let state = TRIGGER_PRESS_IDLE;
        for (const e of events) {
          const expected = oracle.apply(e);
          const next = reduceTriggerPress(state, e);
          state = next.state;
          assert.equal(next.toggle, expected);
          assert.equal(state.phase !== 'idle', oracle.pointerActive);
          assert.equal(
            state.phase === 'pressing-dismissed',
            oracle.dismissedByPress
          );
        }
      }),
      FC_PARAMS
    );
  });

  it('consumes a click only after a native dismiss during the same press', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 30 }), (events) => {
        let state = TRIGGER_PRESS_IDLE;
        let dismissedThisPress = false;
        for (const e of events) {
          if (e.type === 'press-start' && state.phase === 'idle') {
            dismissedThisPress = false;
          }
          if (e.type === 'native-dismiss' && state.phase !== 'idle') {
            dismissedThisPress = true;
          }
          const next = reduceTriggerPress(state, e);
          if (e.type === 'click') {
            assert.equal(next.toggle, !dismissedThisPress);
          } else {
            assert.equal(next.toggle, false);
          }
          if (next.state.phase === 'idle') {
            dismissedThisPress = false;
          }
          state = next.state;
        }
      }),
      FC_PARAMS
    );
  });
});

describe('reduceActivationGuard', () => {
  /**
   * The fields and timers Menu kept before the reducer. Timers are a list,
   * because a new press can arm a second release timer before the first one
   * fires; `fire` runs the oldest, as the event loop would.
   */
  class BooleanOracle {
    held = false;
    key: string | null = null;
    timers: number[] = [];
    nextTimer = 1;
    latestTimer: number | null = null;
    apply(event: ActivationGuardEvent): void {
      switch (event.type) {
        case 'activation-keydown':
          this.held = true;
          this.key = event.key;
          return;
        case 'keyup':
          if (event.key !== this.key) {
            return;
          }
          this.key = null;
          this.latestTimer = this.nextTimer++;
          this.timers.push(this.latestTimer);
          return;
        case 'release-timer':
          this.timers.shift();
          this.held = false;
          return;
        case 'release-now':
          this.key = null;
          this.timers = this.timers.filter((t) => t !== this.latestTimer);
          this.held = false;
          return;
      }
    }
  }

  const event: fc.Arbitrary<ActivationGuardEvent | 'fire'> = fc.oneof(
    fc
      .constantFrom('Enter', ' ')
      .map((key) => ({ type: 'activation-keydown', key }) as const),
    fc
      .constantFrom('Enter', ' ', 'a')
      .map((key) => ({ type: 'keyup', key }) as const),
    fc.constant('fire' as const),
    fc.constant({ type: 'release-now' } as const)
  );

  it('matches the boolean implementation it replaced', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 30 }), (events) => {
        const oracle = new BooleanOracle();
        let state = ACTIVATION_GUARD_IDLE;
        for (const generated of events) {
          // A release timer can only fire while one is pending.
          if (generated === 'fire' && oracle.timers.length === 0) {
            continue;
          }
          const e: ActivationGuardEvent =
            generated === 'fire' ? { type: 'release-timer' } : generated;
          oracle.apply(e);
          state = reduceActivationGuard(state, e).state;
          assert.equal(isActivationGuarded(state), oracle.held);
          assert.equal(
            state.phase === 'held' || state.phase === 'watching'
              ? state.key
              : null,
            oracle.key
          );
        }
      }),
      FC_PARAMS
    );
  });

  it('releases on blur from every state', () => {
    for (const state of [
      ACTIVATION_GUARD_IDLE,
      { phase: 'held', key: 'Enter' },
      { phase: 'releasing' },
      { phase: 'watching', key: ' ' },
    ] as const) {
      const next = reduceActivationGuard(state, { type: 'release-now' });
      assert.deepEqual(next.state, ACTIVATION_GUARD_IDLE);
      assert.deepEqual(next.effects, ['unwatch-key', 'cancel-release-timer']);
    }
  });
});

describe('reduceTypeahead', () => {
  const event: fc.Arbitrary<TypeaheadEvent> = fc.oneof(
    fc
      .string({ minLength: 1, maxLength: 1 })
      .map((character) => ({ type: 'character', character }) as const),
    fc.constant({ type: 'timeout' } as const),
    fc.constant({ type: 'clear' } as const)
  );

  it('accumulates characters until a timeout or clear', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 30 }), (events) => {
        let state = TYPEAHEAD_EMPTY;
        let expected = '';
        for (const e of events) {
          expected = e.type === 'character' ? expected + e.character : '';
          const next = reduceTypeahead(state, e);
          state = next.state;
          assert.equal(state.prefix, expected);
          assert.equal(next.search, e.type === 'character' ? expected : null);
          assert.equal(next.restartTimer, e.type === 'character');
        }
      }),
      FC_PARAMS
    );
  });
});

describe('planPopoverShow', () => {
  /** The effect order of `PopoverBase._show()` before the plan was extracted. */
  function oracle(input: PopoverShowInput): string[] | 'failed' {
    if (input.result === 'failed') {
      return 'failed';
    }
    const effects: string[] = [];
    if (input.mode === 'modal') {
      effects.push('remove-escape-listener', 'lock-scroll');
      effects.push('register-dismissible');
      if (!input.reShow) {
        effects.push('dispatch-open');
      }
    } else {
      effects.push('unlock-scroll', 'register-dismissible');
      effects.push('add-escape-listener');
      if (input.hasCompletedFirstUpdate) {
        effects.push('focus-after-placement');
      }
    }
    effects.push('start-positioning');
    return effects;
  }

  it('matches the inline show logic for every input', () => {
    for (const mode of ['modal', 'default'] as const) {
      for (const result of ['shown', 'failed'] as const) {
        for (const reShow of [false, true]) {
          for (const hasCompletedFirstUpdate of [false, true]) {
            const input = { mode, result, reShow, hasCompletedFirstUpdate };
            const plan = planPopoverShow(input);
            const expected = oracle(input);
            if (expected === 'failed') {
              // Known bug F6, see the agent-reliability audit: a failed show
              // runs no effects and leaves `open` true.
              assert.deepEqual(plan, { kind: 'failed' });
            } else {
              assert.equal(plan.kind, 'shown');
              assert.deepEqual(plan.kind === 'shown' && plan.effects, expected);
            }
          }
        }
      }
    }
  });

  it('locks scroll exactly for a shown modal', () => {
    for (const mode of ['modal', 'default'] as const) {
      const plan = planPopoverShow({
        mode,
        result: 'shown',
        reShow: false,
        hasCompletedFirstUpdate: true,
      });
      assert.equal(
        plan.kind === 'shown' && plan.effects.includes('lock-scroll'),
        mode === 'modal'
      );
    }
  });

  it('defaults the close source by mode', () => {
    assert.equal(resolveCloseSource(null, 'default'), 'outside');
    assert.equal(resolveCloseSource(null, 'modal'), 'programmatic');
    assert.equal(resolveCloseSource('escape', 'default'), 'escape');
  });
});
