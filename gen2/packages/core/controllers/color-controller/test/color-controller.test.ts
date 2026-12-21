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
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import Color from 'colorjs.io';
import { expect } from 'storybook/test';

import { ColorController, type ColorTypes } from '../../color-controller.js';

/**
 * `ColorController` renders no DOM, so these are pure-logic assertions wrapped in
 * Storybook `play` functions. Each story instantiates the controller against a
 * minimal fake host and verifies behaviour; no story renders a component.
 */
export default {
  title: 'Controllers/Color controller/Tests',
  parameters: { docs: { disable: true, page: null } },
  tags: ['!autodocs', 'dev'],
} as Meta;

/** Creates a controller bound to a minimal, non-rendering host. */
function createController(): ColorController {
  const host = {} as ReactiveElement;
  host.requestUpdate = (): void => {};
  return new ColorController(host);
}

// Storybook's web-components renderer shows an error for `nothing`; an empty
// string renders an empty canvas.
const noRender = (): string => '';

export const Initialization: Story = {
  render: noRender,
  play: async () => {
    const colorController = createController();
    // The default is fully saturated red in HSV.
    expect(colorController.color.space.id).toBe('hsv');
    expect(colorController.color.coords).toEqual([0, 100, 100]);
    expect(colorController.color.alpha).toBe(1);
    expect(colorController.hue).toBe(0);
  },
};

export const ValidatesColorStrings: Story = {
  render: noRender,
  play: async () => {
    const colorController = createController();

    expect(
      colorController.validateColorString('rgba(255, 0, 0, 1)').isValid
    ).toBe(true);
    expect(
      colorController.validateColorString('hsla(120, 100%, 50%, 0.5)').isValid
    ).toBe(true);
    expect(
      colorController.validateColorString('hsva(240, 100%, 100%, 0.75)').isValid
    ).toBe(true);
    expect(colorController.validateColorString('invalidColor').isValid).toBe(
      false
    );
    for (const spaced of [
      ' rgb(255, 0, 0)',
      'hsl(120, 100%, 50%) ',
      ' hsv(120, 100%, 100%) ',
      '\nhsva(120, 100%, 100%, 0.5)\n',
    ]) {
      expect(
        colorController.validateColorString(spaced).isValid,
        `accepts ${JSON.stringify(spaced)}`
      ).toBe(true);
    }
    for (const padded of [
      'xrgb(1, 2, 3)',
      'rgb(1, 2, 3) x',
      'hsl(1, 2%, 3%);',
      'hsva(1, 2%, 3%, 0.5)x',
    ]) {
      expect(
        colorController.validateColorString(padded).isValid,
        `rejects "${padded}"`
      ).toBe(false);
    }

    const percentage =
      colorController.validateColorString('rgb(50%, 25%, 75%)');
    expect(percentage.isValid).toBe(true);
    expect(percentage.coords).toEqual([0.5, 0.25, 0.75]);
    expect(percentage.spaceId).toBe('srgb');

    const noAlpha = colorController.validateColorString('rgb(255, 0, 0)');
    expect(noAlpha.alpha).toBe(1);
    expect(noAlpha.isValid).toBe(true);
    expect(noAlpha.coords).toEqual([1, 0, 0]);
    expect(noAlpha.spaceId).toBe('srgb');
  },
};

export const SetsColor: Story = {
  parameters: { expectedWarnings: ['SWC-COLOR-INVALID'] },
  render: noRender,
  play: async () => {
    const colorController = createController();

    // Invalid string leaves the default color untouched.
    colorController.color = 'invalidColor';
    expect(colorController.color.toString()).toBe(
      new Color('hsv', [0, 100, 100], 1).toString()
    );

    // colorjs.io can't parse `hsv()`, so the controller's own patterns must
    // accept surrounding whitespace.
    colorController.color = ' hsv(120, 100%, 100%) ';
    expect(colorController.color.toString()).toBe(
      new Color('hsv', [120, 100, 100], 1).toString()
    );

    // A bare hex (no `#`) is parsed by prefixing `#`.
    colorController.color = 'ff0000';
    expect(colorController.color.toString()).toBe(
      new Color('#ff0000').toString()
    );

    // String input.
    colorController.color = 'rgba(255, 0, 0, 1)';
    expect(colorController.color.toString()).toBe(
      new Color('rgba(255, 0, 0, 1)').toString()
    );

    // An object must replace the previous red color, not merely be accepted.
    const colorObject: ColorTypes = { r: 0, g: 0, b: 255, a: 0.5 };
    colorController.color = colorObject;
    expect(colorController.color.toString()).toBe(
      new Color('srgb', [0, 0, 1], 0.5).toString()
    );
    expect(colorController.colorValue).toEqual({
      r: 0,
      g: 0,
      b: 255,
      a: 0.5,
    });

    // Hex with and without alpha.
    colorController.color = '#ff573380';
    expect(colorController.color.toString()).toBe(
      new Color('#ff573380').toString()
    );
    colorController.color = '#ff5733';
    expect(colorController.color.toString()).toBe(
      new Color('#ff5733').toString()
    );
  },
};

export const HueConversionAndPreviousColor: Story = {
  render: noRender,
  play: async () => {
    const colorController = createController();

    colorController.hue = 180;
    expect(colorController.hue).toBe(180);

    colorController.color = 'rgba(255, 0, 0, 1)';
    expect(typeof colorController.getColor('hsl')).toBe('object');
    expect(colorController.getHslString()).toBe(
      new Color('rgba(255, 0, 0, 1)').to('hsl').toString()
    );

    colorController.color = 'rgba(255, 0, 0, 1)';
    colorController.savePreviousColor();
    colorController.color = 'rgba(0, 255, 0, 1)';
    colorController.restorePreviousColor();
    expect(colorController.color.toString()).toBe(
      new Color('rgba(255, 0, 0, 1)').toString()
    );
  },
};

export const ColorValueStringRoundTrips: Story = {
  render: noRender,
  play: async () => {
    const colorController = createController();

    const roundTrips = [
      'rgba(255, 0, 0, 0.7)',
      'hsla(120, 100%, 50%, 0.5)',
      'hsv(120, 100%, 50%)',
      'hsva(120, 100%, 50%, 0.5)',
      'hsl(120, 100%, 50%)',
      '#ff5733',
      '#ff573380',
      'rgb(50%, 25%, 75%)',
      'rgba(255, 87, 51, 0.5)',
    ];

    for (const value of roundTrips) {
      colorController.color = value;
      expect(colorController.colorValue).toBe(value);
    }
  },
};

export const ColorValueObjects: Story = {
  parameters: { expectedWarnings: ['SWC-COLOR-INVALID'] },
  render: noRender,
  play: async () => {
    const colorController = createController();

    colorController.color = new Color('hsv', [120, 100, 50]);
    expect(colorController.colorValue).toEqual({ h: 120, s: 1, v: 0.5, a: 1 });

    colorController.color = new Color('hsl', [120, 100, 50]);
    expect(colorController.colorValue).toEqual({ h: 120, s: 1, l: 0.5, a: 1 });

    colorController.color = new Color('srgb', [0.5, 0.25, 0.75]);
    expect(colorController.colorValue).toEqual({
      r: 128,
      g: 64,
      b: 191,
      a: 1,
    });

    colorController.color = new Color('srgb', [0.5, 0.25, 0.75]);
    colorController.colorOrigin = { r: '50%', g: '25%', b: '75%' };
    expect(colorController.colorValue).toEqual({
      r: '50%',
      g: '25%',
      b: '75%',
      a: 1,
    });
  },
};
