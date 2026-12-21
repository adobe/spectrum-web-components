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

import '../../swc-message-sources.js';

import {
  layoutContexts,
  layoutContextsLegend,
  theme,
  vrtParameters,
} from '../../../../../.storybook/helpers/index.js';

// Metadata

const meta: Meta = {
  title: 'AI Toolkit/Message sources/Message sources VRT',
  component: 'swc-message-sources',
  tags: ['dev'],
};

export default meta;

// Helpers

const DESCRIPTIONS = {
  'block-flow':
    'Host fills the container width; the disclosure stays content-sized.',
  'flex-row-stretch': 'Gray sibling is taller. Host keeps its content height.',
  'grid-stretch': 'Host fills the track width and keeps its content height.',
  'flex-shrink':
    'Keeps its minimum content width and overflows the container; expanded links wrap.',
  'grid-narrow-track':
    'Host fits the 40px track; the disclosure and source text can overflow.',
  'flex-grow':
    'Consumer flex: 1 widens the host and list; the disclosure stays content-sized.',
  'inline-flow': 'Breaks onto its own line and fills the container width.',
} as const;

// VRT stories

export const LayoutContexts: Story = {
  render: () =>
    theme(
      html`
        ${layoutContextsLegend}
        ${[false, true].map((open) =>
          layoutContexts(
            html`
              <swc-message-sources ?open=${open}>
                <a href="#campaign-brief">Campaign brief</a>
                <a href="#brand-guide">Brand guide</a>
              </swc-message-sources>
            `,
            {
              label: open ? 'Expanded' : 'Collapsed',
              descriptions: DESCRIPTIONS,
            }
          )
        )}
      `,
      'light',
      'ltr'
    ),
  parameters: vrtParameters,
};
