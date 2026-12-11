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

import { html, nothing } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import '../../swc-thread-alert.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/close-button/swc-close-button.js';

import {
  layoutContexts,
  layoutContextsLegend,
  theme,
  vrtParameters,
} from '../../../../../.storybook/helpers/index.js';

// Metadata

const meta: Meta = {
  title: 'AI Toolkit/Thread alert/Thread alert VRT',
  component: 'swc-thread-alert',
  tags: ['dev'],
};

export default meta;

// Helpers

const DESCRIPTIONS = {
  'block-flow': 'Host and surface fill the container width.',
  'flex-row-stretch':
    'Keeps its content height. The action can cause the message to wrap beside the sibling.',
  'grid-stretch':
    'Fills the track width and keeps its content height; the message can wrap.',
  'flex-shrink':
    'Consumer shrink pressure collapses the host; surface padding and controls overflow.',
  'grid-narrow-track':
    'Host and surface fit the 40px track. Text wraps vertically; controls can overflow.',
  'flex-grow':
    'Consumer flex: 1 widens both the host and surface, without stretching their height.',
  'inline-flow': 'Breaks onto its own line and fills the container width.',
} as const;

// VRT stories

export const LayoutContexts: Story = {
  render: () =>
    theme(
      html`
        ${layoutContextsLegend}
        ${[false, true].map((action) =>
          layoutContexts(
            html`
              <swc-thread-alert>
                Try again.
                ${action
                  ? html`
                      <swc-button slot="actions" variant="secondary" size="s">
                        Retry
                      </swc-button>
                    `
                  : nothing}
                <swc-close-button
                  slot="dismiss"
                  accessible-label="Dismiss message"
                ></swc-close-button>
              </swc-thread-alert>
            `,
            {
              label: action ? 'With action' : 'Message and dismiss',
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
