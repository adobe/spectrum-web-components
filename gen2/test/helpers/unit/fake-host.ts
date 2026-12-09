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

import type { ReactiveElement } from 'lit';

/**
 * Minimal reactive host for controller tests in the `core-unit` Node project
 * (happy-dom environment). It records controllers and runs their lifecycle
 * hooks on demand, so a test drives `hostConnected`, `hostUpdate`,
 * `hostUpdated`, and `hostDisconnected` explicitly.
 */

interface Controller {
  hostConnected?(): void;
  hostDisconnected?(): void;
  hostUpdate?(): void;
  hostUpdated?(): void;
}

export class FakeReactiveHost extends HTMLElement {
  public readonly controllers: Controller[] = [];
  public updateRequests = 0;
  public readonly renderRoot: ShadowRoot | HTMLElement = this;
  public readonly updateComplete: Promise<boolean> = Promise.resolve(true);

  public addController(controller: Controller): void {
    this.controllers.push(controller);
  }

  public removeController(controller: Controller): void {
    this.controllers.splice(this.controllers.indexOf(controller), 1);
  }

  public requestUpdate(): void {
    this.updateRequests += 1;
  }

  /** Runs `hostConnected` on every controller. */
  public connect(): void {
    for (const controller of this.controllers) {
      controller.hostConnected?.();
    }
  }

  /** Runs `hostDisconnected` on every controller. */
  public disconnect(): void {
    for (const controller of this.controllers) {
      controller.hostDisconnected?.();
    }
  }

  /** Runs `hostUpdate` then `hostUpdated` on every controller. */
  public update(): void {
    for (const controller of this.controllers) {
      controller.hostUpdate?.();
    }
    for (const controller of this.controllers) {
      controller.hostUpdated?.();
    }
  }
}

let defined = 0;

/**
 * Defines a uniquely named custom element for `base` and returns an instance,
 * so each test gets a fresh element without tag collisions. The result is
 * typed as a `ReactiveElement` too, because controllers take one; the fake
 * implements only what controllers use.
 */
export function createHost<T extends typeof FakeReactiveHost>(
  base: T
): InstanceType<T> & ReactiveElement {
  const tag = `fake-host-${(defined += 1)}`;
  const Base: typeof FakeReactiveHost = base;
  customElements.define(tag, class extends Base {});
  return document.createElement(tag) as InstanceType<T> & ReactiveElement;
}
