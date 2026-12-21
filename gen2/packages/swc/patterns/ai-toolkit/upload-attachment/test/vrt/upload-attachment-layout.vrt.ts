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

import '../../swc-upload-attachment.js';
import '@adobe/spectrum-wc/components/asset/swc-asset.js';

import {
  layoutContexts,
  layoutContextsLegend,
  theme,
  vrtParameters,
} from '../../../../../.storybook/helpers/index.js';

// Metadata

const meta: Meta = {
  title: 'AI Toolkit/Upload attachment/Upload attachment VRT',
  component: 'swc-upload-attachment',
  tags: ['dev'],
};

export default meta;

// Helpers

const thumbnail = () => html`
  <swc-asset slot="thumbnail">
    <img src="images/landscape-asset.jpg" alt="Campaign landscape" />
  </swc-asset>
`;

const CARD_DESCRIPTIONS = {
  'block-flow':
    'Fills the container width. The surface is inset 2px for the focus ring.',
  'flex-row-center':
    'Centered at content width; the surface is inset 2px for the focus ring.',
  'flex-column-center':
    'Centered at content width; the surface is inset 2px for the focus ring.',
  'grid-place-items':
    'Centered at content width; the surface is inset 2px for the focus ring.',
  'grid-place-content':
    'Track sizes to content; the surface is inset 2px for the focus ring.',
  'flex-row-stretch':
    'Keeps its content height beside the taller sibling, including the 2px surface inset.',
  'grid-stretch':
    'Fills the track width and keeps its content height, including the 2px surface inset.',
  'flex-shrink':
    'Host shrinks to the container width; metadata truncates and a thumbnail can overflow.',
  'grid-narrow-track':
    'Host fits the 40px track. Metadata truncates; a thumbnail can overflow.',
  'flex-grow':
    'Consumer flex: 1 widens the host and surface; height stays content-sized.',
  'inline-flow':
    'Breaks onto its own line and fills the width, with a 2px surface inset.',
} as const;

const MEDIA_DESCRIPTIONS = {
  'block-flow':
    'Fixed square host. The surface is inset 2px for the focus ring.',
  'flex-shrink':
    'Consumer shrink pressure collapses the host width; the preview is clipped.',
  'grid-narrow-track':
    'The host is capped at the 40px track width; its fixed height stays unchanged.',
  'flex-grow':
    'Consumer flex: 1 widens the host and preview; the fixed height stays unchanged.',
  'inline-flow': 'Breaks onto its own line and keeps its fixed square size.',
} as const;

// VRT stories

export const LayoutContexts: Story = {
  render: () =>
    theme(
      html`
        ${layoutContextsLegend}
        ${[false, true].map((preview) =>
          layoutContexts(
            html`
              <swc-upload-attachment type="card" dismissible>
                ${preview ? thumbnail() : nothing}
                <span slot="title">Brief.pdf</span>
                <span slot="subtitle">PDF</span>
              </swc-upload-attachment>
            `,
            {
              label: preview ? 'Card with thumbnail' : 'Card with metadata',
              blockSize: '160px',
              siblingBlockSize: '192px',
              descriptions: CARD_DESCRIPTIONS,
            }
          )
        )}
        ${(['m', 'l'] as const).map((size) =>
          layoutContexts(
            html`
              <swc-upload-attachment
                type="media"
                size=${size}
                accessible-label="Campaign landscape"
                dismissible
              >
                ${thumbnail()}
              </swc-upload-attachment>
            `,
            {
              label: `Media, size ${size}`,
              blockSize: '160px',
              siblingBlockSize: '192px',
              descriptions: MEDIA_DESCRIPTIONS,
            }
          )
        )}
      `,
      'light',
      'ltr'
    ),
  parameters: vrtParameters,
};
