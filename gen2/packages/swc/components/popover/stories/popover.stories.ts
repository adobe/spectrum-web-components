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
import { ref } from 'lit/directives/ref.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { fn } from 'storybook/test';

import { Popover } from '@adobe/spectrum-wc/popover';

import '@adobe/spectrum-wc/components/avatar/swc-avatar.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/button-group/swc-button-group.js';
import '@adobe/spectrum-wc/components/divider/swc-divider.js';
import '@adobe/spectrum-wc/components/popover/swc-popover.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * A `<swc-popover>` is an overlay element positioned relative to a trigger. It
 * renders in the top layer, anchors itself to the trigger, and points at it with
 * an arrow (tip) by default.
 *
 * In its default (non-modal) mode it renders an internal `<div popover="auto">`:
 * the page behind stays interactive and scrollable, and the browser dismisses it
 * on outside click or `Escape`. Setting `modal` renders a `<dialog>` opened via
 * `showModal()` instead, which traps focus, makes the page behind inert, and
 * exposes `role="dialog"`.
 *
 * Associate a trigger with `for` (an id in the same tree root) or the
 * `triggerElement` property; `open` controls visibility and `manual` opts out of
 * the built-in click-to-toggle.
 */
const meta: Meta = {
  title: 'Popover',
  component: 'swc-popover',
  args: {
    'swc-open-event': fn(),
    'swc-after-open-event': fn(),
    'swc-close-event': fn(),
    'swc-after-close-event': fn(),
  },
  argTypes: {
    // The `undefined` option is a sentinel, not a size: it clears `size` so the
    // popover fits its contents. The manifest cannot express that.
    size: {
      options: [undefined, ...Popover.VALID_SIZES],
    },
    // `actual-placement` is internal CSS-only state that `Popover` sets via
    // setAttribute once the PlacementController anchors the surface (the
    // flip-resolved physical side); the stylesheet keys tip orientation and the
    // entry fade on it. Hidden so a control value can't clobber the resolved side.
    'actual-placement': {
      table: { disable: true },
      control: false,
    },
  },
  parameters: {
    docs: {
      subtitle: `An overlay element positioned relative to a trigger`,
    },
    // Docs stories render the popover closed (just a trigger), which is not
    // visually meaningful, so disable Chromatic snapshots here. Dense VRT
    // coverage of the open surface lives in test/vrt/popover.vrt.ts instead.
    chromatic: { disableSnapshot: true },
  },
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    HELPERS
// ────────────────────

// A compact account card composed from existing components (avatar, divider,
// button) and the global typography classes. Passed as the popover's slotted
// content to show a realistic, polished example rather than a bare sentence.
const accountCard = `
  <div style="display: flex; flex-direction: column; gap: 16px;">
    <div style="display: flex; align-items: center; gap: 12px;">
      <swc-avatar
        src="./images/avatar-preview.png"
        alt=""
        size="300"
      ></swc-avatar>
      <div style="display: flex; flex-direction: column; gap: 2px;">
        <span class="swc-Title swc-Title--sizeS">Jess Lee</span>
        <span class="swc-Detail swc-Detail--sizeS">Product designer</span>
      </div>
    </div>
    <swc-divider size="s"></swc-divider>
    <p class="swc-Body swc-Body--sizeS">
      Manage your profile, notification preferences, and connected apps.
    </p>
    <swc-button-group align="end" size="s">
      <swc-button
        variant="secondary"
        fill-style="outline"
        size="s"
        onclick="this.closest('swc-popover').open = false"
      >
        Dismiss
      </swc-button>
      <swc-button variant="accent" size="s">Open settings</swc-button>
    </swc-button-group>
  </div>
`;

// A short prompt with two focusable buttons. Realistic content that also keeps
// the modal focus trap demonstrable: toggle `modal` in the controls, open the
// popover, and Tab cycles within these buttons instead of escaping to the page.
const securityPanel = `
  <div style="display: flex; flex-direction: column; gap: 16px;">
    <div style="display: flex; flex-direction: column; gap: 4px;">
      <span class="swc-Title swc-Title--sizeS">Two-factor authentication</span>
      <p class="swc-Body swc-Body--sizeS">
        Add a verification step at sign-in so your account stays protected even
        if your password is exposed.
      </p>
    </div>
    <swc-button-group align="end" size="s">
      <swc-button
        variant="secondary"
        fill-style="outline"
        size="s"
        onclick="this.closest('swc-popover').open = false"
      >
        Not now
      </swc-button>
      <swc-button
        variant="accent"
        size="s"
        onclick="this.closest('swc-popover').open = false"
      >
        Turn on
      </swc-button>
    </swc-button-group>
  </div>
`;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story = {
  tags: ['dev'],
  args: {
    open: false,
    placement: 'bottom',
    size: 's',
    'hide-arrow': false,
    for: 'playground-trigger',
    'accessible-label': 'Two-factor authentication',
    'default-slot': securityPanel,
  },
  render: (args) => html`
    <swc-button id="playground-trigger">Open popover</swc-button>
    <swc-popover
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      ?open=${args.open}
      placement=${args.placement}
      size=${args.size ?? nothing}
      ?hide-arrow=${args['hide-arrow']}
      for=${args.for}
      accessible-label=${args['accessible-label']}
    >
      ${unsafeHTML(args['default-slot'])}
    </swc-popover>
  `,
};

// ──────────────────────────
//    OVERVIEW STORY
// ──────────────────────────

export const Overview: Story = {
  args: {
    open: true,
    placement: 'bottom',
    size: 's',
    'hide-arrow': false,
    for: 'overview-trigger',
    'accessible-label': 'Account',
    'default-slot': `<div style="padding: 12px;">${accountCard}</div>`,
  },
  render: (args) => html`
    <swc-button id="overview-trigger">Open popover</swc-button>
    <swc-popover
      @swc-open=${args['swc-open-event']}
      @swc-after-open=${args['swc-after-open-event']}
      @swc-close=${args['swc-close-event']}
      @swc-after-close=${args['swc-after-close-event']}
      ?open=${args.open}
      placement=${args.placement}
      size=${args.size ?? nothing}
      ?hide-arrow=${args['hide-arrow']}
      for=${args.for}
      accessible-label=${args['accessible-label']}
    >
      ${unsafeHTML(args['default-slot'])}
    </swc-popover>
  `,
  tags: ['overview'],
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const TriggerElement: Story = {
  args: {
    placement: 'bottom',
    'accessible-label': 'Definition',
    'default-slot': `Spectrum Web Components is Adobe's open-source library of
      Spectrum-styled UI components.`,
  },
  render: (args) => {
    // The toggle control and the positioning anchor are different elements: the
    // button drives `open` while the popover anchors to the link via the
    // `triggerElement` property. `manual` is set so the link's own click is not
    // wired to toggle; the button owns visibility instead.
    //
    // The ref captures only the wrapper element. The popover and anchor are
    // resolved lazily inside `toggle`, which runs on user click once the full
    // subtree is in the DOM.
    let wrapper: Element | null = null;
    // Track the desired open state in the story rather than reading
    // `popover.open`. The button sits outside the popover, so clicking it while
    // open triggers the browser's native light-dismiss, which flips
    // `popover.open` to false before this handler runs. Driving `popover.open`
    // from a locally tracked intent makes the second click resolve to false
    // (matching the already-dismissed state) so the popover closes.
    let open = false;
    const capture = (element?: Element): void => {
      wrapper = element ?? null;
    };
    const toggle = (): void => {
      const popover = wrapper?.querySelector<Popover>('swc-popover');
      const anchor = wrapper?.querySelector<HTMLElement>('#custom-anchor');
      if (!popover || !anchor) {
        return;
      }
      popover.triggerElement = anchor;
      open = !open;
      popover.open = open;
    };
    return html`
      <div ${ref(capture)}>
        <div
          style="display: flex; flex-direction: column; align-items: flex-start; gap: 24px;"
        >
          <swc-button @click=${toggle}>Open popover</swc-button>
          <a href="#anchor" id="custom-anchor">Spectrum Web Components</a>
        </div>
        <swc-popover
          @swc-open=${args['swc-open-event']}
          @swc-after-open=${args['swc-after-open-event']}
          @swc-close=${args['swc-close-event']}
          @swc-after-close=${args['swc-after-close-event']}
          placement=${args.placement}
          accessible-label=${args['accessible-label']}
          manual
        >
          ${unsafeHTML(args['default-slot'])}
        </swc-popover>
      </div>
    `;
  },
  tags: ['behaviors'],
};
TriggerElement.storyName = 'Trigger element';

export const VirtualAnchor: Story = {
  args: {
    manual: true,
    'accessible-label': 'Add comment',
    'default-slot': `
      <div style="display: flex; flex-direction: column; gap: 12px; max-inline-size: 220px;">
        <p class="swc-Body swc-Body--sizeS">Leave a comment at this point.</p>
        <swc-button-group align="end" size="s">
          <swc-button
            variant="accent"
            size="s"
            onclick="this.closest('swc-popover').open = false"
          >
            Add comment
          </swc-button>
        </swc-button-group>
      </div>
    `,
  },
  render: (args) => {
    // The anchor is a `VirtualTrigger` (an object with `getBoundingClientRect`),
    // not a DOM element, so the popover opens at an arbitrary point. The wrapper
    // is captured and the popover resolved lazily, as in `Custom anchor`.
    let wrapper: Element | null = null;
    const capture = (element?: Element): void => {
      wrapper = element ?? null;
    };
    const openAtPoint = (event: MouseEvent): void => {
      const popover = wrapper?.querySelector<Popover>('swc-popover');
      if (!popover) {
        return;
      }
      // Keyboard activation has no pointer position (clientX/Y are 0); fall back
      // to the activated area's center so the example stays operable by keyboard.
      const area = event.currentTarget as HTMLElement;
      const rect = area.getBoundingClientRect();
      const hasPoint = event.clientX !== 0 || event.clientY !== 0;
      // Capture the point in document coordinates so it stays anchored to the
      // content while the page scrolls. `getBoundingClientRect` is re-read on
      // every autoUpdate tick, so subtract the live scroll offset to report the
      // point's current viewport position.
      const pageX = hasPoint
        ? event.pageX
        : rect.left + window.scrollX + rect.width / 2;
      const pageY = hasPoint
        ? event.pageY
        : rect.top + window.scrollY + rect.height / 2;
      popover.triggerElement = {
        getBoundingClientRect: () =>
          new DOMRect(pageX - window.scrollX, pageY - window.scrollY, 0, 0),
        // The point lives within the click area; naming its context element lets
        // the controller's autoUpdate watch the right scroll ancestors.
        contextElement: area,
      };
      popover.open = true;
    };
    return html`
      <div ${ref(capture)}>
        <button
          @click=${openAtPoint}
          style="inline-size: 320px; block-size: 120px; display: grid; place-items: center; border: 1px dashed currentColor; border-radius: 8px; background: transparent; color: inherit; cursor: crosshair;"
        >
          Click anywhere to add a comment
        </button>
        <swc-popover
          @swc-open=${args['swc-open-event']}
          @swc-after-open=${args['swc-after-open-event']}
          @swc-close=${args['swc-close-event']}
          @swc-after-close=${args['swc-after-close-event']}
          ?manual=${args.manual}
          accessible-label=${args['accessible-label']}
        >
          ${unsafeHTML(args['default-slot'])}
        </swc-popover>
      </div>
    `;
  },
  tags: ['behaviors'],
};
VirtualAnchor.storyName = 'Virtual anchor';

// ──────────────────────────
//    HELPERS (interactive)
// ──────────────────────────

// Renders a trigger button wired to a closed popover via `for=`. A top-layer
// popover can't be shown open inline, and open auto popovers light-dismiss one
// another, so each example is a trigger the reader clicks to open. Each pair
// needs a unique id.
const triggered = (
  popoverArgs: Record<string, unknown>,
  id: string,
  buttonLabel: string
) => html`
  <swc-button id=${id}>${buttonLabel}</swc-button>
  <swc-popover
    @swc-open=${popoverArgs['swc-open-event']}
    @swc-after-open=${popoverArgs['swc-after-open-event']}
    @swc-close=${popoverArgs['swc-close-event']}
    @swc-after-close=${popoverArgs['swc-after-close-event']}
    accessible-label=${popoverArgs['accessible-label'] as string}
    placement=${(popoverArgs.placement as string | undefined) ?? nothing}
    size=${(popoverArgs.size as string | undefined) ?? nothing}
    ?hide-arrow=${Boolean(popoverArgs['hide-arrow'])}
    ?modal=${Boolean(popoverArgs.modal)}
    for=${id}
  >
    ${unsafeHTML(popoverArgs['default-slot'] as string)}
  </swc-popover>
`;

// ──────────────────────────
//    ANATOMY STORIES
// ──────────────────────────

export const Anatomy: Story = {
  args: {
    'accessible-label': 'Autosave',
    // A plain paragraph: the component's `::slotted` reset zeroes the user-agent
    // block margins so the text does not add space inside the padded surface.
    'default-slot': '<p>Your changes are saved automatically as you edit.</p>',
  },
  render: (args) => triggered({ ...args }, 'anatomy-trigger', 'Open popover'),
  tags: ['anatomy'],
};

// ──────────────────────────
//    OPTIONS STORIES
// ──────────────────────────

export const Placement: Story = {
  args: {
    'accessible-label': 'Draft visibility',
    'default-slot': 'Drafts stay private until you publish them.',
  },
  render: (args) => html`
    ${triggered({ ...args, placement: 'top' }, 'placement-top', 'Top')}
    ${triggered({ ...args, placement: 'end' }, 'placement-end', 'End')}
    ${triggered({ ...args, placement: 'bottom' }, 'placement-bottom', 'Bottom')}
    ${triggered({ ...args, placement: 'start' }, 'placement-start', 'Start')}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
};

export const Sizes: Story = {
  args: {
    'accessible-label': 'Notification settings',
    'default-slot': `We send a monthly summary of your account activity. Change
      how often you receive it, or turn it off entirely, in your notification
      settings.`,
  },
  render: (args) => html`
    ${triggered({ ...args, size: 's' }, 'size-s', 'Small')}
    ${triggered({ ...args, size: 'm' }, 'size-m', 'Medium')}
    ${triggered({ ...args, size: 'l' }, 'size-l', 'Large')}
    ${triggered({ ...args }, 'size-auto', 'Default')}
  `,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['options'],
};

export const HideArrow: Story = {
  args: {
    'hide-arrow': true,
    'accessible-label': 'Sync status',
    'default-slot':
      'Connected to Creative Cloud. Last synced a few moments ago.',
  },
  render: (args) =>
    triggered({ ...args }, 'hide-arrow-trigger', 'Open popover'),
  tags: ['options'],
};
HideArrow.storyName = 'Hide arrow';

// ──────────────────────────
//    STATES STORIES
// ──────────────────────────

export const States: Story = {
  args: {
    'accessible-label': 'Messages',
    'default-slot': 'You have 3 unread messages in your inbox.',
  },
  render: (args) => triggered({ ...args }, 'states-trigger', 'Open popover'),
  tags: ['states'],
};

// ──────────────────────────────
//    BEHAVIORS STORIES
// ──────────────────────────────

export const Modal: Story = {
  args: {
    modal: true,
    'accessible-label': 'Account settings',
    'default-slot': accountCard,
  },
  render: (args) => triggered({ ...args }, 'modal-trigger', 'Open modal'),
  tags: ['behaviors'],
};

// A scroll region inside the popover carries `tabindex="0"` (and an accessible
// name) so keyboard users can focus it and scroll with the arrow keys; the
// popover does not make slotted content focusable on its own.
const scrollableReleaseNotes = `
  <div style="display: flex; flex-direction: column; gap: 12px;">
    <span class="swc-Title swc-Title--sizeS">Release notes</span>
    <div
      tabindex="0"
      aria-label="Release notes, scrollable"
      style="max-block-size: 132px; overflow: auto; padding-inline-end: 8px; display: flex; flex-direction: column; gap: 8px;"
    >
      <p class="swc-Body swc-Body--sizeS" style="margin: 0;">
        <strong>2.4.0</strong> — Popover gained a modal mode, logical placements,
        and a configurable arrow.
      </p>
      <p class="swc-Body swc-Body--sizeS" style="margin: 0;">
        <strong>2.3.0</strong> — Focus now returns to the trigger on close, and
        nested popovers dismiss one layer at a time.
      </p>
      <p class="swc-Body swc-Body--sizeS" style="margin: 0;">
        <strong>2.2.0</strong> — Added the <code>size</code> attribute and public
        styling custom properties.
      </p>
      <p class="swc-Body swc-Body--sizeS" style="margin: 0;">
        <strong>2.1.0</strong> — Introduced the virtual-anchor positioning option.
      </p>
    </div>
  </div>
`;

export const ScrollableContent: Story = {
  args: {
    'accessible-label': 'Release notes',
    size: 's',
    'default-slot': scrollableReleaseNotes,
  },
  render: (args) =>
    triggered({ ...args }, 'scrollable-trigger', 'Open popover'),
  tags: ['behaviors'],
};
ScrollableContent.storyName = 'Scrollable content';

// Nested-popover fixture (outer > inner > innermost) for the native
// dismissal-ordering test in popover.a11y.spec.ts. Native light-dismiss needs
// trusted input and a real story that exists in every Storybook mode (dev-only
// `*.test.ts` fixtures are not indexed in the a11y build). It inherits the global
// `!autodocs` / `!dev` tags, so it is a reachable test target but does not appear
// in the docs page or the sidebar.
export const Nested: Story = {
  render: () => html`
    <div style="display: flex; gap: 24px; padding: 40px;">
      <swc-button id="nested-outer-trigger">Open outer</swc-button>
      <swc-button id="nested-away">Elsewhere</swc-button>
      <swc-popover
        id="nested-outer"
        for="nested-outer-trigger"
        accessible-label="Outer"
      >
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <p id="nested-outer-body" style="margin: 0;">Outer popover body</p>
          <swc-button id="nested-inner-trigger">Open inner</swc-button>
          <swc-popover
            id="nested-inner"
            for="nested-inner-trigger"
            accessible-label="Inner"
          >
            <div style="display: flex; flex-direction: column; gap: 12px;">
              <p id="nested-inner-body" style="margin: 0;">
                Inner popover body
              </p>
              <swc-button id="nested-innermost-trigger">
                Open innermost
              </swc-button>
              <swc-popover
                id="nested-innermost"
                for="nested-innermost-trigger"
                accessible-label="Innermost"
              >
                Innermost popover content
              </swc-popover>
            </div>
          </swc-popover>
        </div>
      </swc-popover>
    </div>
  `,
};

// ────────────────────────────────
//    ACCESSIBILITY STORIES
// ────────────────────────────────

export const Accessibility: Story = {
  args: { 'accessible-label': 'Account', 'default-slot': accountCard },
  render: (args) => triggered({ ...args }, 'a11y-trigger', 'Open popover'),
  tags: ['a11y'],
};
