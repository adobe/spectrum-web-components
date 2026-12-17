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

import type { SWCWarningCode } from './warning-codes.js';

export type { SWCWarningCode } from './warning-codes.js';

/**
 * Options for `warnIf()`: the `window.__swc.warn` options plus a required,
 * stable warning `code`.
 */
export type DevWarningOptions = SWCWarningOptions & { code: SWCWarningCode };

/**
 * The single place "warn in development" lives: the `DEBUG` gate plus the
 * `window.__swc.warn` call. Every public helper below computes its own
 * predicate and message, then defers the actual emit to this primitive, so
 * there is one source of truth for how a warning is gated and dispatched.
 *
 * Note: this deliberately does **not** include the
 * `process.env.NODE_ENV === 'production'` guard. That guard must stay in each
 * public helper so a bundler can dead-code-eliminate the message construction
 * inside that function for production builds; centralizing it here would leave
 * each caller's message-building in the production bundle. For the same
 * reason, every call site wraps its helper calls in
 * `if (process.env.NODE_ENV !== 'production') { ... }`, so the message text
 * and warning codes it passes are removed from production builds too
 * (`swc/require-dev-guard` enforces this).
 *
 * @param element - The component instance the warning is attributed to.
 * @param message - The warning message.
 * @param url - Documentation URL for the component.
 * @param options - Passed through to `window.__swc.warn`.
 */
function emitWarning(
  element: HTMLElement,
  message: string,
  url: string,
  options?: SWCWarningOptions
): void {
  if (!window.__swc?.DEBUG) {
    return;
  }
  window.__swc.warn(element, message, url, options);
}

/**
 * Whether dev-mode validation is active: `false` in production builds and in
 * non-browser (SSR) environments, otherwise mirrors `window.__swc.DEBUG`.
 *
 * Use this to guard the *call site* of a warning whose condition or message is
 * expensive to compute (for example a DOM traversal), so that work is skipped
 * entirely when validation is off:
 *
 * ```ts
 * if (isDebug()) {
 *   this.warnAboutExpensiveThing(); // only traverses the DOM when validation runs
 * }
 * ```
 *
 * For cheap conditions, call `warnIf`/`validateEnum` directly; they already
 * gate internally. This helper exists only to avoid paying call-site argument
 * cost in the expensive cases. It checks `process.env.NODE_ENV` first so a
 * bundler can dead-code-eliminate the guarded block in production, matching the
 * other helpers in this file, and short-circuits when `window` is undefined so
 * it is safe to call during server-side rendering.
 */
export function isDebug(): boolean {
  if (process.env.NODE_ENV === 'production') {
    return false;
  }
  if (typeof window === 'undefined') {
    return false;
  }
  return Boolean(window.__swc?.DEBUG);
}

/**
 * The attribute Lit observes for `property` on `element`, as Lit derives it:
 * the `attribute` option when it is a string, otherwise the lowercased
 * property name. Falls back to the property name for a property that has no
 * attribute or isn't a reactive property.
 */
function attributeNameOf(element: HTMLElement, property: string): string {
  const declaration = (
    element.constructor as {
      elementProperties?: Map<PropertyKey, { attribute?: boolean | string }>;
    }
  ).elementProperties?.get(property);
  if (!declaration || declaration.attribute === false) {
    return property;
  }
  return typeof declaration.attribute === 'string'
    ? declaration.attribute
    : property.toLowerCase();
}

/**
 * Warns when the value of an enum-like property is not one of `valid`. Covers
 * union-type/enum property validation (e.g. `variant`, `size`), including
 * numeric enums such as a numeric `size` or heading `level`. The warning code
 * is `SWC-ENUM-INVALID`.
 *
 * `property` must be a public property of `element`, and every entry in
 * `valid` must be a value of that property's type, so a typo in the property
 * name or a list for another property fails type-checking. The warning names
 * the attribute that Lit derives from the property's declaration.
 *
 * @param element - The component instance the warning is attributed to.
 * @param check - The enum check to perform.
 * @param check.property - The property to check.
 * @param check.value - The value to check. Defaults to `element[property]`.
 *   Pass it when the value to check differs from what the getter returns, for
 *   example a backing field or numeric text parsed with `parseNumericText`.
 * @param check.valid - The allowed values.
 * @param check.url - Documentation URL for the component.
 * @param check.options - Passed through to `window.__swc.warn`.
 *
 * @example
 * ```typescript
 * validateEnum(this, {
 *   property: 'variant',
 *   valid: BADGE_VARIANTS,
 *   url: componentDocsHref(this.localName),
 * });
 * ```
 */
export function validateEnum<E extends HTMLElement, K extends keyof E & string>(
  element: E,
  check: {
    property: K;
    value?: unknown;
    valid: readonly E[K][];
    url: string;
    options?: Omit<SWCWarningOptions, 'code'>;
  }
): void {
  if (process.env.NODE_ENV === 'production') {
    return;
  }
  const { property, valid, url, options } = check;
  const value = 'value' in check ? check.value : element[property];
  if ((valid as readonly unknown[]).includes(value)) {
    return;
  }
  const attribute = attributeNameOf(element, property);
  emitWarning(
    element,
    `<${element.localName}> expects "${attribute}" to be one of: ${valid.join(', ')}. Received "${value}".`,
    url,
    {
      issues: [`${attribute}="${value}"`],
      code: 'SWC-ENUM-INVALID',
      subject: `${attribute}=${String(value)}`,
      ...options,
    }
  );
}

/**
 * Warns when `condition` is true. The general-purpose validation primitive:
 * covers required properties, conditionally required properties, mutually
 * exclusive/no-effect property combinations, and any component-specific
 * quirk that doesn't fit the other helpers here.
 *
 * Pick the `code` from `SWCWarningCode` that names the class of problem. When
 * one element can raise the same code for more than one reason, set
 * `subject` (for example the attribute name) so the warnings don't collapse
 * into one.
 *
 * @param element - The component instance the warning is attributed to.
 * @param condition - Warn when this is true.
 * @param message - The warning message.
 * @param url - Documentation URL for the component.
 * @param options - The warning `code`, plus options passed through to
 *   `window.__swc.warn`.
 */
export function warnIf(
  element: HTMLElement,
  condition: boolean,
  message: string,
  url: string,
  options: DevWarningOptions
): void {
  if (process.env.NODE_ENV === 'production') {
    return;
  }
  if (!condition) {
    return;
  }
  emitWarning(element, message, url, options);
}

/**
 * Warns when a slot has no assigned nodes. Covers required-slot validation.
 * The warning code is `SWC-SLOT-REQUIRED`.
 *
 * @param element - The component instance the warning is attributed to.
 * @param slot - The slot element to check (`null`/`undefined` counts as empty).
 * @param slotName - The slot's `name` attribute (or `"default"`), for the message.
 * @param url - Documentation URL for the component.
 * @param options - Passed through to `window.__swc.warn`.
 */
export function validateRequiredSlot(
  element: HTMLElement,
  slot: HTMLSlotElement | null | undefined,
  slotName: string,
  url: string,
  options?: Omit<SWCWarningOptions, 'code'>
): void {
  if (process.env.NODE_ENV === 'production') {
    return;
  }
  const isEmpty = !slot || slot.assignedNodes({ flatten: true }).length === 0;
  if (!isEmpty) {
    return;
  }
  emitWarning(
    element,
    `<${element.localName}> requires content in the "${slotName}" slot.`,
    url,
    { code: 'SWC-SLOT-REQUIRED', subject: slotName, ...options }
  );
}

/**
 * Warns for each assigned element in `slot` whose tag name is not in
 * `allowedTagNames`. Covers allowed-children slot validation (e.g. a heading
 * slot that only accepts `<h2>`-`<h6>`). The warning code is
 * `SWC-SLOT-CHILD-NOT-ALLOWED`.
 *
 * @param element - The component instance the warning is attributed to.
 * @param slot - The slot element to check.
 * @param allowedTagNames - Allowed tag names (case-insensitive, e.g. `['h2', 'h3']`).
 * @param slotName - The slot's `name` attribute (or `"default"`), for the message.
 * @param url - Documentation URL for the component.
 * @param options - Passed through to `window.__swc.warn`.
 */
export function validateAllowedChildren(
  element: HTMLElement,
  slot: HTMLSlotElement | null | undefined,
  allowedTagNames: readonly string[],
  slotName: string,
  url: string,
  options?: Omit<SWCWarningOptions, 'code'>
): void {
  if (process.env.NODE_ENV === 'production') {
    return;
  }
  if (!slot) {
    return;
  }
  const allowed = allowedTagNames.map((tag) => tag.toUpperCase());
  const allowedList = allowedTagNames.map((tag) => `<${tag}>`).join(', ');
  for (const el of slot.assignedElements()) {
    if (!allowed.includes(el.tagName)) {
      emitWarning(
        element,
        `<${element.localName}> "${slotName}" slot received a <${el.tagName.toLowerCase()}> element. Only ${allowedList} elements are allowed.`,
        url,
        {
          issues: [`${slotName} slot: <${el.tagName.toLowerCase()}>`],
          code: 'SWC-SLOT-CHILD-NOT-ALLOWED',
          subject: `${slotName}:${el.tagName.toLowerCase()}`,
          ...options,
        }
      );
    }
  }
}

/**
 * Warns when `value` is a number that isn't finite (`NaN` or an infinity), so
 * a computation that went wrong at a numeric boundary shows up in development
 * instead of as a silently broken layout. Only warns; the caller keeps its
 * own handling of the value. The warning code is `SWC-VALUE-NOT-FINITE`.
 *
 * @param element - The component instance the warning is attributed to.
 * @param name - The name of the value, for the message, such as `"value"`.
 * @param value - The number to check.
 * @param url - Documentation URL for the component.
 */
export function validateFinite(
  element: HTMLElement,
  name: string,
  value: number,
  url: string
): void {
  if (process.env.NODE_ENV === 'production') {
    return;
  }
  if (Number.isFinite(value)) {
    return;
  }
  emitWarning(
    element,
    `<${element.localName}> computed a non-finite "${name}": ${value}.`,
    url,
    {
      code: 'SWC-VALUE-NOT-FINITE',
      subject: name,
      issues: [`${name}=${value}`],
    }
  );
}
