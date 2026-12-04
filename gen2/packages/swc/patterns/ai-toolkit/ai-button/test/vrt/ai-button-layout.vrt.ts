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

import '../../swc-ai-button.js';

import {
  layoutContexts,
  layoutContextsLegend,
  theme,
  vrtParameters,
} from '../../../../../.storybook/helpers/index.js';

// Metadata

const meta: Meta = {
  title: 'AI Toolkit/AI button/AI button VRT',
  component: 'swc-ai-button',
  tags: ['dev'],
};

export default meta;

// VRT stories

export const LayoutContexts: Story = {
  render: () =>
    theme(
      html`
        ${layoutContextsLegend}
        ${layoutContexts(
          html`
            <swc-ai-button>Ask AI</swc-ai-button>
          `,
          {
            label: 'Icon and label',
            descriptions: {
              'grid-narrow-track':
                'Keeps its label width and overflows the 40px track.',
              'flex-grow':
                'Consumer flex: 1 widens the host; the button keeps its natural size.',
            },
          }
        )}
        ${layoutContexts(
          html`
            <swc-ai-button accessible-label="Ask AI"></swc-ai-button>
          `,
          {
            label: 'Icon only',
            descriptions: {
              'flex-grow':
                'Consumer flex: 1 widens the host; the button stays square.',
            },
          }
        )}
      `,
      'light',
      'ltr'
    ),
  parameters: vrtParameters,
};
