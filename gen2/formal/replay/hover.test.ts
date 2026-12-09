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

/**
 * Replays the hover model's ITF traces (`gen2/formal/specs/hover.qnt`)
 * against two real `<swc-tooltip>` elements. Pointer and focus actions are
 * dispatched on the triggers and bubbles; the warm-up and cooldown timers are
 * captured, so a trace step like `fireCooldown(B)` runs exactly B's pending
 * cooldown. After every step the tooltips' `open` state and pending timers
 * must match the model.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';

import { decode, loadTraces, settle, type Trace } from './itf.js';

const traces = loadTraces(
  import.meta.glob(
    ['../traces/hover/*.itf.json', '../traces/hover-f2/*.itf.json'],
    {
      eager: true,
      import: 'default',
    }
  )
);

/** The audit's F2 trace, written by hand (see `hover.qnt`). */
const AUDIT_F2_ACTIONS: [string, string][] = [
  ['enterTrigger', 'A'],
  ['leaveTrigger', 'A'],
  ['enterTrigger', 'B'],
  ['leaveTrigger', 'B'],
  ['fireCooldown', 'B'],
];

const COOLDOWN_MS = 300;
const WARMUP_MS = 1000;
const TIPS = ['A', 'B'] as const;
type Tip = (typeof TIPS)[number];

type TooltipElement = HTMLElement & {
  open: boolean;
  updateComplete: Promise<boolean>;
};

interface CapturedTimer {
  owner: Tip;
  kind: 'cooldown' | 'warmup';
  callback: () => void;
}

/** Captures the hover timers that the replay harness's own events arm. */
class TimerCapture {
  readonly timers = new Map<number, CapturedTimer>();
  owner: Tip | null = null;
  private nextId = 1_000_000_000;
  private readonly realSetTimeout = window.setTimeout as (
    handler: TimerHandler,
    timeout?: number,
    ...args: unknown[]
  ) => number;
  private readonly realClearTimeout = window.clearTimeout as (
    id?: number
  ) => void;

  install(): void {
    window.setTimeout = ((
      handler: TimerHandler,
      timeout?: number,
      ...args: unknown[]
    ): number => {
      const kind =
        timeout === COOLDOWN_MS
          ? 'cooldown'
          : timeout === WARMUP_MS
            ? 'warmup'
            : null;
      if (this.owner && kind && typeof handler === 'function') {
        const id = this.nextId++;
        this.timers.set(id, {
          owner: this.owner,
          kind,
          callback: () => handler(...args),
        });
        return id;
      }
      return this.realSetTimeout.call(window, handler, timeout, ...args);
    }) as typeof window.setTimeout;
    window.clearTimeout = ((id?: number): void => {
      if (id !== undefined && this.timers.has(id)) {
        this.timers.delete(id);
        return;
      }
      this.realClearTimeout.call(window, id);
    }) as typeof window.clearTimeout;
  }

  uninstall(): void {
    window.setTimeout = this.realSetTimeout as typeof window.setTimeout;
    window.clearTimeout = this.realClearTimeout as typeof window.clearTimeout;
  }

  count(owner: Tip, kind: CapturedTimer['kind']): number {
    return [...this.timers.values()].filter(
      (timer) => timer.owner === owner && timer.kind === kind
    ).length;
  }

  /** Runs `owner`'s oldest pending timer of `kind`, as the event loop would. */
  fire(owner: Tip, kind: CapturedTimer['kind']): void {
    const entry = [...this.timers.entries()].find(
      ([, timer]) => timer.owner === owner && timer.kind === kind
    );
    if (!entry) {
      throw new Error(`replay: no pending ${kind} timer for ${owner}`);
    }
    this.timers.delete(entry[0]);
    entry[1].callback();
  }
}

let fixture: HTMLElement;
let timers: TimerCapture;
const trigger = (tip: Tip): HTMLElement =>
  fixture.querySelector<HTMLElement>(`#hover-trigger-${tip}`)!;
const tooltip = (tip: Tip): TooltipElement =>
  fixture.querySelector<TooltipElement>(`#hover-tip-${tip}`)!;

beforeEach(async () => {
  // The warm state is shared per document (`Symbol.for`), so a test would
  // otherwise start warm from the one before it. The model starts cold.
  delete (document as unknown as Record<symbol, unknown>)[
    Symbol.for('swc-hover-state:swc-tooltip')
  ];
  timers = new TimerCapture();
  timers.install();
  fixture = document.createElement('div');
  fixture.innerHTML = `
    <button id="hover-trigger-A">A</button>
    <swc-tooltip id="hover-tip-A" for="hover-trigger-A" delay="0">A</swc-tooltip>
    <button id="hover-trigger-B">B</button>
    <swc-tooltip id="hover-tip-B" for="hover-trigger-B" delay="${WARMUP_MS}">B</swc-tooltip>
  `;
  document.body.append(fixture);
  await Promise.all(TIPS.map((tip) => tooltip(tip).updateComplete));
});

afterEach(() => {
  fixture.remove();
  timers.uninstall();
});

/** Dispatches `type` on `target` while attributing new timers to `owner`. */
function dispatch(owner: Tip, target: HTMLElement, event: Event): void {
  timers.owner = owner;
  try {
    target.dispatchEvent(event);
  } finally {
    timers.owner = null;
  }
}

function perform(action: string, tip: Tip): void {
  switch (action) {
    case 'enterTrigger':
      return dispatch(tip, trigger(tip), new PointerEvent('pointerenter'));
    case 'leaveTrigger':
      return dispatch(tip, trigger(tip), new PointerEvent('pointerleave'));
    case 'enterBubble':
      return dispatch(tip, tooltip(tip), new PointerEvent('pointerenter'));
    case 'leaveBubble':
      return dispatch(tip, tooltip(tip), new PointerEvent('pointerleave'));
    case 'focusIn':
      return dispatch(
        tip,
        trigger(tip),
        new FocusEvent('focusin', { bubbles: true, composed: true })
      );
    case 'focusOut':
      return dispatch(
        tip,
        trigger(tip),
        new FocusEvent('focusout', { bubbles: true, composed: true })
      );
    case 'fireWarmup':
      return timers.fire(tip, 'warmup');
    case 'fireCooldown':
      return timers.fire(tip, 'cooldown');
    default:
      throw new Error(`replay: unknown hover action ${action}`);
  }
}

interface HoverState {
  open: Map<string, boolean>;
  warmup: Map<string, boolean>;
  cooldowns: Map<string, number>;
  lastAction: string;
  lastTip: string;
  pointer: { tag: string };
  focus: string;
}

function differences(state: HoverState): string[] {
  const found: string[] = [];
  for (const tip of TIPS) {
    const el = tooltip(tip);
    const open = state.open.get(tip);
    if (el.open !== open) {
      found.push(`${tip}.open is ${el.open}, model ${open}`);
    }
    if (el.matches(':popover-open') !== open) {
      found.push(`${tip} :popover-open is ${!open}, model ${open}`);
    }
    const cooldowns = timers.count(tip, 'cooldown');
    if (cooldowns !== state.cooldowns.get(tip)) {
      found.push(
        `${tip} has ${cooldowns} cooldown timers, model ${state.cooldowns.get(tip)}`
      );
    }
    const warmup = timers.count(tip, 'warmup') > 0;
    if (warmup !== state.warmup.get(tip)) {
      found.push(
        `${tip} warm-up pending is ${warmup}, model ${state.warmup.get(tip)}`
      );
    }
  }
  return found;
}

/** Replays a trace; returns the final model state. */
async function replay(trace: Trace): Promise<HoverState> {
  let state = decode(trace.states[0]) as unknown as HoverState;
  await settle(() => differences(state));
  for (const [index, raw] of trace.states.slice(1).entries()) {
    state = decode(raw) as unknown as HoverState;
    perform(state.lastAction, state.lastTip as Tip);
    await Promise.all(TIPS.map((tip) => tooltip(tip).updateComplete));
    try {
      await settle(() => differences(state));
    } catch (error) {
      throw new Error(
        `step ${index + 1} ${state.lastAction}(${state.lastTip}): ${(error as Error).message}`
      );
    }
  }
  return state;
}

/** `QuiescentImpliesClosed`, read from the DOM and the captured timers. */
function quiescentImpliesClosed(state: HoverState): boolean {
  const quiescent =
    state.pointer.tag === 'Nowhere' &&
    state.focus === '' &&
    timers.timers.size === 0;
  return !quiescent || TIPS.every((tip) => !tooltip(tip).open);
}

describe('hover model replay', () => {
  for (const [file, trace] of traces) {
    it(`${file} follows the model`, async () => {
      await replay(trace);
    });

    if (trace.known) {
      // Known bug F2, see the agent-reliability audit: the trace ends at rest
      // with a tooltip open. When F2 is fixed this test fails: move
      // `QuiescentImpliesClosed` to the holding checks in
      // `gen2/formal/tools/quint.mjs`.
      it(`${file} ends at rest with a tooltip open (known bug ${trace.known})`, async () => {
        const state = await replay(trace);
        expect(timers.timers.size).toBe(0);
        expect(quiescentImpliesClosed(state)).toBe(false);
      });
    }
  }

  // Known bug F2: the audit's minimal trace leaves tooltip A open at rest.
  it('the audit F2 trace leaves tooltip A open at rest (known bug F2)', async () => {
    for (const [action, tip] of AUDIT_F2_ACTIONS) {
      perform(action, tip as Tip);
      await Promise.all(TIPS.map((t) => tooltip(t).updateComplete));
    }
    expect(timers.timers.size).toBe(0);
    expect(tooltip('A').open).toBe(true);
    expect(tooltip('B').open).toBe(false);
  });
});
