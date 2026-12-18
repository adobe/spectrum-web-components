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

import { AVATAR_VALID_SIZES } from '@adobe/spectrum-wc-core/components/avatar/Avatar.types.js';

import '@adobe/spectrum-wc/components/avatar/swc-avatar.js';
import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';

import preview from '../../../.storybook/preview';

// ────────────────
//    METADATA
// ────────────────

/**
 * An avatar displays a circular profile image representing a person or entity.
 */
const meta = preview.meta({
  title: 'Avatar',
  component: 'swc-avatar',
  args: {
    size: 100,
  },
  parameters: {
    docs: {
      subtitle: 'A circular profile image for identifying a person or entity.',
    },
    stackblitz: {
      url: 'https://stackblitz.com/edit/vitejs-vite-bfsrbyma?file=src%2Fmy-element.ts',
    },
    flexLayout: 'row-wrap',
  },
  tags: ['migrated'],
});

export { meta };

// ────────────────────
//    HELPERS
// ────────────────────

const PLACEHOLDER_SRC = './images/avatar-preview.png';

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

// The outline variant gets a dark backdrop from a decorator, so the outline
// stays visible.
export const Playground = meta.story({
  decorators: [
    (story, { args }) => html`
      <div
        style=${args.outline
          ? 'padding:16px;background:linear-gradient(to right,rgb(15,23,42),rgb(51,65,85));border-radius:8px;'
          : ''}
      >
        ${story()}
      </div>
    `,
  ],
  tags: ['dev'],
  args: {
    src: PLACEHOLDER_SRC,
    alt: 'Jane Doe',
    size: '100',
    outline: false,
    disabled: false,
  },
});

// ──────────────────────────
//    OVERVIEW STORIES
// ──────────────────────────

export const Overview = meta.story({
  tags: ['overview'],
  args: {
    src: PLACEHOLDER_SRC,
    alt: 'Jane Doe',
  },
});

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy = meta.story({
  render: (args) => html`
    <swc-avatar
      src=${args.src}
      alt=${args.alt || nothing}
      size=${args.size}
    ></swc-avatar>
  `,
  args: {
    src: PLACEHOLDER_SRC,
    alt: 'Jane Doe',
    size: '500',
  },
  tags: ['anatomy'],
});

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes = meta.story({
  render: (args) => html`
    ${AVATAR_VALID_SIZES.map(
      (size) => html`
        <swc-avatar
          src=${args.src}
          alt="Jane Doe, size ${size}"
          size=${size}
        ></swc-avatar>
      `
    )}
  `,
  args: {
    src: PLACEHOLDER_SRC,
  },
  parameters: {
    flexLayout: 'row-wrap',
  },
  tags: ['options'],
});

export const Decorative = meta.story({
  render: (args) => html`
    <swc-avatar
      src=${args.src}
      alt=""
      size=${args.size}
      decorative
    ></swc-avatar>
    Jane Doe
  `,
  args: {
    src: PLACEHOLDER_SRC,
    size: '500',
  },
  tags: ['options'],
});

export const Outline = meta.story({
  render: (args) => html`
    <div
      style="display:inline-flex;gap:8px;align-items:center;padding:16px;background:linear-gradient(to right,rgb(15,23,42),rgb(51,65,85));border-radius:8px;"
    >
      <swc-avatar
        src=${args.src}
        alt=${args.alt || nothing}
        size="500"
        outline
      ></swc-avatar>
      <swc-avatar
        src=${args.src}
        alt=${args.alt || nothing}
        size="1000"
        outline
      ></swc-avatar>
    </div>
  `,
  args: {
    src: PLACEHOLDER_SRC,
    alt: 'Jane Doe',
  },
  tags: ['options'],
});

// ──────────────────────────────
//    STATES STORIES
// ──────────────────────────────

export const Disabled = meta.story({
  render: (args) => html`
    <swc-avatar
      src=${args.src}
      alt=${args.alt || nothing}
      size=${args.size}
      disabled
    ></swc-avatar>
  `,
  args: {
    src: PLACEHOLDER_SRC,
    alt: 'Jane Doe',
    size: '500',
  },
  tags: ['states'],
});

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const InActionButton = meta.story({
  render: (args) => html`
    <swc-action-button>
      <swc-avatar slot="icon" src=${args.src} alt="" decorative></swc-avatar>
      Jane Doe
    </swc-action-button>
    <swc-action-button accessible-label="Jane Doe">
      <swc-avatar slot="icon" src=${args.src} alt="" decorative></swc-avatar>
    </swc-action-button>
    <swc-action-button size="xl">
      <swc-avatar slot="icon" src=${args.src} alt="" decorative></swc-avatar>
      Jane Doe
    </swc-action-button>
    <swc-action-button size="xl" accessible-label="Jane Doe">
      <swc-avatar slot="icon" src=${args.src} alt="" decorative></swc-avatar>
    </swc-action-button>
  `,
  args: {
    src: PLACEHOLDER_SRC,
  },
  tags: ['behaviors'],
  parameters: {
    flexLayout: 'row-wrap',
  },
});

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility = meta.story({
  render: (args) => html`
    <swc-avatar src=${args.src} alt="Jane Doe" size=${args.size}></swc-avatar>
    <swc-avatar src=${args.src} alt="" size=${args.size}></swc-avatar>
  `,
  args: {
    src: PLACEHOLDER_SRC,
    size: '500',
  },
  tags: ['a11y'],
});
