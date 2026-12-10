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

import { parseNumericText } from './attribute-converters.js';

/** A sanitized `[min, max]` range with `min <= max`, both finite. */
export interface ProgressRange {
  readonly min: number;
  readonly max: number;
}

const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;
const DEFAULT_VALUE = 0;

/** `value` (or its numeric text) when finite, otherwise `fallback`. */
function finiteOr(value: unknown, fallback: number): number {
  const parsed = parseNumericText(value);
  return typeof parsed === 'number' && Number.isFinite(parsed)
    ? parsed
    : fallback;
}

/**
 * Sanitizes a progress range. A non-finite bound falls back to `0` (min) or
 * `100` (max), and reversed bounds are swapped, so the result always has
 * `min <= max`.
 *
 * @param minValue - The `min-value` property, as set.
 * @param maxValue - The `max-value` property, as set.
 */
export function sanitizeProgressRange(
  minValue: unknown,
  maxValue: unknown
): ProgressRange {
  const min = finiteOr(minValue, DEFAULT_MIN);
  const max = finiteOr(maxValue, DEFAULT_MAX);
  return { min: Math.min(min, max), max: Math.max(min, max) };
}

/**
 * Clamps a progress value into `range`. A non-finite value counts as `0`
 * before clamping.
 *
 * @param value - The `value` property, as set.
 * @param range - A range from {@link sanitizeProgressRange}.
 */
export function clampProgressValue(
  value: unknown,
  range: ProgressRange
): number {
  return Math.min(
    range.max,
    Math.max(range.min, finiteOr(value, DEFAULT_VALUE))
  );
}

/**
 * The position of `value` in `range` as a fraction, `0` for an empty range.
 *
 * @param value - A value from {@link clampProgressValue}.
 * @param range - A range from {@link sanitizeProgressRange}.
 */
export function progressFraction(value: number, range: ProgressRange): number {
  if (range.max === range.min) {
    return 0;
  }
  return (value - range.min) / (range.max - range.min);
}

/**
 * The position of `value` in `range` as a percentage clamped to `[0, 100]`.
 *
 * @param value - A value from {@link clampProgressValue}.
 * @param range - A range from {@link sanitizeProgressRange}.
 */
export function progressPercent(value: number, range: ProgressRange): number {
  return Math.min(100, Math.max(0, progressFraction(value, range) * 100));
}
