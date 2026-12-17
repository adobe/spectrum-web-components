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

import type { Placement as FloatingPlacement } from '@floating-ui/dom';
import { describe, expect, it } from 'vitest';

import { getFallbackPlacements } from '../../src/fallback-placements.js';
import {
  type Direction,
  fromFloatingPlacement,
  toFloatingPlacement,
} from '../../src/placement-conversion.js';
import { ALL_PLACEMENTS } from '../../src/types.js';

// The domain is finite (22 placements x 2 directions), so these checks are
// exhaustive rather than sampled.

const FLOATING_PLACEMENTS: readonly FloatingPlacement[] = [
  'top',
  'top-start',
  'top-end',
  'bottom',
  'bottom-start',
  'bottom-end',
  'left',
  'left-start',
  'left-end',
  'right',
  'right-start',
  'right-end',
];
const DIRECTIONS: readonly Direction[] = ['ltr', 'rtl'];
const OPPOSITE: Record<string, string> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

const side = (placement: string): string => placement.split('-')[0];
const swapInline = (placement: string): string =>
  placement.replace(/left|right/, (match) =>
    match === 'left' ? 'right' : 'left'
  );

describe('toFloatingPlacement', () => {
  it('returns one of Floating UI’s 12 placements for every input', () => {
    for (const placement of ALL_PLACEMENTS) {
      for (const direction of DIRECTIONS) {
        expect(FLOATING_PLACEMENTS, `${placement} (${direction})`).toContain(
          toFloatingPlacement(placement, direction)
        );
      }
    }
  });

  it('keeps physical sides and resolves logical sides per direction', () => {
    const logicalSide: Record<Direction, Record<string, string>> = {
      ltr: { start: 'left', end: 'right' },
      rtl: { start: 'right', end: 'left' },
    };
    for (const placement of ALL_PLACEMENTS) {
      for (const direction of DIRECTIONS) {
        const primary = side(placement);
        const expected = logicalSide[direction][primary] ?? primary;
        expect(
          side(toFloatingPlacement(placement, direction)),
          `${placement} (${direction})`
        ).toBe(expected);
      }
    }
  });

  it('mirrors only logical sides between LTR and RTL', () => {
    for (const placement of ALL_PLACEMENTS) {
      const ltr = toFloatingPlacement(placement, 'ltr');
      const rtl = toFloatingPlacement(placement, 'rtl');
      const isLogicalSide = ['start', 'end'].includes(side(placement));
      expect(rtl, placement).toBe(isLogicalSide ? swapInline(ltr) : ltr);
    }
  });

  it('defaults to LTR', () => {
    for (const placement of ALL_PLACEMENTS) {
      expect(toFloatingPlacement(placement)).toBe(
        toFloatingPlacement(placement, 'ltr')
      );
    }
  });
});

describe('fromFloatingPlacement', () => {
  it('maps every Floating UI placement into the SWC placement union', () => {
    for (const floating of FLOATING_PLACEMENTS) {
      expect(ALL_PLACEMENTS).toContain(fromFloatingPlacement(floating));
    }
  });

  it('is the inverse of toFloatingPlacement on Floating UI output', () => {
    for (const floating of FLOATING_PLACEMENTS) {
      expect(toFloatingPlacement(fromFloatingPlacement(floating))).toBe(
        floating
      );
    }
  });

  it('round-trips every SWC placement to a valid SWC placement', () => {
    for (const placement of ALL_PLACEMENTS) {
      for (const direction of DIRECTIONS) {
        expect(ALL_PLACEMENTS).toContain(
          fromFloatingPlacement(toFloatingPlacement(placement, direction))
        );
      }
    }
  });
});

describe('getFallbackPlacements', () => {
  for (const placement of FLOATING_PLACEMENTS) {
    it(`gives distinct, valid fallbacks for ${placement}`, () => {
      const fallbacks = getFallbackPlacements(placement);
      expect(fallbacks).toHaveLength(3);
      expect(new Set(fallbacks).size).toBe(fallbacks.length);
      expect(fallbacks).not.toContain(placement);
      for (const fallback of fallbacks) {
        expect(FLOATING_PLACEMENTS).toContain(fallback);
      }
    });

    it(`tries the opposite side first for ${placement}`, () => {
      const [first] = getFallbackPlacements(placement);
      const alignment = placement.split('-')[1];
      const opposite = OPPOSITE[side(placement)];
      expect(first).toBe(alignment ? `${opposite}-${alignment}` : opposite);
    });

    it(`then tries both cross-axis sides for ${placement}`, () => {
      const [, ...rest] = getFallbackPlacements(placement);
      const crossAxis = ['top', 'bottom'].includes(side(placement))
        ? ['left', 'right']
        : ['bottom', 'top'];
      expect(rest).toEqual(crossAxis);
    });
  }

  it('returns the placement itself for an unknown value', () => {
    expect(getFallbackPlacements('nope' as FloatingPlacement)).toEqual([
      'nope',
    ]);
  });
});
