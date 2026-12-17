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

import { clampPercent, type Percent } from './branded-numbers.js';

/**
 * A non-empty numeric range for normalization.
 *
 * Precondition (checked by {@link toNormalized} and {@link fromNormalized}):
 * `min` and `max` are finite and `min < max`. An empty range (`min === max`)
 * has no normalized form, because the division by `max - min` would be a
 * division by zero.
 */
export interface NormalizationRange {
  readonly min: number;
  readonly max: number;
}

/**
 * Throws a `RangeError` unless `range` satisfies the
 * {@link NormalizationRange} precondition.
 */
export function assertNormalizationRange(range: NormalizationRange): void {
  const { min, max } = range;
  if (!Number.isFinite(min) || !Number.isFinite(max) || !(min < max)) {
    throw new RangeError(
      `normalization: expected finite min < max, got min=${min}, max=${max}.`
    );
  }
}

/**
 * Maps `value` from `[min, max]` to `[0, 1]`, as a slider maps a value to a
 * track position. Values outside the range are clamped first.
 *
 * Contract (proved with Z3 and property-tested in `gen2/formal`): the result
 * is in `[0, 1]`, the mapping is monotonic, and
 * `fromNormalized(toNormalized(v)) === v` for `v` in `[min, max]` (up to
 * floating-point rounding).
 *
 * @param value - The value to map. `NaN` returns `NaN`.
 * @param range - The range. Must satisfy the {@link NormalizationRange} precondition.
 * @throws {RangeError} When `range` violates the precondition.
 */
export function toNormalized(value: number, range: NormalizationRange): number {
  assertNormalizationRange(range);
  const { min, max } = range;
  const clamped = Math.min(max, Math.max(min, value));
  const span = max - min;
  // A span wider than `Number.MAX_VALUE` overflows to `Infinity`, and
  // `Infinity / Infinity` is `NaN`. Halving every term keeps the ratio.
  const fraction = Number.isFinite(span)
    ? (clamped - min) / span
    : (clamped / 2 - min / 2) / (max / 2 - min / 2);
  return Math.min(1, Math.max(0, fraction));
}

/**
 * Maps a normalized position in `[0, 1]` back to `[min, max]`. Positions
 * outside `[0, 1]` are clamped first.
 *
 * @param normalized - The position to map. `NaN` returns `NaN`.
 * @param range - The range. Must satisfy the {@link NormalizationRange} precondition.
 * @throws {RangeError} When `range` violates the precondition.
 */
export function fromNormalized(
  normalized: number,
  range: NormalizationRange
): number {
  assertNormalizationRange(range);
  const { min, max } = range;
  const position = Math.min(1, Math.max(0, normalized));
  const span = max - min;
  // See `toNormalized` for the overflow of a span wider than `Number.MAX_VALUE`.
  const value = Number.isFinite(span)
    ? min + position * span
    : 2 * (min / 2 + position * (max / 2 - min / 2));
  return Math.min(max, Math.max(min, value));
}

/**
 * The position of `value` in `[min, max]` as a {@link Percent}, for a progress
 * fill. Unlike {@link toNormalized}, an empty range (`min === max`) is allowed
 * and reads as `0`.
 *
 * @param value - The value. Clamped to the range first.
 * @param range - Finite bounds with `min <= max`.
 * @throws {RangeError} When the bounds are not finite with `min <= max`, or
 *   when `value` is `NaN`.
 */
export function percentOfRange(
  value: number,
  range: NormalizationRange
): Percent {
  if (range.min === range.max && Number.isFinite(range.min)) {
    return clampPercent(0);
  }
  return clampPercent(toNormalized(value, range) * 100);
}
