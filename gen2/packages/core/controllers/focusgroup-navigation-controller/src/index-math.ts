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
 * Index math for {@link FocusgroupNavigationController}, kept free of the DOM
 * so it can be property-tested and mutation-tested in Node.
 *
 * @internal
 */

/** A cell position in a row-major grid. */
export interface GridPosition {
  row: number;
  col: number;
}

/**
 * The step an arrow key makes along the item order: `-1`, `1`, or `0` when
 * the key doesn't move in `mode`. `horizontal` reads Left/Right (swapped in
 * RTL), `vertical` reads Up/Down, and `both` reads all four, with Up/Down
 * never swapped.
 *
 * @param key - `KeyboardEvent.key`.
 * @param mode - The navigation axes.
 * @param rtl - Whether the inline direction is right to left.
 */
export function arrowDelta(
  key: string,
  mode: 'horizontal' | 'vertical' | 'both',
  rtl: boolean
): -1 | 0 | 1 {
  if (mode !== 'vertical') {
    if (key === 'ArrowLeft') {
      return rtl ? 1 : -1;
    }
    if (key === 'ArrowRight') {
      return rtl ? -1 : 1;
    }
  }
  if (mode !== 'horizontal') {
    if (key === 'ArrowUp') {
      return -1;
    }
    if (key === 'ArrowDown') {
      return 1;
    }
  }
  return 0;
}

/**
 * The index one arrow step away, or `null` when the step leaves the list and
 * `wrap` is off.
 *
 * @param index - Current index, in `[0, length)`.
 * @param delta - `-1` or `1`.
 * @param length - Number of items, at least 1.
 * @param wrap - Whether the ends connect.
 */
export function stepIndex(
  index: number,
  delta: -1 | 1,
  length: number,
  wrap: boolean
): number | null {
  const next = index + delta;
  if (wrap) {
    return (next + length) % length;
  }
  return next < 0 || next >= length ? null : next;
}

/**
 * The index `delta` items away for Page Up and Page Down: wraps around with
 * `wrap`, otherwise stops at the first or last item.
 *
 * @param index - Current index, in `[0, length)`.
 * @param delta - Signed page size.
 * @param length - Number of items, at least 1.
 * @param wrap - Whether the ends connect.
 */
export function pageIndex(
  index: number,
  delta: number,
  length: number,
  wrap: boolean
): number {
  const next = index + delta;
  if (wrap) {
    return ((next % length) + length) % length;
  }
  return Math.max(0, Math.min(length - 1, next));
}

/**
 * The grid cell an arrow key moves to, or `null` when the move is blocked or
 * the key isn't an arrow. Left/Right move within the row (swapped in RTL) and
 * wrap within it. Up/Down move to the same column of the next row, clamped to
 * that row's last cell, and wrap between the first and last rows.
 *
 * @param position - Current cell.
 * @param key - `KeyboardEvent.key`.
 * @param rtl - Whether the inline direction is right to left.
 * @param rowLengths - Number of cells in each row.
 * @param wrap - Whether the ends connect.
 */
export function gridMove(
  position: GridPosition,
  key: string,
  rtl: boolean,
  rowLengths: readonly number[],
  wrap: boolean
): GridPosition | null {
  const { row, col } = position;
  const rowLength = rowLengths[row] ?? 0;
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const forward = (key === 'ArrowRight') !== rtl;
    const nextCol = forward ? col + 1 : col - 1;
    if (nextCol >= 0 && nextCol < rowLength) {
      return { row, col: nextCol };
    }
    if (wrap && rowLength > 0) {
      return { row, col: (nextCol + rowLength) % rowLength };
    }
    return null;
  }
  if (key !== 'ArrowUp' && key !== 'ArrowDown') {
    return null;
  }
  let nextRow = key === 'ArrowUp' ? row - 1 : row + 1;
  if (nextRow < 0 || nextRow >= rowLengths.length) {
    if (!wrap || rowLengths.length === 0) {
      return null;
    }
    nextRow = (nextRow + rowLengths.length) % rowLengths.length;
  }
  return clampToRow(nextRow, col, rowLengths);
}

/**
 * The grid cell `rowDelta` rows away for Page Up and Page Down, in the same
 * column clamped to the target row: wraps around with `wrap`, otherwise stops
 * at the first or last row.
 *
 * @param position - Current cell.
 * @param rowDelta - Signed number of rows.
 * @param rowLengths - Number of cells in each row, at least one row.
 * @param wrap - Whether the ends connect.
 */
export function pageGrid(
  position: GridPosition,
  rowDelta: number,
  rowLengths: readonly number[],
  wrap: boolean
): GridPosition | null {
  return clampToRow(
    pageIndex(position.row, rowDelta, rowLengths.length, wrap),
    position.col,
    rowLengths
  );
}

function clampToRow(
  row: number,
  col: number,
  rowLengths: readonly number[]
): GridPosition | null {
  const length = rowLengths[row] ?? 0;
  return length > 0 ? { row, col: Math.min(col, length - 1) } : null;
}
