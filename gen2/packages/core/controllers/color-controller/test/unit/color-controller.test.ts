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

import type { ReactiveElement } from 'lit';
import Color from 'colorjs.io';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { ColorController } from '../../../color-controller.js';

// colorjs.io is the oracle: a format the controller writes must parse back
// to the color it was given, within a ΔE2000 below what people can see.

const JND = 0.5;

function createController(manageAs?: string): ColorController {
  const host = { requestUpdate: () => {} } as unknown as ReactiveElement;
  return new ColorController(host, { manageAs });
}

const channel = fc.integer({ min: 0, max: 255 });
const rgb = fc.tuple(channel, channel, channel);
const hex = (n: number): string => n.toString(16).padStart(2, '0');
const deltaE = (a: string | Color, b: string | Color): number =>
  new Color(a).deltaE(new Color(b), '2000');
const isGray = ([r, g, b]: number[]): boolean => r === g && g === b;

describe('ColorController string round-trips', () => {
  it('writes rgb() back as the same color', () => {
    fc.assert(
      fc.property(rgb, ([r, g, b]) => {
        const controller = createController();
        controller.color = `rgb(${r}, ${g}, ${b})`;
        expect(controller.colorValue).toBe(`rgb(${r}, ${g}, ${b})`);
      })
    );
  });

  it('writes #rrggbb back as the same color', () => {
    fc.assert(
      fc.property(rgb, ([r, g, b]) => {
        const controller = createController();
        const input = `#${hex(r)}${hex(g)}${hex(b)}`;
        controller.color = input;
        expect(String(controller.colorValue).toLowerCase()).toBe(input);
      })
    );
  });

  it('writes hsl() back within a just-noticeable difference', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 359 }),
        fc.integer({ min: 0, max: 100 }),
        fc.integer({ min: 0, max: 100 }),
        (h, s, l) => {
          const controller = createController();
          const input = `hsl(${h}, ${s}%, ${l}%)`;
          controller.color = input;
          const output = String(controller.colorValue);
          expect(output).toMatch(/^hsl\(/);
          expect(deltaE(output, input)).toBeLessThan(JND);
        }
      )
    );
  });

  it('keeps the alpha of rgba()', () => {
    fc.assert(
      fc.property(
        rgb,
        fc.integer({ min: 0, max: 100 }).map((n) => n / 100),
        ([r, g, b], a) => {
          const controller = createController();
          controller.color = `rgba(${r}, ${g}, ${b}, ${a})`;
          expect(controller.colorValue).toBe(`rgba(${r}, ${g}, ${b}, ${a})`);
          expect(controller.color.alpha).toBeCloseTo(a, 10);
        }
      )
    );
  });

  it('matches colorjs.io for the color it parses', () => {
    fc.assert(
      fc.property(rgb, ([r, g, b]) => {
        const controller = createController();
        controller.color = `rgb(${r}, ${g}, ${b})`;
        expect(deltaE(controller.color, `rgb(${r} ${g} ${b})`)).toBeLessThan(
          1e-6
        );
      })
    );
  });

  // Audit finding R12: the comma-separated rgb/hsl/hsv patterns are
  // anchored, so text around a valid color is rejected.
  it('rejects text around a color', () => {
    fc.assert(
      fc.property(rgb, fc.stringMatching(/^[a-z]{1,3}$/), ([r, g, b], junk) => {
        const controller = createController();
        expect(
          controller.validateColorString(`${junk}rgb(${r}, ${g}, ${b})${junk}`)
            .isValid
        ).toBe(false);
      })
    );
  });
});

describe('ColorController object inputs', () => {
  it('reads string and number rgb channels the same way', () => {
    fc.assert(
      fc.property(rgb, ([r, g, b]) => {
        const fromNumbers = createController();
        const fromStrings = createController();
        fromNumbers.color = { r, g, b };
        fromStrings.color = { r: `${r}`, g: `${g}`, b: `${b}` };
        expect(deltaE(fromNumbers.color, fromStrings.color)).toBeLessThan(1e-9);
        expect(fromNumbers.colorValue).toEqual({ r, g, b, a: 1 });
      })
    );
  });

  it('reads fractional numbers and percentage strings for s and l the same way', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 359 }),
        fc.integer({ min: 0, max: 100 }),
        fc.integer({ min: 0, max: 100 }),
        (h, s, l) => {
          const fromNumbers = createController();
          const fromStrings = createController();
          fromNumbers.color = { h, s: s / 100, l: l / 100 };
          fromStrings.color = { h: `${h}`, s: `${s}`, l: `${l}` };
          expect(deltaE(fromNumbers.color, fromStrings.color)).toBeLessThan(
            1e-6
          );
        }
      )
    );
  });
});

describe('ColorController hue', () => {
  it('keeps saturation and value when the hue changes', () => {
    fc.assert(
      fc.property(rgb, fc.integer({ min: 0, max: 359 }), ([r, g, b], hue) => {
        const controller = createController('hsv');
        controller.color = `rgb(${r}, ${g}, ${b})`;
        const before = controller.color.to('hsv').hsv;
        controller.hue = hue;
        const after = controller.color.to('hsv').hsv;
        expect(after.s).toBeCloseTo(before.s, 6);
        expect(after.v).toBeCloseTo(before.v, 6);
      })
    );
  });

  it('is a finite angle for chromatic colors', () => {
    fc.assert(
      fc.property(rgb, (color) => {
        // Precondition for known bug F5 (agent-reliability audit): hue is
        // NaN for achromatic colors; covered by the failing test below.
        fc.pre(!isGray(color));
        const controller = createController();
        controller.color = `rgb(${color.join(', ')})`;
        expect(Number.isFinite(controller.hue)).toBe(true);
        expect(controller.hue).toBeGreaterThanOrEqual(0);
        expect(controller.hue).toBeLessThan(360);
      })
    );
  });

  // Known bug F5, see the agent-reliability audit: ColorController.hue is
  // NaN for grays, black, and white. Remove `.fails` once F5 is fixed.
  it.fails('is a finite number for achromatic colors (F5)', () => {
    fc.assert(
      fc.property(channel, (level) => {
        const controller = createController();
        controller.color = `rgb(${level}, ${level}, ${level})`;
        expect(Number.isFinite(controller.hue)).toBe(true);
      })
    );
  });
});
