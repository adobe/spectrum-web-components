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
 * Exhaustiveness check for a `switch` over a discriminated union. TypeScript
 * reports an error at the call site when a case is missing, because the
 * unhandled member is not assignable to `never`. At runtime it throws, so a
 * value that bypassed the types (for example from JavaScript) fails loudly.
 *
 * @example
 * ```typescript
 * switch (event.type) {
 *   case 'open':
 *     return open();
 *   case 'close':
 *     return close();
 *   default:
 *     return assertNever(event);
 * }
 * ```
 */
export function assertNever(value: never, message?: string): never {
  throw new TypeError(
    message ?? `Unhandled case: ${JSON.stringify(value) ?? String(value)}`
  );
}

/**
 * Narrows `value` to a finite number, or throws a `RangeError` that names it.
 * Use at a boundary where `NaN` or `Infinity` would otherwise flow silently
 * into layout, ARIA values, or arithmetic.
 */
export function assertFinite(
  value: unknown,
  name = 'value'
): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError(
      `Expected ${name} to be a finite number, got ${value}.`
    );
  }
}
