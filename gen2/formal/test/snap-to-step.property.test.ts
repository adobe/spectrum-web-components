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
 * Property tests for the `snapToStep` kernel. The Z3 proof of the same
 * contract over exact integer and real arithmetic is in
 * `kernels.z3.test.ts`; these properties check the shipped
 * floating-point implementation.
 */

import fc from 'fast-check';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  snapToStep,
  type StepRange,
} from '@adobe/spectrum-wc-core/utils/snap-to-step.js';

import { FC_PARAMS, legacyValidateInput } from './helpers.js';

/** Grid tolerance, in steps, for floating-point steps such as `0.1`. */
const GRID_TOLERANCE = 1e-6;

const decimalStep = fc.constantFrom(0.001, 0.01, 0.1, 0.25, 0.5, 1, 2, 5, 10);
const bound = fc.double({ min: -1e6, max: 1e6, noNaN: true });

/** Ranges with decimal steps and bounds, the shape real inputs have. */
const decimalRange: fc.Arbitrary<StepRange> = fc
  .tuple(bound, fc.double({ min: 0, max: 1e6, noNaN: true }), decimalStep)
  .map(([min, width, step]) => ({
    min: Math.round(min * 1000) / 1000,
    max: Math.round((min + width) * 1000) / 1000,
    step,
  }))
  .filter(({ min, max }) => min <= max);

/** Small integer ranges, including negative ones (the F1 domain). */
const integerRange: fc.Arbitrary<StepRange> = fc
  .tuple(
    fc.integer({ min: -50, max: 50 }),
    fc.integer({ min: 0, max: 60 }),
    fc.integer({ min: 1, max: 12 })
  )
  .map(([min, width, step]) => ({ min, max: min + width, step }));

/**
 * Ranges whose `max` sits a hair below a grid point, where the grid tolerance
 * decides, with steps from tiny to huge.
 */
const edgeRange: fc.Arbitrary<StepRange> = fc
  .tuple(
    fc.integer({ min: -1000, max: 1000 }),
    fc.integer({ min: 1, max: 1000 }),
    fc.constantFrom(1e-12, 1e-9, 0.001, 1, 1e9, 1e12),
    fc.constantFrom(0, 1e-12, 1e-10, 1e-9, 1e-6)
  )
  .map(([minSteps, steps, step, gap]) => {
    const min = minSteps * step;
    return { min, max: min + (steps - gap) * step, step };
  })
  .filter(({ min, max }) => Number.isFinite(max) && min <= max);

const value = fc.oneof(
  fc.double({ min: -2e6, max: 2e6, noNaN: true }),
  fc.integer({ min: -100, max: 100 }),
  fc.constantFrom(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY)
);

/**
 * A range with values that exercise it: anywhere in or around the range, and
 * near grid points and midpoints, where rounding and ties are decided.
 */
const withValues = (
  range: fc.Arbitrary<StepRange>,
  count: number
): fc.Arbitrary<[StepRange, number[]]> =>
  range.chain((r) => {
    const steps = Math.floor((r.max - r.min) / r.step);
    const nearGrid = fc
      .tuple(
        fc.integer({ min: -1, max: steps + 1 }),
        fc.oneof(
          fc.constantFrom(0, 0.5, 0.49, 0.51, 0.4999, 0.5001),
          fc.double({ min: 0, max: 1, noNaN: true })
        )
      )
      .map(([index, offset]) => r.min + (index + offset) * r.step);
    const inRange = fc.double({ min: r.min, max: r.max, noNaN: true });
    return fc.tuple(
      fc.constant(r),
      fc.array(fc.oneof(nearGrid, inRange, value), {
        minLength: count,
        maxLength: count,
      })
    );
  });

const gridIndex = (out: number, { min, step }: StepRange): number =>
  (out - min) / step;

const isOnGrid = (out: number, range: StepRange): boolean => {
  const index = gridIndex(out, range);
  return Math.abs(index - Math.round(index)) <= GRID_TOLERANCE;
};

describe('snapToStep', () => {
  for (const [name, range, checkNearest] of [
    ['decimal ranges', decimalRange, true],
    ['integer ranges', integerRange, true],
    // Within the grid tolerance of `max`, "nearest" can't be judged in
    // floating point; the other properties still hold.
    ['edge ranges', edgeRange, false],
  ] as const) {
    describe(name, () => {
      it('stays in [min, max]', () => {
        fc.assert(
          fc.property(withValues(range, 1), ([r, [x]]) => {
            const out = snapToStep(x, r);
            return out >= r.min && out <= r.max;
          }),
          FC_PARAMS
        );
      });

      it('lands on the grid anchored at min', () => {
        fc.assert(
          fc.property(withValues(range, 1), ([r, [x]]) =>
            isOnGrid(snapToStep(x, r), r)
          ),
          FC_PARAMS
        );
      });

      it('is idempotent', () => {
        fc.assert(
          fc.property(withValues(range, 1), ([r, [x]]) => {
            const once = snapToStep(x, r);
            return snapToStep(once, r) === once;
          }),
          FC_PARAMS
        );
      });

      it('is monotonic', () => {
        fc.assert(
          fc.property(withValues(range, 2), ([r, [a, b]]) => {
            const [low, high] = a <= b ? [a, b] : [b, a];
            return snapToStep(low, r) <= snapToStep(high, r);
          }),
          FC_PARAMS
        );
      });

      it('returns the nearest in-range grid point, ties up', (t) => {
        if (!checkNearest) {
          t.skip('not judged within the grid tolerance of max');
          return;
        }
        fc.assert(
          fc.property(withValues(range, 1), ([r, [x]]) => {
            const out = snapToStep(x, r);
            const clamped = Math.min(r.max, Math.max(r.min, x));
            const distance = Math.abs(out - clamped);
            const slack = GRID_TOLERANCE * r.step;
            // No in-range neighbor on the grid is clearly nearer, and a
            // neighbor at exactly the same distance (a tie) is not above the
            // result. Within the slack the float inputs can't say which grid
            // point is nearer; the Z3 proof covers exact ties.
            for (const neighbor of [out - r.step, out + r.step]) {
              if (neighbor < r.min - slack || neighbor > r.max + slack) {
                continue;
              }
              const other = Math.abs(neighbor - clamped);
              if (other < distance - slack) {
                return false;
              }
              if (other === distance && neighbor > out) {
                return false;
              }
            }
            return distance <= r.step + slack;
          }),
          FC_PARAMS
        );
      });
    });
  }

  it('is exact for decimal steps', () => {
    assert.equal(snapToStep(0.3, { min: 0, max: 1, step: 0.1 }), 0.3);
    assert.equal(snapToStep(0.25, { min: 0, max: 1, step: 0.1 }), 0.3);
    assert.equal(snapToStep(0.7, { min: 0.1, max: 1, step: 0.2 }), 0.7);
  });

  it('snaps negative ranges inside the range (F1 inputs)', () => {
    assert.equal(snapToStep(-10, { min: -6, max: -6, step: 1 }), -6);
    assert.equal(snapToStep(-5, { min: -10, max: -1, step: 2 }), -4);
    assert.equal(snapToStep(-3, { min: -10, max: 100, step: 3 }), -4);
  });

  it('never exceeds max: the last grid point at or below max wins', () => {
    assert.equal(snapToStep(10, { min: 1, max: 10, step: 2 }), 9);
    assert.equal(snapToStep(9.9, { min: 0, max: 10, step: 4 }), 8);
  });

  it('stays on the grid when max is a hair below a grid point', () => {
    assert.equal(
      snapToStep(0.9999999999, { min: 0, max: 0.9999999999, step: 1 }),
      0
    );
    assert.equal(
      snapToStep(999_999_999, { min: 0, max: 999_999_999, step: 1e9 }),
      0
    );
  });

  it('returns the clamped value when the grid is finer than a double', () => {
    const range = { min: 0, max: 1, step: Number.MIN_VALUE };
    assert.equal(snapToStep(0.5, range), 0.5);
    assert.equal(snapToStep(2, range), 1);
  });

  it('passes NaN through and clamps infinities', () => {
    const range = { min: -1, max: 1, step: 0.5 };
    assert.ok(Number.isNaN(snapToStep(Number.NaN, range)));
    assert.equal(snapToStep(Number.POSITIVE_INFINITY, range), 1);
    assert.equal(snapToStep(Number.NEGATIVE_INFINITY, range), -1);
  });

  it('rejects ranges that break the preconditions', () => {
    for (const range of [
      { min: 1, max: 0, step: 1 },
      { min: 0, max: 1, step: 0 },
      { min: 0, max: 1, step: -1 },
      { min: Number.NaN, max: 1, step: 1 },
      { min: 0, max: Number.POSITIVE_INFINITY, step: 1 },
      { min: 0, max: 1, step: Number.NaN },
    ]) {
      assert.throws(() => snapToStep(0, range), RangeError);
    }
  });

  // Known bug F1, see the agent-reliability audit: the gen1 algorithm
  // breaks the range property for negative ranges. This test proves the
  // property test would have caught it; it does not test shipped gen2 code.
  it('finds the gen1 F1 counterexample (known bug F1)', () => {
    const details = fc.check(
      fc.property(integerRange, fc.integer({ min: -100, max: 100 }), (r, x) => {
        const out = legacyValidateInput(x, r);
        return out >= r.min && out <= r.max;
      }),
      { ...FC_PARAMS, numRuns: 2000 }
    );
    assert.equal(details.failed, true, 'expected the F1 counterexample');
  });
});
