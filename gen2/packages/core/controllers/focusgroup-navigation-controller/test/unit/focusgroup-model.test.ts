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
import { describe, expect, it } from 'vitest';

import {
  type FocusgroupDirection,
  FocusgroupNavigationController,
} from '../../../focusgroup-navigation-controller.js';

// A focus group with items that become disabled, aria-disabled, hidden, or
// inert, and items added or removed. Components call refresh() after such
// changes, so every mutation here is followed by refresh(). After every
// step: exactly one item is the tab stop when any item is navigable, the
// tab stop is navigable, and a key press moves focus only to a navigable
// item. Grid mode needs layout, so the browser tests cover it.

type ItemState = 'enabled' | 'disabled' | 'aria-disabled' | 'hidden' | 'inert';

interface Model {
  items: { id: number; state: ItemState }[];
  nextId: number;
  skipDisabled: boolean;
  /** An item changed without refresh(), so tab stops may be out of date. */
  stale: boolean;
}

interface Real {
  host: FakeReactiveHost;
  controller: FocusgroupNavigationController;
  byId: Map<number, HTMLButtonElement>;
  focusBeforeKey?: Element | null;
}

const navigable = (state: ItemState, skipDisabled: boolean): boolean =>
  state === 'enabled' ||
  (!skipDisabled && (state === 'disabled' || state === 'aria-disabled'));

function apply(button: HTMLButtonElement, state: ItemState): void {
  button.disabled = state === 'disabled';
  button.toggleAttribute('inert', state === 'inert');
  button.style.display = state === 'hidden' ? 'none' : '';
  if (state === 'aria-disabled') {
    button.setAttribute('aria-disabled', 'true');
  } else {
    button.removeAttribute('aria-disabled');
  }
}

function check(model: Model, real: Real): void {
  if (model.stale) {
    return;
  }
  const buttons = model.items.map(({ id }) => real.byId.get(id)!);
  const stops = buttons.filter((button) => button.tabIndex === 0);
  const anyNavigable = model.items.some(({ state }) =>
    navigable(state, model.skipDisabled)
  );
  expect(stops.length, 'tab stops').toBe(anyNavigable ? 1 : 0);
  if (stops.length) {
    const stop = model.items[buttons.indexOf(stops[0])];
    expect(
      navigable(stop.state, model.skipDisabled),
      `the tab stop (${stop.state}) is navigable`
    ).toBe(true);
  }
}

/** After a key press, keyboard focus is on a navigable item. */
function checkKeyboardFocus(model: Model, real: Real): void {
  const buttons = model.items.map(({ id }) => real.byId.get(id)!);
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
  // A change of state doesn't move focus (happy-dom doesn't blur a hidden
  // element), so only a move that the key made is checked.
  if (index !== -1 && document.activeElement !== real.focusBeforeKey) {
    expect(
      navigable(model.items[index].state, model.skipDisabled),
      `keyboard focus lands on a navigable item (${model.items[index].state})`
    ).toBe(true);
  }
}

const pick = <T>(list: T[], n: number): T => list[n % list.length];

class SetState implements fc.Command<Model, Real> {
  constructor(
    private readonly n: number,
    private readonly state: ItemState
  ) {}
  check = (model: Model): boolean => model.items.length > 0;
  run(model: Model, real: Real): void {
    const item = pick(model.items, this.n);
    item.state = this.state;
    apply(real.byId.get(item.id)!, this.state);
    real.controller.refresh();
    model.stale = false;
    check(model, real);
  }
  toString = (): string => `SetState(${this.n}, ${this.state})`;
}

/**
 * An item changes without a refresh(). Tab stops can be out of date until
 * the next refresh, but a key press must still read the current state.
 */
class SetStateWithoutRefresh implements fc.Command<Model, Real> {
  constructor(
    private readonly n: number,
    private readonly state: ItemState
  ) {}
  check = (model: Model): boolean => model.items.length > 0;
  run(model: Model, real: Real): void {
    const item = pick(model.items, this.n);
    item.state = this.state;
    model.stale = true;
    apply(real.byId.get(item.id)!, this.state);
  }
  toString = (): string => `SetStateWithoutRefresh(${this.n}, ${this.state})`;
}

class AddItem implements fc.Command<Model, Real> {
  constructor(private readonly state: ItemState) {}
  check = (model: Model): boolean => model.items.length < 6;
  run(model: Model, real: Real): void {
    const id = model.nextId++;
    model.items.push({ id, state: this.state });
    const button = document.createElement('button');
    button.textContent = `Item ${id}`;
    apply(button, this.state);
    real.byId.set(id, button);
    real.host.append(button);
    real.controller.refresh();
    model.stale = false;
    check(model, real);
  }
  toString = (): string => `AddItem(${this.state})`;
}

class RemoveItem implements fc.Command<Model, Real> {
  constructor(private readonly n: number) {}
  check = (model: Model): boolean => model.items.length > 0;
  run(model: Model, real: Real): void {
    const item = pick(model.items, this.n);
    model.items = model.items.filter((other) => other !== item);
    real.byId.get(item.id)!.remove();
    real.controller.refresh();
    model.stale = false;
    check(model, real);
  }
  toString = (): string => `RemoveItem(${this.n})`;
}

/** Tabs into the group: focus goes to the tab stop. */
class TabIn implements fc.Command<Model, Real> {
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    const stop = model.items
      .map(({ id }) => real.byId.get(id)!)
      .find((button) => button.tabIndex === 0);
    stop?.focus();
    check(model, real);
  }
  toString = (): string => 'TabIn';
}

class Key implements fc.Command<Model, Real> {
  constructor(private readonly key: string) {}
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    real.focusBeforeKey = document.activeElement;
    const target = real.host.contains(document.activeElement)
      ? document.activeElement!
      : real.host;
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: this.key,
        bubbles: true,
        cancelable: true,
        composed: true,
      })
    );
    check(model, real);
    checkKeyboardFocus(model, real);
  }
  toString = (): string => `Key(${this.key})`;
}

const n = fc.nat(5);
const state = fc.constantFrom<ItemState>(
  'enabled',
  'enabled',
  'disabled',
  'aria-disabled',
  'hidden',
  'inert'
);
const commands = fc.commands(
  [
    fc.tuple(n, state).map(([i, s]) => new SetState(i, s)),
    fc.tuple(n, state).map(([i, s]) => new SetStateWithoutRefresh(i, s)),
    state.map((s) => new AddItem(s)),
    n.map((i) => new RemoveItem(i)),
    fc.constant(new TabIn()),
    fc
      .constantFrom(
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
        'PageUp',
        'PageDown'
      )
      .map((key) => new Key(key)),
  ],
  { maxCommands: 40, size: 'medium' }
);

function runTrace(
  direction: FocusgroupDirection,
  options: { wrap: boolean; memory: boolean; skipDisabled: boolean },
  cmds: Iterable<fc.Command<Model, Real>>
): void {
  document.body.replaceChildren();
  const host = createHost(FakeReactiveHost);
  document.body.append(host);
  const controller = new FocusgroupNavigationController(host, {
    getItems: () => Array.from(host.querySelectorAll('button')),
    direction,
    ...options,
  });
  host.connect();
  fc.modelRun(
    () => ({
      model: {
        items: [],
        nextId: 0,
        skipDisabled: options.skipDisabled,
        stale: false,
      },
      real: { host, controller, byId: new Map() },
    }),
    cmds
  );
}

describe('FocusgroupNavigationController model', () => {
  it('reads current eligibility on every key press', () => {
    // Shrunk counterexample for a keydown that reuses a cached item list.
    runTrace(
      'horizontal',
      { wrap: false, memory: false, skipDisabled: false },
      [
        new AddItem('disabled'),
        new AddItem('enabled'),
        new TabIn(),
        new SetStateWithoutRefresh(0, 'hidden'),
        new Key('ArrowLeft'),
      ]
    );
  });

  it('keeps exactly one navigable tab stop', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<FocusgroupDirection>('horizontal', 'vertical', 'both'),
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        commands,
        (direction, wrap, memory, skipDisabled, cmds) =>
          runTrace(direction, { wrap, memory, skipDisabled }, cmds)
      ),
      // A stale eligibility cache needs focus, a change, and a key in a row.
      { numRuns: 1000 }
    );
  });
});
