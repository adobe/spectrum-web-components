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
import { ManualClock } from '@swc-test-helpers/dom';
import { createHost, FakeReactiveHost } from '@swc-test-helpers/unit';
import fc from 'fast-check';
import { afterEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_CLOSE_DELAY,
  HoverController,
  type HoverControllerHost,
} from '../../index.js';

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
  public closeDelay = DEFAULT_CLOSE_DELAY;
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

function setup(delays: number[], clock: ManualClock, key: string): Tip[] {
  const hosts = delays.map(() => createHost(TooltipLikeHost));
  const tips = hosts.map((host, index) => {
    host.delay = delays[index];
    host.group = hosts;
    const trigger = document.createElement('button');
    document.body.append(trigger, host);
    const controller = new HoverController(host, {
      warmStateKey: key,
      clock,
    });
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

afterEach(() => {
  document.body.replaceChildren();
});

// ─────────────────────────
//     EXAMPLES
// ─────────────────────────

describe('HoverController timing', () => {
  it('opens exactly when the delay elapses and closes after the close delay', () => {
    const clock = new ManualClock();
    const [tip] = setup([250], clock, freshKey());
    fire(tip.trigger, 'pointerenter');
    clock.advance(249);
    expect(tip.host.open).toBe(false);
    clock.advance(1);
    expect(tip.host.open).toBe(true);

    fire(tip.trigger, 'pointerleave');
    clock.advance(DEFAULT_CLOSE_DELAY - 1);
    expect(tip.host.open).toBe(true);
    clock.advance(1);
    expect(tip.host.open).toBe(false);
    expect(clock.pendingCount).toBe(0);
  });

  it('keeps warm state per document', () => {
    const clock = new ManualClock();
    const key = freshKey();
    const [inMain] = setup([250], clock, key);

    const other = document.implementation.createHTMLDocument('other');
    const host = other.adoptNode(createHost(TooltipLikeHost));
    host.group = [host];
    const trigger = other.createElement('button');
    other.body.append(trigger, host);
    const controller = new HoverController(host, { warmStateKey: key, clock });
    host.connect();
    controller.setTarget(trigger);

    // Warm the main document.
    fire(inMain.trigger, 'pointerenter');
    clock.advance(250);
    expect(inMain.host.open).toBe(true);

    // The other document is still cold: its tooltip waits for the delay.
    fire(trigger, 'pointerenter');
    expect(host.open).toBe(false);
    clock.advance(250);
    expect(host.open).toBe(true);
  });

  it('cancels its timers when the host disconnects', () => {
    const clock = new ManualClock();
    const [tip] = setup([250], clock, freshKey());
    fire(tip.trigger, 'pointerenter');
    tip.host.disconnect();
    clock.runAll();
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
  /** Reads which tooltips are open, for command preconditions. */
  isOpen: (index: number) => boolean;
}

interface Real {
  tips: Tip[];
  clock: ManualClock;
}

const quiescent = (model: Model, real: Real): boolean =>
  model.pointer.kind === 'none' &&
  model.focused === null &&
  real.clock.pendingCount === 0;

/** Invariants checked after every command. */
function checkInvariants(model: Model, real: Real): void {
  const open = real.tips.filter(({ host }) => host.open);
  expect(open.length, 'at most one tooltip is open').toBeLessThanOrEqual(1);
  for (const { host } of real.tips) {
    if (host.disabled) {
      expect(host.open, 'a disabled tooltip is closed').toBe(false);
    }
  }
  if (quiescent(model, real)) {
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
    real.clock.advance(this.ms);
    checkInvariants(model, real);
  }
  toString = (): string => `Advance(${this.ms})`;
}

class SetDisabled implements fc.Command<Model, Real> {
  constructor(
    private readonly index: number,
    private readonly disabled: boolean
  ) {}
  // Precondition for known bug F2: disabling one tooltip clears the shared
  // cooldown slot, which can hold another open tooltip's pending close.
  check = (model: Model): boolean =>
    Array.from({ length: TIP_COUNT }).every(
      (_, other) => other === this.index || !model.isOpen(other)
    );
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
  const clock = new ManualClock();
  const real: Real = { tips: setup(delays, clock, freshKey()), clock };
  const model: Model = {
    pointer: { kind: 'none' },
    focused: null,
    isOpen: (index) => real.tips[index].host.open,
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
  clock.runAll();
  checkInvariants(model, real);
}

describe('HoverController model', () => {
  it('settles closed when every tooltip has a hover delay', () => {
    // Preconditions for known bug F2 (one shared cooldown slot per
    // document): no tooltip with `delay = 0`, and no disabling one tooltip
    // while another is open. The failing tests below cover both traces.
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom(100, 250), {
          minLength: TIP_COUNT,
          maxLength: TIP_COUNT,
        }),
        commands,
        (delays, cmds) => runModel(delays, cmds)
      )
    );
  });

  // Known bug F2, see the agent-reliability audit: entering tooltip B's
  // trigger clears the per-document cooldown slot that holds tooltip A's
  // pending close, so a `delay = 0` tooltip can stay open after the pointer
  // leaves. The model above excludes `delay = 0`; this is the shrunk trace.
  // Remove `.fails` (and the precondition above) once F2 is fixed.
  it.fails('F2: disabling one tooltip cancels another one’s close', () => {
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

  it.fails('reproduces the F2 trace deterministically', () => {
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
