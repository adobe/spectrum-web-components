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
  COLOR_HANDLE_ALPHA_FLOOR,
  COLOR_HANDLE_CONTRAST_TARGET,
  compositeBlackOver,
  computeBorderAlpha,
  contrastRatio,
  findMinAlpha,
} from '../../color-contrast.js';

// The guarantee `color-contrast.ts` documents (WCAG 1.4.11): for every opaque
// sRGB color, either the white separator or the dark border it computes has
// at least 3:1 contrast against that color.

type Rgb = [number, number, number];
const WHITE: Rgb = [255, 255, 255];

function meetsContrast(color: Rgb): boolean {
  if (contrastRatio(WHITE, color) >= COLOR_HANDLE_CONTRAST_TARGET) {
    return true;
  }
  const alpha = findMinAlpha(color);
  return (
    contrastRatio(compositeBlackOver(color, alpha), color) >=
    COLOR_HANDLE_CONTRAST_TARGET
  );
}

const channel = fc.integer({ min: 0, max: 255 });
const rgb = fc.tuple(channel, channel, channel);

describe('color-handle border contrast', () => {
  it('meets 3:1 for sampled colors', () => {
    fc.assert(
      fc.property(rgb, (color) => {
        expect(meetsContrast(color)).toBe(true);
      }),
      { numRuns: 20_000 }
    );
  });

  it('never goes below the floor or above opaque', () => {
    fc.assert(
      fc.property(rgb, ([r, g, b]) => {
        const alpha = computeBorderAlpha(`rgb(${r} ${g} ${b})`);
        expect(alpha).toBeGreaterThanOrEqual(COLOR_HANDLE_ALPHA_FLOOR);
        expect(alpha).toBeLessThanOrEqual(1);
      })
    );
  });

  it('parses CSS colors to the same alpha as the channel math', () => {
    fc.assert(
      fc.property(rgb, (color) => {
        const [r, g, b] = color;
        const expected =
          contrastRatio(WHITE, color) >= COLOR_HANDLE_CONTRAST_TARGET
            ? COLOR_HANDLE_ALPHA_FLOOR
            : findMinAlpha(color);
        const hex = color.map((c) => c.toString(16).padStart(2, '0')).join('');
        expect(computeBorderAlpha(`rgb(${r}, ${g}, ${b})`)).toBe(expected);
        expect(computeBorderAlpha(`#${hex}`)).toBe(expected);
      })
    );
  });

  it('falls back to the floor for text that is not a color', () => {
    expect(computeBorderAlpha('not a color')).toBe(COLOR_HANDLE_ALPHA_FLOOR);
  });

  // All 2^24 opaque sRGB colors, about 5 s. It runs in the slow-tests
  // workflow and on pull requests that change color-contrast.ts
  // (.github/workflows/core-slow-tests.yml). Run it locally with
  // `SWC_EXHAUSTIVE=1 yarn workspace @adobe/spectrum-wc test:unit color-contrast`.
  it.runIf(process.env.SWC_EXHAUSTIVE)(
    'meets 3:1 for every opaque sRGB color',
    () => {
      let violations = 0;
      let first: Rgb | null = null;
      const color: Rgb = [0, 0, 0];
      for (let r = 0; r < 256; r += 1) {
        for (let g = 0; g < 256; g += 1) {
          for (let b = 0; b < 256; b += 1) {
            color[0] = r;
            color[1] = g;
            color[2] = b;
            if (!meetsContrast(color)) {
              violations += 1;
              first ??= [r, g, b];
            }
          }
        }
      }
      expect({ violations, first }).toEqual({ violations: 0, first: null });
    },
    120_000
  );
});
