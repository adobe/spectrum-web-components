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

type TimerId = ReturnType<typeof setTimeout>;

interface ScheduledTask {
  id: number;
  time: number;
  order: number;
  callback: (time: number) => void;
}

/**
 * A deterministic clock for tests. It implements the core `Clock` interface
 * (`@adobe/spectrum-wc-core/utils`), so pass it as a controller's `clock`
 * option or assign it to an element's `clock` with {@link useManualClock}.
 *
 * Nothing runs until the test calls {@link advance}, {@link runFrames}, or
 * {@link runAll}. Callbacks run in `(due time, scheduling order)` order, which
 * matches how browsers order timers with the same due time.
 *
 * @example
 * ```ts
 * const clock = new ManualClock();
 * const controller = new PendingController(host, { delay: 1000, clock });
 * host.pending = true;
 * await host.updateComplete;
 * clock.advance(999);
 * expect(controller.pendingActive).toBe(false);
 * clock.advance(1);
 * expect(controller.pendingActive).toBe(true);
 * ```
 */
export class ManualClock {
  /** Length of one animation frame in {@link ManualClock.runFrames}, in ms. */
  public static readonly FRAME_MS = 16;

  // Shared by every clock, so a handle from one clock never matches a task
  // in another (stories in one file share a document and its state).
  private static nextTaskId = 1;

  private currentTime = 0;
  private nextOrder = 0;
  private readonly tasks = new Map<number, ScheduledTask>();

  /** Current time in ms since the clock was created. */
  public now(): number {
    return this.currentTime;
  }

  /** Number of timers and frame callbacks that have not run yet. */
  public get pendingCount(): number {
    return this.tasks.size;
  }

  public setTimeout(callback: () => void, ms = 0): TimerId {
    return this.schedule(
      this.currentTime + Math.max(0, ms),
      callback
    ) as unknown as TimerId;
  }

  public clearTimeout(id: TimerId | null | undefined): void {
    if (id !== null && id !== undefined) {
      this.tasks.delete(id as unknown as number);
    }
  }

  public requestAnimationFrame(callback: (time: number) => void): number {
    const nextFrame =
      (Math.floor(this.currentTime / ManualClock.FRAME_MS) + 1) *
      ManualClock.FRAME_MS;
    return this.schedule(nextFrame, callback);
  }

  public cancelAnimationFrame(id: number): void {
    this.tasks.delete(id);
  }

  /**
   * Moves time forward by `ms` and runs every callback that becomes due, in
   * order. Callbacks scheduled while advancing also run if they fall inside
   * the window.
   */
  public advance(ms: number): void {
    const target = this.currentTime + ms;
    for (;;) {
      const task = this.nextDueTask(target);
      if (!task) {
        break;
      }
      this.tasks.delete(task.id);
      this.currentTime = task.time;
      task.callback(task.time);
    }
    this.currentTime = target;
  }

  /** Runs `count` animation frames (and the timers that fall between them). */
  public runFrames(count = 1): void {
    this.advance(count * ManualClock.FRAME_MS);
  }

  /**
   * Runs callbacks until none are left. Throws after `limit` callbacks so a
   * timer that reschedules itself forever fails the test instead of hanging.
   */
  public runAll(limit = 1000): void {
    for (let ran = 0; this.tasks.size > 0; ran += 1) {
      if (ran >= limit) {
        throw new Error(`ManualClock.runAll: more than ${limit} callbacks ran`);
      }
      const task = this.nextDueTask(Number.POSITIVE_INFINITY)!;
      this.tasks.delete(task.id);
      this.currentTime = Math.max(this.currentTime, task.time);
      task.callback(task.time);
    }
  }

  private schedule(time: number, callback: (time: number) => void): number {
    const id = ManualClock.nextTaskId;
    ManualClock.nextTaskId += 1;
    this.tasks.set(id, {
      id,
      time,
      order: this.nextOrder,
      callback,
    });
    this.nextOrder += 1;
    return id;
  }

  private nextDueTask(limit: number): ScheduledTask | undefined {
    let next: ScheduledTask | undefined;
    for (const task of this.tasks.values()) {
      if (task.time > limit) {
        continue;
      }
      if (
        !next ||
        task.time < next.time ||
        (task.time === next.time && task.order < next.order)
      ) {
        next = task;
      }
    }
    return next;
  }
}
