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

import { LitElement } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { expect } from 'storybook/test';

import { renderFromArgs } from './render-from-args.js';

// A Lit element with a boolean property that defaults to `true` and reads a
// differently named attribute, like Tooltip's `shouldFlip`, and a reflected
// string property, like a component's `size`.
const TAG = 'render-from-args-test-element';

class RenderFromArgsTestElement extends LitElement {
  static override properties = {
    shouldFlip: { type: Boolean, attribute: 'should-flip' },
    size: { type: String, reflect: true },
  };

  declare shouldFlip: boolean;

  declare size?: string;

  constructor() {
    super();
    this.shouldFlip = true;
  }
}

if (!customElements.get(TAG)) {
  customElements.define(TAG, RenderFromArgsTestElement);
}

const elementIn = async (
  canvasElement: HTMLElement
): Promise<RenderFromArgsTestElement> => {
  const element = canvasElement.querySelector(TAG) as RenderFromArgsTestElement;
  await element.updateComplete;
  return element;
};

export default {
  title: 'renderFromArgs/Tests',
  component: TAG,
  render: renderFromArgs,
  tags: ['!autodocs', 'dev'],
} as Meta;

// ──────────────────────────────────────────────────────────────
// TEST: Args the built-in render mishandles
// ──────────────────────────────────────────────────────────────

export const EmptyValueTest: Story = {
  args: { size: '' },
  play: async ({ canvasElement, step }) => {
    const element = await elementIn(canvasElement);

    await step('an empty string is left out, as unset', async () => {
      expect(element.size, 'size stays unset').toBeUndefined();
      expect(element.hasAttribute('size'), 'no size attribute').toBe(false);
    });
  },
};

export const BooleanFalseTest: Story = {
  args: { 'should-flip': false },
  play: async ({ canvasElement, step }) => {
    const element = await elementIn(canvasElement);

    await step('false turns off a property that defaults to true', async () => {
      expect(element.shouldFlip, 'shouldFlip is false').toBe(false);
    });
  },
};

export const AriaAndDataArgsTest: Story = {
  args: {
    'aria-label': 'Labelled',
    'aria-expanded': false,
    'data-state': 'open',
    'data-flag': true,
    'data-off': false,
  },
  play: async ({ canvasElement, step }) => {
    const element = await elementIn(canvasElement);

    await step('aria-* and data-* args are attributes', async () => {
      expect(element.getAttribute('aria-label'), 'aria-label').toBe('Labelled');
      expect(element.getAttribute('aria-expanded'), 'aria boolean').toBe(
        'false'
      );
      expect(element.getAttribute('data-state'), 'data string').toBe('open');
      expect(element.getAttribute('data-flag'), 'data true').toBe('');
      expect(element.hasAttribute('data-off'), 'data false').toBe(false);
      expect(
        Object.prototype.hasOwnProperty.call(element, 'aria-label'),
        'no stray property'
      ).toBe(false);
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Args the built-in render handles
// ──────────────────────────────────────────────────────────────

export const PropertyArgWinsTest: Story = {
  args: { 'should-flip': false, shouldFlip: true },
  play: async ({ canvasElement, step }) => {
    const element = await elementIn(canvasElement);

    await step('an arg for the property itself takes precedence', async () => {
      expect(element.shouldFlip, 'shouldFlip follows its own arg').toBe(true);
    });
  },
};

export const BuiltInArgsTest: Story = {
  args: {
    size: 'l',
    '--render-from-args-color': 'red',
    'icon-slot': '<span>Icon</span>',
  },
  play: async ({ canvasElement, step }) => {
    const element = await elementIn(canvasElement);

    await step('keeps the built-in render for other args', async () => {
      expect(element.getAttribute('size'), 'size reflects').toBe('l');
      expect(
        element.style.getPropertyValue('--render-from-args-color'),
        'custom property is set'
      ).toBe('red');
      expect(
        element.querySelector('[slot="icon"]')?.textContent,
        'slot content gets its slot'
      ).toBe('Icon');
      expect(element.shouldFlip, 'shouldFlip keeps its default').toBe(true);
    });
  },
};
