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
 * Replays the top-layer model's ITF traces (`gen2/formal/specs/top-layer.qnt`,
 * module `topLayerOneCopy`) against real `<swc-popover>` and `<swc-tooltip>`
 * elements. Presses and Escape are trusted input from Playwright, so native
 * light-dismiss and `<dialog>` close requests run as they do for users. After
 * every step the open and native state, the page scroll lock, the topmost
 * dismissible, and focus must match the model.
 *
 * The replay runs one copy of core, so the F3 traces of `topLayerShipped`
 * are not replayed here.
 */

import { afterEach, beforeEach, describe, it } from 'vitest';
import { commands, userEvent } from 'vitest/browser';

import { isTopDismissible } from '@adobe/spectrum-wc-core/utils/dismissible-stack.js';

import '@adobe/spectrum-wc/components/popover/swc-popover.js';
import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';

import { decode, loadTraces, settle, type Trace } from './itf.js';

declare module 'vitest/browser' {
  interface BrowserCommands {
    replayPointerDown(selector: string): Promise<void>;
    replayPointerUp(selector: string): Promise<void>;
  }
}

const traces = loadTraces(
  import.meta.glob('../traces/top-layer/*.itf.json', {
    eager: true,
    import: 'default',
  })
);

const POPOVERS = ['p1', 'm1', 'm2'] as const;
const TOOLTIPS = ['t1', 't2'] as const;
const SURFACES = [...POPOVERS, ...TOOLTIPS];
type Surface = (typeof SURFACES)[number];

type Focus =
  | { tag: 'Body' | 'Elsewhere' }
  | { tag: 'OnTrigger' | 'Inside'; value: Surface };

interface TopLayerState {
  open: Map<Surface, boolean>;
  native: Map<Surface, boolean>;
  stack: Map<string, Surface[]>;
  overflow: string;
  press: Map<Surface, number>;
  focus: Focus;
  lastAction: string;
  lastSurface: Surface | '';
}

type SurfaceElement = HTMLElement & {
  open: boolean;
  updateComplete: Promise<boolean>;
};

let fixture: HTMLElement;
const surface = (id: Surface): SurfaceElement =>
  fixture.querySelector<SurfaceElement>(`#tl-${id}`)!;
const triggerSelector = (id: Surface): string => `#tl-trigger-${id}`;
const trigger = (id: Surface): HTMLElement =>
  fixture.querySelector<HTMLElement>(triggerSelector(id))!;
const OUTSIDE = '#tl-outside';

// WebKit on macOS doesn't focus a button on click. The model follows the
// other engines, so the replay focuses the pressed trigger itself there.
const clickFocusesButtons =
  !/AppleWebKit/.test(navigator.userAgent) ||
  /Chrome|Firefox/.test(navigator.userAgent);

beforeEach(async () => {
  fixture = document.createElement('div');
  // Popover triggers sit in a row at the top; tooltip triggers sit far away,
  // so the replay's pointer never hovers them (their hover timing is
  // `hover.qnt`'s job).
  fixture.innerHTML = `
    <button id="tl-outside" style="position: fixed; inset-block-end: 8px; inset-inline-start: 8px">Outside</button>
    <div style="display: flex; gap: 16px; padding: 16px">
      <button id="tl-trigger-p1">p1</button>
      <button id="tl-trigger-m1">m1</button>
      <button id="tl-trigger-m2">m2</button>
    </div>
    <swc-popover id="tl-p1" for="tl-trigger-p1" accessible-label="p1"><button>Inside p1</button></swc-popover>
    <swc-popover id="tl-m1" modal for="tl-trigger-m1" accessible-label="m1"><button>Inside m1</button></swc-popover>
    <swc-popover id="tl-m2" modal for="tl-trigger-m2" accessible-label="m2"><button>Inside m2</button></swc-popover>
    <div style="position: fixed; inset-block-end: 8px; inset-inline-end: 8px; display: flex; gap: 16px">
      <button id="tl-trigger-t1">t1</button>
      <button id="tl-trigger-t2">t2</button>
    </div>
    <swc-tooltip id="tl-t1" for="tl-trigger-t1">t1</swc-tooltip>
    <swc-tooltip id="tl-t2" for="tl-trigger-t2">t2</swc-tooltip>
  `;
  document.body.append(fixture);
  await Promise.all(SURFACES.map((id) => surface(id).updateComplete));
  (document.activeElement as HTMLElement | null)?.blur();
  document.documentElement.style.overflow = '';
});

afterEach(async () => {
  // Leave no press in flight for the next test.
  await commands.replayPointerUp(OUTSIDE);
  fixture.remove();
  document.documentElement.style.overflow = '';
});

/** The element focus is on, through shadow roots. */
function deepActiveElement(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

/** Whether `node` is `host` or inside it, through shadow roots and slots. */
function within(host: Element, node: Node | null): boolean {
  for (let current = node; current; ) {
    if (current === host) {
      return true;
    }
    current =
      (current as Element).assignedSlot ??
      current.parentNode ??
      (current as ShadowRoot).host ??
      null;
  }
  return false;
}

function isNativeOpen(id: Surface): boolean {
  const el = surface(id);
  if (TOOLTIPS.includes(id as (typeof TOOLTIPS)[number])) {
    return el.matches(':popover-open');
  }
  const internal = el.shadowRoot?.querySelector('dialog, [popover]');
  return internal instanceof HTMLDialogElement
    ? internal.open
    : Boolean(internal?.matches(':popover-open'));
}

function focusDifferences(focus: Focus): string[] {
  const active = deepActiveElement();
  const inside = SURFACES.find((id) => within(surface(id), active));
  const onTrigger = POPOVERS.find((id) => trigger(id) === active);
  const actual = inside
    ? `Inside(${inside})`
    : onTrigger
      ? `OnTrigger(${onTrigger})`
      : 'Body or Elsewhere';
  const expected =
    focus.tag === 'Inside' || focus.tag === 'OnTrigger'
      ? `${focus.tag}(${focus.value})`
      : 'Body or Elsewhere';
  return actual === expected
    ? []
    : [`focus is ${actual} (${active?.localName}), model ${expected}`];
}

function differences(state: TopLayerState): string[] {
  const found: string[] = [];
  for (const id of SURFACES) {
    const el = surface(id);
    if (el.open !== state.open.get(id)) {
      found.push(`${id}.open is ${el.open}, model ${state.open.get(id)}`);
    }
    const native = isNativeOpen(id);
    if (native !== state.native.get(id)) {
      found.push(
        `${id} native open is ${native}, model ${state.native.get(id)}`
      );
    }
    const stack = state.stack.get('c1')!;
    const top = stack.length > 0 && stack[stack.length - 1] === id;
    if (isTopDismissible(el) !== top) {
      found.push(`${id} topmost dismissible is ${!top}, model ${top}`);
    }
  }
  const overflow = document.documentElement.style.overflow;
  if (overflow !== state.overflow) {
    found.push(`page overflow is "${overflow}", model "${state.overflow}"`);
  }
  return [...found, ...focusDifferences(state.focus)];
}

async function perform(
  previous: TopLayerState,
  action: string,
  id: Surface | ''
): Promise<void> {
  switch (action) {
    case 'openPopover':
    case 'openTooltip':
      surface(id as Surface).open = true;
      return;
    case 'closePopover':
    case 'closeTooltip':
      surface(id as Surface).open = false;
      return;
    case 'triggerPointerDown':
      await commands.replayPointerDown(triggerSelector(id as Surface));
      if (!clickFocusesButtons) {
        trigger(id as Surface).focus();
      }
      return;
    case 'pressEndsElsewhere':
      return commands.replayPointerUp(OUTSIDE);
    case 'triggerClick':
      if (previous.press.get(id as Surface)! > 0) {
        // The press in flight ends on its trigger, which clicks it.
        return commands.replayPointerUp(triggerSelector(id as Surface));
      }
      // A keyboard click: Enter on the focused trigger.
      trigger(id as Surface).focus();
      return userEvent.keyboard('{Enter}');
    case 'outsidePointerDown':
    case 'backdropPointerDown':
      await commands.replayPointerDown(OUTSIDE);
      return commands.replayPointerUp(OUTSIDE);
    case 'escape':
      return userEvent.keyboard('{Escape}');
    case 'focusElsewhere':
      fixture.querySelector<HTMLElement>(OUTSIDE)!.focus();
      return;
    default:
      throw new Error(`replay: unknown top-layer action ${action}`);
  }
}

const read = (raw: Record<string, unknown>): TopLayerState =>
  (decode(raw) as unknown as { st: TopLayerState }).st;

/** The initial model state, shared by every trace. */
const trace0 = (): Record<string, unknown> => traces[0][1].states[0];

async function replay(trace: Trace): Promise<void> {
  let state = read(trace.states[0]);
  await settle(() => differences(state));
  for (const [index, raw] of trace.states.slice(1).entries()) {
    const previous = state;
    state = read(raw);
    await perform(previous, state.lastAction, state.lastSurface);
    await Promise.all(SURFACES.map((id) => surface(id).updateComplete));
    try {
      await settle(() => differences(state));
    } catch (error) {
      throw new Error(
        `step ${index + 1} ${state.lastAction}(${state.lastSurface}): ${(error as Error).message}`
      );
    }
  }
}

describe('top-layer model replay', () => {
  for (const [file, trace] of traces) {
    it(`${file} follows the model`, async () => {
      await replay(trace);
    });
  }

  // Found by this replay: the press that closes a modal on its backdrop moves
  // focus to <body> after the dialog has restored it to the trigger. Known
  // bug, fixed in #6982. Remove `.fails` once #6982 lands.
  it.fails('a backdrop press returns focus to the trigger', async () => {
    await perform(read(trace0()), 'triggerClick', 'm1');
    await settle(() =>
      surface('m1').open && isNativeOpen('m1') ? [] : ['m1 closed']
    );
    await perform(read(trace0()), 'backdropPointerDown', 'm1');
    await settle(() => [
      ...(surface('m1').open ? ['m1 is still open'] : []),
      ...focusDifferences({ tag: 'OnTrigger', value: 'm1' }),
    ]);
  });
});
