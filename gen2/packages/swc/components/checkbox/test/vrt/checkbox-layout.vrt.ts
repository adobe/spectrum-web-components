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

import '@adobe/spectrum-wc/components/checkbox/swc-checkbox.js';

import {
  layoutContexts,
  layoutContextsLegend,
  theme,
  vrtParameters,
} from '../../../../.storybook/helpers/index.js';

// ────────────────
//    METADATA
// ────────────────

const meta: Meta = {
  title: 'Checkbox/Checkbox VRT',
  component: 'swc-checkbox',
  tags: ['dev'],
};

export default meta;

// ────────────────
//    HELPERS
// ────────────────

// Content-sized: the host hugs the box and label, like a native checkbox and
// its label, and a long label wraps inside the container.
const DESCRIPTIONS = {
  'flex-row-stretch': 'Gray sibling is taller. Host keeps its natural height.',
  'grid-stretch':
    'Gray sibling is taller. Host keeps its natural width and height.',
  'flex-shrink':
    'Gray sibling is wider than the container. The label wraps between words, and the host shrinks no narrower than its longest word.',
  'grid-narrow-track':
    'Track is 40px wide. The host holds its longest word and overflows the track.',
  'inline-flow':
    'Placed between lines of text. Sits on the text baseline and flows with it.',
} as const;

const layoutContent = () => html`
  ${layoutContextsLegend}
  ${layoutContexts(
    html`
      <swc-checkbox checked>
        <span slot="label">Send me product updates</span>
      </swc-checkbox>
    `,
    { descriptions: DESCRIPTIONS }
  )}
`;

// ────────────────
//    VRT STORIES
// ────────────────

// A checkbox hugs its box and label, so its host box should match the
// rendered checkbox in every flex and grid context an app is likely to place
// it in.
export const LayoutContexts: Story = {
  render: () => theme(layoutContent(), 'light', 'ltr'),
  parameters: vrtParameters,
};
