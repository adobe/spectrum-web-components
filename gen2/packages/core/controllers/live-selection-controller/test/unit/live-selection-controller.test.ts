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
  LiveSelectionController,
  type LiveSelectionMode,
} from '../../../live-selection-controller.js';

const EVENT = 'item-toggle';

interface Item extends HTMLElement {
  selected: boolean;
}

class SelectionHost extends FakeReactiveHost {
  public selection!: LiveSelectionController<Item>;
}

interface Model {
  mode: LiveSelectionMode;
  /** Item ids in DOM order. */
  items: number[];
  selected: Set<number>;
  nextId: number;
}

interface Real {
  host: SelectionHost;
  byId: Map<number, Item>;
  mode: { current: LiveSelectionMode };
}

const flush = (): Promise<void> => Promise.resolve();

function check(model: Model, real: Real): void {
  const actual = Array.from(real.host.children as HTMLCollectionOf<Item>)
    .filter((item) => item.selected)
    .map((item) => Number(item.dataset.id));
  expect(actual).toEqual(model.items.filter((id) => model.selected.has(id)));
}

const pick = (model: Model, n: number): number | undefined =>
  model.items.length ? model.items[n % model.items.length] : undefined;

/** An item opens itself and announces it, as an accordion item does. */
class Open implements fc.AsyncCommand<Model, Real> {
  constructor(private readonly n: number) {}
  check = (model: Model): boolean => model.items.length > 0;
  async run(model: Model, real: Real): Promise<void> {
    const id = pick(model, this.n)!;
    if (model.mode === 'single') {
      model.selected.clear();
    }
    model.selected.add(id);
    const item = real.byId.get(id)!;
    item.selected = true;
    item.dispatchEvent(new Event(EVENT, { bubbles: true, composed: true }));
    await flush();
    check(model, real);
  }
  toString = (): string => `Open(${this.n})`;
}

class Close implements fc.AsyncCommand<Model, Real> {
  constructor(private readonly n: number) {}
  check = (model: Model): boolean => model.items.length > 0;
  async run(model: Model, real: Real): Promise<void> {
    const id = pick(model, this.n)!;
    model.selected.delete(id);
    const item = real.byId.get(id)!;
    item.selected = false;
    item.dispatchEvent(new Event(EVENT, { bubbles: true, composed: true }));
    await flush();
    check(model, real);
  }
  toString = (): string => `Close(${this.n})`;
}

/** The app selects an item directly, without an event. */
class SelectSilently implements fc.AsyncCommand<Model, Real> {
  constructor(private readonly n: number) {}
  check = (model: Model): boolean => model.items.length > 0;
  async run(model: Model, real: Real): Promise<void> {
    const id = pick(model, this.n)!;
    model.selected.add(id);
    real.byId.get(id)!.selected = true;
    await flush();
    check(model, real);
  }
  toString = (): string => `SelectSilently(${this.n})`;
}

/** In single mode, refresh() keeps only the first selected item. */
class Refresh implements fc.AsyncCommand<Model, Real> {
  check = (): boolean => true;
  async run(model: Model, real: Real): Promise<void> {
    if (model.mode === 'single') {
      const first = model.items.find((id) => model.selected.has(id));
      model.selected = new Set(first === undefined ? [] : [first]);
    }
    real.host.selection.refresh();
    check(model, real);
  }
  toString = (): string => 'Refresh';
}

class AddItem implements fc.AsyncCommand<Model, Real> {
  check = (model: Model): boolean => model.items.length < 6;
  async run(model: Model, real: Real): Promise<void> {
    const id = model.nextId++;
    model.items.push(id);
    const item = document.createElement('div') as unknown as Item;
    item.dataset.id = String(id);
    item.selected = false;
    real.byId.set(id, item);
    real.host.append(item);
    check(model, real);
  }
  toString = (): string => 'AddItem';
}

class RemoveItem implements fc.AsyncCommand<Model, Real> {
  constructor(private readonly n: number) {}
  check = (model: Model): boolean => model.items.length > 0;
  async run(model: Model, real: Real): Promise<void> {
    const id = pick(model, this.n)!;
    model.items = model.items.filter((other) => other !== id);
    model.selected.delete(id);
    real.byId.get(id)!.remove();
    check(model, real);
  }
  toString = (): string => `RemoveItem(${this.n})`;
}

class SetMode implements fc.AsyncCommand<Model, Real> {
  constructor(private readonly mode: LiveSelectionMode) {}
  check = (): boolean => true;
  async run(model: Model, real: Real): Promise<void> {
    model.mode = this.mode;
    real.mode.current = this.mode;
    check(model, real);
  }
  toString = (): string => `SetMode(${this.mode})`;
}

const n = fc.nat(5);
const commands = fc.commands(
  [
    n.map((i) => new Open(i)),
    n.map((i) => new Close(i)),
    n.map((i) => new SelectSilently(i)),
    fc.constant(new Refresh()),
    fc.constant(new AddItem()),
    n.map((i) => new RemoveItem(i)),
    fc
      .constantFrom<LiveSelectionMode>('single', 'multiple')
      .map((mode) => new SetMode(mode)),
  ],
  { maxCommands: 40, size: 'medium' }
);

function setup(): { model: Model; real: Real } {
  const host = createHost(SelectionHost);
  const mode = { current: 'single' as LiveSelectionMode };
  host.selection = new LiveSelectionController<Item>(host, {
    getItems: () => Array.from(host.children) as Item[],
    readSelected: (item) => item.selected,
    deselect: (item) => (item.selected = false),
    observeEvent: EVENT,
    mode: () => mode.current,
  });
  host.connect();
  return {
    model: { mode: 'single', items: [], selected: new Set(), nextId: 0 },
    real: { host, byId: new Map(), mode },
  };
}

describe('LiveSelectionController model', () => {
  it('keeps the opened item as the only selection in single mode', async () => {
    await fc.assert(
      fc.asyncProperty(commands, (cmds) => fc.asyncModelRun(setup, cmds))
    );
  });
});
