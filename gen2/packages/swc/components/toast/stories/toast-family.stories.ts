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
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { expect, userEvent, waitFor } from 'storybook/test';

import { TOAST_VARIANTS } from '@adobe/spectrum-wc-core/components/toast/Toast.types.js';
import { ToastQueue } from '@adobe/spectrum-wc-core/components/toast/ToastQueue.js';

import RegionMeta, {
  Overview as RegionOverview,
  Playground as RegionPlayground,
  renderNotificationExample,
  type ToastRegionArgs,
  variantMessages,
} from './toast-region.stories.js';

// ────────────────
//    METADATA
// ────────────────

/**
 * Try the complete toast experience with a shared queue and one region.
 * Configure notifications in Controls, then add, expand, or dismiss them.
 * Follow [Build a toast](../?path=/docs/components-toast-build-a-toast--docs)
 * to connect the same components in your application.
 */
const meta: Meta<ToastRegionArgs> = {
  ...RegionMeta,
  title: 'Toast',
  id: 'components-toast-family',
  tags: ['migrated'],
};

export default meta;

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story<ToastRegionArgs> = {
  ...RegionPlayground,
  parameters: { flexLayout: 'row-wrap' },
  tags: ['dev'],
  play: async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll('swc-button');
    await expect(buttons).toHaveLength(9);
    const styles = getComputedStyle(buttons[0].parentElement!);
    await expect(styles.display).toBe('flex');
    await expect(styles.flexWrap).toBe('wrap');
    await expect(parseFloat(styles.rowGap)).toBeGreaterThan(0);
    const first = buttons[0].getBoundingClientRect();
    const nextRow = [...buttons].find(
      (button) => button.getBoundingClientRect().top > first.top
    );
    await expect(nextRow?.getBoundingClientRect().top).toBeGreaterThan(
      first.bottom
    );
  },
};

// ──────────────────
//    OVERVIEW STORY
// ──────────────────

export const Notification: Story<ToastRegionArgs> = {
  ...RegionOverview,
  parameters: {
    layout: 'padded',
    styles: { 'text-align': 'center' },
  },
  beforeEach: ({ args }) => {
    ToastQueue.add(args.message, { variant: args.variant, timeout: null });
  },
  render: (args) =>
    renderNotificationExample(args, () => {
      const variants = TOAST_VARIANTS.filter(
        (variant) => variant !== ToastQueue.entries[0]?.variant
      );
      const variant = variants[Math.floor(Math.random() * variants.length)];
      ToastQueue.add(variantMessages[variant], { variant, timeout: null });
    }),
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      expect(
        canvasElement
          .querySelector('swc-toast-region')
          ?.shadowRoot?.querySelectorAll('swc-toast')
      ).toHaveLength(1);
    });
    const [initial] = ToastQueue.entries;
    const [add] = canvasElement.querySelectorAll('swc-button');
    await userEvent.click(add);
    await waitFor(() => expect(ToastQueue.entries).toHaveLength(2));
    const [added] = ToastQueue.entries;
    await expect(added.variant).not.toBe(initial.variant);
    await expect(added.message).not.toBe(initial.message);
    ToastQueue.close(added.key);
    await waitFor(() => expect(ToastQueue.entries).toHaveLength(1));
  },
};
