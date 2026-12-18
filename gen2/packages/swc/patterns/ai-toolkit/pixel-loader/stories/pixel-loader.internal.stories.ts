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

import '../swc-pixel-loader.js';

import preview from '../../../../.storybook/preview';
import { PIXEL_LOADER_PRESET_NAMES } from '../data.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * The AI pixel loader: an assembling/disassembling "pixel-fall"
 * icon animation for loading and generating states.
 */
const meta = preview.meta({
  title: 'AI Toolkit/Pixel loader',
  component: 'swc-pixel-loader',
  args: {
    label: 'Loading',
  },
  argTypes: {
    // The `undefined` option is a sentinel, not a preset: it clears `preset` so the
    // loader falls back to `icon`. The manifest cannot express that.
    preset: {
      options: [undefined, ...PIXEL_LOADER_PRESET_NAMES],
    },
  },
  parameters: {
    docs: {
      subtitle: 'Assembling/disassembling pixel icon loading indicator.',
    },
    layout: 'centered',
  },
  excludeStories: ['meta'],
  tags: ['migrated'],
});

export { meta };

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground = meta.story({
  args: {
    icon: 'aiLogo',
  },
  tags: ['dev'],
});

// ──────────────────────────────
//    OVERVIEW STORY
// ──────────────────────────────

export const Overview = meta.story({
  args: {
    icon: 'aiLogo',
  },
  tags: ['overview'],
});

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy = meta.story({
  args: {
    icon: 'aiLogo',
  },
  tags: ['anatomy'],
});

// ──────────────────────────────
//    OPTIONS STORIES
// ──────────────────────────────

const SAMPLE_ICONS = [
  'aiLogo',
  'brush',
  'eye',
  'hourglass',
  'mag',
  'folder',
  'adobeA',
  'comment',
] as const;

export const Icons = meta.story({
  render: (args) => html`
    ${SAMPLE_ICONS.map(
      (icon) => html`
        <swc-pixel-loader
          label=${args.label}
          icon=${icon}
          paused
        ></swc-pixel-loader>
      `
    )}
  `,
  tags: ['options'],
  parameters: { flexLayout: 'row-wrap' },
});

export const Presets = meta.story({
  render: (args) => html`
    <swc-pixel-loader label=${args.label} preset="mega"></swc-pixel-loader>
  `,
  tags: ['options'],
});

// ──────────────────────────────
//    STATES STORIES
// ──────────────────────────────

export const States = meta.story({
  render: (args) => html`
    <swc-pixel-loader label=${args.label} icon="aiLogo"></swc-pixel-loader>
    <swc-pixel-loader
      label=${args.label}
      icon="aiLogo"
      paused
    ></swc-pixel-loader>
  `,
  tags: ['states'],
  parameters: { flexLayout: 'row-wrap' },
});

// ────────────────────────────────
//    ACCESSIBILITY STORY
// ────────────────────────────────

export const Accessibility = meta.story({
  args: {
    icon: 'aiLogo',
  },
  tags: ['a11y'],
});
