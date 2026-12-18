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

/**
 * Storybook play tests for `SlotTextController`.
 *
 * The `ObserveSlotText` mixin this controller replaces exposed `slotHasContent`
 * as a reactive `@property` assigned during `update()`, so initial content was
 * inherently part of the first update cycle. The controller instead sets its
 * initial state in `hostConnected` (before the first render) without a
 * `requestUpdate`. These tests verify that:
 *
 * - Initial content **is** reflected on the first paint (the concern raised in
 *   review — no missed initial render).
 * - After the first render, `@slotchange` and the `characterData` observer keep
 *   `hasContent` current as content is added, removed, or edited in place.
 */

import { html, nothing } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { expect } from 'storybook/test';

import './demo-hosts.js';

import type {
  DemoSlotTextForwardingHost,
  DemoSlotTextHost,
  DemoSlotTextNamedHost,
  DemoSlotTextStaticHost,
} from './demo-hosts.js';
import textMeta from './slot-text-controller.stories.js';

// ─────────────────────────
//     HELPERS
// ─────────────────────────

function flush(): Promise<void> {
  return Promise.resolve();
}

// ─────────────────────────
//     META
// ─────────────────────────

export default {
  ...textMeta,
  title: 'Controllers/Slot text controller/Tests',
  parameters: {
    ...textMeta.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

// ──────────────────────────────────────────────────────────────────────────
//     Initial content is reflected on the first render
// ──────────────────────────────────────────────────────────────────────────

export const InitialContentTest: Story = {
  render: () => html`
    <demo-slot-text-host>Verified</demo-slot-text-host>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector<DemoSlotTextHost>(
      'demo-slot-text-host'
    );
    if (!host) {
      throw new Error('demo-slot-text-host not found');
    }
    await host.updateComplete;

    await step(
      'content present at connect is reflected on first paint',
      async () => {
        expect(host.hasContent, 'hasContent is true for initial content').toBe(
          true
        );
        const status = host.shadowRoot
          ?.querySelector('.status')
          ?.textContent?.trim();
        expect(status).toBe('Has content: yes');
        expect(
          host.shadowRoot?.querySelector('.label--empty'),
          'the empty/icon-only class is not applied when content is present'
        ).toBeNull();
      }
    );
  },
};
InitialContentTest.storyName = 'Initial content on first render';

// ──────────────────────────────────────────────────────────────────────────
//     Empty initial content
// ──────────────────────────────────────────────────────────────────────────

export const InitialEmptyTest: Story = {
  render: () => html`
    <demo-slot-text-host></demo-slot-text-host>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector<DemoSlotTextHost>(
      'demo-slot-text-host'
    );
    if (!host) {
      throw new Error('demo-slot-text-host not found');
    }
    await host.updateComplete;

    await step('no content renders the icon-only presentation', async () => {
      expect(host.hasContent, 'hasContent is false when empty').toBe(false);
      expect(
        host.shadowRoot?.querySelector('.label--empty'),
        'the empty/icon-only class is applied when there is no content'
      ).toBeTruthy();
    });
  },
};
InitialEmptyTest.storyName = 'Empty initial content';

// ──────────────────────────────────────────────────────────────────────────
//     Content added and removed after first render
// ──────────────────────────────────────────────────────────────────────────

export const DynamicContentTest: Story = {
  render: () => html`
    <demo-slot-text-host></demo-slot-text-host>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector<DemoSlotTextHost>(
      'demo-slot-text-host'
    );
    if (!host) {
      throw new Error('demo-slot-text-host not found');
    }
    await host.updateComplete;

    await step('starts empty', async () => {
      expect(host.hasContent).toBe(false);
    });

    await step('appending text updates content via slotchange', async () => {
      host.append('Verified');
      // slotchange dispatches asynchronously after the assignment.
      await flush();
      await host.updateComplete;

      expect(host.hasContent, 'hasContent is true after text is added').toBe(
        true
      );
      expect(host.shadowRoot?.querySelector('.label--empty')).toBeNull();
    });

    await step(
      'editing an assigned text node updates content in place',
      async () => {
        const text = host.firstChild as Text;
        text.data = '   ';
        await flush();
        await host.updateComplete;

        expect(host.hasContent).toBe(false);
        expect(host.shadowRoot?.querySelector('.label--empty')).toBeTruthy();

        text.data = 'Restored';
        await flush();
        await host.updateComplete;

        expect(host.hasContent).toBe(true);
        expect(host.shadowRoot?.querySelector('.label--empty')).toBeNull();
      }
    );

    await step('removing the text returns to empty', async () => {
      host.textContent = '';
      await flush();
      await host.updateComplete;

      expect(host.hasContent, 'hasContent is false after text is removed').toBe(
        false
      );
      expect(host.shadowRoot?.querySelector('.label--empty')).toBeTruthy();
    });
  },
};
DynamicContentTest.storyName = 'Dynamic content';

// ──────────────────────────────────────────────────────────────────────────
//     Comment markers in the default slot are not content
// ──────────────────────────────────────────────────────────────────────────

export const CommentMarkerTest: Story = {
  // A `${cond ? nothing : label}` binding leaves a Lit child-part marker
  // (a comment node with non-empty data) as a light-DOM child of the host,
  // assigned to the default slot. It must not be misread as label text — the
  // regression that made an icon-only `swc-action-button` (avatar in the icon
  // slot, conditional label) fail to apply its icon-only presentation.
  //
  // Uses the static host (no `@slotchange`) so the controller's initial
  // `host.childNodes` scan is the only signal — matching action-button. The
  // slotchange path would mask the bug, since comment nodes are not slottable
  // and never appear in `assignedNodes()`.
  render: () => {
    const showLabel = false;
    return html`
      <demo-slot-text-static-host>
        ${showLabel ? 'Verified' : nothing}
      </demo-slot-text-static-host>
    `;
  },
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector<DemoSlotTextStaticHost>(
      'demo-slot-text-static-host'
    );
    if (!host) {
      throw new Error('demo-slot-text-static-host not found');
    }
    await host.updateComplete;

    await step(
      'a Lit comment marker in the default slot is not counted as content',
      async () => {
        expect(
          host.hasContent,
          'hasContent is false when only a comment marker is present'
        ).toBe(false);
      }
    );
  },
};
CommentMarkerTest.storyName = 'Comment marker is not content';

// ──────────────────────────────────────────────────────────────────────────
//     A forwarded slot counts as the nodes it forwards
// ──────────────────────────────────────────────────────────────────────────

export const ForwardedSlotTest: Story = {
  // The initial check must agree with `assignedNodes({ flatten: true })`: an
  // empty forwarded `<slot>` is not content, and one that forwards text is,
  // for a named slot too.
  // Uses the static host (no `@slotchange`) through the forwarding host, so
  // the initial check is the only signal.
  render: () => html`
    <demo-slot-text-forwarding-host
      id="forward-empty"
    ></demo-slot-text-forwarding-host>
    <demo-slot-text-forwarding-host id="forward-text">
      Verified
    </demo-slot-text-forwarding-host>
    <demo-slot-text-forwarding-host id="forward-named" named>
      Label
    </demo-slot-text-forwarding-host>
  `,
  play: async ({ canvasElement, step }) => {
    const empty =
      canvasElement.querySelector<DemoSlotTextForwardingHost>('#forward-empty');
    const text =
      canvasElement.querySelector<DemoSlotTextForwardingHost>('#forward-text');
    const named =
      canvasElement.querySelector<DemoSlotTextForwardingHost>('#forward-named');
    if (!empty || !text || !named) {
      throw new Error('demo-slot-text-forwarding-host not found');
    }
    const hosts = [empty, text, named];
    await Promise.all(hosts.map((host) => host.updateComplete));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await Promise.all(hosts.map((host) => host.inner.updateComplete));

    await step('an empty forwarded slot is not content', async () => {
      expect(
        empty.inner.hasContent,
        'hasContent is false when the forwarded slot is empty'
      ).toBe(false);
    });

    await step('a forwarded slot with text is content', async () => {
      expect(
        text.inner.hasContent,
        'hasContent is true when the forwarded slot carries text'
      ).toBe(true);
    });

    await step(
      'text forwarded into a named slot is content after slotchange',
      async () => {
        expect(
          named.inner.hasContent,
          'hasContent is true for text a forwarded named slot carries'
        ).toBe(true);
      }
    );
  },
};
ForwardedSlotTest.storyName = 'Forwarded slot';

// ──────────────────────────────────────────────────────────────────────────
//     Named slot ignores bare text nodes
// ──────────────────────────────────────────────────────────────────────────

export const NamedSlotTest: Story = {
  render: () => html`
    <demo-slot-text-named-host>loose text</demo-slot-text-named-host>
  `,
  play: async ({ canvasElement, step }) => {
    const host = canvasElement.querySelector<DemoSlotTextNamedHost>(
      'demo-slot-text-named-host'
    );
    if (!host) {
      throw new Error('demo-slot-text-named-host not found');
    }
    await host.updateComplete;

    await step(
      'bare text (default slot) does not count for a named slot',
      async () => {
        expect(
          host.hasContent,
          'loose text with no slot="label" is not content for the label slot'
        ).toBe(false);
      }
    );

    await step('an element with slot="label" counts as content', async () => {
      const label = document.createElement('span');
      label.setAttribute('slot', 'label');
      label.textContent = 'Progress';
      host.appendChild(label);
      await flush();
      await host.updateComplete;

      expect(
        host.hasContent,
        'hasContent is true once a label is slotted'
      ).toBe(true);
    });
  },
};
NamedSlotTest.storyName = 'Named slot ignores bare text';
