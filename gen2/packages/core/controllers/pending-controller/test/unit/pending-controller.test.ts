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
  PendingController,
  type PendingControllerHost,
} from '../../../pending-controller.js';

// The controller's delay when no `delay` option is given.
const DEFAULT_PENDING_DELAY = 1000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

class PendingHost
  extends FakeReactiveHost
  implements Omit<PendingControllerHost, keyof ReactiveElement>
{
  public pending = false;
  public pendingLabel?: string;
}

interface Model {
  connected: boolean;
  pending: boolean;
  /** Time `pending` has been continuously true while connected, or null. */
  pendingFor: number | null;

  /**
   * Whether the inline size is frozen. Set when the visual activates;
   * released when pending clears while connected. Disconnecting keeps it, as
   * the element keeps its last rendered state.
   */
  frozen: boolean;
}

interface Real {
  host: PendingHost;
  button: HTMLButtonElement;
  controller: PendingController;
}

const DELAY = 200;

const isActive = (model: Model): boolean =>
  model.pendingFor !== null && model.pendingFor >= DELAY;

function check(model: Model, real: Real): void {
  if (isActive(model)) {
    model.frozen = true;
  }
  expect(real.controller.pendingActive, 'pendingActive').toBe(isActive(model));
  expect(
    real.button.style.getPropertyValue('--swc-pending-inline-size') !== '',
    'inline size frozen'
  ).toBe(model.frozen);
}

class SetPending implements fc.Command<Model, Real> {
  constructor(private readonly value: boolean) {}
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    if (model.connected && this.value !== model.pending) {
      model.pendingFor = this.value ? 0 : null;
      model.frozen &&= this.value;
    }
    model.pending = this.value;
    real.host.pending = this.value;
    if (model.connected) {
      real.host.update();
    }
    check(model, real);
  }
  toString = (): string => `SetPending(${this.value})`;
}

class Advance implements fc.Command<Model, Real> {
  constructor(private readonly ms: number) {}
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    if (model.pendingFor !== null) {
      model.pendingFor += this.ms;
    }
    vi.advanceTimersByTime(this.ms);
    check(model, real);
  }
  toString = (): string => `Advance(${this.ms})`;
}

class Disconnect implements fc.Command<Model, Real> {
  check = (model: Model): boolean => model.connected;
  run(model: Model, real: Real): void {
    model.connected = false;
    model.pendingFor = null;
    real.host.disconnect();
    check(model, real);
  }
  toString = (): string => 'Disconnect';
}

class Reconnect implements fc.Command<Model, Real> {
  check = (model: Model): boolean => !model.connected;
  run(model: Model, real: Real): void {
    model.connected = true;
    // Lit doesn't update on reconnect, so the controller re-arms itself.
    model.pendingFor = model.pending ? 0 : null;
    real.host.connect();
    check(model, real);
  }
  toString = (): string => 'Reconnect';
}

/**
 * `pending` clears and the delay timer comes due before the host's next
 * update runs, so the timer callback sees `pending` already false.
 */
class ClearBeforeUpdate implements fc.Command<Model, Real> {
  constructor(private readonly ms: number) {}
  check = (model: Model): boolean => model.connected && model.pending;
  run(model: Model, real: Real): void {
    real.host.pending = false;
    vi.advanceTimersByTime(this.ms);
    expect(
      real.controller.pendingActive,
      'never activates for a cleared pending'
    ).toBe(isActive(model));
    real.host.update();
    model.pending = false;
    model.pendingFor = null;
    model.frozen = false;
    check(model, real);
  }
  toString = (): string => `ClearBeforeUpdate(${this.ms})`;
}

const commands = fc.commands(
  [
    fc.boolean().map((value) => new SetPending(value)),
    fc.constantFrom(0, DELAY).map((ms) => new ClearBeforeUpdate(ms)),
    fc
      .constantFrom(0, 1, DELAY - 1, DELAY, DELAY + 1, 1000)
      .map((ms) => new Advance(ms)),
    fc.constant(new Disconnect()),
    fc.constant(new Reconnect()),
  ],
  { maxCommands: 40, size: 'medium' }
);

function setup(): Real {
  const host = createHost(PendingHost);
  const button = document.createElement('button');
  host.append(button);
  const controller = new PendingController(host, {
    delay: DELAY,
    resolveAccessibleName: () => 'Save',
  });
  host.connect();
  return { host, button, controller };
}

describe('PendingController model', () => {
  it('activates only after pending stays true for the whole delay', () => {
    fc.assert(
      fc.property(commands, (cmds) =>
        fc.modelRun(
          () => ({
            model: {
              connected: true,
              pending: false,
              pendingFor: null,
              frozen: false,
            },
            real: setup(),
          }),
          cmds
        )
      )
    );
  });

  it('defaults to a one-second delay', () => {
    const host = createHost(PendingHost);
    const controller = new PendingController(host);
    host.connect();
    host.pending = true;
    host.update();
    vi.advanceTimersByTime(DEFAULT_PENDING_DELAY - 1);
    expect(controller.pendingActive).toBe(false);
    vi.advanceTimersByTime(1);
    expect(controller.pendingActive).toBe(true);
    expect(host.updateRequests).toBe(1);
  });

  it('derives the busy name from pendingLabel, then the host name', () => {
    fc.assert(
      fc.property(
        fc.option(fc.string({ minLength: 1 }), { nil: undefined }),
        fc.option(fc.string({ minLength: 1 }), { nil: null }),
        (pendingLabel, name) => {
          const host = createHost(PendingHost);
          host.pendingLabel = pendingLabel;
          const controller = new PendingController(host, {
            resolveAccessibleName: () => name,
          });
          expect(controller.getPendingAccessibleName()).toBe(
            pendingLabel ?? (name ? `${name}, busy` : 'Busy')
          );
        }
      )
    );
  });

  it('skips the size freeze when targetSelector is null', () => {
    const host = createHost(PendingHost);
    const button = document.createElement('button');
    host.append(button);
    const controller = new PendingController(host, {
      delay: 0,
      targetSelector: null,
    });
    host.connect();
    host.pending = true;
    host.update();
    vi.advanceTimersByTime(0);
    expect(controller.pendingActive).toBe(true);
    expect(button.style.getPropertyValue('--swc-pending-inline-size')).toBe('');
  });
});
