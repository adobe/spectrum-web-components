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
 * `SlotTextController` is a Lit `ReactiveController` that observes whether a slot
 * contains meaningful text or element content. Components use it to switch to an
 * icon-only presentation when no visible label is provided — for example
 * [Badge](../?path=/docs/components-badge--docs) and
 * [Button](../?path=/docs/components-button--docs).
 *
 * It replaces the `ObserveSlotText` mixin. Bind `handleSlotChange` to the
 * observed slot's `@slotchange` event so content added or removed after the
 * first render is tracked; a `characterData` `MutationObserver` additionally
 * catches in-place text edits. Read `hasContent` in `render()`.
 */
const meta = preview.meta({
  title: 'Controllers/Slot text controller',
  component: 'demo-slot-text-host',
  render: () => html`
    <demo-slot-text-host>Verified</demo-slot-text-host>
  `,
  parameters: {
    docs: {
      subtitle: 'Tracks whether a slot has meaningful text or element content.',
    },
    layout: 'centered',
  },
  tags: ['migrated', 'controller'],
});

export { meta };

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground = meta.story({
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

export const ContentPresence = meta.story({
  name: 'Content presence',
  render: () => html`
    <demo-slot-text-host>Verified</demo-slot-text-host>
    <demo-slot-text-host></demo-slot-text-host>
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['behaviors'],
});

export const ElementContent = meta.story({
  name: 'Element content',
  render: () => html`
    <demo-slot-text-host>
      <strong>Rich</strong>
      label
    </demo-slot-text-host>
  `,
  tags: ['behaviors'],
});

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility = meta.story({
  render: () => html`
    <demo-slot-text-host>Verified</demo-slot-text-host>
  `,
  tags: ['a11y'],
});
