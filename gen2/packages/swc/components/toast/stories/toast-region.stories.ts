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
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import type { ButtonVariant } from '@adobe/spectrum-wc-core/components/button/Button.types.js';
import {
  TOAST_VARIANTS,
  type ToastVariant,
} from '@adobe/spectrum-wc-core/components/toast/Toast.types.js';
import { ToastQueue } from '@adobe/spectrum-wc-core/components/toast/ToastQueue.js';
import {
  TOAST_REGION_PLACEMENTS,
  type ToastQueueItem,
  type ToastQueueOptions,
  type ToastRegionPlacement,
} from '@adobe/spectrum-wc-core/components/toast/ToastRegion.types.js';

import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/toast/swc-toast.js';
import '@adobe/spectrum-wc/components/toast/swc-toast-region.js';

import type { Button } from '../../button/Button.js';
import * as ToastStories from './toast.stories.js';

// ────────────────
//    METADATA
// ────────────────

export type ToastRegionArgs = ToastQueueOptions & {
  message: string;
  placement: ToastRegionPlacement;
  'show-all-label'?: string;
  'collapse-label'?: string;
  'clear-all-label'?: string;
};

type ToastPlaygroundArgs = ToastRegionArgs & { open?: boolean };

const hiddenControl = { table: { disable: true }, control: false } as const;

const hiddenRegionLabelControls = {
  'show-all-label': hiddenControl,
  'collapse-label': hiddenControl,
  'clear-all-label': hiddenControl,
};

// A function can't be edited in a control, and the MDX documents it.
const functionPropertyArgTypes = { getRegionLabel: hiddenControl };

// These options are read when a toast is added to the queue, so changing them leaves already-queued toasts as they were.
const queueOptions = {
  category: 'queue options (apply to newly added toasts)',
} as const;

/**
 * The toast region shows temporary notifications from a shared queue. Add
 * toasts with `ToastQueue.add()`; the region shows the newest toast with a
 * decorative stack, or every toast in an expanded modal list. It owns
 * placement, auto-dismiss timing, and focus return.
 */
const meta: Meta<ToastRegionArgs> = {
  title: 'Toast/Toast region',
  // Keep existing test fixtures and bookmarked story URLs stable.
  id: 'components-toast-region',
  component: 'swc-toast-region',
  tags: ['migrated'],
  excludeStories: ['renderNotificationExample', 'variantMessages'],
  args: {
    placement: 'bottom',
    message: 'File saved',
    variant: 'positive',
    iconLabel: '',
    timeout: null,
    actionLabel: '',
    shouldCloseOnAction: false,
    onAction: fn(),
  },
  argTypes: {
    ...functionPropertyArgTypes,
    placement: {
      control: 'select',
      options: TOAST_REGION_PLACEMENTS,
    },
    message: {
      control: 'text',
      description:
        'The notification text passed to `ToastQueue.add()`. In the Playground, only "Show custom toast" uses it; the other buttons add their own demo message.',
      table: queueOptions,
    },
    variant: {
      control: 'select',
      options: TOAST_VARIANTS,
      description:
        'The semantic variant of the toast. In the Playground, the "Show ... toast" variant buttons use their own variant; the other buttons use this one.',
      table: { ...queueOptions, defaultValue: { summary: 'neutral' } },
    },
    iconLabel: {
      control: 'text',
      description:
        'An accessible label for the variant icon. Leave empty in this demo to use the default label. In the queue API, an empty string makes the icon decorative.',
      table: queueOptions,
    },
    timeout: {
      control: 'number',
      description:
        'Auto-dismiss delay in milliseconds. Leave unset (or use 0) to keep the toast until it is closed. Positive values are raised to a 6000 minimum. Ignored when the toast has an action, so this control is hidden while an action label is set.',
      if: { arg: 'actionLabel', truthy: false },
      table: { ...queueOptions, defaultValue: { summary: 'none' } },
    },
    actionLabel: {
      control: 'text',
      description:
        'The label for the optional action button. When set, the toast renders an action button with this label. A toast with an action never auto-dismisses, so `timeout` is ignored.',
      table: queueOptions,
    },
    shouldCloseOnAction: {
      control: 'boolean',
      description: 'Whether activating the action also closes the toast.',
      table: { ...queueOptions, defaultValue: { summary: 'false' } },
    },
    onAction: hiddenControl,
    onClose: hiddenControl,
  },
  parameters: {
    layout: 'padded',
    flexLayout: 'row-wrap',
    docs: {
      subtitle: 'Queued notifications in a collapsed stack or expanded list.',
      // position: fixed needs its own viewport, so render docs canvases in iframes.
      story: { inline: false, height: '260px' },
    },
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/xHBWBBIe2eo5vwoCeNrC4Q/S2---Web?node-id=9908-3216&m=dev',
    },
  },
  beforeEach: () => {
    ToastQueue.clear();
    return () => ToastQueue.clear();
  },
  render: (args) =>
    renderNotificationExample(args, () => addToast(args, nextMessageSuffix())),
};

export default meta;

// ───────────────
//    HELPERS
// ───────────────

const renderRegion = (args: ToastRegionArgs) => html`
  <swc-toast-region
    .placement=${args.placement}
    show-all-label=${ifDefined(args['show-all-label'] || undefined)}
    collapse-label=${ifDefined(args['collapse-label'] || undefined)}
    clear-all-label=${ifDefined(args['clear-all-label'] || undefined)}
  ></swc-toast-region>
`;

const variantLabels = {
  neutral: 'Neutral',
  info: 'Info',
  positive: 'Positive',
  negative: 'Negative',
} as const satisfies Record<ToastVariant, string>;

export const variantMessages = {
  neutral: 'Draft moved to archive',
  info: 'A new version is available',
  positive: 'File saved',
  negative: 'File could not be saved',
} as const satisfies Record<ToastVariant, string>;

export const renderNotificationExample = (
  args: ToastRegionArgs,
  onAdd: () => void
): TemplateResult => html`
  <swc-button variant="secondary" @click=${onAdd}>Add toast</swc-button>
  ${renderRegion(args)}
`;

// Numbers every message after the first so queued toasts are distinguishable.
const nextMessageSuffix = (): string =>
  ToastQueue.entries.length === 0 ? '' : ` (${ToastQueue.entries.length + 1})`;

// Each Playground button's own variant mirrors the toast it adds.
const playgroundVariantButtons = [
  { variant: 'neutral', buttonVariant: 'secondary' },
  { variant: 'positive', buttonVariant: 'primary' },
  { variant: 'negative', buttonVariant: 'negative' },
  { variant: 'info', buttonVariant: 'accent' },
] as const satisfies readonly {
  variant: ToastVariant;
  buttonVariant: ButtonVariant;
}[];

// Adds `count` toasts, oldest first.
const addStack = (args: ToastRegionArgs, count: number): void => {
  for (let index = 0; index < count; index += 1) {
    addToast(args, ` (${index + 1})`);
  }
};

const addToast = (args: ToastRegionArgs, suffix = ''): string =>
  ToastQueue.add(`${args.message}${suffix}`, {
    variant: args.variant,
    iconLabel: args.iconLabel || undefined,
    timeout: args.timeout,
    actionLabel: args.actionLabel,
    onAction: args.actionLabel ? args.onAction : undefined,
    shouldCloseOnAction: args.shouldCloseOnAction,
    onClose: args.onClose,
  });

// ────────────────────
//    PLAYGROUND STORY
// ────────────────────

export const Playground: Story<ToastRegionArgs> = {
  tags: ['!dev'],
  render: (args) => {
    const clear = (): void => ToastQueue.clear();
    const addOne = (): void => {
      addToast(args, nextMessageSuffix());
    };
    const addVariant = (event: Event): void => {
      const variant = (event.currentTarget as HTMLElement).dataset
        .variant as ToastVariant;
      addToast(
        { ...args, variant, message: variantMessages[variant] },
        nextMessageSuffix()
      );
    };
    // A positive timeout is raised to 6000, so the message matches what the toast does. An action would cancel the timeout, so it is cleared.
    const addTimeout = (): void => {
      const timeout = Math.max(args.timeout ?? 0, 6000);
      addToast(
        {
          ...args,
          timeout,
          actionLabel: '',
          message: `Closes after ${timeout / 1000} seconds`,
        },
        nextMessageSuffix()
      );
    };
    // A toast with an action never auto-dismisses, so the timeout is cleared.
    const addAction = (): void => {
      addToast(
        {
          ...args,
          timeout: null,
          actionLabel: args.actionLabel || 'Undo',
          message: 'Message archived',
        },
        nextMessageSuffix()
      );
    };
    // Gives time to expand the stack first, to test how a toast that arrives while expanded is announced.
    const addDelayed = (): void => {
      setTimeout(() => {
        addToast({ ...args, message: 'Export finished' }, nextMessageSuffix());
      }, 5000);
    };
    return html`
      ${playgroundVariantButtons.map(
        ({ variant, buttonVariant }) => html`
          <swc-button
            variant=${buttonVariant}
            data-variant=${variant}
            @click=${addVariant}
          >
            Show ${variant} toast
          </swc-button>
        `
      )}
      <swc-button variant="secondary" fill-style="outline" @click=${addTimeout}>
        Show toast with timeout
      </swc-button>
      <swc-button variant="secondary" fill-style="outline" @click=${addAction}>
        Show toast with action
      </swc-button>
      <swc-button variant="secondary" fill-style="outline" @click=${addOne}>
        Show custom toast
      </swc-button>
      <swc-button variant="secondary" fill-style="outline" @click=${addDelayed}>
        Show toast in 5 seconds
      </swc-button>
      <swc-button variant="secondary" @click=${clear}>Clear</swc-button>
      ${renderRegion(args)}
    `;
  },
};

// ──────────────────
//    OVERVIEW STORY
// ──────────────────

export const Overview: Story<ToastRegionArgs> = {
  tags: ['overview'],
  play: async ({ args, canvasElement }) => {
    addToast(args);
    await expect(
      [...canvasElement.querySelectorAll('swc-button')].map((button) =>
        button.textContent?.trim()
      )
    ).not.toContain('Clear');
  },
};

// ──────────────────
//    ANATOMY STORY
// ──────────────────

export const Anatomy: Story<ToastRegionArgs> = {
  ...Overview,
  args: { ...Overview.args, actionLabel: 'Undo', onAction: fn() },
  tags: ['anatomy'],
};

// ──────────────────
//    OPTIONS STORIES
// ──────────────────

export const Variants: Story<ToastRegionArgs> = {
  render: (args) => {
    const addVariant = (event: Event): void => {
      const variant = (event.currentTarget as HTMLElement).dataset
        .variant as ToastVariant;
      addToast({ ...args, variant, message: variantMessages[variant] });
    };
    return html`
      ${TOAST_VARIANTS.map(
        (variant) => html`
          <swc-button
            variant="secondary"
            data-variant=${variant}
            @click=${addVariant}
          >
            ${variantLabels[variant]}
          </swc-button>
        `
      )}
      ${renderRegion(args)}
    `;
  },
  tags: ['options'],
};

export const Top: Story<ToastRegionArgs> = {
  ...Overview,
  args: { ...Overview.args, placement: 'top' },
  play: ({ args }) => addStack(args, 3),
  tags: ['options'],
};

export const TopEnd: Story<ToastRegionArgs> = {
  ...Overview,
  args: { ...Overview.args, placement: 'top-end' },
  play: ({ args }) => addStack(args, 3),
  tags: ['options'],
};

export const Bottom: Story<ToastRegionArgs> = {
  ...Overview,
  args: { ...Overview.args, placement: 'bottom' },
  play: ({ args }) => addStack(args, 3),
  tags: ['options'],
};

export const BottomEnd: Story<ToastRegionArgs> = {
  ...Overview,
  args: { ...Overview.args, placement: 'bottom-end' },
  play: ({ args }) => addStack(args, 3),
  tags: ['options'],
};
TopEnd.storyName = 'Top end';
BottomEnd.storyName = 'Bottom end';

// ──────────────────
//    STATES STORIES
// ──────────────────

export const States: Story<ToastRegionArgs> = {
  ...Overview,
  play: ({ args }) => addStack(args, 3),
  tags: ['states'],
};

// ──────────────────
//    BEHAVIORS STORIES
// ──────────────────

export const AutoDismiss: Story<ToastRegionArgs> = {
  args: { timeout: 6000 },
  tags: ['behaviors'],
};
AutoDismiss.storyName = 'Auto-dismiss';

export const Action: Story<ToastRegionArgs> = {
  args: { actionLabel: 'Undo' },
  tags: ['behaviors'],
};
Action.storyName = 'Actions';

export const ExpandedView: Story<ToastRegionArgs> = {
  ...Overview,
  play: ({ args }) => addStack(args, 4),
  parameters: { docs: { story: { inline: false, height: '480px' } } },
  tags: ['behaviors'],
};
ExpandedView.storyName = 'Expanded view';

export const Motion: Story<ToastRegionArgs> = {
  ...ExpandedView,
};

export const RestoringToasts: Story<ToastRegionArgs> = {
  args: { onAction: fn(), onClose: fn() },
  render: (args) => {
    let saved: ToastQueueItem[] = [];
    const restoreButton = createRef<Button>();
    const status = createRef<HTMLElement>();
    const onAction = args.onAction ?? fn();
    const onClose = args.onClose ?? fn();
    const updateRestore = (): void => {
      const ready = saved.length > 0 && ToastQueue.entries.length === 0;
      restoreButton.value!.disabled = !ready;
      if (ready) {
        status.value!.textContent = `${saved.length} notifications saved. Ready to restore.`;
      }
    };
    const add = (): void => {
      ToastQueue.addAll([
        {
          message: 'Report archived',
          variant: 'neutral',
          actionLabel: 'Undo',
          onAction,
          onClose,
        },
        { message: 'File saved', variant: 'positive', onClose },
        { message: 'A new version is available', variant: 'info', onClose },
      ]);
    };
    const saveAndClear = (): void => {
      saved = ToastQueue.entries.map(
        ({
          message,
          variant,
          iconLabel,
          closeLabel,
          timeout,
          actionLabel,
          shouldCloseOnAction,
        }) => ({
          message,
          variant,
          iconLabel,
          closeLabel,
          timeout,
          actionLabel,
          shouldCloseOnAction,
        })
      );
      ToastQueue.clear();
      restoreButton.value!.disabled = true;
      status.value!.textContent = `${saved.length} notifications saved. Wait for the queue to clear, then restore.`;
      updateRestore();
    };
    const restore = (): void => {
      ToastQueue.addAll(
        saved.map((toast) => ({
          ...toast,
          onAction: toast.actionLabel ? onAction : undefined,
          onClose,
        }))
      );
      saved = [];
      restoreButton.value!.disabled = true;
      status.value!.textContent =
        'Notifications restored in their saved order. Undo and close callbacks are reattached.';
    };
    return html`
      <swc-button variant="secondary" @click=${add}>
        Add sample notifications
      </swc-button>
      <swc-button variant="secondary" @click=${saveAndClear}>
        Save and clear
      </swc-button>
      <swc-button
        ${ref(restoreButton)}
        variant="secondary"
        disabled
        @click=${restore}
      >
        Restore notifications
      </swc-button>
      <p ${ref(status)} role="status">No notifications saved.</p>
      <swc-toast-region
        .placement=${args.placement}
        @swc-after-close=${updateRestore}
      ></swc-toast-region>
    `;
  },
  play: async ({ canvasElement, args }) => {
    const [add, save, restore] =
      canvasElement.querySelectorAll<Button>('swc-button');
    await userEvent.click(add);
    const messages = ToastQueue.entries.map(({ message }) => message);
    const keys = ToastQueue.entries.map(({ key }) => key);
    await waitFor(() => {
      expect(
        canvasElement
          .querySelector('swc-toast-region')
          ?.shadowRoot?.querySelector('swc-toast')?.textContent
      ).toBe(messages[0]);
    });
    await userEvent.click(save);
    await waitFor(() => expect(restore.disabled).toBe(false));
    expect(ToastQueue.entries).toHaveLength(0);
    expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.click(restore);
    expect(ToastQueue.entries.map(({ message }) => message)).toEqual(messages);
    expect(ToastQueue.entries.map(({ key }) => key)).not.toEqual(keys);
    const region = canvasElement.querySelector('swc-toast-region')!;
    await waitFor(() =>
      expect(region.shadowRoot?.querySelector('swc-toast')?.textContent).toBe(
        messages[0]
      )
    );
    const toast = region.shadowRoot!.querySelector('swc-toast')!;
    await waitFor(() =>
      expect(toast.shadowRoot?.querySelector('swc-button')).not.toBeNull()
    );
    const actionButton = toast.shadowRoot!.querySelector('swc-button')!;
    await waitFor(() =>
      expect(actionButton.shadowRoot?.querySelector('button')).not.toBeNull()
    );
    await userEvent.click(actionButton.shadowRoot!.querySelector('button')!);
    expect(args.onAction).toHaveBeenCalledOnce();
    expect(region.shadowRoot!.querySelector('dialog')).toBeNull();
    ToastQueue.close(ToastQueue.entries[1].key);
    expect(args.onClose).toHaveBeenCalledOnce();
  },
  parameters: { docs: { story: { inline: false, height: '480px' } } },
  tags: ['behaviors'],
};
RestoringToasts.storyName = 'Restoring toasts';

// ──────────────────────────
//    ACCESSIBILITY STORY
// ──────────────────────────

export const Accessibility: Story<ToastRegionArgs> = {
  ...Overview,
  args: {
    message: 'File could not be saved',
    variant: 'negative',
    iconLabel: 'Error',
    actionLabel: 'Retry saving',
    onAction: fn(),
  },
  play: ({ args }) => addStack(args, 3),
  tags: ['a11y'],
};

// ───────────────────────────────────
//    TOAST ELEMENT STORIES
// ───────────────────────────────────

export const ToastPlayground: Story<ToastPlaygroundArgs> = {
  args: { open: true, variant: 'neutral' },
  argTypes: {
    ...hiddenRegionLabelControls,
    open: {
      control: 'boolean',
      description: 'Whether the toast is visible.',
      table: { category: 'attributes' },
    },
    variant: {
      control: 'select',
      options: TOAST_VARIANTS,
      description: 'The semantic variant of the toast.',
      table: { category: 'attributes' },
    },
    iconLabel: {
      name: 'icon-label',
      control: 'text',
      table: { category: 'attributes' },
    },
    actionLabel: {
      name: 'action-label',
      control: 'text',
      description:
        'The label for the optional action button. When set, Toast renders its own button.',
      table: { category: 'attributes' },
    },
    message: {
      name: 'default',
      control: 'text',
      description: 'Toast message text.',
      table: { category: 'slots' },
    },
    placement: hiddenControl,
    timeout: hiddenControl,
    shouldCloseOnAction: hiddenControl,
  },
  render: (args, context) =>
    ToastStories.default.render!(
      { ...args, iconLabel: args.iconLabel || undefined },
      context
    ),
  parameters: {
    layout: 'padded',
    flexLayout: 'column-center',
    docs: { story: { inline: true } },
  },
  tags: ['!dev'],
};

export const ToastAnatomy: Story<ToastPlaygroundArgs> = {
  ...ToastPlayground,
  args: {
    ...ToastPlayground.args,
    variant: 'info',
    message: 'File archived',
    actionLabel: 'Undo',
  },
  tags: ['!dev'],
};

export const ToastVariants: Story<ToastRegionArgs> = {
  ...ToastStories.Variants,
  tags: ['!dev'],
};
ToastVariants.storyName = 'Variants';

export const ToastAction: Story<ToastRegionArgs> = {
  ...ToastStories.Actions,
  tags: ['!dev'],
};
ToastAction.storyName = 'Actions';

export const ToastTextWrapping: Story<ToastRegionArgs> = {
  ...ToastStories.TextWrapping,
  tags: ['!dev'],
};
ToastTextWrapping.storyName = 'Text wrapping';

// ──────────────────
//    TEST FIXTURES
// ──────────────────

// Hidden fixture for the Playwright pause spec, which closes the newest toast
// through the queue so the pointer state under test stays untouched. The ci-a11y
// and production Storybooks build `*.stories.ts` but not `.test.ts` files, so it
// lives here. `!dev` keeps it out of the sidebar and `!test` out of the
// automatic runs; it stays addressable by story id.
export const ProgrammaticCloseFixture: Story<ToastRegionArgs> = {
  argTypes: hiddenRegionLabelControls,
  render: () => {
    const add = (): void => {
      ToastQueue.add('File saved', { timeout: 6000 });
    };
    const closeNewest = (): void => {
      const entry = ToastQueue.entries[0];
      if (entry) {
        ToastQueue.close(entry.key);
      }
    };
    return html`
      <swc-button variant="secondary" @click=${add}>Add toast</swc-button>
      <swc-button variant="secondary" @click=${closeNewest}>
        Close newest
      </swc-button>
      <swc-toast-region></swc-toast-region>
    `;
  },
  tags: ['!dev', '!test'],
};
