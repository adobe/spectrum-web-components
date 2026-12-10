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

/** Handle returned by {@link Clock.setTimeout}. */
export type ClockTimerId = ReturnType<typeof setTimeout>;

/**
 * The timer source used by controllers and components that schedule work.
 * Production code uses {@link defaultClock}. Tests pass a manual clock (see
 * `ManualClock` in `gen2/test/helpers`) so timer-driven behavior runs in a
 * fixed order without real waits.
 */
export interface Clock {
  setTimeout(callback: () => void, ms?: number): ClockTimerId;
  clearTimeout(id: ClockTimerId | null | undefined): void;
  requestAnimationFrame(callback: (time: number) => void): number;
  cancelAnimationFrame(id: number): void;
  now(): number;
}

/**
 * The platform clock. Each method looks up the global function when it is
 * called, so Vitest fake timers that replace the globals still apply.
 */
export const defaultClock: Clock = Object.freeze({
  setTimeout: (callback: () => void, ms?: number): ClockTimerId =>
    globalThis.setTimeout(callback, ms),
  clearTimeout: (id: ClockTimerId | null | undefined): void => {
    if (id !== null && id !== undefined) {
      globalThis.clearTimeout(id);
    }
  },
  requestAnimationFrame: (callback: (time: number) => void): number =>
    globalThis.requestAnimationFrame(callback),
  cancelAnimationFrame: (id: number): void =>
    globalThis.cancelAnimationFrame(id),
  now: (): number => globalThis.performance.now(),
});

/**
 * A clock that forwards every call to the clock `resolve` returns at call
 * time. Use it when a controller is created before the clock it should use is
 * known, for example a controller created in a field initializer of an
 * element whose clock a test replaces after construction.
 *
 * @param resolve - Returns the clock to use for each call.
 */
export function lazyClock(resolve: () => Clock): Clock {
  return {
    setTimeout: (callback, ms) => resolve().setTimeout(callback, ms),
    clearTimeout: (id) => resolve().clearTimeout(id),
    requestAnimationFrame: (callback) =>
      resolve().requestAnimationFrame(callback),
    cancelAnimationFrame: (id) => resolve().cancelAnimationFrame(id),
    now: () => resolve().now(),
  };
}
