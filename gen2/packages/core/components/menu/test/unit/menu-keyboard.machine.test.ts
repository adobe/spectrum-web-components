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

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  ACTIVATION_GUARD_IDLE,
  type ActivationGuardEvent,
  type ActivationGuardState,
  isActivationGuarded,
  reduceActivationGuard,
  reduceTypeahead,
  TYPEAHEAD_EMPTY,
  type TypeaheadEvent,
} from '../../menu-keyboard.machine.js';

const guardAfter = (...events: ActivationGuardEvent[]): ActivationGuardState =>
  events.reduce(
    (state, event) => reduceActivationGuard(state, event).state,
    ACTIVATION_GUARD_IDLE
  );

const press = (key: string): ActivationGuardEvent => ({
  type: 'activation-keydown',
  key,
});
const release = (key: string): ActivationGuardEvent => ({ type: 'keyup', key });

describe('reduceActivationGuard', () => {
  it('guards the trigger until the timer after the matching keyup', () => {
    expect(isActivationGuarded(guardAfter(press(' ')))).toBe(true);
    expect(isActivationGuarded(guardAfter(press(' '), release(' ')))).toBe(
      true
    );
    expect(
      isActivationGuarded(
        guardAfter(press(' '), release(' '), { type: 'release-timer' })
      )
    ).toBe(false);
  });

  it('watches the key from its press', () => {
    expect(
      reduceActivationGuard(ACTIVATION_GUARD_IDLE, press('Enter')).effects
    ).toEqual(['watch-key']);
  });

  it('ignores a keyup and a timer when no press is held', () => {
    for (const event of [
      release('Enter'),
      { type: 'release-timer' } as const,
    ]) {
      expect(reduceActivationGuard(ACTIVATION_GUARD_IDLE, event)).toEqual({
        state: ACTIVATION_GUARD_IDLE,
        effects: [],
      });
    }
  });

  it('ignores the keyup of another key', () => {
    const held = guardAfter(press('Enter'));
    expect(reduceActivationGuard(held, release('a'))).toEqual({
      state: held,
      effects: [],
    });
  });

  it('keeps watching a new press when the timer of an earlier press fires', () => {
    const watching = guardAfter(press('Enter'), release('Enter'), press(' '), {
      type: 'release-timer',
    });
    expect(isActivationGuarded(watching)).toBe(false);
    expect(reduceActivationGuard(watching, release(' ')).effects).toEqual([
      'unwatch-key',
      'start-release-timer',
    ]);
  });

  it('always releases when no keyup is coming, whatever happened before', () => {
    const event = fc.oneof(
      fc.constantFrom('Enter', ' ').map(press),
      fc.constantFrom('Enter', ' ', 'a').map(release),
      fc.constant<ActivationGuardEvent>({ type: 'release-timer' })
    );
    fc.assert(
      fc.property(fc.array(event), (events) => {
        const { state, effects } = reduceActivationGuard(
          guardAfter(...events),
          { type: 'release-now' }
        );
        expect(isActivationGuarded(state)).toBe(false);
        expect(effects).toEqual(['unwatch-key', 'cancel-release-timer']);
      })
    );
  });
});

describe('reduceTypeahead', () => {
  it('searches for the characters typed since the last timeout or clear', () => {
    const event: fc.Arbitrary<TypeaheadEvent> = fc.oneof(
      fc
        .string({ minLength: 1, maxLength: 1 })
        .map((character) => ({ type: 'character', character }) as const),
      fc.constant({ type: 'timeout' } as const),
      fc.constant({ type: 'clear' } as const)
    );
    fc.assert(
      fc.property(fc.array(event), (events) => {
        let state = TYPEAHEAD_EMPTY;
        let typed = '';
        for (const next of events) {
          typed = next.type === 'character' ? typed + next.character : '';
          const transition = reduceTypeahead(state, next);
          state = transition.state;
          expect(state.prefix).toBe(typed);
          expect(transition.search).toBe(
            next.type === 'character' ? typed : null
          );
          expect(transition.restartTimer).toBe(next.type === 'character');
          expect(transition.cancelTimer).toBe(next.type === 'clear');
        }
      })
    );
  });
});
