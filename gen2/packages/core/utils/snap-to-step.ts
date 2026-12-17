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
 * A closed range with a step grid anchored at `min`.
 *
 * Preconditions (checked by {@link snapToStep}): `min` and `max` are finite,
 * `min <= max`, and `step` is finite and greater than zero.
 */
export interface StepRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

// Tolerance for the floating-point error of `(value - min) / step`. For
// example `(0.3 - 0) / 0.1` is `2.9999999999999996`, which is on the grid.
const RATIO_EPSILON = 1e-9;

/** Number of decimal digits in the shortest round-trip form of `value`. */
function decimalPlaces(value: number): number {
  const [mantissa = '', exponent = '0'] = String(value)
    .toLowerCase()
    .split('e');
  const fraction = mantissa.split('.')[1] ?? '';
  return Math.max(0, fraction.length - Number(exponent));
}

/**
 * Rounds away the binary floating-point noise of `min + k * step`, so that
 * `snapToStep(0.3, { min: 0, max: 1, step: 0.1 })` is `0.3`, not
 * `0.30000000000000004`.
 */
function roundToGridPrecision(value: number, range: StepRange): number {
  const digits = Math.min(
    100,
    Math.max(decimalPlaces(range.min), decimalPlaces(range.step))
  );
  return Number(value.toFixed(digits));
}

/**
 * Throws a `RangeError` unless `range` satisfies the {@link StepRange}
 * preconditions.
 */
export function assertStepRange(range: StepRange): void {
  const { min, max, step } = range;
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    throw new RangeError(
      `snapToStep: expected finite min <= max, got min=${min}, max=${max}.`
    );
  }
  if (!Number.isFinite(step) || step <= 0) {
    throw new RangeError(
      `snapToStep: expected a finite step > 0, got step=${step}.`
    );
  }
}

/**
 * Snaps `value` to the step grid `min + k * step` inside `[min, max]`.
 *
 * This is the shared kernel for numeric inputs with a step (number field,
 * slider, color slider, color area). Its contract is proved with Z3 and
 * property-tested in `gen2/formal`:
 *
 * 1. Range: the result is in `[min, max]`.
 * 2. Grid: the result is `min + k * step` for an integer `k` (up to
 *    floating-point rounding at the precision of `min` and `step`).
 * 3. Nearest: the result is the grid point in `[min, max]` nearest to the
 *    clamped value. A tie between two grid points goes to the upper one.
 * 4. Upper bound: when the nearest grid point is above `max`, the result is the
 *    last grid point at or below `max`, so it never exceeds `max`.
 * 5. Idempotent and monotonic: `snap(snap(x)) === snap(x)`, and `x <= y`
 *    implies `snap(x) <= snap(y)`.
 *
 * `NaN` returns `NaN`, and `Infinity`/`-Infinity` snap like `max`/`min`.
 * When `(max - min) / step` is above `Number.MAX_SAFE_INTEGER`, the grid is
 * finer than a double can count, and the result is the clamped value.
 * Callers decide what an empty or invalid input means.
 *
 * @param value - The value to snap.
 * @param range - The range and step. Must satisfy the {@link StepRange} preconditions.
 * @returns The snapped value.
 * @throws {RangeError} When `range` violates the preconditions.
 *
 * @example
 * ```typescript
 * snapToStep(-5, { min: -10, max: -1, step: 2 }); // -4 (grid -10, -8, ..., -2)
 * snapToStep(10, { min: 1, max: 10, step: 2 }); // 9 (the last grid point <= 10)
 * snapToStep(0.25, { min: 0, max: 1, step: 0.1 }); // 0.3 (a tie goes up)
 * ```
 */
export function snapToStep(value: number, range: StepRange): number {
  assertStepRange(range);
  if (Number.isNaN(value)) {
    return Number.NaN;
  }
  const { min, max, step } = range;
  const clamped = Math.min(max, Math.max(min, value));
  if (!((max - min) / step <= Number.MAX_SAFE_INTEGER)) {
    return clamped;
  }
  const ratio = (clamped - min) / step;
  // Nearest grid index, with a tie going up.
  const nearestIndex = Math.floor(ratio + 0.5 + RATIO_EPSILON);
  let snapped = roundToGridPrecision(min + nearestIndex * step, range);
  if (snapped > max) {
    let lastIndex = Math.floor((max - min) / step + RATIO_EPSILON);
    snapped = roundToGridPrecision(min + lastIndex * step, range);
    // The epsilon picks the grid point above `max` when `max` is less than
    // RATIO_EPSILON steps below it; take the one below.
    while (snapped > max && lastIndex > 0) {
      lastIndex -= 1;
      snapped = roundToGridPrecision(min + lastIndex * step, range);
    }
  }
  return snapped;
}
