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
 * Dev-mode invariant checks: relational rules that hold for every page built
 * from Spectrum Web Components, whatever the component. The Storybook test
 * setup checks them after every story and test, and apps can opt in with
 * `window.__swc.monitor = true`. Every function here does nothing in
 * production builds.
 *
 * The checks read state; they never change it.
 */

import { getPageScrollLockCount } from '../controllers/page-scroll-lock-controller/src/page-scroll-lock.js';
import { warnIf } from './dev-validation.js';
import { getDismissibleStack } from './dismissible-stack.js';
import { getActiveElement } from './get-active-element.js';
import { warningCodeHref } from './warning-codes.js';

/**
 * The code of an invariant. Each has a section in the dev mode warnings guide.
 *
 * - `INV-IDREF`: every ID in `aria-labelledby`, `aria-describedby`,
 *   `aria-controls`, and `for` names exactly one element in the same root.
 * - `INV-ELREF`: every element in `ariaLabelledByElements`,
 *   `ariaDescribedByElements`, and `ariaControlsElements` is connected.
 * - `INV-ROVING`: a visible composite widget (`tablist`, `radiogroup`, `menu`,
 *   `menubar`, `toolbar`, `listbox`, `grid`) that uses a roving tab stop has
 *   exactly one focusable item with `tabIndex` 0 (`aria-disabled` items can
 *   hold it; `disabled` items can't).
 * - `INV-UNDEFINED`: no `swc-*` element is undefined once its host rendered,
 *   which usually means a missing `dependencies` entry.
 * - `INV-STACK`: every dismissible-stack entry is connected and open.
 * - `INV-LOCK`: the page scroll lock is held only while a modal surface of a
 *   component is open, and `<html>` has `overflow: hidden` while it is held.
 * - `INV-FOCUS`: focus that was inside a surface when it started to close is
 *   not lost to `<body>` when it finishes closing.
 * - `INV-OPEN-NATIVE`: after `swc-after-open` or `swc-after-close`, a
 *   component's `open` matches the native state of its surface.
 */
export type InvariantCode =
  | 'INV-IDREF'
  | 'INV-ELREF'
  | 'INV-ROVING'
  | 'INV-UNDEFINED'
  | 'INV-STACK'
  | 'INV-LOCK'
  | 'INV-FOCUS'
  | 'INV-OPEN-NATIVE';

export type InvariantViolation = {
  code: InvariantCode;
  /** The element the violation is about. */
  element: Element;
  /** What is wrong, in one sentence. */
  detail: string;
};

type Root = Document | ShadowRoot;

const IDREF_ATTRIBUTES = [
  'aria-labelledby',
  'aria-describedby',
  'aria-controls',
  'for',
] as const;

const ELEMENT_REFERENCES = [
  'ariaLabelledByElements',
  'ariaDescribedByElements',
  'ariaControlsElements',
] as const;

// The item roles that a roving tab stop moves between, per composite role.
// `toolbar` items have no role of their own; see `rovingItems()`.
const COMPOSITE_ITEM_ROLES: Record<string, readonly string[]> = {
  tablist: ['tab'],
  radiogroup: ['radio'],
  menu: ['menuitem', 'menuitemcheckbox', 'menuitemradio'],
  menubar: ['menuitem', 'menuitemcheckbox', 'menuitemradio'],
  listbox: ['option'],
  grid: ['gridcell', 'rowheader', 'columnheader'],
  toolbar: [],
};

const describe = (element: Element): string => {
  const id = element.id ? `#${element.id}` : '';
  return `<${element.localName}${id ? ` id="${element.id}"` : ''}>`;
};

/**
 * The root and every open shadow root below it, in tree order.
 */
function collectRoots(root: Root, roots: Root[] = []): Root[] {
  roots.push(root);
  for (const element of root.querySelectorAll('*')) {
    if (element.shadowRoot) {
      collectRoots(element.shadowRoot, roots);
    }
  }
  return roots;
}

function checkIdReferences(root: Root, out: InvariantViolation[]): void {
  const selector = IDREF_ATTRIBUTES.map((name) => `[${name}]`).join(',');
  for (const element of root.querySelectorAll(selector)) {
    for (const name of IDREF_ATTRIBUTES) {
      const value = element.getAttribute(name);
      if (!value) {
        continue;
      }
      for (const id of value.trim().split(/\s+/).filter(Boolean)) {
        const matches = root.querySelectorAll(`#${CSS.escape(id)}`).length;
        if (matches !== 1) {
          out.push({
            code: 'INV-IDREF',
            element,
            detail: `${describe(element)} ${name}="${value}": id "${id}" matches ${matches} elements in its root, expected 1.`,
          });
        }
      }
    }
  }
}

function checkElementReferences(root: Root, out: InvariantViolation[]): void {
  for (const element of root.querySelectorAll('*')) {
    for (const name of ELEMENT_REFERENCES) {
      const references = (
        element as unknown as Record<string, readonly Element[] | null>
      )[name];
      for (const reference of references ?? []) {
        if (!reference.isConnected) {
          out.push({
            code: 'INV-ELREF',
            element,
            detail: `${describe(element)} ${name} holds a disconnected ${describe(reference)}.`,
          });
        }
      }
    }
  }
}

const isDisabled = (element: Element): boolean =>
  element.hasAttribute('disabled') ||
  element.getAttribute('aria-disabled') === 'true';

// `disabled` takes an item out of the focus order; `aria-disabled` only
// blocks activation, so such an item can still hold the tab stop (for
// example with `skipDisabled: false`).
const isUnfocusable = (element: Element): boolean =>
  element.hasAttribute('disabled');

const isCompositeRole = (element: Element): boolean =>
  (element.getAttribute('role') ?? '') in COMPOSITE_ITEM_ROLES;

/**
 * The items of a composite widget in the flattened tree: its descendants and
 * the elements assigned to its slots, without descending into a nested
 * composite widget or into shadow roots.
 */
function rovingItems(container: Element): Element[] {
  const role = container.getAttribute('role') ?? '';
  const itemRoles = COMPOSITE_ITEM_ROLES[role] ?? [];
  const items: Element[] = [];
  const visit = (element: Element): void => {
    const children =
      element instanceof HTMLSlotElement
        ? element.assignedElements({ flatten: true })
        : [...element.children];
    for (const child of children) {
      const childRole = child.getAttribute('role') ?? '';
      const isItem =
        role === 'toolbar'
          ? child.hasAttribute('tabindex')
          : itemRoles.includes(childRole);
      if (isItem) {
        items.push(child);
        continue;
      }
      if (!isCompositeRole(child)) {
        visit(child);
      }
    }
  };
  visit(container);
  return items;
}

function checkRovingTabStops(root: Root, out: InvariantViolation[]): void {
  const selector = Object.keys(COMPOSITE_ITEM_ROLES)
    .map((role) => `[role="${role}"]`)
    .join(',');
  for (const container of root.querySelectorAll(selector)) {
    // A widget that keeps focus on the container and points at the active
    // item with `aria-activedescendant` has no roving tab stop.
    if (
      container.hasAttribute('aria-activedescendant') ||
      (container as HTMLElement).tabIndex === 0
    ) {
      continue;
    }
    // A disabled widget has no tab stop.
    if (isDisabled(container)) {
      continue;
    }
    // A hidden widget, such as a closed menu, has no reachable tab stop.
    if (
      typeof (container as HTMLElement).checkVisibility === 'function' &&
      !(container as HTMLElement).checkVisibility({
        visibilityProperty: true,
        checkVisibilityCSS: true,
      })
    ) {
      continue;
    }
    const items = rovingItems(container) as HTMLElement[];
    const enabled = items.filter((item) => !isDisabled(item));
    if (!enabled.length) {
      continue;
    }
    const stops = items.filter(
      (item) => item.tabIndex === 0 && !isUnfocusable(item)
    );
    if (stops.length !== 1) {
      const role = container.getAttribute('role');
      out.push({
        code: 'INV-ROVING',
        element: container,
        detail: `${describe(container)} role="${role}" has ${stops.length} focusable items with tabIndex 0 among ${enabled.length} enabled items, expected exactly 1 tab stop.`,
      });
    }
  }
}

function checkUndefinedElements(root: Root, out: InvariantViolation[]): void {
  const host = root instanceof ShadowRoot ? root.host : undefined;
  // Inside a shadow root, only report once the host has rendered.
  if (host && (host as { hasUpdated?: boolean }).hasUpdated === false) {
    return;
  }
  for (const element of root.querySelectorAll(':not(:defined)')) {
    if (element.localName.startsWith('swc-')) {
      out.push({
        code: 'INV-UNDEFINED',
        element,
        detail: `${describe(element)} is not defined in its registry${host ? ` (rendered by ${describe(host)}; is it missing from the host's static dependencies?)` : ''}.`,
      });
    }
  }
}

function checkDismissibleStack(out: InvariantViolation[]): void {
  for (const entry of getDismissibleStack()) {
    if (!(entry instanceof Element)) {
      continue;
    }
    const open = (entry as { open?: unknown }).open;
    if (!entry.isConnected || open === false) {
      out.push({
        code: 'INV-STACK',
        element: entry,
        detail: `${describe(entry)} is in the dismissible stack but is ${entry.isConnected ? 'closed' : 'disconnected'}.`,
      });
    }
  }
}

function checkScrollLock(roots: Root[], out: InvariantViolation[]): void {
  const html = document.documentElement;
  const count = getPageScrollLockCount();
  const modal = roots.some(
    (root) =>
      root instanceof ShadowRoot &&
      root.host.localName.startsWith('swc-') &&
      root.querySelector('dialog:modal') !== null
  );
  if (count > 0 && !modal) {
    out.push({
      code: 'INV-LOCK',
      element: html,
      detail: `The page scroll lock is held ${count} time(s), but no component has an open modal surface.`,
    });
  } else if (count === 0 && modal) {
    out.push({
      code: 'INV-LOCK',
      element: html,
      detail:
        'A component has an open modal surface, but the page scroll lock is not held.',
    });
  }
  if (count > 0 && html.style.overflow !== 'hidden') {
    out.push({
      code: 'INV-LOCK',
      element: html,
      detail: `The page scroll lock is held, but <html> has overflow "${html.style.overflow}".`,
    });
  }
}

/**
 * Checks the state invariants (`INV-IDREF`, `INV-ELREF`, `INV-ROVING`,
 * `INV-UNDEFINED`, `INV-STACK`, `INV-LOCK`) in `root` and every open shadow
 * root below it. `INV-STACK` and `INV-LOCK` are page-wide, so they are
 * checked only when `root` is the document. The event invariants (`INV-FOCUS`, `INV-OPEN-NATIVE`) need
 * `installInvariantMonitor()`.
 *
 * @param root - Where to start. The whole document by default.
 * @returns The violations found; empty in production builds.
 */
export function collectInvariantViolations(
  root: Root = document
): InvariantViolation[] {
  if (process.env.NODE_ENV === 'production') {
    return [];
  }
  const out: InvariantViolation[] = [];
  const roots = collectRoots(root);
  for (const current of roots) {
    checkIdReferences(current, out);
    checkElementReferences(current, out);
    checkRovingTabStops(current, out);
    checkUndefinedElements(current, out);
  }
  // The stack and the scroll lock belong to the page, so only a check of the
  // whole document reads them.
  if (root === document) {
    checkDismissibleStack(out);
    checkScrollLock(roots, out);
  }
  return out;
}

/**
 * Whether `node` is `host` or inside it, through shadow roots.
 */
function composedContains(host: Element, node: Node | null): boolean {
  let current: Node | null = node;
  while (current) {
    if (current === host) {
      return true;
    }
    current =
      current.parentNode ??
      (current instanceof ShadowRoot ? current.host : null);
  }
  return false;
}

/**
 * The element that enters the top layer: `host` itself (tooltip), or an element
 * in its shadow root (popover).
 */
function surfaceOf(host: Element): HTMLElement | null {
  if (host instanceof HTMLElement && host.hasAttribute('popover')) {
    return host;
  }
  return (
    host.shadowRoot?.querySelector<HTMLElement>('dialog, [popover]') ?? null
  );
}

function isSurfaceOpen(surface: HTMLElement): boolean {
  return (
    surface.matches(':popover-open') ||
    (surface instanceof HTMLDialogElement && surface.open)
  );
}

export type InvariantMonitor = {
  /** Returns the event violations recorded so far and clears them. */
  takeViolations(): InvariantViolation[];
  /** Resolves when the checks that wait for a task have run. */
  settled(): Promise<void>;
  /** Removes the event listeners. */
  disconnect(): void;
};

/**
 * Listens for the open and close events of components and records the event
 * invariants: `INV-FOCUS` and `INV-OPEN-NATIVE`.
 *
 * @param target - Where to listen. The document by default.
 * @param onViolation - Called after each violation is recorded.
 */
export function installInvariantMonitor(
  target: Document = document,
  onViolation?: () => void
): InvariantMonitor {
  const violations: InvariantViolation[] = [];
  if (process.env.NODE_ENV === 'production') {
    return {
      takeViolations: () => [],
      settled: () => Promise.resolve(),
      disconnect: () => {},
    };
  }
  const focusInsideAtClose = new WeakSet<Element>();

  const originOf = (event: Event): Element | null => {
    const origin = event.composedPath()[0];
    return origin instanceof Element && origin.localName.startsWith('swc-')
      ? origin
      : null;
  };

  let connected = true;
  const pending = new Set<Promise<void>>();
  const readOpen = (host: Element): unknown =>
    (host as { open?: unknown }).open;

  // Compares after a task: without a transition, a component can dispatch
  // its after event inside `beforetoggle`, before the native state changes.
  // Skips the check when `open` changed in between.
  const checkOpenMatchesNative = (host: Element): void => {
    const open = readOpen(host);
    const check = new Promise<void>((resolve) => setTimeout(resolve)).then(
      () => {
        pending.delete(check);
        const surface = surfaceOf(host);
        if (
          !connected ||
          !surface ||
          typeof open !== 'boolean' ||
          readOpen(host) !== open ||
          !host.isConnected
        ) {
          return;
        }
        if (open !== isSurfaceOpen(surface)) {
          violations.push({
            code: 'INV-OPEN-NATIVE',
            element: host,
            detail: `${describe(host)} has open=${open}, but its ${describe(surface)} surface is ${isSurfaceOpen(surface) ? 'open' : 'closed'}.`,
          });
          onViolation?.();
        }
      }
    );
    pending.add(check);
  };

  const onClose = (event: Event): void => {
    const host = originOf(event);
    if (host && surfaceOf(host)) {
      if (composedContains(host, getActiveElement())) {
        focusInsideAtClose.add(host);
      } else {
        focusInsideAtClose.delete(host);
      }
    }
  };

  const onAfterClose = (event: Event): void => {
    const host = originOf(event);
    if (!host) {
      return;
    }
    checkOpenMatchesNative(host);
    if (focusInsideAtClose.has(host)) {
      focusInsideAtClose.delete(host);
      const active = getActiveElement();
      if (host.isConnected && (!active || active === document.body)) {
        violations.push({
          code: 'INV-FOCUS',
          element: host,
          detail: `${describe(host)} closed with focus inside it, and focus was lost to <body>.`,
        });
        onViolation?.();
      }
    }
  };

  const onAfterOpen = (event: Event): void => {
    const host = originOf(event);
    if (host) {
      checkOpenMatchesNative(host);
    }
  };

  target.addEventListener('swc-close', onClose, true);
  target.addEventListener('swc-after-close', onAfterClose, true);
  target.addEventListener('swc-after-open', onAfterOpen, true);
  return {
    takeViolations: () => violations.splice(0),
    settled: async () => {
      await Promise.all(pending);
    },
    disconnect: () => {
      connected = false;
      target.removeEventListener('swc-close', onClose, true);
      target.removeEventListener('swc-after-close', onAfterClose, true);
      target.removeEventListener('swc-after-open', onAfterOpen, true);
    },
  };
}

/**
 * Formats violations as one message, one line each.
 */
export function formatInvariantViolations(
  violations: readonly InvariantViolation[]
): string {
  return violations
    .map(
      ({ code, detail }) => `[${code}] ${detail} See ${warningCodeHref(code)}`
    )
    .join('\n');
}

let appMonitor: InvariantMonitor | undefined;
let checkScheduled = false;

/**
 * The opt-in app monitor (`window.__swc.monitor = true`): after the components
 * that changed have updated, checks the whole document once and reports each
 * violation as an `SWC-INVARIANT-VIOLATION` dev warning. `SpectrumElement`
 * calls this after each update while the monitor is on.
 *
 * @internal
 */
export function scheduleInvariantCheck(): void {
  if (process.env.NODE_ENV === 'production') {
    return;
  }
  // A violation that the monitor records after an open or close event, once
  // no update is pending, schedules its own check.
  appMonitor ??= installInvariantMonitor(document, scheduleInvariantCheck);
  if (checkScheduled) {
    return;
  }
  checkScheduled = true;
  // A task, not a microtask, so nested components finish their updates first.
  setTimeout(() => {
    checkScheduled = false;
    // The open and close checks wait for a task of their own.
    void (appMonitor?.settled() ?? Promise.resolve()).then(reportViolations);
  });
}

function reportViolations(): void {
  if (process.env.NODE_ENV === 'production') {
    return;
  }
  const violations = [
    ...collectInvariantViolations(),
    ...(appMonitor?.takeViolations() ?? []),
  ];
  for (const { code, element, detail } of violations) {
    warnIf(
      element instanceof HTMLElement ? element : document.documentElement,
      true,
      `${code}: ${detail}`,
      warningCodeHref(code),
      {
        code: 'SWC-INVARIANT-VIOLATION',
        subject: `${code}:${detail}`,
        type: 'accessibility',
        level: 'high',
      }
    );
  }
}
