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
 * Property tests for the range normalization kernel and the branded number
 * constructors. The Z3 proof of the normalization algebra is in
 * `kernels.z3.test.ts`.
 */

import fc from 'fast-check';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  clampNumber,
  clampPercent,
  isHueDegrees,
  isPercent,
  toHueDegrees,
  toPercent,
} from '@adobe/spectrum-wc-core/utils/branded-numbers.js';
import {
  fromNormalized,
  type NormalizationRange,
  percentOfRange,
  toNormalized,
} from '@adobe/spectrum-wc-core/utils/range-normalization.js';

import { FC_PARAMS } from './helpers.js';

const finite = fc.double({ min: -1e12, max: 1e12, noNaN: true });
const anyNumber = fc.oneof(
  finite,
  fc.double(),
  fc.constantFrom(Number.MAX_VALUE, -Number.MAX_VALUE)
);

/** Ranges with `min < max`, the precondition of the kernel. */
const range: fc.Arbitrary<NormalizationRange> = fc
  .tuple(
    fc.oneof(finite, fc.constantFrom(-Number.MAX_VALUE)),
    fc.oneof(finite, fc.constantFrom(Number.MAX_VALUE))
  )
  .filter(([a, b]) => a !== b)
  .map(([a, b]) => ({ min: Math.min(a, b), max: Math.max(a, b) }));

describe('toNormalized and fromNormalized', () => {
  it('maps every value into [0, 1]', () => {
    fc.assert(
      fc.property(range, anyNumber, (r, v) => {
        const n = toNormalized(v, r);
        return Number.isNaN(v) ? Number.isNaN(n) : n >= 0 && n <= 1;
      }),
      FC_PARAMS
    );
  });

  it('is monotonic', () => {
    fc.assert(
      fc.property(range, finite, finite, (r, a, b) => {
        const [low, high] = a <= b ? [a, b] : [b, a];
        return toNormalized(low, r) <= toNormalized(high, r);
      }),
      FC_PARAMS
    );
  });

  it('maps every position back into [min, max]', () => {
    fc.assert(
      fc.property(range, anyNumber, (r, t) => {
        const v = fromNormalized(t, r);
        return Number.isNaN(t) ? Number.isNaN(v) : v >= r.min && v <= r.max;
      }),
      FC_PARAMS
    );
  });

  it('round-trips values inside the range', () => {
    fc.assert(
      fc.property(
        range.chain((r) =>
          fc.tuple(
            fc.constant(r),
            fc.double({ min: r.min, max: r.max, noNaN: true })
          )
        ),
        ([r, v]) => {
          const back = fromNormalized(toNormalized(v, r), r);
          // Relative to the span, as the Z3 proof is exact only over reals.
          const span = r.max / 2 - r.min / 2;
          return Math.abs(back / 2 - v / 2) <= 1e-12 * span + 1e-300;
        }
      ),
      FC_PARAMS
    );
  });

  it('rejects an empty or invalid range', () => {
    for (const r of [
      { min: 1, max: 1 },
      { min: 2, max: 1 },
      { min: Number.NaN, max: 1 },
      { min: 0, max: Number.POSITIVE_INFINITY },
    ]) {
      assert.throws(() => toNormalized(0, r), RangeError);
      assert.throws(() => fromNormalized(0, r), RangeError);
    }
  });
});

describe('percentOfRange', () => {
  it('is a Percent for every finite value, and 0 for an empty range', () => {
    fc.assert(
      fc.property(finite, finite, finite, (a, b, v) => {
        const r = { min: Math.min(a, b), max: Math.max(a, b) };
        const percent = percentOfRange(v, r);
        return isPercent(percent) && (a !== b || percent === 0);
      }),
      FC_PARAMS
    );
  });
});

describe('branded number constructors', () => {
  it('clampPercent returns a Percent for every non-NaN number', () => {
    fc.assert(
      fc.property(fc.double({ noNaN: true }), (v) =>
        isPercent(clampPercent(v))
      ),
      FC_PARAMS
    );
    assert.throws(() => clampPercent(Number.NaN), RangeError);
  });

  it('toPercent accepts exactly the values in [0, 100]', () => {
    fc.assert(
      fc.property(fc.double(), (v) => {
        const ok = Number.isFinite(v) && v >= 0 && v <= 100;
        try {
          return toPercent(v) === v && ok;
        } catch (error) {
          return error instanceof RangeError && !ok;
        }
      }),
      FC_PARAMS
    );
  });

  it('toHueDegrees wraps every finite angle into [0, 360)', () => {
    fc.assert(
      fc.property(fc.double({ noNaN: true, noDefaultInfinity: true }), (d) => {
        const hue = toHueDegrees(d);
        if (!isHueDegrees(hue)) {
          return false;
        }
        // The same angle: the difference is a whole number of turns.
        const turns = (d - hue) / 360;
        return Math.abs(d) > 1e12 || Math.abs(turns - Math.round(turns)) < 1e-6;
      }),
      FC_PARAMS
    );
    assert.equal(toHueDegrees(-30), 330);
    assert.equal(toHueDegrees(360), 0);
    // Known bug F5, see the agent-reliability audit: `ColorController.hue`
    // can be NaN, which is why it is not typed `HueDegrees` yet.
    assert.throws(() => toHueDegrees(Number.NaN), RangeError);
  });

  it('clampNumber stays in the bounds and is the identity inside them', () => {
    fc.assert(
      fc.property(finite, finite, fc.double({ noNaN: true }), (a, b, v) => {
        const r = { min: Math.min(a, b), max: Math.max(a, b) };
        const out = clampNumber(v, r);
        return (
          out >= r.min && out <= r.max && (v < r.min || v > r.max || out === v)
        );
      }),
      FC_PARAMS
    );
    assert.throws(() => clampNumber(Number.NaN, { min: 0, max: 1 }));
    assert.throws(() => clampNumber(0, { min: 1, max: 0 }));
  });
});
