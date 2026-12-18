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

import './demo-hosts.js';

import preview from '../../../../swc/.storybook/preview';

// ────────────────
//    METADATA
// ────────────────

/**
 * `TriggerPressController` is a Lit `ReactiveController` that wires
 * click-to-toggle on a trigger for a native light-dismissible surface
 * (`popover="auto"`, a non-modal `<dialog>`) without the surface reopening on
 * the same click that was meant to close it.
 */
const meta = preview.meta({
  title: 'Controllers/Trigger press controller',
  component: 'demo-press-guard-host',
  render: () => html`
    <demo-press-guard-host></demo-press-guard-host>
  `,
  parameters: {
    docs: {
      subtitle:
        'Click-to-toggle for a light-dismissible surface without the reopen bug.',
    },
  },
  tags: ['migrated', 'controller'],
});

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground = meta.story({
  render: () => html`
    <demo-press-guard-host></demo-press-guard-host>
  `,
  tags: ['dev'],
});

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview = meta.story({
  tags: ['overview'],
});

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

// Click the button, then click it again: the popover closes instead of
// reopening, even though pressing the trigger while open light-dismisses it
// before the trailing click fires.
export const ReclickCloses = meta.story({
  name: 'Re-click closes',
  tags: ['behaviors'],
});

// Same markup, but the trigger uses a naive `open = !open` click handler
// instead of the controller. Click the button, then click it again: the
// naive handler reads `open` as already `false` (the light-dismiss already
// closed it) and flips it back to `true`, reopening the popover.
export const NaiveReopenBug = meta.story({
  name: 'Naive reopen bug',
  render: () => html`
    <demo-press-guard-host naive></demo-press-guard-host>
  `,
  tags: ['behaviors'],
});
