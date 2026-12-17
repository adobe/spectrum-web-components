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
 * Branded numbers: a `number` that carries a checked invariant in its type.
 * The only way to get one is a checked constructor below, so a value typed
 * `Percent` has been checked to be finite and in `[0, 100]`. Brands are
 * erased at runtime and are plain numbers for every consumer.
 */

declare const brand: unique symbol;

/** A `T` that carries the compile-time tag `Name`. */
export type Branded<T, Name extends string> = T & { readonly [brand]: Name };

/** A finite number in `[0, 100]`. */
export type Percent = Branded<number, 'Percent'>;

/** A finite hue angle in `[0, 360)`. */
export type HueDegrees = Branded<number, 'HueDegrees'>;

/** A finite number known to lie inside the range it was clamped to. */
export type ClampedNumber = Branded<number, 'ClampedNumber'>;

/** Whether `value` is a finite number in `[0, 100]`. */
export function isPercent(value: unknown): value is Percent {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
  );
}

/** Narrows `value` to {@link Percent}, or throws a `RangeError`. */
export function assertPercent(value: unknown): asserts value is Percent {
  if (!isPercent(value)) {
    throw new RangeError(`Expected a percent in [0, 100], got ${value}.`);
  }
}

/**
 * Checked constructor: returns `value` as a {@link Percent}.
 *
 * @throws {RangeError} When `value` is not a finite number in `[0, 100]`.
 */
export function toPercent(value: number): Percent {
  assertPercent(value);
  return value;
}

/**
 * Clamps `value` into `[0, 100]`. `Infinity` and `-Infinity` clamp to the
 * bounds.
 *
 * @throws {RangeError} When `value` is `NaN`, which has no place in the range.
 */
export function clampPercent(value: number): Percent {
  if (Number.isNaN(value)) {
    throw new RangeError('Expected a number to clamp to a percent, got NaN.');
  }
  return toPercent(Math.min(100, Math.max(0, value)));
}

/** Whether `value` is a finite hue angle in `[0, 360)`. */
export function isHueDegrees(value: unknown): value is HueDegrees {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value < 360
  );
}

/** Narrows `value` to {@link HueDegrees}, or throws a `RangeError`. */
export function assertHueDegrees(value: unknown): asserts value is HueDegrees {
  if (!isHueDegrees(value)) {
    throw new RangeError(`Expected a hue in [0, 360), got ${value}.`);
  }
}

/**
 * Checked constructor: wraps a finite angle into `[0, 360)`, so `-30` is
 * `330` and `360` is `0`.
 *
 * `ColorController.hue` stays typed `number`, because it returns `NaN` for
 * achromatic colors (known bug F5, see the agent-reliability audit). Fixing F5
 * is the point at which it can return `HueDegrees`.
 *
 * @throws {RangeError} When `degrees` is not finite.
 */
export function toHueDegrees(degrees: number): HueDegrees {
  if (!Number.isFinite(degrees)) {
    throw new RangeError(`Expected a finite hue angle, got ${degrees}.`);
  }
  const hue = ((degrees % 360) + 360) % 360;
  assertHueDegrees(hue);
  return hue;
}

/**
 * Checked constructor: clamps `value` into `[min, max]`.
 *
 * @throws {RangeError} When `value` is `NaN`, or when the bounds are not
 *   finite with `min <= max`.
 */
export function clampNumber(
  value: number,
  range: { readonly min: number; readonly max: number }
): ClampedNumber {
  const { min, max } = range;
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    throw new RangeError(
      `Expected finite bounds with min <= max, got min=${min}, max=${max}.`
    );
  }
  if (Number.isNaN(value)) {
    throw new RangeError('Expected a number to clamp, got NaN.');
  }
  return Math.min(max, Math.max(min, value)) as ClampedNumber;
}
