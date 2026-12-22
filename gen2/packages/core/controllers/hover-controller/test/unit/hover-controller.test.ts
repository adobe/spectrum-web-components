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
// @vitest-environment happy-dom

import type { ReactiveElement } from 'lit';
import { createHost, FakeReactiveHost } from '@swc-test-helpers/unit';
import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  HoverController,
  type HoverControllerHost,
} from '../../../hover-controller.js';

// The controller's close delay when the host doesn't set `closeDelay`.
const DEFAULT_CLOSE_DELAY = 300;

// ─────────────────────────
//     HARNESS
// ─────────────────────────

/**
 * A host that behaves like `swc-tooltip`: `requestOpen` closes whichever
 * other tooltip in the document is open (`Tooltip.base.ts`, `openTooltip`),
 * so at most one is open at a time.
 */
class TooltipLikeHost
  extends FakeReactiveHost
  implements Omit<HoverControllerHost, keyof ReactiveElement>
{
  public delay = 250;
  public closeDelay?: number;
  public manual = false;
  public disabled = false;
  public open = false;
  public group!: TooltipLikeHost[];

  public requestOpen(): void {
    for (const other of this.group) {
      if (other !== this) {
        other.open = false;
      }
    }
    this.open = true;
  }

  public requestClose(): void {
    this.open = false;
  }
}

interface Tip {
  host: TooltipLikeHost;
  trigger: HTMLButtonElement;
  controller: HoverController;
}

function setup(delays: number[], key: string): Tip[] {
  const hosts = delays.map(() => createHost(TooltipLikeHost));
  const tips = hosts.map((host, index) => {
    host.delay = delays[index];
    host.group = hosts;
    const trigger = document.createElement('button');
    document.body.append(trigger, host);
    const controller = new HoverController(host, { warmStateKey: key });
    host.connect();
    controller.setTarget(trigger);
    host.update();
    return { host, trigger, controller };
  });
  return tips;
}

const fire = (target: EventTarget, type: string): void => {
  target.dispatchEvent(new Event(type));
};

let keyCount = 0;
const freshKey = (): string => `hover-model-${(keyCount += 1)}`;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

// ─────────────────────────
//     EXAMPLES
// ─────────────────────────

describe('HoverController timing', () => {
  it('opens exactly when the delay elapses and closes after the close delay', () => {
    const [tip] = setup([250], freshKey());
    fire(tip.trigger, 'pointerenter');
    vi.advanceTimersByTime(249);
    expect(tip.host.open).toBe(false);
    vi.advanceTimersByTime(1);
    expect(tip.host.open).toBe(true);

    fire(tip.trigger, 'pointerleave');
    vi.advanceTimersByTime(DEFAULT_CLOSE_DELAY - 1);
    expect(tip.host.open).toBe(true);
    vi.advanceTimersByTime(1);
    expect(tip.host.open).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps the group warm for the close delay after the pointer leaves', () => {
    const [a, b] = setup([250, 250], freshKey());
    fire(a.trigger, 'pointerenter');
    vi.advanceTimersByTime(250);
    fire(a.trigger, 'pointerleave');
    vi.advanceTimersByTime(DEFAULT_CLOSE_DELAY - 1);
    fire(b.trigger, 'pointerenter');
    expect(b.host.open, 'a warm group opens without the delay').toBe(true);
    expect(a.host.open, 'opening B closed A').toBe(false);

    fire(b.trigger, 'pointerleave');
    vi.advanceTimersByTime(DEFAULT_CLOSE_DELAY);
    expect(b.host.open).toBe(false);
    fire(a.trigger, 'pointerenter');
    expect(a.host.open, 'the group cooled after the close delay').toBe(false);
    vi.advanceTimersByTime(250);
    expect(a.host.open).toBe(true);
  });

  it('keeps warm state per document', () => {
    const key = freshKey();
    const [inMain] = setup([250], key);

    const other = document.implementation.createHTMLDocument('other');
    const host = other.adoptNode(createHost(TooltipLikeHost));
    host.group = [host];
    const trigger = other.createElement('button');
    other.body.append(trigger, host);
    const controller = new HoverController(host, { warmStateKey: key });
    host.connect();
    controller.setTarget(trigger);

    // Warm the main document.
    fire(inMain.trigger, 'pointerenter');
    vi.advanceTimersByTime(250);
    expect(inMain.host.open).toBe(true);

    // The other document is still cold: its tooltip waits for the delay.
    fire(trigger, 'pointerenter');
    expect(host.open).toBe(false);
    vi.advanceTimersByTime(250);
    expect(host.open).toBe(true);
  });

  it('cancels the close when the pointer comes back during the close delay', () => {
    const [tip] = setup([250], freshKey());
    fire(tip.trigger, 'pointerenter');
    vi.advanceTimersByTime(250);
    fire(tip.trigger, 'pointerleave');
    fire(tip.trigger, 'pointerenter');
    vi.advanceTimersByTime(DEFAULT_CLOSE_DELAY * 2);
    expect(tip.host.open, 'back on the trigger').toBe(true);

    fire(tip.trigger, 'pointerleave');
    fire(tip.host, 'pointerenter');
    vi.advanceTimersByTime(DEFAULT_CLOSE_DELAY * 2);
    expect(tip.host.open, 'on the bubble (the WCAG bridge)').toBe(true);
  });

  it('closes after a custom close delay', () => {
    const [tip] = setup([100], freshKey());
    tip.host.closeDelay = 100;
    fire(tip.trigger, 'pointerenter');
    vi.advanceTimersByTime(100);
    fire(tip.trigger, 'pointerleave');
    vi.advanceTimersByTime(99);
    expect(tip.host.open).toBe(true);
    vi.advanceTimersByTime(1);
    expect(tip.host.open).toBe(false);
  });

  it('keeps the warm reset when another host disconnects', () => {
    const [a, b] = setup([250, 250], freshKey());
    fire(a.trigger, 'pointerenter');
    vi.advanceTimersByTime(250);
    fire(a.trigger, 'pointerleave');
    b.host.disconnect();
    vi.advanceTimersByTime(DEFAULT_CLOSE_DELAY);
    fire(a.trigger, 'pointerenter');
    expect(a.host.open, 'the group cooled').toBe(false);
  });

  it('cancels the warm-up on keyboard focus, and the warm-up never fires later', () => {
    const [tip] = setup([250], freshKey());
    fire(tip.trigger, 'pointerenter');
    fire(tip.trigger, 'focusin');
    expect(tip.host.open).toBe(true);
    fire(tip.trigger, 'focusout');
    vi.advanceTimersByTime(250);
    expect(tip.host.open).toBe(false);
  });

  it('starts no close on pointer leave while the trigger has keyboard focus', () => {
    const [tip] = setup([250], freshKey());
    fire(tip.trigger, 'focusin');
    fire(tip.trigger, 'pointerleave');
    vi.runAllTimers();
    expect(tip.host.open).toBe(true);
    fire(tip.trigger, 'focusout');
    expect(tip.host.open).toBe(false);
  });

  it('ignores the pointer while disabled or manual, or without a target', () => {
    const [tip] = setup([100], freshKey());
    for (const guard of ['disabled', 'manual'] as const) {
      tip.host[guard] = true;
      tip.host.update();
      fire(tip.trigger, 'pointerenter');
      vi.runAllTimers();
      expect(tip.host.open, guard).toBe(false);
      tip.host[guard] = false;
      tip.host.update();
    }
    tip.controller.setTarget(null);
    fire(tip.trigger, 'pointerenter');
    vi.runAllTimers();
    expect(tip.host.open, 'no target').toBe(false);
  });

  it('cancels its timers when the host disconnects', () => {
    const [tip] = setup([250], freshKey());
    fire(tip.trigger, 'pointerenter');
    tip.host.disconnect();
    vi.runAllTimers();
    expect(tip.host.open).toBe(false);
  });
});

// ─────────────────────────
//     MODEL
// ─────────────────────────

type Zone = { kind: 'none' } | { kind: 'trigger' | 'bubble'; index: number };

interface Model {
  pointer: Zone;
  focused: number | null;
}

interface Real {
  tips: Tip[];
}

const quiescent = (model: Model): boolean =>
  model.pointer.kind === 'none' &&
  model.focused === null &&
  vi.getTimerCount() === 0;

/** Invariants checked after every command. */
function checkInvariants(model: Model, real: Real): void {
  const open = real.tips.filter(({ host }) => host.open);
  expect(open.length, 'at most one tooltip is open').toBeLessThanOrEqual(1);
  for (const { host } of real.tips) {
    if (host.disabled) {
      expect(host.open, 'a disabled tooltip is closed').toBe(false);
    }
  }
  if (quiescent(model)) {
    expect(
      open.length,
      'with no pointer, no focus, and no timers left, every tooltip is closed'
    ).toBe(0);
  }
}

class EnterTrigger implements fc.Command<Model, Real> {
  constructor(private readonly index: number) {}
  check = (model: Model): boolean => model.pointer.kind === 'none';
  run(model: Model, real: Real): void {
    model.pointer = { kind: 'trigger', index: this.index };
    fire(real.tips[this.index].trigger, 'pointerenter');
    checkInvariants(model, real);
  }
  toString = (): string => `EnterTrigger(${this.index})`;
}

class LeaveTrigger implements fc.Command<Model, Real> {
  check = (model: Model): boolean => model.pointer.kind === 'trigger';
  run(model: Model, real: Real): void {
    const { index } = model.pointer as { index: number };
    model.pointer = { kind: 'none' };
    fire(real.tips[index].trigger, 'pointerleave');
    checkInvariants(model, real);
  }
  toString = (): string => 'LeaveTrigger';
}

/** Moves from a trigger straight onto its open bubble (the WCAG bridge). */
class TriggerToBubble implements fc.Command<Model, Real> {
  check = (model: Model): boolean => model.pointer.kind === 'trigger';
  run(model: Model, real: Real): void {
    const { index } = model.pointer as { index: number };
    const tip = real.tips[index];
    fire(tip.trigger, 'pointerleave');
    // The pointer can only reach a bubble that is showing.
    if (tip.host.open) {
      model.pointer = { kind: 'bubble', index };
      fire(tip.host, 'pointerenter');
    } else {
      model.pointer = { kind: 'none' };
    }
    checkInvariants(model, real);
  }
  toString = (): string => 'TriggerToBubble';
}

class LeaveBubble implements fc.Command<Model, Real> {
  check = (model: Model): boolean => model.pointer.kind === 'bubble';
  run(model: Model, real: Real): void {
    const { index } = model.pointer as { index: number };
    model.pointer = { kind: 'none' };
    fire(real.tips[index].host, 'pointerleave');
    checkInvariants(model, real);
  }
  toString = (): string => 'LeaveBubble';
}

class KeyboardFocus implements fc.Command<Model, Real> {
  constructor(private readonly index: number) {}
  check = (model: Model): boolean => model.focused === null;
  run(model: Model, real: Real): void {
    model.focused = this.index;
    fire(real.tips[this.index].trigger, 'focusin');
    checkInvariants(model, real);
  }
  toString = (): string => `KeyboardFocus(${this.index})`;
}

class PointerFocus implements fc.Command<Model, Real> {
  constructor(private readonly index: number) {}
  check = (model: Model): boolean => model.focused === null;
  run(model: Model, real: Real): void {
    model.focused = this.index;
    const { trigger } = real.tips[this.index];
    fire(trigger, 'pointerdown');
    fire(trigger, 'focusin');
    checkInvariants(model, real);
  }
  toString = (): string => `PointerFocus(${this.index})`;
}

class Blur implements fc.Command<Model, Real> {
  check = (model: Model): boolean => model.focused !== null;
  run(model: Model, real: Real): void {
    const index = model.focused!;
    model.focused = null;
    fire(real.tips[index].trigger, 'focusout');
    checkInvariants(model, real);
  }
  toString = (): string => 'Blur';
}

class Advance implements fc.Command<Model, Real> {
  constructor(private readonly ms: number) {}
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    vi.advanceTimersByTime(this.ms);
    checkInvariants(model, real);
  }
  toString = (): string => `Advance(${this.ms})`;
}

class SetDisabled implements fc.Command<Model, Real> {
  constructor(
    private readonly index: number,
    private readonly disabled: boolean
  ) {}
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    const { host } = real.tips[this.index];
    host.disabled = this.disabled;
    host.update();
    checkInvariants(model, real);
  }
  toString = (): string => `SetDisabled(${this.index}, ${this.disabled})`;
}

const TIP_COUNT = 2;
const index = fc.integer({ min: 0, max: TIP_COUNT - 1 });
const commands = fc.commands(
  [
    index.map((i) => new EnterTrigger(i)),
    fc.constant(new LeaveTrigger()),
    fc.constant(new TriggerToBubble()),
    fc.constant(new LeaveBubble()),
    index.map((i) => new KeyboardFocus(i)),
    index.map((i) => new PointerFocus(i)),
    fc.constant(new Blur()),
    fc
      .constantFrom(0, 1, 100, 249, 250, 299, 300, 1000)
      .map((ms) => new Advance(ms)),
    fc.tuple(index, fc.boolean()).map(([i, d]) => new SetDisabled(i, d)),
  ],
  { maxCommands: 40, size: 'medium' }
);

/**
 * Runs the commands, then lets the pointer and focus go and drains timers.
 * `trace: true` runs every command as given, skipping the preconditions, to
 * replay a known counterexample.
 */
function runModel(
  delays: number[],
  cmds: Iterable<fc.Command<Model, Real>>,
  { trace = false } = {}
): void {
  document.body.replaceChildren();
  const real: Real = { tips: setup(delays, freshKey()) };
  const model: Model = {
    pointer: { kind: 'none' },
    focused: null,
  };
  if (trace) {
    for (const command of cmds) {
      command.run(model, real);
    }
  } else {
    fc.modelRun(() => ({ model, real }), cmds);
  }
  // Bring the system to rest and check that it settles closed.
  if (model.pointer.kind === 'trigger') {
    new LeaveTrigger().run(model, real);
  } else if (model.pointer.kind === 'bubble') {
    new LeaveBubble().run(model, real);
  }
  if (model.focused !== null) {
    new Blur().run(model, real);
  }
  vi.runAllTimers();
  checkInvariants(model, real);
}

describe('HoverController model', () => {
  it('settles closed with any hover delays, including 0', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom(0, 100, 250), {
          minLength: TIP_COUNT,
          maxLength: TIP_COUNT,
        }),
        commands,
        (delays, cmds) => runModel(delays, cmds)
      )
    );
  });

  // Each tooltip owns its close timer, so one tooltip can't cancel another
  // one's pending close. These two traces left a tooltip open before that.
  it('closes a tooltip when another one is disabled during its close delay', () => {
    runModel(
      [100, 100],
      [
        new EnterTrigger(0),
        new Advance(100),
        new LeaveTrigger(),
        new SetDisabled(1, true),
      ],
      { trace: true }
    );
  });

  it('closes a delay = 0 tooltip when another trigger is entered during its close delay', () => {
    runModel(
      [0, 250],
      [
        new EnterTrigger(0),
        new LeaveTrigger(),
        new Advance(100),
        new EnterTrigger(1),
        new LeaveTrigger(),
      ],
      { trace: true }
    );
  });
});
