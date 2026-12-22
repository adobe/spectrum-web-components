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

import { PageScrollLockController } from '../../../page-scroll-lock-controller.js';

// One copy of core, several stacked surfaces. The page is locked exactly
// while at least one host holds a lock, and the page's own overflow comes
// back when the last one releases. Several copies of core on one page
// (known bug F3) are out of scope: each copy has its own count.

const HOSTS = 4;

interface Model {
  holders: Set<number>;
  /** The page's own inline overflow, as the app last set it while unlocked. */
  pageOverflow: string;
}

interface Real {
  hosts: FakeReactiveHost[];
  controllers: PageScrollLockController[];
}

const overflow = (): string => document.documentElement.style.overflow;

function check(model: Model): void {
  expect(overflow()).toBe(
    model.holders.size > 0 ? 'hidden' : model.pageOverflow
  );
}

class Lock implements fc.Command<Model, Real> {
  constructor(private readonly index: number) {}
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    model.holders.add(this.index);
    real.controllers[this.index].lock();
    check(model);
  }
  toString = (): string => `Lock(${this.index})`;
}

class Unlock implements fc.Command<Model, Real> {
  constructor(private readonly index: number) {}
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    model.holders.delete(this.index);
    real.controllers[this.index].unlock();
    check(model);
  }
  toString = (): string => `Unlock(${this.index})`;
}

class Disconnect implements fc.Command<Model, Real> {
  constructor(private readonly index: number) {}
  check = (): boolean => true;
  run(model: Model, real: Real): void {
    model.holders.delete(this.index);
    real.hosts[this.index].disconnect();
    check(model);
  }
  toString = (): string => `Disconnect(${this.index})`;
}

/** The app changes the page's overflow while nothing holds a lock. */
class SetPageOverflow implements fc.Command<Model, Real> {
  constructor(private readonly value: string) {}
  check = (model: Model): boolean => model.holders.size === 0;
  run(model: Model): void {
    model.pageOverflow = this.value;
    document.documentElement.style.overflow = this.value;
    check(model);
  }
  toString = (): string => `SetPageOverflow(${JSON.stringify(this.value)})`;
}

const index = fc.integer({ min: 0, max: HOSTS - 1 });
const commands = fc.commands(
  [
    index.map((i) => new Lock(i)),
    index.map((i) => new Unlock(i)),
    index.map((i) => new Disconnect(i)),
    fc
      .constantFrom('', 'auto', 'clip', 'scroll')
      .map((value) => new SetPageOverflow(value)),
  ],
  { maxCommands: 60, size: 'medium' }
);

describe('PageScrollLockController model', () => {
  it('locks the page while any host holds a lock and restores it after', () => {
    fc.assert(
      fc.property(commands, (cmds) => {
        document.documentElement.style.overflow = '';
        const hosts = Array.from({ length: HOSTS }, () =>
          createHost(FakeReactiveHost)
        );
        const real: Real = {
          hosts,
          controllers: hosts.map((host) => new PageScrollLockController(host)),
        };
        const model: Model = { holders: new Set(), pageOverflow: '' };
        try {
          fc.modelRun(() => ({ model, real }), cmds);
        } finally {
          // The count is module state shared by every run; release it.
          real.controllers.forEach((controller) => controller.unlock());
        }
        check({ holders: new Set(), pageOverflow: model.pageOverflow });
      })
    );
  });
});
