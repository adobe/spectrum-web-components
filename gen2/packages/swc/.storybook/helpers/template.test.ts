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

import { html } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { expect } from 'storybook/test';

import { createTemplate } from './template.js';

// No shipped component exposes a CSS part or a custom state yet, so these
// tests use a minimal element with one of each.
const TAG = 'template-test-element';

if (!customElements.get(TAG)) {
  customElements.define(
    TAG,
    class extends HTMLElement {
      constructor() {
        super();
        const internals = this.attachInternals();
        internals.states.add('active');
        this.attachShadow({ mode: 'open' }).innerHTML =
          '<span part="label">Label</span>';
      }
    }
  );
}

const template = createTemplate(TAG);

const RED = 'rgb(255, 0, 0)';
const BLUE = 'rgb(0, 0, 255)';

const labelBorder = (element: Element): string => {
  const label = element.shadowRoot?.querySelector('[part="label"]');
  return label ? getComputedStyle(label).borderTopColor : '';
};

const outlineColor = (element: Element): string =>
  getComputedStyle(element).outlineColor;

export default {
  title: 'createTemplate/Tests',
  tags: ['!autodocs', 'dev'],
} as Meta;

// ──────────────────────────────────────────────────────────────
// TEST: Scoped part and state styles
// ──────────────────────────────────────────────────────────────

export const SiblingStylesTest: Story = {
  render: () => html`
    <div>
      ${template({
        'label-part': `border: 2px solid ${RED};`,
        'active-state': `outline: 2px solid ${RED};`,
      })}
      ${template({
        'label-part': `border: 2px solid ${BLUE};`,
        'active-state': `outline: 2px solid ${BLUE};`,
      })}
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const [first, second] = canvasElement.querySelectorAll(TAG);

    await step('each instance keeps its own part style', async () => {
      expect(labelBorder(first), 'first label border is red').toBe(RED);
      expect(labelBorder(second), 'second label border is blue').toBe(BLUE);
    });

    await step('each instance keeps its own state style', async () => {
      expect(outlineColor(first), 'first outline is red').toBe(RED);
      expect(outlineColor(second), 'second outline is blue').toBe(BLUE);
    });
  },
};

export const UnstyledSiblingTest: Story = {
  render: () => html`
    <div>
      ${template({ 'label-part': `border: 2px solid ${RED};` })} ${template()}
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const [, second] = canvasElement.querySelectorAll(TAG);

    await step('an instance without part args stays unstyled', async () => {
      const label = second.shadowRoot?.querySelector('[part="label"]');
      expect(
        label && getComputedStyle(label).borderTopStyle,
        'second label has no border'
      ).toBe('none');
    });
  },
};
