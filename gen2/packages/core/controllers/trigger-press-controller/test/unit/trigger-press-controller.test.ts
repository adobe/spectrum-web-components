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

import { createHost, FakeReactiveHost } from '@swc-test-helpers/unit';
import fc from 'fast-check';
import { afterEach, describe, expect, it } from 'vitest';

import { TriggerPressController } from '../../../trigger-press-controller.js';

// The model states what a press-guarded trigger must do, independently of
// how the controller stores it: a click toggles unless a native dismissal
// was noted during the same press. A press ends with its click, a
// `pointercancel`, or a `pointerup` off the trigger (no click follows); a
// dismissal noted outside a press is ignored. Bug #6506 (a flag left set
// after a drag off the trigger consumed the next, unrelated click) is the
// class this guards against.

/**
 * `down`: a pointer is pressed on the trigger. `up`: it was released on the
 * trigger, so the browser's click comes next. The physical pointer is
 * tracked even while the controller is detached.
 */
type Phase = 'idle' | 'down' | 'up';

interface Model {
  attached: boolean;
  phase: Phase;
  pressing: boolean;
  dismissed: boolean;
  toggles: number;
}

interface Real {
  host: FakeReactiveHost;
  trigger: HTMLButtonElement;
  controller: TriggerPressController;
  toggles: { count: number };
}

const pointer = (type: string): Event =>
  new Event(type, { bubbles: true, composed: true });

function check(model: Model, real: Real): void {
  expect(real.toggles.count, 'onToggle calls').toBe(model.toggles);
}

class PressStart implements fc.Command<Model, Real> {
  constructor(private readonly type: 'pointerdown' | 'touchstart') {}
  // A touch press fires both events, so a second start may follow the first.
  check = (model: Model): boolean => model.phase !== 'up';
  run(model: Model, real: Real): void {
    model.phase = 'down';
    if (model.attached) {
      model.pressing = true;
    }
    real.trigger.dispatchEvent(pointer(this.type));
    check(model, real);
  }
  toString = (): string => `PressStart(${this.type})`;
}

class PointerUpOnTrigger implements fc.Command<Model, Real> {
  check = (model: Model): boolean => model.phase === 'down';
  run(model: Model, real: Real): void {
    model.phase = 'up';
    // The click that follows is its own command.
    real.trigger.dispatchEvent(pointer('pointerup'));
    check(model, real);
  }
  toString = (): string => 'PointerUpOnTrigger';
}

class PressEndOff implements fc.Command<Model, Real> {
  constructor(private readonly type: 'pointerup' | 'pointercancel') {}
  check = (model: Model): boolean => model.phase === 'down';
  run(model: Model, real: Real): void {
    model.phase = 'idle';
    model.pressing = false;
    model.dismissed = false;
    document.body.dispatchEvent(pointer(this.type));
    check(model, real);
  }
  toString = (): string => `PressEndOff(${this.type})`;
}

/** The browser cancels the press while the pointer is still on the trigger. */
class CancelOnTrigger implements fc.Command<Model, Real> {
  check = (model: Model): boolean => model.phase === 'down';
  run(model: Model, real: Real): void {
    model.phase = 'idle';
    model.pressing = false;
    model.dismissed = false;
    real.trigger.dispatchEvent(pointer('pointercancel'));
    check(model, real);
  }
  toString = (): string => 'CancelOnTrigger';
}

/** A pointer click after a release on the trigger, or a keyboard click. */
class Click implements fc.Command<Model, Real> {
  check = (model: Model): boolean => model.phase !== 'down';
  run(model: Model, real: Real): void {
    model.phase = 'idle';
    if (model.attached && !(model.pressing && model.dismissed)) {
      model.toggles += 1;
    }
    model.pressing = false;
    model.dismissed = false;
    real.trigger.click();
    check(model, real);
  }
  toString = (): string => 'Click';
}

class NativeDismiss implements fc.Command<Model, Real> {
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    if (model.pressing) {
      model.dismissed = true;
    }
    real.controller.noteNativeDismiss();
    check(model, real);
  }
  toString = (): string => 'NativeDismiss';
}

class Detach implements fc.Command<Model, Real> {
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    Object.assign(model, {
      attached: false,
      pressing: false,
      dismissed: false,
    });
    real.controller.detach();
    check(model, real);
  }
  toString = (): string => 'Detach';
}

class Disconnect implements fc.Command<Model, Real> {
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    Object.assign(model, {
      attached: false,
      pressing: false,
      dismissed: false,
    });
    real.host.disconnect();
    check(model, real);
  }
  toString = (): string => 'Disconnect';
}

class Attach implements fc.Command<Model, Real> {
  check = (model: Model): boolean => !model.attached;
  run(model: Model, real: Real): void {
    model.attached = true;
    real.controller.attach(real.trigger, {
      onToggle: () => (real.toggles.count += 1),
    });
    check(model, real);
  }
  toString = (): string => 'Attach';
}

/** Re-attaching the same trigger only swaps the callback. */
class ReattachSame implements fc.Command<Model, Real> {
  check = (model: Model): boolean => model.attached;
  run(model: Model, real: Real): void {
    real.controller.attach(real.trigger, {
      onToggle: () => (real.toggles.count += 1),
    });
    check(model, real);
  }
  toString = (): string => 'ReattachSame';
}

const commands = fc.commands(
  [
    fc
      .constantFrom('pointerdown', 'touchstart')
      .map((type) => new PressStart(type)),
    fc.constant(new PointerUpOnTrigger()),
    fc
      .constantFrom('pointerup', 'pointercancel')
      .map((type) => new PressEndOff(type)),
    fc.constant(new CancelOnTrigger()),
    fc.constant(new Click()),
    fc.constant(new NativeDismiss()),
    fc.constant(new Detach()),
    fc.constant(new Disconnect()),
    fc.constant(new Attach()),
    fc.constant(new ReattachSame()),
  ],
  { maxCommands: 50, size: 'medium' }
);

function setup(): { model: Model; real: Real } {
  const host = createHost(FakeReactiveHost);
  const trigger = document.createElement('button');
  document.body.append(trigger, host);
  const toggles = { count: 0 };
  const controller = new TriggerPressController(host);
  controller.attach(trigger, { onToggle: () => (toggles.count += 1) });
  return {
    model: {
      attached: true,
      phase: 'idle',
      pressing: false,
      dismissed: false,
      toggles: 0,
    },
    real: { host, trigger, controller, toggles },
  };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('TriggerPressController model', () => {
  it('toggles on every click except one closing its own press', () => {
    fc.assert(fc.property(commands, (cmds) => fc.modelRun(setup, cmds)));
  });

  it('consumes the click of a press that dismissed the surface', () => {
    const { real } = setup();
    real.trigger.dispatchEvent(pointer('pointerdown'));
    real.controller.noteNativeDismiss();
    real.trigger.dispatchEvent(pointer('pointerup'));
    real.trigger.click();
    expect(real.toggles.count).toBe(0);
    real.trigger.click();
    expect(real.toggles.count).toBe(1);
  });

  it('keeps a dismissal across the two start events of a touch press', () => {
    const { real } = setup();
    real.trigger.dispatchEvent(pointer('pointerdown'));
    real.controller.noteNativeDismiss();
    real.trigger.dispatchEvent(pointer('touchstart'));
    real.trigger.dispatchEvent(pointer('pointerup'));
    real.trigger.click();
    expect(real.toggles.count).toBe(0);
  });

  it('keeps the press when the same trigger is attached again', () => {
    const { real } = setup();
    real.trigger.dispatchEvent(pointer('pointerdown'));
    real.controller.noteNativeDismiss();
    real.controller.attach(real.trigger, {
      onToggle: () => (real.toggles.count += 10),
    });
    real.trigger.dispatchEvent(pointer('pointerup'));
    real.trigger.click();
    expect(real.toggles.count, 'the press still consumes its click').toBe(0);
    real.trigger.click();
    expect(real.toggles.count, 'the new callback is used').toBe(10);
  });

  it('sees presses and releases that other handlers stop', () => {
    const { real } = setup();
    const icon = document.createElement('span');
    real.trigger.append(icon);
    const stop = (event: Event): void => event.stopPropagation();
    icon.addEventListener('pointerdown', stop);
    const elsewhere = document.createElement('div');
    document.body.append(elsewhere);
    elsewhere.addEventListener('pointerup', stop);

    // A press on the icon inside the trigger still starts a gesture.
    icon.dispatchEvent(pointer('pointerdown'));
    real.controller.noteNativeDismiss();
    real.trigger.dispatchEvent(pointer('pointerup'));
    real.trigger.click();
    expect(real.toggles.count, 'press seen in the capture phase').toBe(0);

    // A release elsewhere still ends the gesture.
    real.trigger.dispatchEvent(pointer('pointerdown'));
    real.controller.noteNativeDismiss();
    elsewhere.dispatchEvent(pointer('pointerup'));
    real.trigger.click();
    expect(real.toggles.count, 'release seen in the capture phase').toBe(1);
  });

  it('ends the gesture when the press is cancelled on the trigger', () => {
    const { real } = setup();
    real.trigger.dispatchEvent(pointer('pointerdown'));
    real.controller.noteNativeDismiss();
    real.trigger.dispatchEvent(pointer('pointercancel'));
    real.trigger.click();
    expect(real.toggles.count).toBe(1);
  });

  it('stops listening after detach', () => {
    const { real } = setup();
    real.controller.detach();
    real.trigger.click();
    real.trigger.dispatchEvent(pointer('pointerdown'));
    real.controller.noteNativeDismiss();
    expect(real.toggles.count).toBe(0);
    real.controller.attach(real.trigger, {
      onToggle: () => (real.toggles.count += 1),
    });
    real.trigger.click();
    expect(real.toggles.count, 'no dismissal was recorded while detached').toBe(
      1
    );
  });

  it('forgets a dismissal when the press is dragged off the trigger (#6506)', () => {
    const { real } = setup();
    real.trigger.dispatchEvent(pointer('pointerdown'));
    real.controller.noteNativeDismiss();
    document.body.dispatchEvent(pointer('pointerup'));
    real.trigger.click();
    expect(real.toggles.count).toBe(1);
  });
});
