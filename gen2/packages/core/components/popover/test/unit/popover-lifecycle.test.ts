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

import { describe, expect, it } from 'vitest';

import {
  planPopoverShow,
  type PopoverShowInput,
  resolveCloseSource,
} from '../../popover-lifecycle.js';

const plan = (input: Partial<PopoverShowInput>) =>
  planPopoverShow({
    mode: 'default',
    result: 'shown',
    reShow: false,
    hasCompletedFirstUpdate: true,
    ...input,
  });

describe('planPopoverShow', () => {
  it.each(['modal', 'default'] as const)(
    'runs no effects when the native %s show failed',
    (mode) => {
      expect(plan({ mode, result: 'failed' })).toEqual({ kind: 'failed' });
    }
  );

  // The order matters: an `swc-open` listener can open another overlay, which
  // must register above this one.
  it('dispatches the open event of a modal after it locks scroll and registers', () => {
    expect(plan({ mode: 'modal' })).toEqual({
      kind: 'shown',
      effects: [
        'remove-escape-listener',
        'lock-scroll',
        'register-dismissible',
        'dispatch-open',
        'start-positioning',
      ],
    });
  });

  it('dispatches no second open event when a modal is shown again', () => {
    expect(plan({ mode: 'modal', reShow: true })).toEqual({
      kind: 'shown',
      effects: [
        'remove-escape-listener',
        'lock-scroll',
        'register-dismissible',
        'start-positioning',
      ],
    });
  });

  it('releases a leftover scroll lock and takes focus in default mode', () => {
    expect(plan({})).toEqual({
      kind: 'shown',
      effects: [
        'unlock-scroll',
        'register-dismissible',
        'add-escape-listener',
        'focus-after-placement',
        'start-positioning',
      ],
    });
  });

  it('does not take focus on the first render', () => {
    expect(plan({ hasCompletedFirstUpdate: false })).toEqual({
      kind: 'shown',
      effects: [
        'unlock-scroll',
        'register-dismissible',
        'add-escape-listener',
        'start-positioning',
      ],
    });
  });
});

describe('resolveCloseSource', () => {
  it('keeps a recorded source, and defaults by mode', () => {
    expect(resolveCloseSource('escape', 'default')).toBe('escape');
    expect(resolveCloseSource('escape', 'modal')).toBe('escape');
    expect(resolveCloseSource(null, 'default')).toBe('outside');
    expect(resolveCloseSource(null, 'modal')).toBe('programmatic');
  });
});
