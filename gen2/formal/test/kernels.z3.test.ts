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
 * Z3 proofs of the step-snapping and normalization kernels
 * (`core/utils/snap-to-step.ts`, `core/utils/range-normalization.ts`).
 *
 * Each proof states the algorithm over exact integer or real arithmetic, asks
 * Z3 for an input that breaks a property, and expects `unsat`: no such input
 * exists. The floating-point implementation is checked against the same
 * properties by the fast-check tests next to this file; keep the two in sync
 * when the algorithm changes.
 *
 * The gen1 proof does the opposite: it expects `sat`, and checks that the
 * counterexample Z3 returns really breaks the gen1 algorithm (known bug F1).
 */

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { Arith as Z3Arith, Bool as Z3Bool, Context } from 'z3-solver';
import { init } from 'z3-solver';

import { legacyValidateInput } from './helpers.js';

type Z3 = Awaited<ReturnType<typeof init>>;
type Ctx = Context<'main'>;
type Arith = Z3Arith<'main'>;
type Bool = Z3Bool<'main'>;

const TIMEOUT_MS = 60_000;

let z3: Z3;
let ctx: Ctx;

before(async () => {
  z3 = await init();
  ctx = z3.Context('main');
});

after(() => {
  // The WASM build keeps worker threads alive; end them so `node --test` exits.
  z3.em.PThread.terminateAllThreads();
});

/** Asks Z3 whether `constraints` are satisfiable. */
async function check(...constraints: Bool[]): Promise<{
  result: 'sat' | 'unsat' | 'unknown';
  model?: ReturnType<InstanceType<Ctx['Solver']>['model']>;
}> {
  const solver = new ctx.Solver();
  solver.set('timeout', TIMEOUT_MS);
  for (const constraint of constraints) {
    solver.add(constraint);
  }
  const result = await solver.check();
  return { result, model: result === 'sat' ? solver.model() : undefined };
}

/**
 * Proves `base` unsatisfiable by cases. `splits` is a list of case splits;
 * every combination of one case per split is proved `unsat` together with
 * `base`, and each split is proved exhaustive (some case always holds).
 */
async function proveByCases(base: Bool[], splits: Bool[][]): Promise<void> {
  for (const split of splits) {
    const { result } = await check(ctx.Not(ctx.Or(...split)));
    assert.equal(result, 'unsat', 'a case split must cover every input');
  }
  const combinations = splits.reduce<Bool[][]>(
    (acc, split) => acc.flatMap((cases) => split.map((c) => [...cases, c])),
    [[]]
  );
  for (const cases of combinations) {
    const { result } = await check(...base, ...cases);
    assert.equal(result, 'unsat', `case ${cases.map(String).join(' and ')}`);
  }
}

const abs = (value: Arith): Arith =>
  ctx.If(value.lt(0), value.neg(), value) as Arith;

const clamp = (value: Arith, min: Arith, max: Arith): Arith =>
  ctx.If(value.lt(min), min, ctx.If(value.gt(max), max, value)) as Arith;

describe('snapToStep over integers (Z3)', () => {
  /**
   * The grid index of the result. SMT-LIB `div` is floor for a positive
   * divisor, so the nearest index is floor((c - min) / step + 1/2), a tie
   * going up, and the last index is floor((max - min) / step).
   */
  const snapIndex = (x: Arith, min: Arith, max: Arith, step: Arith): Arith => {
    const c = clamp(x, min, max);
    const nearest = (c.sub(min).mul(2).add(step) as Arith).div(step.mul(2));
    const last = max.sub(min).div(step) as Arith;
    return ctx.If(min.add(nearest.mul(step)).gt(max), last, nearest) as Arith;
  };

  /** The kernel over exact integers. */
  const snap = (x: Arith, min: Arith, max: Arith, step: Arith): Arith =>
    min.add(snapIndex(x, min, max, step).mul(step)) as Arith;

  const vars = () => {
    const [min, max, step, x] = ['min', 'max', 'step', 'x'].map((name) =>
      ctx.Int.const(name)
    );
    return { min, max, step, x, pre: ctx.And(step.gt(0), min.le(max)) };
  };

  it('range: min <= snap(x) <= max for every input', async () => {
    const { min, max, step, x, pre } = vars();
    const out = snap(x, min, max, step);
    const { result } = await check(
      pre,
      ctx.Not(ctx.And(out.ge(min), out.le(max)))
    );
    assert.equal(result, 'unsat');
  });

  it('grid: snap(x) is min plus an integer multiple of step', async () => {
    // `mod` over a symbolic step is nonlinear integer arithmetic, which Z3
    // can't decide in reasonable time. The kernel builds its result as
    // `min + index * step`, so Z3 checks that witness instead.
    const { min, max, step, x, pre } = vars();
    const out = snap(x, min, max, step);
    const { result } = await check(
      pre,
      out.sub(min).neq(snapIndex(x, min, max, step).mul(step))
    );
    assert.equal(result, 'unsat');
  });

  it('nearest: no in-range grid point is closer, and a tie goes up', async () => {
    const { min, max, step, x, pre } = vars();
    const j = ctx.Int.const('j');
    const out = snap(x, min, max, step);
    const c = clamp(x, min, max);
    const other = min.add(j.mul(step)) as Arith;
    const otherInRange = ctx.And(other.ge(min), other.le(max));
    const closer = abs(other.sub(c) as Arith).lt(abs(out.sub(c) as Arith));
    const tieAbove = ctx.And(
      abs(other.sub(c) as Arith).eq(abs(out.sub(c) as Arith)),
      other.gt(out)
    );
    const { result } = await check(pre, otherInRange, ctx.Or(closer, tieAbove));
    assert.equal(result, 'unsat');
  });
});

describe('snapToStep over reals (Z3)', () => {
  /** The kernel over exact reals, with `ToInt` as floor. */
  const snap = (x: Arith, min: Arith, max: Arith, step: Arith): Arith => {
    const c = clamp(x, min, max);
    const index = ctx.ToInt(c.sub(min).div(step).add(ctx.Real.val('1/2')));
    const nearest = min.add(ctx.ToReal(index).mul(step)) as Arith;
    const last = min.add(
      ctx.ToReal(ctx.ToInt(max.sub(min).div(step))).mul(step)
    ) as Arith;
    return ctx.If(nearest.gt(max), last, nearest) as Arith;
  };

  const vars = () => {
    const [min, max, step, x] = ['min', 'max', 'step', 'x'].map((name) =>
      ctx.Real.const(name)
    );
    return { min, max, step, x, pre: ctx.And(step.gt(0), min.le(max)) };
  };

  it('range and grid hold for every real input', async () => {
    const { min, max, step, x, pre } = vars();
    const out = snap(x, min, max, step);
    const range = await check(pre, ctx.Not(ctx.And(out.ge(min), out.le(max))));
    assert.equal(range.result, 'unsat');
    const grid = await check(pre, ctx.Not(ctx.IsInt(out.sub(min).div(step))));
    assert.equal(grid.result, 'unsat');
  });

  // The remaining properties are invariant under the affine map
  // v -> (v - min) / step, which preserves order, scales distances by
  // 1 / step, and sends the grid to the integers. Z3 proves that the kernel
  // commutes with that map, then proves the properties for min = 0 and
  // step = 1, which is linear arithmetic and decidable.
  it('commutes with the unit map: snap = min + step * unitSnap(...)', async () => {
    const { min, max, step, x, pre } = vars();
    const unit = snap(
      x.sub(min).div(step) as Arith,
      ctx.Real.val(0),
      max.sub(min).div(step) as Arith,
      ctx.Real.val(1)
    );
    const { result } = await check(
      pre,
      snap(x, min, max, step).neq(min.add(step.mul(unit)))
    );
    assert.equal(result, 'unsat');
  });

  // The implementation adds RATIO_EPSILON to both grid indexes, for the
  // rounding error of `(value - min) / step`, and steps back when that puts
  // the last grid point above `max`. In unit space (the map above), with any
  // tolerance in [0, 1/2), range and grid still hold. The nearest,
  // idempotent, and monotonic proofs below use exact arithmetic (tolerance
  // 0); the property tests check them on the floats.
  describe('with the implementation tolerance, in unit space', () => {
    const model = (stepBack: boolean) => {
      const [max, x, eps] = ['max', 'x', 'eps'].map((name) =>
        ctx.Real.const(name)
      );
      const pre = ctx.And(max.ge(0), eps.ge(0), eps.lt(ctx.Real.val('1/2')));
      const c = clamp(x, ctx.Real.val(0), max);
      const nearestIndex = ctx.ToInt(c.add(ctx.Real.val('1/2')).add(eps));
      const firstLastIndex = ctx.ToInt(max.add(eps));
      const lastIndex = stepBack
        ? ctx.If(
            ctx.ToReal(firstLastIndex).gt(max),
            firstLastIndex.sub(1),
            firstLastIndex
          )
        : firstLastIndex;
      const overflows = ctx.ToReal(nearestIndex).gt(max);
      const index = ctx.If(overflows, lastIndex, nearestIndex);
      const out = ctx.ToReal(index) as Arith;
      const splits = [
        [overflows, ctx.Not(overflows)],
        [
          ctx.ToReal(firstLastIndex).gt(max),
          ctx.Not(ctx.ToReal(firstLastIndex).gt(max)),
        ],
      ];
      return { max, pre, out, splits };
    };

    // `out` is an integer by construction (`ToReal` of an index), which is
    // the grid in unit space; the proofs check the range.
    it('range holds', async () => {
      const { max, pre, out, splits } = model(true);
      await proveByCases([pre, out.lt(0)], splits);
      await proveByCases([pre, out.gt(max)], splits);
    });

    it('without the step back, the result can exceed max', async () => {
      const { max, pre, out } = model(false);
      const { result } = await check(pre, out.gt(max));
      assert.equal(result, 'sat');
    });
  });

  describe('in unit space (min = 0, step = 1)', () => {
    // Z3 gives up (`unknown`) on these as single queries, because the two
    // branches of the kernel mix floor terms. Each proof splits on the branch
    // and on the integer gap, proves every case `unsat`, and proves that the
    // cases cover every input.
    const unit = () => {
      const max = ctx.Real.const('max');
      const pre = max.ge(0);
      const clampUnit = (v: Arith): Arith => clamp(v, ctx.Real.val(0), max);
      const nearestIndex = (v: Arith) =>
        ctx.ToInt(clampUnit(v).add(ctx.Real.val('1/2')));
      const overflows = (v: Arith): Bool => ctx.ToReal(nearestIndex(v)).gt(max);
      const snapIndex = (v: Arith) =>
        ctx.If(overflows(v), ctx.ToInt(max), nearestIndex(v));
      const unitSnap = (v: Arith): Arith => ctx.ToReal(snapIndex(v)) as Arith;
      return { max, pre, clampUnit, overflows, snapIndex, unitSnap };
    };

    it('unitSnap is snap with min = 0 and step = 1', async () => {
      const { max, pre, unitSnap } = unit();
      const x = ctx.Real.const('x');
      const { result } = await check(
        pre,
        unitSnap(x).neq(snap(x, ctx.Real.val(0), max, ctx.Real.val(1)))
      );
      assert.equal(result, 'unsat');
    });

    it('nearest: no in-range grid point is closer, and a tie goes up', async () => {
      const { max, pre, clampUnit, overflows, snapIndex, unitSnap } = unit();
      const x = ctx.Real.const('x');
      const jIndex = ctx.Int.const('j');
      const j = ctx.ToReal(jIndex) as Arith;
      const c = clampUnit(x);
      const out = unitSnap(x);
      const distance = abs(out.sub(c) as Arith);
      const other = abs(j.sub(c) as Arith);
      const closerOrTieAbove = ctx.Or(
        other.lt(distance),
        ctx.And(other.eq(distance), j.gt(out))
      );
      await proveByCases(
        [pre, j.ge(0), j.le(max), closerOrTieAbove],
        [
          [overflows(x), ctx.Not(overflows(x))],
          [
            jIndex.le(snapIndex(x).sub(1)),
            jIndex.eq(snapIndex(x)),
            jIndex.ge(snapIndex(x).add(1)),
          ],
        ]
      );
    });

    it('idempotent', async () => {
      const { pre, overflows, unitSnap } = unit();
      const x = ctx.Real.const('x');
      const out = unitSnap(x);
      await proveByCases(
        [pre, unitSnap(out).neq(out)],
        [
          [overflows(x), ctx.Not(overflows(x))],
          [overflows(out), ctx.Not(overflows(out))],
        ]
      );
    });

    it('monotonic', async () => {
      const { pre, overflows, unitSnap } = unit();
      const [x, y] = ['x', 'y'].map((name) => ctx.Real.const(name));
      await proveByCases(
        [pre, x.le(y), unitSnap(x).gt(unitSnap(y))],
        [
          [overflows(x), ctx.Not(overflows(x))],
          [overflows(y), ctx.Not(overflows(y))],
        ]
      );
    });
  });
});

describe('gen1 NumberField.validateInput (Z3, known bug F1)', () => {
  // Known bug F1, see the agent-reliability audit. A closed-form model of the
  // gen1 algorithm over integers. JavaScript `%` truncates toward zero, and
  // `while (value > max) value -= step` subtracts ceil((value - max) / step)
  // steps. The formatter is the identity on integers.
  const legacy = (x: Arith, min: Arith, max: Arith, step: Arith): Arith => {
    const clamped = clamp(x, min, max);
    const sign = ctx.If(clamped.lt(0), ctx.Int.val(-1), ctx.Int.val(1));
    const value = clamped.mul(sign) as Arith;
    const d = value.sub(min) as Arith;
    const remainder = ctx.If(
      d.ge(0),
      d.mod(step),
      (d.neg() as Arith).mod(step).neg()
    ) as Arith;
    // Math.round(remainder / step) === 1 exactly when 2 * remainder >= step.
    const stepped = ctx.If(
      remainder.eq(0),
      value,
      ctx.If(
        remainder.mul(2).ge(step),
        value.add(step).sub(remainder),
        value.sub(remainder)
      )
    ) as Arith;
    const overshoot = stepped.sub(max) as Arith;
    const lowered = ctx.If(
      stepped.gt(max),
      stepped.sub(overshoot.add(step).sub(1).div(step).mul(step)),
      stepped
    ) as Arith;
    return lowered.mul(sign) as Arith;
  };

  it('finds an input that the gen1 algorithm puts out of range', async () => {
    const [min, max, step, x] = ['min', 'max', 'step', 'x'].map((name) =>
      ctx.Int.const(name)
    );
    const out = legacy(x, min, max, step);
    const { result, model } = await check(
      step.gt(0),
      step.le(10),
      min.le(max),
      ctx.Not(ctx.And(out.ge(min), out.le(max)))
    );
    assert.equal(result, 'sat');
    const read = (v: Arith): number => {
      const value = model!.eval(v, true);
      assert.ok(ctx.isIntVal(value));
      return Number(value.value());
    };
    const witness = { min: read(min), max: read(max), step: read(step) };
    const input = read(x);
    // The counterexample is real: the JavaScript copy breaks the range too.
    const actual = legacyValidateInput(input, witness);
    assert.ok(
      actual < witness.min || actual > witness.max,
      `Z3 witness ${JSON.stringify({ ...witness, input })} gave ${actual}`
    );
  });
});

describe('range normalization over reals (Z3)', () => {
  const vars = () => {
    const [min, max, v, w, t] = ['min', 'max', 'v', 'w', 't'].map((name) =>
      ctx.Real.const(name)
    );
    return { min, max, v, w, t, pre: min.lt(max) };
  };
  const toNormalized = (v: Arith, min: Arith, max: Arith): Arith =>
    clamp(v, min, max).sub(min).div(max.sub(min)) as Arith;
  const fromNormalized = (t: Arith, min: Arith, max: Arith): Arith =>
    min.add(
      clamp(t, ctx.Real.val(0), ctx.Real.val(1)).mul(max.sub(min))
    ) as Arith;

  it('toNormalized is in [0, 1] and monotonic', async () => {
    const { min, max, v, w, pre } = vars();
    const n = toNormalized(v, min, max);
    const bounds = await check(pre, ctx.Not(ctx.And(n.ge(0), n.le(1))));
    assert.equal(bounds.result, 'unsat');
    const monotone = await check(pre, v.le(w), n.gt(toNormalized(w, min, max)));
    assert.equal(monotone.result, 'unsat');
  });

  it('fromNormalized inverts toNormalized inside the range, and back', async () => {
    const { min, max, v, t, pre } = vars();
    const roundTrip = await check(
      pre,
      v.ge(min),
      v.le(max),
      fromNormalized(toNormalized(v, min, max), min, max).neq(v)
    );
    assert.equal(roundTrip.result, 'unsat');
    const back = await check(
      pre,
      t.ge(0),
      t.le(1),
      toNormalized(fromNormalized(t, min, max), min, max).neq(t)
    );
    assert.equal(back.result, 'unsat');
  });

  it('needs the min < max precondition', async () => {
    const { min, max, v } = vars();
    // Without it, min === max divides by zero; Z3 finds that case.
    const { result } = await check(
      min.le(max),
      ctx.Not(ctx.And(toNormalized(v, min, max).ge(0)))
    );
    assert.equal(result, 'sat');
  });
});
