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

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  numberAttribute,
  parseNumericText,
  stringAttribute,
} from '../../attribute-converters.js';
import {
  clampProgressValue,
  progressFraction,
  progressPercent,
  sanitizeProgressRange,
} from '../../progress-range.js';

// What a numeric property can hold: numbers (including NaN and the
// infinities), numeric text in several formats, other text, and nullish.
const finite = fc.double({ noNaN: true, noDefaultInfinity: true });
const anyNumber = fc.double();
const numericText = finite.chain((n) =>
  fc.constantFrom(String(n), ` ${n} `, n.toExponential())
);
const junkText = fc.oneof(
  fc.constantFrom('', '  ', 'banana', 'Infinity', '-Infinity', 'NaN', '1px'),
  fc.string().filter((text) => !Number.isFinite(Number(text)))
);
const propertyValue = fc.oneof(
  anyNumber,
  numericText,
  junkText,
  fc.constant(null),
  fc.constant(undefined)
);

const same = (a: number, b: number): boolean => a === b;

describe('parseNumericText', () => {
  it('returns finite numbers and their text as the same number', () => {
    fc.assert(
      fc.property(finite, (n) => {
        expect(parseNumericText(n)).toBe(n);
        expect(same(parseNumericText(String(n)) as number, n)).toBe(true);
        expect(same(parseNumericText(` ${n}\n`) as number, n)).toBe(true);
      })
    );
  });

  it('returns non-numeric text and non-strings unchanged', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          junkText,
          fc.constant(null),
          fc.constant(undefined),
          anyNumber
        ),
        (value) => {
          expect(parseNumericText(value)).toBe(value);
        }
      )
    );
  });

  it('is idempotent', () => {
    fc.assert(
      fc.property(propertyValue, (value) => {
        const once = parseNumericText(value);
        expect(parseNumericText(once)).toBe(once);
      })
    );
  });
});

describe('numberAttribute', () => {
  it('parses present attributes like parseNumericText', () => {
    fc.assert(
      fc.property(fc.oneof(numericText, junkText), (text) => {
        expect(numberAttribute(1).fromAttribute?.(text)).toBe(
          parseNumericText(text)
        );
      })
    );
  });

  it('returns the removed value for a removed attribute', () => {
    fc.assert(
      fc.property(fc.oneof(finite, fc.constant(null)), (whenRemoved) => {
        expect(numberAttribute(whenRemoved).fromAttribute?.(null)).toBe(
          whenRemoved
        );
      })
    );
  });
});

describe('stringAttribute', () => {
  it('keeps any present attribute and resets a removed one', () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), (text, whenRemoved) => {
        const { fromAttribute } = stringAttribute(whenRemoved);
        expect(fromAttribute?.(text)).toBe(text);
        expect(fromAttribute?.(null)).toBe(whenRemoved);
      })
    );
  });
});

describe('progress range', () => {
  it('always yields a finite range with min <= max', () => {
    fc.assert(
      fc.property(propertyValue, propertyValue, (min, max) => {
        const range = sanitizeProgressRange(min, max);
        expect(Number.isFinite(range.min)).toBe(true);
        expect(Number.isFinite(range.max)).toBe(true);
        expect(range.min).toBeLessThanOrEqual(range.max);
      })
    );
  });

  it('uses 0 and 100 for non-finite bounds', () => {
    fc.assert(
      fc.property(junkText, junkText, (min, max) => {
        expect(sanitizeProgressRange(min, max)).toEqual({ min: 0, max: 100 });
      })
    );
  });

  it('does not depend on the order of two finite bounds', () => {
    fc.assert(
      fc.property(finite, finite, (a, b) => {
        expect(sanitizeProgressRange(a, b)).toEqual(
          sanitizeProgressRange(b, a)
        );
      })
    );
  });

  it('treats numeric text like the number', () => {
    fc.assert(
      fc.property(finite, finite, finite, (min, max, value) => {
        const range = sanitizeProgressRange(min, max);
        const textRange = sanitizeProgressRange(String(min), String(max));
        expect(same(textRange.min, range.min)).toBe(true);
        expect(same(textRange.max, range.max)).toBe(true);
        expect(
          same(
            clampProgressValue(String(value), range),
            clampProgressValue(value, range)
          )
        ).toBe(true);
      })
    );
  });

  it('clamps every value into the range', () => {
    fc.assert(
      fc.property(
        propertyValue,
        propertyValue,
        propertyValue,
        (min, max, v) => {
          const range = sanitizeProgressRange(min, max);
          const value = clampProgressValue(v, range);
          expect(value).toBeGreaterThanOrEqual(range.min);
          expect(value).toBeLessThanOrEqual(range.max);
        }
      )
    );
  });

  it('leaves values inside the range unchanged', () => {
    fc.assert(
      fc.property(
        finite,
        finite,
        fc.double({ min: 0, max: 1, noNaN: true }),
        (a, b, t) => {
          const range = sanitizeProgressRange(a, b);
          // `max - min` can overflow to Infinity, and Infinity * 0 is NaN.
          const inside = Math.min(
            range.max,
            Math.max(range.min, range.min * (1 - t) + range.max * t)
          );
          expect(same(clampProgressValue(inside, range), inside)).toBe(true);
        }
      )
    );
  });

  it('clamps monotonically', () => {
    fc.assert(
      fc.property(finite, finite, finite, finite, (a, b, x, y) => {
        const range = sanitizeProgressRange(a, b);
        const [low, high] = x <= y ? [x, y] : [y, x];
        expect(clampProgressValue(low, range)).toBeLessThanOrEqual(
          clampProgressValue(high, range)
        );
      })
    );
  });

  it('keeps the percentage in [0, 100], 0 at min and 100 at max', () => {
    fc.assert(
      fc.property(
        propertyValue,
        propertyValue,
        propertyValue,
        (min, max, v) => {
          const range = sanitizeProgressRange(min, max);
          // Known bug, fixed in #6982: a range wider than Number.MAX_VALUE
          // gives NaN (see the it.fails case below). Drop this precondition
          // once #6982 lands.
          fc.pre(Number.isFinite(range.max - range.min));
          const percent = progressPercent(clampProgressValue(v, range), range);
          expect(percent).toBeGreaterThanOrEqual(0);
          expect(percent).toBeLessThanOrEqual(100);
          expect(progressPercent(range.min, range)).toBe(0);
          if (range.max > range.min) {
            expect(progressPercent(range.max, range)).toBe(100);
          }
        }
      ),
      { examples: [[5, 5, 5]] }
    );
  });

  // Known bug, fixed in #6982: the span overflows to Infinity, so the
  // percentage is NaN. Remove `.fails` once #6982 lands.
  it.fails(
    'keeps the percentage finite for a range wider than Number.MAX_VALUE',
    () => {
      for (const [min, max] of [
        [-Number.MAX_VALUE, Number.MAX_VALUE],
        [-8.98128139290624e292, 1.797693134862315e308],
      ] as const) {
        const range = sanitizeProgressRange(min, max);
        expect(progressPercent(0, range)).toBeGreaterThanOrEqual(0);
        expect(progressPercent(range.max, range)).toBe(100);
      }
    }
  );

  it('gives fraction 0 for an empty range', () => {
    fc.assert(
      fc.property(finite, finite, (bound, value) => {
        const range = sanitizeProgressRange(bound, bound);
        expect(progressFraction(clampProgressValue(value, range), range)).toBe(
          0
        );
      })
    );
  });

  it('agrees with the percentage', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1e6, max: 1e6 }),
        fc.integer({ min: 1, max: 1e6 }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (min, span, t) => {
          const range = sanitizeProgressRange(min, min + span);
          const value = clampProgressValue(min + span * t, range);
          expect(progressPercent(value, range)).toBeCloseTo(
            progressFraction(value, range) * 100,
            9
          );
        }
      )
    );
  });
});
