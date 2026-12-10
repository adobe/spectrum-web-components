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

import { html, type TemplateResult } from 'lit';
import { ref } from 'lit/directives/ref.js';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { expect, fn, waitFor } from 'storybook/test';

import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc-icons/swc-icon-cut.js';
import '@adobe/spectrum-wc-icons/swc-icon-more.js';
import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu/swc-menu-item.js';
import '@adobe/spectrum-wc/components/thumbnail/swc-thumbnail.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A `<swc-menu>` is a list of actions or options anchored to a trigger. It
 * renders in the top layer and follows the
 * [menu button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)
 * pattern: the trigger you reference with `for` or `triggerElement` opens
 * the list and receives `aria-haspopup` and `aria-expanded`.
 */
const meta: Meta = {
  title: 'Menu',
  component: 'swc-menu',
  args: {
    'swc-open-event': fn(),
    'swc-after-open-event': fn(),
    'swc-close-event': fn(),
    'swc-after-close-event': fn(),
  },
  argTypes: {
    // Internal CSS-only state `Menu` sets itself; hidden so a control value
    // can't clobber it.
    'actual-placement': {
      table: { disable: true },
      control: false,
    },
  },
  parameters: {
    docs: {
      subtitle: `Menus display a list of actions or options that a user can choose.`,
    },
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/Mngz9H7WZLbrCvGQf3GnsY/S2---Web--Desktop-scale-?node-id=37252-553',
    },
    // Pending a real Stackblitz project for swc-menu. The one linked from the
    // migration ticket builds against 1st-gen, so it would send consumers to
    // the API this component replaces.
    // stackblitz: { url: '' },
    // swc-menu-item is a second element of this component; surface its API
    // table alongside swc-menu's on the docs page.
    additionalApiTables: ['swc-menu-item'],
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

const defaultItems = html`
  <swc-menu-item><span slot="label">Cut</span></swc-menu-item>
  <swc-menu-item><span slot="label">Copy</span></swc-menu-item>
  <swc-menu-item><span slot="label">Paste</span></swc-menu-item>
`;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  args: {
    open: false,
    for: 'playground-trigger',
    'actual-placement': null,
    placement: 'bottom-start',
    'should-flip': true,
  },
  render: (args) => html`
    <swc-button id="playground-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      ?open=${args.open}
      for=${args.for}
      placement=${args.placement}
      .shouldFlip=${args['should-flip']}
    >
      ${defaultItems}
    </swc-menu>
  `,
  tags: ['dev'],
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  args: {
    open: true,
    for: 'overview-trigger',
    'actual-placement': null,
  },
  render: (args) => html`
    <swc-button id="overview-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      ?open=${args.open}
      for=${args.for}
    >
      ${defaultItems}
    </swc-menu>
  `,
  tags: ['overview'],
};

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  args: {
    for: 'anatomy-trigger',
    'actual-placement': null,
  },
  render: (args) => html`
    <swc-button id="anatomy-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for=${args.for}
    >
      ${defaultItems}
    </swc-menu>
  `,
  // Forces the surface open so the anatomy is visible without a click.
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };
    menu.open = true;
    // The native popover lives on the shadow-internal `.swc-Menu` surface,
    // not on the `<swc-menu>` host, so `:popover-open` is checked there.
    await waitFor(() => {
      expect(
        menu.shadowRoot?.querySelector('.swc-Menu')?.matches(':popover-open')
      ).toBe(true);
    });
  },
  tags: ['anatomy'],
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Sizes: Story = {
  args: {
    for: 'sizes-trigger',
    'actual-placement': null,
    size: 'm',
  },
  render: (args) => html`
    <swc-button id="sizes-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for=${args.for}
      size=${args.size}
    >
      ${defaultItems}
    </swc-menu>
  `,
  tags: ['options'],
};

export const ItemContent: Story = {
  args: {
    for: 'item-content-trigger',
    'actual-placement': null,
  },
  render: (args) => html`
    <swc-button id="item-content-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for=${args.for}
    >
      <swc-menu-item>
        <swc-icon-copy slot="visual"></swc-icon-copy>
        <span slot="label">Copy</span>
        <span slot="secondary">⌘C</span>
      </swc-menu-item>
      <swc-menu-item disabled>
        <swc-icon-cut slot="visual"></swc-icon-cut>
        <span slot="label">Cut</span>
        <span slot="description">Cut the selected text</span>
        <span slot="secondary">⌘X</span>
      </swc-menu-item>
      <swc-menu-item>
        <swc-thumbnail slot="visual">
          <img src="./images/avatar-preview.png" alt="" />
        </swc-thumbnail>
        <span slot="label">Paste</span>
        <span slot="secondary">⌘V</span>
      </swc-menu-item>
      <swc-menu-item disabled>
        <swc-thumbnail slot="visual">
          <img src="./images/landscape-asset.jpg" alt="" />
        </swc-thumbnail>
        <span slot="label">Paste special</span>
        <span slot="description">Keeps the source formatting</span>
        <span slot="secondary">⌘⇧V</span>
      </swc-menu-item>
    </swc-menu>
  `,
  tags: ['options'],
};
ItemContent.storyName = 'Item content';

export const Placements: Story = {
  render: (args) => html`
    <swc-button id="placement-bottom-start-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for="placement-bottom-start-trigger"
      placement="bottom-start"
    >
      ${defaultItems}
    </swc-menu>
    <swc-button id="placement-top-start-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for="placement-top-start-trigger"
      placement="top-start"
    >
      ${defaultItems}
    </swc-menu>
    <swc-button id="placement-start-top-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for="placement-start-top-trigger"
      placement="start-top"
    >
      ${defaultItems}
    </swc-menu>
    <swc-button id="placement-end-top-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for="placement-end-top-trigger"
      placement="end-top"
    >
      ${defaultItems}
    </swc-menu>
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
};

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const States: Story = {
  args: {
    for: 'states-trigger',
    'actual-placement': null,
  },
  render: (args) => html`
    <swc-button id="states-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for=${args.for}
    >
      ${defaultItems}
    </swc-menu>
  `,
  tags: ['states'],
};

export const ItemStates: Story = {
  args: {
    for: 'item-states-trigger',
    'actual-placement': null,
  },
  render: (args) => html`
    <swc-button id="item-states-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for=${args.for}
    >
      <swc-menu-item><span slot="label">Default</span></swc-menu-item>
      <swc-menu-item disabled>
        <span slot="label">Disabled</span>
      </swc-menu-item>
    </swc-menu>
  `,
  tags: ['states'],
};
ItemStates.storyName = 'Item states';

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const OpenAndClose: Story = {
  args: {
    for: 'open-close-trigger',
    'actual-placement': null,
  },
  render: (args) => html`
    <swc-button id="open-close-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for=${args.for}
    >
      ${defaultItems}
    </swc-menu>
  `,
  tags: ['behaviors'],
};
OpenAndClose.storyName = 'Open and close';

// Exercises `triggerElement`, for referencing a trigger across a shadow
// boundary where `for`'s id lookup can't reach.
// Pairs a demo with a small caption naming what it shows.
function captioned(caption: string, content: TemplateResult): TemplateResult {
  return html`
    <div
      style="display: flex; flex-direction: column; gap: var(--swc-spacing-100);"
    >
      <div class="swc-Detail swc-Detail--sizeS">${caption}</div>
      ${content}
    </div>
  `;
}

// Wires a menu to a trigger by reference rather than by `id`, which is the
// subject of this story. Both triggers take the same path, so the pair shows
// that the trigger's own element type is the only difference.
//
// Resolved from the menu's own `ref` rather than the wrapper's: an element
// part runs before the child part inside it, so a ref on the wrapper fires
// while it is still empty.
function menuWithTrigger(trigger: TemplateResult): TemplateResult {
  return html`
    <div>${trigger}</div>
    <swc-menu
      ${ref((el) => {
        const resolved = el?.previousElementSibling?.firstElementChild;
        if (el && resolved) {
          (
            el as HTMLElement & { triggerElement: HTMLElement | null }
          ).triggerElement = resolved as HTMLElement;
        }
      })}
    >
      ${defaultItems}
    </swc-menu>
  `;
}

export const TriggerElement: Story = {
  tags: ['behaviors'],
  parameters: { flexLayout: 'row-wrap' },
  render: () => html`
    ${captioned(
      'swc-button trigger',
      menuWithTrigger(html`
        <swc-button>Edit</swc-button>
      `)
    )}
    ${captioned(
      'swc-action-button trigger',
      menuWithTrigger(html`
        <swc-action-button accessible-label="More actions">
          <swc-icon-more slot="icon"></swc-icon-more>
        </swc-action-button>
      `)
    )}
  `,
};
TriggerElement.storyName = 'Trigger element';

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  args: {
    for: 'a11y-trigger',
    'actual-placement': null,
  },
  render: (args) => html`
    <swc-button id="a11y-trigger">Edit</swc-button>
    <swc-menu
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      for=${args.for}
    >
      ${defaultItems}
    </swc-menu>
  `,
  // Forces the surface open so the ARIA/keyboard notes below have something
  // to point at without requiring a click first.
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const menu = canvasElement.querySelector('swc-menu') as HTMLElement & {
      open: boolean;
    };
    menu.open = true;
    // The native popover lives on the shadow-internal `.swc-Menu` surface,
    // not on the `<swc-menu>` host, so `:popover-open` is checked there.
    await waitFor(() => {
      expect(
        menu.shadowRoot?.querySelector('.swc-Menu')?.matches(':popover-open')
      ).toBe(true);
    });
  },
  tags: ['a11y'],
};
