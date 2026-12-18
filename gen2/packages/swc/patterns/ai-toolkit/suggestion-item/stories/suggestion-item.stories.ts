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
import { fn } from 'storybook/test';

import '../swc-suggestion-item.js';

import preview from '../../../../.storybook/preview';

// ────────────────
//    METADATA
// ────────────────

/**
 * Interactive follow-up chip action used inside `<swc-suggestion-group>`.
 * Label content is provided via the default slot.
 */
const meta = preview.meta({
  title: 'AI Toolkit/Suggestion group/Suggestion item',
  component: 'swc-suggestion-item',
  args: {
    'default-slot': 'Create a slide deck from this',
    'swc-suggestion-event': fn(),
  },
  parameters: {
    docs: {
      subtitle: 'Interactive chip action used in suggestion groups.',
    },
    layout: 'padded',
  },
  excludeStories: ['meta'],
  tags: ['migrated'],
});

export { meta };

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground = meta.story({
  tags: ['dev'],
});

// ──────────────────────────────
//    OVERVIEW STORY
// ──────────────────────────────

export const Overview = meta.story({
  tags: ['overview'],
});

// ──────────────────────────
//    ANATOMY STORY
// ──────────────────────────

export const Anatomy = meta.story({
  args: {
    'default-slot': 'Create a slide deck from this',
  },
  tags: ['anatomy'],
});

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Labels = meta.story({
  render: () => html`
    <div style="display:flex;flex-direction:column;gap:24px;">
      <div style="display:flex;flex-direction:column;gap:8px;">
        <swc-suggestion-item>Short action</swc-suggestion-item>
        <span class="swc-Detail swc-Detail--sizeS">Short label</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <swc-suggestion-item>
          Create a year-over-year growth chart for the next decade
        </swc-suggestion-item>
        <span class="swc-Detail swc-Detail--sizeS">Long label</span>
      </div>
    </div>
  `,
  tags: ['options'],
});

// ────────────────────────────────
//    ACCESSIBILITY STORY
// ────────────────────────────────

export const Accessibility = meta.story({
  args: {
    'default-slot': 'Create a slide deck from this',
  },
  tags: ['a11y'],
});
