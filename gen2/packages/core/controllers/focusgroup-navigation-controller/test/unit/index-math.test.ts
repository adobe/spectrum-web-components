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
  arrowDelta,
  gridMove,
  type GridPosition,
  pageGrid,
  pageIndex,
  stepIndex,
} from '../../src/index-math.js';

const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] as const;
const MIRROR: Record<string, string> = {
  ArrowLeft: 'ArrowRight',
  ArrowRight: 'ArrowLeft',
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
};

/** A list length with an index inside it. */
const indexed = fc
  .integer({ min: 1, max: 50 })
  .chain((length) =>
    fc.record({ length: fc.constant(length), index: fc.nat(length - 1) })
  );

/** Row lengths (each at least 1) with a cell inside the grid. */
const grid = fc
  .array(fc.integer({ min: 1, max: 8 }), { minLength: 1, maxLength: 8 })
  .chain((rows) =>
    fc.nat(rows.length - 1).chain((row) =>
      fc.record({
        rows: fc.constant(rows),
        position: fc
          .nat(rows[row] - 1)
          .map((col): GridPosition => ({ row, col })),
      })
    )
  );

const inGrid = (rows: number[], { row, col }: GridPosition): boolean =>
  row >= 0 && row < rows.length && col >= 0 && col < rows[row];

describe('arrowDelta', () => {
  it('mirrors only the inline arrows in RTL', () => {
    for (const mode of ['horizontal', 'vertical', 'both'] as const) {
      for (const key of ARROWS) {
        expect(arrowDelta(key, mode, true)).toBe(
          arrowDelta(MIRROR[key], mode, false)
        );
      }
    }
  });

  it('reads only the arrows of its axes', () => {
    expect(ARROWS.map((key) => arrowDelta(key, 'horizontal', false))).toEqual([
      -1, 1, 0, 0,
    ]);
    expect(ARROWS.map((key) => arrowDelta(key, 'vertical', false))).toEqual([
      0, 0, -1, 1,
    ]);
    expect(ARROWS.map((key) => arrowDelta(key, 'both', false))).toEqual([
      -1, 1, -1, 1,
    ]);
    for (const key of ['Home', 'End', 'Tab', 'a', '']) {
      expect(arrowDelta(key, 'both', false)).toBe(0);
    }
  });
});

describe('stepIndex', () => {
  it('stays in range, and is null only at an end without wrap', () => {
    fc.assert(
      fc.property(
        indexed,
        fc.constantFrom<-1 | 1>(-1, 1),
        fc.boolean(),
        ({ length, index }, delta, wrap) => {
          const next = stepIndex(index, delta, length, wrap);
          const atEnd = index + delta < 0 || index + delta >= length;
          expect(next === null).toBe(!wrap && atEnd);
          if (next !== null) {
            expect(next).toBeGreaterThanOrEqual(0);
            expect(next).toBeLessThan(length);
          }
        }
      )
    );
  });

  it('comes back to the start after `length` steps with wrap', () => {
    fc.assert(
      fc.property(indexed, fc.constantFrom<-1 | 1>(-1, 1), (start, delta) => {
        let index: number = start.index;
        const seen = new Set<number>();
        for (let i = 0; i < start.length; i += 1) {
          seen.add(index);
          index = stepIndex(index, delta, start.length, true)!;
        }
        expect(index).toBe(start.index);
        expect(seen.size, 'visits every item once').toBe(start.length);
      })
    );
  });

  it('undoes a step with the opposite step', () => {
    fc.assert(
      fc.property(
        indexed,
        fc.constantFrom<-1 | 1>(-1, 1),
        fc.boolean(),
        ({ length, index }, delta, wrap) => {
          const next = stepIndex(index, delta, length, wrap);
          if (next !== null) {
            expect(stepIndex(next, -delta as -1 | 1, length, wrap)).toBe(index);
          }
        }
      )
    );
  });
});

describe('pageIndex', () => {
  const delta = fc.integer({ min: -200, max: 200 });

  it('wraps to the mathematical modulo with wrap', () => {
    fc.assert(
      fc.property(indexed, delta, ({ length, index }, d) => {
        const expected = (((index + d) % length) + length) % length;
        expect(pageIndex(index, d, length, true)).toBe(expected);
      })
    );
  });

  it('clamps to the ends without wrap, and is monotonic in delta', () => {
    fc.assert(
      fc.property(indexed, delta, delta, ({ length, index }, a, b) => {
        const atA = pageIndex(index, a, length, false);
        expect(atA).toBe(Math.max(0, Math.min(length - 1, index + a)));
        if (a <= b) {
          expect(atA).toBeLessThanOrEqual(pageIndex(index, b, length, false));
        }
      })
    );
  });

  it('agrees with stepIndex for one step with wrap', () => {
    fc.assert(
      fc.property(indexed, fc.constantFrom<-1 | 1>(-1, 1), (start, d) => {
        expect(pageIndex(start.index, d, start.length, true)).toBe(
          stepIndex(start.index, d, start.length, true)
        );
      })
    );
  });
});

describe('gridMove', () => {
  it('lands inside the grid or is blocked', () => {
    fc.assert(
      fc.property(
        grid,
        fc.constantFrom(...ARROWS),
        fc.boolean(),
        fc.boolean(),
        ({ rows, position }, key, rtl, wrap) => {
          const next = gridMove(position, key, rtl, rows, wrap);
          if (next) {
            expect(inGrid(rows, next)).toBe(true);
          }
        }
      )
    );
  });

  it('mirrors Left and Right in RTL', () => {
    fc.assert(
      fc.property(
        grid,
        fc.constantFrom(...ARROWS),
        fc.boolean(),
        ({ rows, position }, key, wrap) => {
          expect(gridMove(position, key, true, rows, wrap)).toEqual(
            gridMove(position, MIRROR[key], false, rows, wrap)
          );
        }
      )
    );
  });

  it('moves within the row horizontally and keeps or clamps the column vertically', () => {
    fc.assert(
      fc.property(
        grid,
        fc.constantFrom(...ARROWS),
        fc.boolean(),
        fc.boolean(),
        ({ rows, position }, key, rtl, wrap) => {
          const next = gridMove(position, key, rtl, rows, wrap);
          if (!next) {
            return;
          }
          if (key === 'ArrowLeft' || key === 'ArrowRight') {
            expect(next.row).toBe(position.row);
          } else {
            expect(next.col).toBe(Math.min(position.col, rows[next.row] - 1));
          }
        }
      )
    );
  });

  it('is blocked only at an edge without wrap, and never with wrap', () => {
    fc.assert(
      fc.property(
        grid,
        fc.constantFrom(...ARROWS),
        fc.boolean(),
        fc.boolean(),
        ({ rows, position }, key, rtl, wrap) => {
          const next = gridMove(position, key, rtl, rows, wrap);
          const forward = (key === 'ArrowRight') !== rtl;
          const atEdge =
            key === 'ArrowUp'
              ? position.row === 0
              : key === 'ArrowDown'
                ? position.row === rows.length - 1
                : forward
                  ? position.col === rows[position.row] - 1
                  : position.col === 0;
          expect(next === null).toBe(!wrap && atEdge);
        }
      )
    );
  });

  it('ignores keys that are not arrows', () => {
    fc.assert(
      fc.property(grid, fc.string(), ({ rows, position }, key) => {
        fc.pre(!(ARROWS as readonly string[]).includes(key));
        expect(gridMove(position, key, false, rows, true)).toBeNull();
      })
    );
  });
});

describe('pageGrid', () => {
  it('pages by rows like pageIndex and clamps the column', () => {
    fc.assert(
      fc.property(
        grid,
        fc.integer({ min: -20, max: 20 }),
        fc.boolean(),
        ({ rows, position }, delta, wrap) => {
          const next = pageGrid(position, delta, rows, wrap)!;
          expect(next.row).toBe(
            pageIndex(position.row, delta, rows.length, wrap)
          );
          expect(next.col).toBe(Math.min(position.col, rows[next.row] - 1));
        }
      )
    );
  });
});
