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
import { html, render } from 'lit';
import { expect, fn, waitFor } from '@storybook/test';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { getComponent, withWarningSpy } from '@swc-test-helpers/dom';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { Popover } from '@adobe/spectrum-wc/components/popover/Popover.js';
import type { Tooltip } from '@adobe/spectrum-wc/components/tooltip/Tooltip.js';
import { ToastQueue } from '@adobe/spectrum-wc-core/components/toast/ToastQueue.js';
import type { ToastQueueItem } from '@adobe/spectrum-wc-core/components/toast/ToastRegion.types.js';
import {
  deepContains,
  getActiveElement,
  registerDismissible,
  unregisterDismissible,
} from '@adobe/spectrum-wc-core/utils.js';

import '../swc-toast-region.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/popover/swc-popover.js';
import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';

import { ToastQueue as RenderingToastQueue } from '../index.js';
import regionStoriesMeta, {
  Playground,
  Variants,
} from '../stories/toast-region.stories.js';
import type { Toast } from '../Toast.js';
import type { ToastRegion } from '../ToastRegion.js';

export default {
  title: 'Toast region/Tests/Region',
  tags: ['!autodocs', 'dev'],
  render: () => html`
    <button id="trigger">Add notification</button>
    <swc-toast-region></swc-toast-region>
    <button id="outside">Outside region</button>
  `,
} as Meta;

const getFront = async (container: ToastRegion): Promise<Toast> => {
  await container.updateComplete;
  const toast = container.shadowRoot?.querySelector<Toast>('swc-toast');
  expect(toast, 'front toast').not.toBeNull();
  await waitFor(() => expect(toast?.open, 'front toast open').toBe(true));
  return toast!;
};

export const QueueOperationsTest: Story = {
  render: () => html`
    <div></div>
  `,
  play: async ({ step }) => {
    ToastQueue.clear();
    const onClose = fn();
    const changed = fn();
    const unsubscribe = ToastQueue.subscribe(changed);

    try {
      await step('new entries join the front without a queue cap', () => {
        for (let index = 0; index < 12; index += 1) {
          ToastQueue.add(`Notification ${index}`);
        }
        expect(ToastQueue.entries, 'queue entries').toHaveLength(12);
        expect(ToastQueue.entries[0].message, 'front entry message').toBe(
          'Notification 11'
        );
        expect(changed, 'change notifications').toHaveBeenCalledTimes(12);
      });

      await step('waiting entries close directly and notify once', () => {
        const key = ToastQueue.add('Waiting notification', { onClose });
        ToastQueue.add('Front notification');
        ToastQueue.close(key);
        ToastQueue.close(key);
        expect(
          ToastQueue.entries.some((entry) => entry.key === key),
          'closed entry still queued'
        ).toBe(false);
        expect(onClose, 'onClose calls').toHaveBeenCalledTimes(1);
      });

      await step('clear empties the queue without calling onClose', () => {
        ToastQueue.add('Cleared notification', { onClose });
        onClose.mockClear();
        ToastQueue.clear();
        expect(ToastQueue.entries, 'queue entries after clear').toHaveLength(0);
        expect(onClose, 'onClose calls after clear').not.toHaveBeenCalled();
      });

      await step(
        'addAll adds a batch in front, in the given order, and notifies once',
        () => {
          ToastQueue.add('Existing notification');
          changed.mockClear();
          const keys = ToastQueue.addAll([
            { message: 'First', variant: 'info' },
            { message: 'Second' },
          ]);
          expect(
            ToastQueue.entries.map((entry) => entry.message),
            'queue order'
          ).toEqual(['First', 'Second', 'Existing notification']);
          expect(
            ToastQueue.entries.slice(0, 2).map((entry) => entry.key),
            'returned keys'
          ).toEqual(keys);
          expect(ToastQueue.entries[0].variant, 'batch options').toBe('info');
          expect(changed, 'change notifications').toHaveBeenCalledTimes(1);

          expect(ToastQueue.addAll([]), 'keys for an empty batch').toEqual([]);
          expect(
            changed,
            'change notifications for an empty batch'
          ).toHaveBeenCalledTimes(1);
          ToastQueue.clear();
        }
      );

      await step('unsubscribing stops change notifications', () => {
        unsubscribe();
        changed.mockClear();
        ToastQueue.add('No subscriber');
        expect(
          changed,
          'change notifications after unsubscribe'
        ).not.toHaveBeenCalled();
      });
    } finally {
      unsubscribe();
      ToastQueue.clear();
    }
  },
};

export const RenderingAndClosureTest: Story = {
  play: async ({ canvasElement, step }) => {
    await step('core and SWC expose the same queue instance', () => {
      expect(RenderingToastQueue, 'SWC queue export').toBe(ToastQueue);
    });
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const onClose = fn();

    try {
      const olderKey = ToastQueue.add('Older notification');
      const newestKey = ToastQueue.add('Newest notification', { onClose });
      const toast = await getFront(container);

      await step(
        'only the newest toast renders and the region counts all entries',
        () => {
          expect(
            container.shadowRoot?.querySelectorAll('swc-toast'),
            'rendered toasts'
          ).toHaveLength(1);
          expect(toast.textContent, 'front toast message').toBe(
            'Newest notification'
          );
          const region = container.shadowRoot?.querySelector('[role="region"]');
          expect(region?.getAttribute('aria-label'), 'region aria-label').toBe(
            '2 notifications.'
          );
          expect(region?.getAttribute('tabindex'), 'region tabindex').toBe(
            '-1'
          );
          expect(toast.hasUpdated, 'toast has updated').toBe(true);
        }
      );

      await step('the region creates the default-slot naming target', () => {
        const message = toast.firstElementChild;
        expect(message?.id, 'message id').toBeTruthy();
        expect(
          toast.getAttribute('aria-labelledby'),
          'host aria-labelledby'
        ).toBe(message?.id);
        expect(
          toast.hasAttribute('aria-label'),
          'host aria-label presence'
        ).toBe(false);
        expect(
          message?.hasAttribute('slot'),
          'message slot attribute presence'
        ).toBe(false);
      });

      await step(
        'a canceled close retains the toast and does not notify',
        async () => {
          const cancel = (event: Event): void => event.preventDefault();
          toast.addEventListener('swc-close', cancel);
          ToastQueue.close(newestKey);
          await toast.updateComplete;
          expect(toast.open, 'open after canceled close').toBe(true);
          expect(
            ToastQueue.entries[0].key,
            'front entry key after canceled close'
          ).toBe(newestKey);
          expect(
            onClose,
            'onClose after canceled close'
          ).not.toHaveBeenCalled();
          toast.removeEventListener('swc-close', cancel);
        }
      );

      await step(
        'removal waits for after-close and promotes the waiting toast',
        async () => {
          const afterClose = fn();
          toast.addEventListener('swc-after-close', afterClose);
          ToastQueue.close(newestKey);
          expect(
            ToastQueue.entries[0].key,
            'front entry key before after-close'
          ).toBe(newestKey);
          expect(onClose, 'onClose before after-close').not.toHaveBeenCalled();
          await waitFor(() =>
            expect(afterClose, 'swc-after-close events').toHaveBeenCalledTimes(
              1
            )
          );
          await waitFor(() =>
            expect(ToastQueue.entries[0]?.key, 'promoted entry key').toBe(
              olderKey
            )
          );
          const promoted = await getFront(container);
          expect(promoted.textContent, 'promoted toast message').toBe(
            'Older notification'
          );
          expect(
            promoted.firstElementChild?.id,
            'promoted message id'
          ).not.toBe(toast.firstElementChild?.id);
          expect(onClose, 'onClose after removal').toHaveBeenCalledTimes(1);
          const region = container.shadowRoot?.querySelector('[role="region"]');
          expect(region?.getAttribute('aria-label'), 'region aria-label').toBe(
            '1 notification.'
          );
        }
      );

      await step(
        'clear empties the queue without firing close callbacks',
        async () => {
          ToastQueue.add('Cleared toast', { onClose });
          await getFront(container);
          onClose.mockClear();
          ToastQueue.clear();
          await waitFor(() =>
            expect(
              ToastQueue.entries,
              'queue entries after clear'
            ).toHaveLength(0)
          );
          await container.updateComplete;
          expect(
            container.shadowRoot?.querySelector('swc-toast'),
            'rendered toast after clear'
          ).toBeNull();
          expect(onClose, 'onClose after clear').not.toHaveBeenCalled();
        }
      );
    } finally {
      ToastQueue.clear();
    }
  },
};

export const RegionLabelTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const regionLabel = (): string | null | undefined =>
      container.shadowRoot
        ?.querySelector('[role="region"]')
        ?.getAttribute('aria-label');

    try {
      ToastQueue.add('First notification');
      await getFront(container);

      await step('names the region in English by default', () => {
        expect(regionLabel(), 'default region label').toBe('1 notification.');
      });

      await step('getRegionLabel receives the queue count', async () => {
        const counts: number[] = [];
        container.getRegionLabel = (count) => {
          counts.push(count);
          return `${count} notificaciones`;
        };
        ToastQueue.add('Second notification');
        await container.updateComplete;

        expect(regionLabel(), 'custom region label').toBe('2 notificaciones');
        expect(counts[counts.length - 1], 'last count').toBe(2);
      });
    } finally {
      ToastQueue.clear();
    }
  },
};

export const CloseLabelTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );

    try {
      ToastQueue.add('Fermeture', { closeLabel: 'Fermer' });
      const toast = await getFront(container);

      await step('forwards the queue closeLabel to the close button', () => {
        expect(
          toast.shadowRoot
            ?.querySelector('swc-close-button')
            ?.getAttribute('accessible-label'),
          'close button label'
        ).toBe('Fermer');
      });
    } finally {
      ToastQueue.clear();
    }
  },
};

export const CloseBeforeOpenTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const root = container.shadowRoot!;
    const onClose = fn();
    const openedKeys: boolean[] = [];
    const recordOpen = (): void => {
      openedKeys.push(true);
    };
    root.addEventListener('swc-open', recordOpen);

    try {
      await step(
        'closing right after the toast renders but before it opens removes it without opening',
        async () => {
          const key = ToastQueue.add('Closed before open', { onClose });
          let toastWasOpenAtClose: boolean | undefined;
          // The observer callback runs as soon as the toast is committed, before openToast() resolves.
          await new Promise<void>((resolve) => {
            const observer = new MutationObserver(() => {
              const toast = root.querySelector<Toast>('swc-toast');
              if (!toast) {
                return;
              }
              observer.disconnect();
              toastWasOpenAtClose = toast.open;
              ToastQueue.close(key);
              resolve();
            });
            observer.observe(root, { childList: true, subtree: true });
          });

          expect(toastWasOpenAtClose, 'open when close was requested').toBe(
            false
          );
          await waitFor(() =>
            expect(
              ToastQueue.entries.some((entry) => entry.key === key),
              'entry still queued'
            ).toBe(false)
          );
          await container.updateComplete;
          expect(onClose, 'onClose calls').toHaveBeenCalledTimes(1);
          expect(openedKeys, 'swc-open events').toHaveLength(0);
          expect(
            root.querySelector('swc-toast'),
            'rendered toast after close'
          ).toBeNull();
        }
      );
    } finally {
      root.removeEventListener('swc-open', recordOpen);
      ToastQueue.clear();
    }
  },
};

export const QueueOrderTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const messages = (): string[] =>
      ToastQueue.entries.map((entry) => entry.message);
    const frontMessage = (): string | null | undefined =>
      container.shadowRoot?.querySelector('swc-toast')?.textContent;
    const regionLabel = (): string | null | undefined =>
      container.shadowRoot
        ?.querySelector('[role="region"]')
        ?.getAttribute('aria-label');
    const closeFront = (): void => {
      container.shadowRoot
        ?.querySelector('swc-toast')
        ?.shadowRoot?.querySelector<HTMLElement>('swc-close-button')
        ?.click();
    };

    try {
      const keys: Record<string, string> = {};
      for (const name of ['A', 'B', 'C', 'D']) {
        keys[name] = ToastQueue.add(name);
      }
      await getFront(container);

      await step('lists the newest toast first and shows it', () => {
        expect(messages(), 'queue order').toEqual(['D', 'C', 'B', 'A']);
        expect(frontMessage(), 'front toast').toBe('D');
        expect(regionLabel(), 'region label').toBe('4 notifications.');
      });

      await step(
        'closing a waiting toast keeps the others in order',
        async () => {
          ToastQueue.close(keys.B);
          await container.updateComplete;

          expect(messages(), 'queue order after removing B').toEqual([
            'D',
            'C',
            'A',
          ]);
          expect(frontMessage(), 'front toast after removing B').toBe('D');
          expect(regionLabel(), 'region label after removing B').toBe(
            '3 notifications.'
          );
        }
      );

      await step(
        'closing the front toast promotes the next in order',
        async () => {
          closeFront();
          await waitFor(() =>
            expect(frontMessage(), 'promoted toast').toBe('C')
          );
          await getFront(container);

          expect(messages(), 'queue order after closing D').toEqual(['C', 'A']);
          expect(regionLabel(), 'region label after closing D').toBe(
            '2 notifications.'
          );
        }
      );

      await step(
        'a toast added later jumps ahead of waiting ones',
        async () => {
          ToastQueue.add('E');
          await waitFor(() => expect(frontMessage(), 'newest toast').toBe('E'));

          expect(messages(), 'queue order after adding E').toEqual([
            'E',
            'C',
            'A',
          ]);
        }
      );

      await step('closing every toast empties the region', async () => {
        for (const expected of ['E', 'C', 'A']) {
          await waitFor(() =>
            expect(frontMessage(), `front toast ${expected}`).toBe(expected)
          );
          await getFront(container);
          closeFront();
        }
        await waitFor(() =>
          expect(container.shadowRoot?.querySelector('swc-toast')).toBeNull()
        );

        expect(messages(), 'queue after closing all').toEqual([]);
      });
    } finally {
      ToastQueue.clear();
    }
  },
};

export const ConnectsClosedThenOpensTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const root = container.shadowRoot!;
    const openAtInsertion: boolean[] = [];
    const updatedAtOpen: boolean[] = [];
    const observer = new MutationObserver(() => {
      const toast = root.querySelector<Toast>('swc-toast');
      if (toast && openAtInsertion.length === 0) {
        openAtInsertion.push(toast.open);
      }
    });
    const recordOpen = (event: Event): void => {
      updatedAtOpen.push((event.target as Toast).hasUpdated);
    };
    observer.observe(root, { childList: true, subtree: true });
    root.addEventListener('swc-open', recordOpen);

    try {
      ToastQueue.add('Connected closed notification');
      const toast = await getFront(container);

      await step('the toast connects closed', () => {
        expect(openAtInsertion, 'open when connected').toEqual([false]);
      });

      await step('the toast opens only after its first update', () => {
        expect(updatedAtOpen, 'hasUpdated when swc-open fired').toEqual([true]);
        expect(toast.open, 'open after first update').toBe(true);
      });
    } finally {
      observer.disconnect();
      root.removeEventListener('swc-open', recordOpen);
      ToastQueue.clear();
    }
  },
};

export const TimeoutConfigurationTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    try {
      ToastQueue.add('Timed notification', { timeout: 3000 });
      const toast = await getFront(container);
      await step(
        'positive timeouts floor to 6000ms and longer values remain valid',
        () => {
          expect(toast.timeout, 'floored timeout').toBe(6000);
          toast.timeout = 8000;
          expect(toast.timeout, 'longer timeout').toBe(8000);
        }
      );
      await step(
        'null, zero and negative timeouts disable auto-dismiss',
        () => {
          for (const timeout of [null, 0, -1]) {
            toast.timeout = timeout;
            expect(
              toast.timeout,
              `timeout after setting ${timeout}`
            ).toBeNull();
          }
        }
      );
      await step(
        'the normalized timeout reflects to the attribute',
        async () => {
          toast.timeout = 8000;
          await toast.updateComplete;
          expect(toast.getAttribute('timeout'), 'timeout attribute').toBe(
            '8000'
          );
          toast.timeout = 0;
          await toast.updateComplete;
          expect(
            toast.hasAttribute('timeout'),
            'timeout attribute after disabling'
          ).toBe(false);
        }
      );
      await step(
        'the timeout attribute supplies the same normalized configuration',
        async () => {
          toast.setAttribute('timeout', '3000');
          await toast.updateComplete;
          expect(toast.timeout, 'timeout from attribute').toBe(6000);
          toast.removeAttribute('timeout');
          await toast.updateComplete;
          expect(toast.timeout, 'timeout after removing attribute').toBeNull();
        }
      );
      await step(
        'bare text no longer creates an aria-label fallback',
        async () => {
          toast.textContent = 'Unsupported bare text';
          await waitFor(() =>
            expect(
              toast.hasAttribute('aria-labelledby'),
              'host aria-labelledby presence'
            ).toBe(false)
          );
          expect(
            toast.hasAttribute('aria-label'),
            'host aria-label presence'
          ).toBe(false);
        }
      );
    } finally {
      ToastQueue.clear();
    }
  },
};

export const ActionsTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const onAction = fn();
    const onClose = fn();
    try {
      await step(
        'an action with timeout warns and does not close by default',
        async () => {
          await withWarningSpy(async (warnings) => {
            ToastQueue.add('File archived', {
              actionLabel: 'Undo',
              onAction,
              timeout: 6000,
            });
            const toast = await getFront(container);
            expect(
              warnings.some((warning) =>
                String(warning[1]).includes('auto-dismiss')
              ),
              'auto-dismiss warning'
            ).toBe(true);
            expect(ToastQueue.entries, 'queue entries').toHaveLength(1);
            toast.shadowRoot!.querySelector<HTMLElement>('swc-button')!.click();
            expect(onAction, 'onAction calls').toHaveBeenCalledTimes(1);
            expect(toast.open, 'open after action').toBe(true);
            expect(
              ToastQueue.entries,
              'queue entries after action'
            ).toHaveLength(1);
          });
        }
      );

      await step('an action missing its label or callback warns', async () => {
        await withWarningSpy(async (warnings) => {
          ToastQueue.add('Label only', { actionLabel: 'Undo' });
          await getFront(container);
          expect(
            warnings.some((warning) =>
              String(warning[1]).includes('actionLabel and onAction')
            ),
            'incomplete action warning'
          ).toBe(true);
        });
      });

      await step(
        'shouldCloseOnAction opts into closure and its callback',
        async () => {
          const key = ToastQueue.add('Another file archived', {
            actionLabel: 'Undo',
            onAction,
            shouldCloseOnAction: true,
            onClose,
          });
          const toast = await getFront(container);
          toast.shadowRoot!.querySelector<HTMLElement>('swc-button')!.click();
          expect(onAction, 'onAction calls').toHaveBeenCalledTimes(2);
          await waitFor(() =>
            expect(
              ToastQueue.entries.some((entry) => entry.key === key),
              'closed entry still queued'
            ).toBe(false)
          );
          expect(onClose, 'onClose calls').toHaveBeenCalledTimes(1);
        }
      );
    } finally {
      ToastQueue.clear();
    }
  },
};

export const FocusAndWarningsTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const trigger = canvasElement.querySelector<HTMLButtonElement>('#trigger')!;
    const outside = canvasElement.querySelector<HTMLButtonElement>('#outside')!;
    try {
      await step(
        'opening does not steal focus and closing the last toast restores it',
        async () => {
          trigger.focus();
          const key = ToastQueue.add('Focused notification');
          const toast = await getFront(container);
          expect(getActiveElement(), 'focus after opening').toBe(trigger);
          const closeButton =
            toast.shadowRoot!.querySelector<HTMLElement>('swc-close-button')!;
          closeButton.focus();
          ToastQueue.close(key);
          await waitFor(() =>
            expect(ToastQueue.entries, 'queue entries').toHaveLength(0)
          );
          expect(getActiveElement(), 'focus after closing').toBe(trigger);
        }
      );

      await step(
        'focus is not pulled back after the user leaves the region',
        async () => {
          trigger.focus();
          const key = ToastQueue.add('Unfocused notification');
          const toast = await getFront(container);
          toast.focus();
          outside.focus();
          ToastQueue.close(key);
          await waitFor(() =>
            expect(ToastQueue.entries, 'queue entries').toHaveLength(0)
          );
          expect(getActiveElement(), 'focus after leaving region').toBe(
            outside
          );
        }
      );

      await step(
        'clearing the focused region also restores focus',
        async () => {
          trigger.focus();
          ToastQueue.add('Cleared focused notification');
          const toast = await getFront(container);
          toast.focus();
          ToastQueue.clear();
          await waitFor(() =>
            expect(ToastQueue.entries, 'queue entries').toHaveLength(0)
          );
          expect(getActiveElement(), 'focus after clear').toBe(trigger);
        }
      );

      await step(
        'a later session entered without a previous target does not reuse a stale one',
        async () => {
          trigger.focus();
          ToastQueue.add('First session notification');
          const first = await getFront(container);
          first.focus();
          ToastQueue.clear();
          await waitFor(() =>
            expect(
              ToastQueue.entries,
              'queue entries after first session'
            ).toHaveLength(0)
          );
          expect(getActiveElement(), 'focus after first session').toBe(trigger);

          trigger.blur();
          ToastQueue.add('Second session notification');
          const second = await getFront(container);
          second.focus();
          ToastQueue.clear();
          await waitFor(() =>
            expect(
              ToastQueue.entries,
              'queue entries after second session'
            ).toHaveLength(0)
          );
          expect(getActiveElement(), 'focus after second session').not.toBe(
            trigger
          );
        }
      );

      await step(
        'connecting a second region produces a dev warning',
        async () => {
          await withWarningSpy(async (warnings) => {
            const second = document.createElement('swc-toast-region');
            try {
              canvasElement.append(second);
              await second.updateComplete;
              expect(
                warnings.some((warning) =>
                  String(warning[1]).includes('Only one')
                ),
                'second region warning'
              ).toBe(true);
            } finally {
              second.remove();
            }
          });
        }
      );
    } finally {
      ToastQueue.clear();
    }
  },
};

export const InterruptedClosureTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const onClose = fn();
    try {
      await step(
        'a closing entry does not survive demotion by a newer toast',
        async () => {
          const key = ToastQueue.add('Closing notification', { onClose });
          await getFront(container);
          ToastQueue.close(key);
          const newerKey = ToastQueue.add('Newer notification');
          await getFront(container);
          expect(
            ToastQueue.entries.map((entry) => entry.key),
            'queue keys after demotion'
          ).toEqual([newerKey]);
          expect(onClose, 'onClose after demotion').toHaveBeenCalledTimes(1);
        }
      );

      await step(
        'clear interrupted by disconnection leaves no stale entries',
        async () => {
          ToastQueue.clear();
          container.remove();
          expect(
            ToastQueue.entries,
            'queue entries after disconnect'
          ).toHaveLength(0);
          expect(onClose, 'onClose after disconnect').toHaveBeenCalledTimes(1);
          canvasElement.append(container);
          await container.updateComplete;
        }
      );
      await step(
        'direct close-button dismissal also survives interruption',
        async () => {
          const key = ToastQueue.add('User-dismissed notification', {
            onClose,
          });
          const toast = await getFront(container);
          toast
            .shadowRoot!.querySelector<HTMLElement>('swc-close-button')!
            .click();
          const newerKey = ToastQueue.add('Notification after dismissal');
          await getFront(container);
          expect(
            ToastQueue.entries.some((entry) => entry.key === key),
            'dismissed entry still queued'
          ).toBe(false);
          expect(
            ToastQueue.entries[0]?.key,
            'front entry key after dismissal'
          ).toBe(newerKey);
          expect(onClose, 'onClose after dismissal').toHaveBeenCalledTimes(2);
        }
      );
    } finally {
      if (!container.isConnected) {
        canvasElement.append(container);
      }
      ToastQueue.clear();
    }
  },
};

const getLayers = (container: ToastRegion): HTMLElement[] => [
  ...container.shadowRoot!.querySelectorAll<HTMLElement>(
    '.swc-ToastRegion-layer'
  ),
];

const getRegion = (container: ToastRegion): HTMLElement =>
  container.shadowRoot!.querySelector<HTMLElement>('[role="region"]')!;

// Some engines never apply `perspective` to layout geometry, for example headed Linux
// WebKit under Xvfb in CI, so bounding boxes cannot show the peek there. A probe with
// the same perspective setup tells the test whether they can.
const projectsPerspective = (): boolean => {
  const host = document.createElement('div');
  host.style.cssText =
    'position: fixed; inset: 0 auto auto 0; inline-size: 40px; block-size: 40px; perspective: 80px; perspective-origin: center -55px;';
  const child = document.createElement('div');
  child.style.cssText = 'position: absolute; inset: 0; translate: 0 0 -12px;';
  host.append(child);
  document.body.append(host);
  const projected =
    child.getBoundingClientRect().top !== host.getBoundingClientRect().top;
  host.remove();
  return projected;
};

export const StackLayersTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );

    try {
      await step('a single toast has no layers and no shadow', async () => {
        ToastQueue.add('First notification');
        const front = await getFront(container);
        expect(getLayers(container), 'layers').toHaveLength(0);
        expect(getComputedStyle(front).filter, 'single toast filter').toBe(
          'none'
        );
      });

      await step(
        'two more toasts add two empty, non-interactive layers',
        async () => {
          ToastQueue.add('Second notification', { variant: 'info' });
          ToastQueue.add('Third notification', { variant: 'negative' });
          await getFront(container);
          const layers = getLayers(container);
          expect(layers, 'layers').toHaveLength(2);
          for (const layer of layers) {
            expect(layer.getAttribute('role'), 'layer role').toBe(
              'presentation'
            );
            expect(layer.childNodes, 'layer children').toHaveLength(0);
            expect(layer.hasAttribute('tabindex'), 'layer tabindex').toBe(
              false
            );
          }
          expect(
            container.shadowRoot!.querySelectorAll('swc-toast'),
            'rendered toasts'
          ).toHaveLength(1);
        }
      );

      await step('the region count label reflects the full queue', () => {
        expect(getRegion(container).getAttribute('aria-label')).toBe(
          '3 notifications.'
        );
      });

      await step(
        'a stack gives the layers and the front toast a shadow',
        async () => {
          const front = await getFront(container);
          expect(
            getComputedStyle(front).filter,
            'stacked front toast filter'
          ).toContain('drop-shadow');
          for (const layer of getLayers(container)) {
            expect(
              getComputedStyle(layer).boxShadow,
              'layer box shadow'
            ).not.toBe('none');
          }
        }
      );

      await step('each layer takes the variant of its toast', () => {
        const [first, second] = getLayers(container);
        expect(
          first.classList.contains('swc-ToastRegion-layer--info'),
          'nearest layer is the info toast'
        ).toBe(true);
        expect(
          [...second.classList],
          'neutral layer has no variant modifier'
        ).toEqual(['swc-ToastRegion-layer']);
        expect(
          getComputedStyle(second).backgroundColor,
          'neutral layer differs from the info layer'
        ).not.toBe(getComputedStyle(first).backgroundColor);
      });

      await step('layers stay in the queue order, newest nearest', () => {
        const indexes = getLayers(container).map((layer) =>
          layer.style.getPropertyValue('--_swc-toast-region-layer-index')
        );
        expect(indexes, 'layer depth indexes').toEqual(['1', '2']);
      });

      await step('nearer layers paint above farther ones', () => {
        const [near, far] = getLayers(container).map((layer) =>
          Number(getComputedStyle(layer).zIndex)
        );
        expect(near, 'nearest layer z-index').toBeGreaterThan(far);
      });

      await step(
        'only the two nearest layers render, however many toasts are queued',
        async () => {
          ToastQueue.add('Fourth notification');
          ToastQueue.add('Fifth notification');
          await getFront(container);
          const layers = getLayers(container);
          expect(layers, 'layers').toHaveLength(2);
          expect(
            layers.map((layer) =>
              layer.style.getPropertyValue('--_swc-toast-region-layer-index')
            ),
            'layer depth indexes'
          ).toEqual(['1', '2']);
          expect(
            layers.map((layer) => getComputedStyle(layer).opacity),
            'layer opacities'
          ).toEqual(['1', '1']);
          expect(getRegion(container).getAttribute('aria-label')).toBe(
            '5 notifications.'
          );
        }
      );

      await step(
        'layers follow the queue as toasts behind the front one close',
        async () => {
          ToastQueue.close(ToastQueue.entries[2].key);
          await container.updateComplete;
          expect(getLayers(container), 'layers with 4 queued').toHaveLength(2);
          expect(getRegion(container).getAttribute('aria-label')).toBe(
            '4 notifications.'
          );
          ToastQueue.close(ToastQueue.entries[2].key);
          ToastQueue.close(ToastQueue.entries[1].key);
          await container.updateComplete;
          expect(getLayers(container), 'layers with 2 queued').toHaveLength(1);
        }
      );

      await step('layers include their border in their size', () => {
        for (const layer of getLayers(container)) {
          expect(getComputedStyle(layer).boxSizing, 'layer box-sizing').toBe(
            'border-box'
          );
        }
      });

      await step('layers hold no focusable content', () => {
        for (const layer of getLayers(container)) {
          expect(layer.querySelectorAll('*'), 'layer descendants').toHaveLength(
            0
          );
          expect(layer.hasAttribute('tabindex'), 'layer tabindex').toBe(false);
        }
        // The queue still holds older toasts, and none render real controls.
        expect(ToastQueue.entries.length, 'queued toasts').toBeGreaterThan(1);
        expect(
          container.shadowRoot!.querySelectorAll('swc-toast'),
          'rendered toasts'
        ).toHaveLength(1);
      });
    } finally {
      ToastQueue.clear();
    }
  },
};

// Apps that reload or navigate rebuild their toasts from saved data, so this is the documented restore recipe.
export const RestoreToastsTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    let renderedToasts = 0;
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        // The first render adds the region with its toast already inside, so count nested toasts too.
        for (const node of record.addedNodes) {
          if (node instanceof HTMLElement) {
            renderedToasts +=
              (node.localName === 'swc-toast' ? 1 : 0) +
              node.querySelectorAll('swc-toast').length;
          }
        }
      }
    });
    observer.observe(container.shadowRoot!, { childList: true, subtree: true });
    const messages = (): string[] =>
      ToastQueue.entries.map((entry) => entry.message);
    const expectStack = (label: string): void => {
      expect(messages(), `${label} queue order`).toEqual(['C', 'B', 'A']);
      expect(
        container.shadowRoot?.querySelector('swc-toast')?.textContent,
        `${label} front toast`
      ).toBe('C');
      expect(getRegion(container).getAttribute('aria-label'), label).toBe(
        '3 notifications.'
      );
      expect(getLayers(container), `${label} layers`).toHaveLength(2);
    };
    const onClose = fn();
    let saved: ToastQueueItem[] = [];

    try {
      await step(
        'several adds in the same tick render a single toast',
        async () => {
          for (const message of ['A', 'B', 'C']) {
            ToastQueue.add(message, { variant: 'info', onClose });
          }
          await getFront(container);

          expect(renderedToasts, 'toasts rendered for the batch').toBe(1);
          expectStack('batch');
        }
      );

      await step(
        'entries list the front toast first and save without callbacks',
        () => {
          // entries and addAll() both list the front toast first, so no reordering is needed.
          saved = ToastQueue.entries.map(
            ({ key: _key, onAction: _onAction, onClose: _onClose, ...toast }) =>
              toast
          );

          expect(
            saved.map((toast) => toast.message),
            'saved order, front toast first'
          ).toEqual(['C', 'B', 'A']);
          for (const toast of saved) {
            expect(Object.keys(toast), 'saved properties').toEqual([
              'variant',
              'message',
            ]);
          }
        }
      );

      await step(
        'addAll with the saved list, before the region connects, restores the same stack',
        async () => {
          // A reload: the old page's queue is gone, and the region connects after the app restores.
          container.remove();
          ToastQueue.clear();
          expect(ToastQueue.entries, 'queue after the reload').toHaveLength(0);

          ToastQueue.addAll(saved);
          expect(messages(), 'restored queue order').toEqual(['C', 'B', 'A']);
          expect(
            ToastQueue.entries.some((entry) => entry.onClose !== undefined),
            'restored callbacks'
          ).toBe(false);

          renderedToasts = 0;
          canvasElement.append(container);
          await getFront(container);

          expect(renderedToasts, 'toasts rendered for the restore').toBe(1);
          expectStack('restored');
        }
      );
    } finally {
      observer.disconnect();
      if (!container.isConnected) {
        canvasElement.append(container);
      }
      ToastQueue.clear();
    }
  },
};

// Restoring while the region is live, for example after a sign-in that happens without a reload.
export const AddAllWhileConnectedTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );

    try {
      await step('a toast is already showing', async () => {
        ToastQueue.add('Existing notification', { variant: 'negative' });
        const front = await getFront(container);
        expect(front.textContent, 'front message').toBe(
          'Existing notification'
        );
        expect(getLayers(container), 'layers').toHaveLength(0);
      });

      await step(
        'addAll puts the batch in front of it and renders one toast',
        async () => {
          ToastQueue.addAll([
            { message: 'First', variant: 'info' },
            { message: 'Second', variant: 'positive' },
          ]);
          const front = await getFront(container);

          expect(front.textContent, 'new front message').toBe('First');
          expect(
            container.shadowRoot!.querySelectorAll('swc-toast'),
            'toasts in the DOM'
          ).toHaveLength(1);
          expect(getLayers(container), 'layers').toHaveLength(2);
          expect(getRegion(container).getAttribute('aria-label')).toBe(
            '3 notifications.'
          );
          expect(
            getLayers(container).map((layer) =>
              [...layer.classList].find((name) => name.includes('--'))
            ),
            'layers follow the queue order behind the front toast'
          ).toEqual([
            'swc-ToastRegion-layer--positive',
            'swc-ToastRegion-layer--negative',
          ]);
        }
      );
    } finally {
      ToastQueue.clear();
    }
  },
};

// The docs sample saves toasts as JSON, so this covers what serialization drops or keeps.
export const RestoreFromJsonTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const staleOnAction = fn();
    const staleOnClose = fn();
    const onAction = fn();
    const onClose = fn();
    let json = '';

    try {
      await step('toasts save as JSON without their callbacks', () => {
        // Seeded with add(), oldest first, so the saved order does not depend on addAll().
        ToastQueue.add('A', { timeout: null });
        ToastQueue.add('B', {
          variant: 'info',
          timeout: 6000,
          onClose: staleOnClose,
        });
        ToastQueue.add('C', {
          variant: 'positive',
          actionLabel: 'Undo',
          closeLabel: 'Dismiss',
          shouldCloseOnAction: true,
          onAction: staleOnAction,
          onClose: staleOnClose,
        });
        const saved = ToastQueue.entries.map(
          ({ key: _key, onAction: _onAction, onClose: _onClose, ...toast }) =>
            toast
        );
        expect(
          saved.map((toast) => toast.message),
          'saved order, front toast first'
        ).toEqual(['C', 'B', 'A']);
        json = JSON.stringify(saved);

        expect(json, 'serialized callbacks').not.toContain('onAction');
        expect(json, 'serialized callbacks').not.toContain('onClose');
        expect(JSON.parse(json), 'round trip').toEqual(saved);
      });

      await step(
        'restoring with fresh callbacks keeps the data and uses the new handlers',
        async () => {
          container.remove();
          ToastQueue.clear();
          ToastQueue.addAll(
            (JSON.parse(json) as ToastQueueItem[]).map((toast) => ({
              ...toast,
              onAction: toast.actionLabel ? onAction : undefined,
              onClose,
            }))
          );
          canvasElement.append(container);
          const front = await getFront(container);

          expect(front.textContent, 'restored front message').toBe('C');
          expect(front.variant, 'restored variant').toBe('positive');
          expect(
            ToastQueue.entries.map((entry) => entry.message),
            'restored order'
          ).toEqual(['C', 'B', 'A']);

          front.shadowRoot!.querySelector<HTMLElement>('swc-button')!.click();
          expect(onAction, 'restored onAction calls').toHaveBeenCalledTimes(1);
          expect(staleOnAction, 'old onAction calls').not.toHaveBeenCalled();
          await waitFor(() =>
            expect(onClose, 'onClose calls').toHaveBeenCalledTimes(1)
          );
          expect(staleOnClose, 'old onClose calls').not.toHaveBeenCalled();
        }
      );

      await step(
        'the saved timeout survives for the promoted toast',
        async () => {
          await waitFor(() =>
            expect(
              container.shadowRoot?.querySelector('swc-toast')?.textContent,
              'promoted message'
            ).toBe('B')
          );
          const promoted = await getFront(container);
          expect(promoted.timeout, 'restored timeout').toBe(6000);
        }
      );
    } finally {
      if (!container.isConnected) {
        canvasElement.append(container);
      }
      ToastQueue.clear();
    }
  },
};

export const StackPlacementTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );

    try {
      ToastQueue.add('Older notification');
      ToastQueue.add('Newer notification');
      await getFront(container);

      for (const placement of [
        'bottom',
        'bottom-end',
        'top',
        'top-end',
      ] as const) {
        await step(
          `${placement}: layers peek away from the anchored edge`,
          async () => {
            container.placement = placement;
            await container.updateComplete;
            const regionElement = getRegion(container);
            const layerElement = getLayers(container)[0];
            const region = regionElement.getBoundingClientRect();

            // The CSS that decides the direction: the vanishing point sits beyond
            // the edge away from the anchor, and the layer is pushed back in depth.
            const originY = parseFloat(
              getComputedStyle(regionElement).perspectiveOrigin.split(' ')[1]
            );
            const depth = parseFloat(
              getComputedStyle(layerElement).translate.split(' ')[2]
            );
            expect(depth, 'layer depth').toBeLessThan(0);
            if (placement.startsWith('bottom')) {
              expect(
                originY,
                'perspective origin above the region'
              ).toBeLessThan(0);
            } else {
              expect(
                originY,
                'perspective origin below the region'
              ).toBeGreaterThan(region.height);
            }

            if (!projectsPerspective()) {
              return;
            }
            const rect = layerElement.getBoundingClientRect();
            if (placement.startsWith('bottom')) {
              expect(rect.top, 'layer top edge').toBeLessThan(region.top);
              expect(rect.bottom, 'layer bottom edge').toBeLessThanOrEqual(
                region.bottom
              );
            } else {
              expect(rect.bottom, 'layer bottom edge').toBeGreaterThan(
                region.bottom
              );
              expect(rect.top, 'layer top edge').toBeGreaterThanOrEqual(
                region.top
              );
            }
          }
        );
      }
    } finally {
      ToastQueue.clear();
    }
  },
};

const closeButtonOf = (toast: Toast): HTMLElement =>
  toast.shadowRoot!.querySelector<HTMLElement>('swc-close-button')!;

const emulateInput = (target: HTMLElement, type: 'pointer' | 'keyboard') => {
  target.dispatchEvent(
    type === 'pointer'
      ? new PointerEvent('pointerdown', { bubbles: true, composed: true })
      : new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          composed: true,
        })
  );
};

export const StackFocusTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const trigger = canvasElement.querySelector<HTMLButtonElement>('#trigger')!;

    try {
      await step(
        'closing the focused toast from the keyboard focuses the promoted toast',
        async () => {
          trigger.focus();
          ToastQueue.add('Older notification');
          const frontKey = ToastQueue.add('Newer notification');
          const front = await getFront(container);
          closeButtonOf(front).focus();
          emulateInput(closeButtonOf(front), 'keyboard');
          ToastQueue.close(frontKey);
          await waitFor(() =>
            expect(ToastQueue.entries, 'queue entries').toHaveLength(1)
          );
          const promoted = await getFront(container);
          expect(promoted.textContent, 'promoted message').toContain(
            'Older notification'
          );
          await waitFor(() =>
            expect(getActiveElement(), 'focus after keyboard close').toBe(
              promoted
            )
          );
        }
      );

      ToastQueue.clear();
      await waitFor(() => expect(ToastQueue.entries).toHaveLength(0));

      await step(
        'closing the focused toast with a pointer returns focus to where it was before the region',
        async () => {
          trigger.focus();
          ToastQueue.add('Older notification');
          const frontKey = ToastQueue.add('Newer notification');
          const front = await getFront(container);
          emulateInput(closeButtonOf(front), 'pointer');
          closeButtonOf(front).focus();
          ToastQueue.close(frontKey);
          await waitFor(() =>
            expect(ToastQueue.entries, 'queue entries').toHaveLength(1)
          );
          const promoted = await getFront(container);
          await waitFor(() =>
            expect(getActiveElement(), 'focus after pointer close').toBe(
              trigger
            )
          );
          expect(
            deepContains(container, getActiveElement()),
            'focus is outside the region'
          ).toBe(false);
          expect(promoted.open, 'promoted toast is open').toBe(true);
        }
      );

      ToastQueue.clear();
      await waitFor(() => expect(ToastQueue.entries).toHaveLength(0));

      await step(
        'adding a toast in front of the focused one moves keyboard focus to it, and emptying the queue restores focus to where it was before the region',
        async () => {
          trigger.focus();
          ToastQueue.add('Older notification', { timeout: 6000 });
          const olderFront = await getFront(container);
          closeButtonOf(olderFront).focus();
          emulateInput(closeButtonOf(olderFront), 'keyboard');
          ToastQueue.add('Newer notification', { timeout: 6000 });
          await waitFor(async () =>
            expect(
              (await getFront(container)).textContent,
              'front message'
            ).toContain('Newer notification')
          );
          const newer = await getFront(container);
          await waitFor(() =>
            expect(getActiveElement(), 'focus after add').toBe(newer)
          );
          ToastQueue.clear();
          await waitFor(() =>
            expect(getActiveElement(), 'focus after the queue empties').toBe(
              trigger
            )
          );
        }
      );

      ToastQueue.clear();
      await waitFor(() => expect(ToastQueue.entries).toHaveLength(0));

      await step(
        'a toast without focus leaves focus alone when the front changes',
        async () => {
          trigger.focus();
          const frontKey = ToastQueue.add('Older notification');
          ToastQueue.add('Newer notification');
          await getFront(container);
          ToastQueue.close(ToastQueue.entries[0].key);
          await waitFor(() =>
            expect(ToastQueue.entries, 'queue entries').toHaveLength(1)
          );
          await getFront(container);
          expect(frontKey, 'remaining key').toBe(ToastQueue.entries[0].key);
          expect(getActiveElement(), 'focus').toBe(trigger);
        }
      );
    } finally {
      ToastQueue.clear();
    }
  },
};

export const TopLayerStackingTest: Story = {
  render: () => html`
    <div
      id="overlap"
      popover="manual"
      style="inset: auto 0 0 0; inline-size: auto; block-size: 200px; margin: 0;"
    ></div>
    <swc-toast-region></swc-toast-region>
  `,
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const overlap = canvasElement.querySelector<HTMLElement>('#overlap')!;
    const topElementOverToast = (): Element | null => {
      const rect = container.shadowRoot
        ?.querySelector('[role="region"]')
        ?.getBoundingClientRect();
      return rect
        ? document.elementFromPoint(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2
          )
        : null;
    };

    try {
      ToastQueue.add('First notification');
      await getFront(container);
      overlap.showPopover();

      await step('a popover opened after the first toast covers it', () => {
        expect(topElementOverToast(), 'top element').toBe(overlap);
      });

      await step('a newly added toast stacks above that popover', async () => {
        ToastQueue.add('Second notification');
        await getFront(container);
        expect(topElementOverToast(), 'top element').toBe(container);
      });
    } finally {
      if (overlap.matches(':popover-open')) {
        overlap.hidePopover();
      }
      ToastQueue.clear();
    }
  },
};

// Manual check for layering (see Q16, Q18): the region is in the top layer, so a
// high z-index header must not cover it; a modal dialog and open popovers are the cases to inspect.
export const LayeringFixture: Story = {
  name: 'Layering (manual check)',
  args: { placement: 'top' },
  argTypes: {
    placement: {
      control: 'select',
      options: ['top', 'top-end', 'bottom', 'bottom-end'],
    },
  },
  tags: ['!test'],
  beforeEach: () => {
    ToastQueue.clear();
    return () => ToastQueue.clear();
  },
  render: (args) => {
    const add = (): void => {
      ToastQueue.add(`Layering check (${ToastQueue.entries.length + 1})`, {
        variant: 'info',
      });
    };
    const openDialog = (): void => {
      document
        .querySelector<HTMLDialogElement>('#layering-dialog')
        ?.showModal();
    };
    const closeDialog = (): void => {
      document.querySelector<HTMLDialogElement>('#layering-dialog')?.close();
    };
    const openPopover = (): void => {
      document.querySelector<HTMLElement>('#layering-popover')?.showPopover();
    };
    return html`
      <div
        style="position: fixed; inset: 0 0 auto 0; z-index: 100; padding: 16px; background: #333; color: #fff;"
      >
        App header (z-index: 100). A toast at the top placement should stay
        visible above it.
      </div>
      <div style="padding-block-start: 96px; display: flex; gap: 8px;">
        <swc-button variant="secondary" @click=${add}>Add toast</swc-button>
        <swc-button variant="secondary" @click=${openDialog}>
          Open modal dialog
        </swc-button>
        <swc-button variant="secondary" @click=${openPopover}>
          Open popover
        </swc-button>
      </div>
      <div id="layering-popover" popover="auto" style="padding: 24px;">
        <p>Auto popover. Adding a toast from here should not close it.</p>
        <swc-button variant="secondary" @click=${add}>Add toast</swc-button>
      </div>
      <dialog id="layering-dialog" style="padding: 24px;">
        <p>Modal dialog. A toast added from here should stay visible.</p>
        <swc-button variant="secondary" @click=${add}>Add toast</swc-button>
        <swc-button variant="secondary" @click=${closeDialog}>
          Close dialog
        </swc-button>
      </dialog>
      <swc-toast-region .placement=${args.placement}></swc-toast-region>
    `;
  },
};

// ──────────────────────────
//     EXPANDED VIEW
// ──────────────────────────

const getDialog = (container: ToastRegion): HTMLDialogElement | null =>
  container.shadowRoot!.querySelector<HTMLDialogElement>('dialog');

const renderedToasts = (container: ToastRegion): Toast[] => [
  ...container.shadowRoot!.querySelectorAll<Toast>('swc-toast'),
];

const showAllOf = (toast: Toast): HTMLElement | null =>
  toast.shadowRoot!.querySelector<HTMLElement>('.swc-Toast-showAll');

const controlOf = (container: ToastRegion, label: string): HTMLElement =>
  [
    ...container.shadowRoot!.querySelectorAll<HTMLElement>(
      '.swc-ToastRegion-controls swc-action-button'
    ),
  ].find((button) => button.textContent?.trim() === label)!;

const waitForExpanded = async (
  container: ToastRegion,
  expanded: boolean
): Promise<void> => {
  await waitFor(() =>
    expect(Boolean(getDialog(container)?.open), 'expanded').toBe(expanded)
  );
  await container.updateComplete;
};

const addQueue = async (
  container: ToastRegion,
  messages: string[]
): Promise<Toast> => {
  for (const message of [...messages].reverse()) {
    ToastQueue.add(message);
  }
  return getFront(container);
};

type RegionStoryArgs = Parameters<
  NonNullable<typeof regionStoriesMeta.render>
>[0];

export const StoryLabelControlsTest: Story<RegionStoryArgs> = {
  args: {
    ...regionStoriesMeta.args,
    placement: 'bottom-end',
    message: 'Controlled toast',
    actionLabel: 'Revert',
    onAction: fn(),
  },
  render: () => html`
    <div></div>
  `,
  play: async (context) => {
    const { args, canvasElement, step } = context;
    const renderers = [
      {
        name: 'Default',
        renderStory: regionStoriesMeta.render,
        add: 'Add toast',
      },
      {
        name: 'Playground',
        renderStory: Playground.render,
        add: 'Show custom toast',
      },
      { name: 'Variants', renderStory: Variants.render, add: 'Positive' },
    ];
    try {
      for (const { name, renderStory, add } of renderers) {
        if (!renderStory) {
          throw new Error(`${name} must have a renderer`);
        }
        for (const label of ['Custom', '', 'Updated', undefined]) {
          await step(`${name}: ${label || 'default'} labels`, async () => {
            const storyArgs = {
              ...args,
              'show-all-label': label && `${label} show`,
              'collapse-label': label && `${label} collapse`,
              'clear-all-label': label && `${label} clear`,
            };
            render(
              renderStory(storyArgs, { ...context, args: storyArgs }),
              canvasElement
            );
            const region = await getComponent<ToastRegion>(
              canvasElement,
              'swc-toast-region'
            );
            expect(region.placement, 'placement control').toBe('bottom-end');
            const addButton = [
              ...canvasElement.querySelectorAll<HTMLElement>('swc-button'),
            ].find((button) => button.textContent?.trim() === add)!;
            await userEvent.click(addButton);
            await userEvent.click(addButton);
            const front = await getFront(region);
            expect(front.actionLabel, 'queue action control').toBe('Revert');
            await waitFor(() =>
              expect(
                showAllOf(front)?.textContent?.trim(),
                'Show all label'
              ).toBe(label ? `${label} show` : 'Show all')
            );
            showAllOf(front)!.click();
            await waitForExpanded(region, true);
            const collapse = label ? `${label} collapse` : 'Collapse';
            const clear = label ? `${label} clear` : 'Clear all';
            expect(controlOf(region, clear), 'Clear all label').toBeDefined();
            controlOf(region, collapse).click();
            await waitForExpanded(region, false);
            showAllOf(await getFront(region))!.click();
            await waitForExpanded(region, true);
            controlOf(region, clear).click();
            await waitForExpanded(region, false);
            expect(ToastQueue.entries, 'queue cleared').toHaveLength(0);
          });
        }
      }
    } finally {
      ToastQueue.clear();
    }
  },
};

const peekPosition = async (
  layer: HTMLElement
): Promise<{ x: number; y: number }> => {
  // Anchor real input to the flat region, not the perspective-transformed layer.
  const region = layer.parentElement!;
  const front = region.querySelector<Toast>('swc-toast')!;
  // Opening precedes the message reveal, which changes the stack's geometry.
  await waitFor(() =>
    expect(
      front.shadowRoot!.querySelector('.swc-Toast-text slot'),
      'message is rendered'
    ).not.toBeNull()
  );
  await document.fonts.ready;
  const rect = layer.getBoundingClientRect();
  const regionRect = region.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = (rect.top + regionRect.top) / 2;
  const root = layer.getRootNode();
  if (!(root instanceof ShadowRoot)) {
    throw new Error('The peek layer must be in the region shadow root');
  }
  expect(
    root.elementFromPoint(x, y),
    'the visible peek point hits the layer'
  ).toBe(layer);
  return {
    x: x - regionRect.left,
    y: y - regionRect.top,
  };
};

export const ExpandTriggersTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    try {
      await step('Show all appears only with two or more toasts', async () => {
        ToastQueue.add('Only');
        const single = await getFront(container);
        expect(showAllOf(single), 'Show all with one toast').toBeNull();
        ToastQueue.add('Newer');
        const front = await getFront(container);
        await front.updateComplete;
        expect(showAllOf(front)?.textContent?.trim(), 'Show all label').toBe(
          'Show all'
        );
      });

      await step(
        'Show all opens a modal list of real toasts and focuses the front toast',
        async () => {
          const front = await getFront(container);
          showAllOf(front)!.click();
          await waitForExpanded(container, true);
          expect(getDialog(container)!.matches(':modal'), 'modal').toBe(true);
          const toasts = renderedToasts(container);
          expect(
            toasts.map((toast) => toast.textContent),
            'listed toasts'
          ).toEqual(['Newer', 'Only']);
          expect(
            toasts.every(
              (toast) =>
                toast.getAttribute('role') === 'gridcell' &&
                !toast.hasAttribute('aria-modal') &&
                toast.parentElement?.getAttribute('role') === 'row'
            ),
            'every toast is a gridcell in a row'
          ).toBe(true);
          expect(getDialog(container)!.getAttribute('role')).toBe(
            'alertdialog'
          );
          expect(
            getDialog(container)!.querySelector('[role="grid"]')
          ).not.toBeNull();
          expect(toasts[0], 'front toast element is kept').toBe(front);
          expect(getActiveElement(document), 'focus').toBe(front);
          expect(showAllOf(front), 'Show all while expanded').toBeNull();
        }
      );

      await step('Collapse returns to the stack', async () => {
        controlOf(container, 'Collapse').click();
        await waitForExpanded(container, false);
        expect(renderedToasts(container).length, 'rendered toasts').toBe(1);
        const front = await getFront(container);
        expect(front.getAttribute('role'), 'collapsed role').toBe(
          'alertdialog'
        );
        expect(front.getAttribute('aria-modal'), 'collapsed aria-modal').toBe(
          'false'
        );
      });

      await step('clicking the stack expands it', async () => {
        const front = await getFront(container);
        front.click();
        await waitForExpanded(container, true);
        controlOf(container, 'Collapse').click();
        await waitForExpanded(container, false);
      });

      await step(
        'clicking a layer behind the front toast expands it',
        async () => {
          await getFront(container);
          const layer = container.shadowRoot!.querySelector<HTMLElement>(
            '.swc-ToastRegion-layer'
          )!;
          // A real press on the strip that peeks above the front toast, so the
          // layer must receive pointer events (a scripted click would not check).
          const clicked = fn();
          layer.addEventListener('click', clicked, { once: true });
          await userEvent.click(layer.parentElement!, {
            position: await peekPosition(layer),
          });
          await waitFor(() =>
            expect(
              clicked,
              'the real click reaches the layer'
            ).toHaveBeenCalledOnce()
          );
          await waitForExpanded(container, true);
          controlOf(container, 'Collapse').click();
          await waitForExpanded(container, false);
        }
      );

      await step(
        'clicking the close button or the action does not expand',
        async () => {
          ToastQueue.add('With action', {
            actionLabel: 'Undo',
            onAction: fn(),
          });
          const front = await getFront(container);
          front
            .shadowRoot!.querySelector<HTMLElement>('.swc-Toast-action')!
            .click();
          await container.updateComplete;
          expect(getDialog(container), 'dialog after action').toBeNull();
          closeButtonOf(front).click();
          await container.updateComplete;
          expect(getDialog(container), 'dialog after close').toBeNull();
        }
      );
    } finally {
      ToastQueue.clear();
    }
  },
};

export const CollapseTriggersTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const region = (): HTMLElement =>
      container.shadowRoot!.querySelector<HTMLElement>('[role="region"]')!;
    const expand = async (): Promise<void> => {
      const front = await getFront(container);
      showAllOf(front)!.click();
      await waitForExpanded(container, true);
    };
    try {
      await addQueue(container, ['A', 'B', 'C']);

      await step('Escape collapses and focuses the region', async () => {
        await expand();
        await userEvent.keyboard('{Escape}');
        await waitForExpanded(container, false);
        await waitFor(() =>
          expect(getActiveElement(document), 'focus').toBe(region())
        );
      });

      await step(
        'Escape waits for a surface opened above the view',
        async () => {
          await expand();
          const above = {};
          registerDismissible(above);
          try {
            await userEvent.keyboard('{Escape}');
            await container.updateComplete;
            expect(getDialog(container)?.open, 'still expanded').toBe(true);
          } finally {
            unregisterDismissible(above);
          }
          await userEvent.keyboard('{Escape}');
          await waitForExpanded(container, false);
        }
      );

      await step('a scrim press collapses and focuses the region', async () => {
        await expand();
        getDialog(container)!.dispatchEvent(
          new PointerEvent('pointerdown', {
            bubbles: true,
            clientX: 1,
            clientY: 1,
          })
        );
        await waitForExpanded(container, false);
        expect(getActiveElement(document), 'focus').toBe(region());
      });

      await step('Collapse collapses and focuses the region', async () => {
        await expand();
        controlOf(container, 'Collapse').click();
        await waitForExpanded(container, false);
        expect(getActiveElement(document), 'focus').toBe(region());
      });

      await step('Clear all empties the queue and collapses', async () => {
        await expand();
        controlOf(container, 'Clear all').click();
        await waitFor(() =>
          expect(ToastQueue.entries.length, 'queue size').toBe(0)
        );
        await waitForExpanded(container, false);
      });

      await step('the view collapses when the queue empties', async () => {
        await addQueue(container, ['D', 'E']);
        await expand();
        for (const toast of renderedToasts(container)) {
          toast.close();
        }
        await waitFor(() =>
          expect(ToastQueue.entries.length, 'queue size').toBe(0)
        );
        await waitForExpanded(container, false);
        expect(
          getActiveElement(document),
          'focus does not move to a region'
        ).not.toBe(region());
      });
    } finally {
      ToastQueue.clear();
    }
  },
};

export const ExpandedFocusTest: Story = {
  render: () => html`
    <button id="trigger">Add notification</button>
    <swc-toast-region></swc-toast-region>
    <button id="outside">Outside region</button>
  `,
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const outside = canvasElement.querySelector<HTMLElement>('#outside')!;
    const describe = (element: Element | null): string => {
      const toasts = renderedToasts(container);
      const index = toasts.findIndex(
        (toast) => toast === element || deepContains(toast, element)
      );
      if (index !== -1) {
        return toasts[index] === element ? `toast ${index}` : `close ${index}`;
      }
      const control = [
        ...container.shadowRoot!.querySelectorAll<HTMLElement>(
          'swc-action-button'
        ),
      ].find((button) => button === element || deepContains(button, element));
      return control?.textContent?.trim() ?? element?.localName ?? 'none';
    };
    try {
      const front = await addQueue(container, ['A', 'B']);
      showAllOf(front)!.click();
      await waitForExpanded(container, true);

      await step('the page behind the view is inert', () => {
        outside.focus();
        expect(getActiveElement(document), 'focus').not.toBe(outside);
      });

      await step('page scroll is locked', () => {
        expect(document.documentElement.style.overflow, 'overflow').toBe(
          'hidden'
        );
      });

      await step(
        'Tab moves from the grid Tab stop into its toast, then the controls',
        async () => {
          front.focus();
          const order = [describe(getActiveElement(document))];
          for (let press = 0; press < 3; press++) {
            await userEvent.keyboard('{Tab}');
            order.push(describe(getActiveElement(document)));
          }
          expect(order, 'Tab order').toEqual([
            'toast 0',
            'close 0',
            'Clear all',
            'Collapse',
          ]);
          for (let press = 0; press < 3; press++) {
            await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
          }
          expect(
            describe(getActiveElement(document)),
            'Shift+Tab back to the grid'
          ).toBe('toast 0');
        }
      );

      await step('adding a toast keeps focus where it is', async () => {
        const second = renderedToasts(container)[1];
        second.focus();
        ToastQueue.add('Newest');
        await waitFor(() =>
          expect(renderedToasts(container).length, 'rendered toasts').toBe(3)
        );
        await container.updateComplete;
        expect(getActiveElement(document), 'focus').toBe(second);
      });

      await step(
        'closing a focused toast focuses the nearest toast',
        async () => {
          const [newest, middle] = renderedToasts(container);
          closeButtonOf(middle).focus();
          closeButtonOf(middle).click();
          await waitFor(() =>
            expect(getActiveElement(document), 'focus').toBe(newest)
          );
        }
      );

      await step('scroll unlocks after collapsing', async () => {
        controlOf(container, 'Collapse').click();
        await waitForExpanded(container, false);
        expect(document.documentElement.style.overflow, 'overflow').toBe('');
      });
    } finally {
      ToastQueue.clear();
    }
  },
};

export const ExpandedGridKeyboardTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const tabStops = (): number[] =>
      renderedToasts(container).map((toast) => toast.tabIndex);
    const press = async (key: string): Promise<string | undefined> => {
      await userEvent.keyboard(`{${key}}`);
      return (
        (getActiveElement(document) as HTMLElement | null)?.textContent ??
        undefined
      );
    };
    try {
      const front = await addQueue(container, ['A', 'B', 'C']);
      showAllOf(front)!.click();
      await waitForExpanded(container, true);

      await step('only the focused toast is a Tab stop', async () => {
        await waitFor(() => expect(getActiveElement(document)).toBe(front));
        expect(tabStops(), 'tabindex').toEqual([0, -1, -1]);
      });

      await step(
        'at the bottom, Up moves away from the front toast and both keys wrap',
        async () => {
          expect(await press('ArrowUp'), 'Up').toBe('B');
          expect(tabStops(), 'tabindex after Up').toEqual([-1, 0, -1]);
          expect(await press('ArrowUp'), 'Up').toBe('C');
          expect(await press('ArrowUp'), 'Up wraps').toBe('A');
          expect(await press('ArrowDown'), 'Down wraps').toBe('C');
        }
      );

      await step(
        'arrow keys on toast controls do not move between toasts',
        async () => {
          const [, , oldest] = renderedToasts(container);
          closeButtonOf(oldest).focus();
          await userEvent.keyboard('{ArrowUp}');
          expect(
            deepContains(closeButtonOf(oldest), getActiveElement(document)),
            'focus stays on the close button'
          ).toBe(true);
          expect(tabStops(), 'its toast is the Tab stop').toEqual([-1, -1, 0]);
        }
      );

      await step(
        'at the top, Down moves away from the front toast and both keys wrap',
        async () => {
          container.placement = 'top';
          await container.updateComplete;
          renderedToasts(container)[0].focus();
          expect(await press('ArrowDown'), 'Down').toBe('B');
          expect(await press('ArrowDown'), 'Down').toBe('C');
          expect(await press('ArrowDown'), 'Down wraps').toBe('A');
          expect(await press('ArrowUp'), 'Up wraps').toBe('C');
          expect(await press('ArrowUp'), 'Up').toBe('B');
        }
      );

      await step(
        'the front toast becomes the Tab stop when the Tab stop leaves',
        async () => {
          controlOf(container, 'Collapse').focus();
          const [, middle] = renderedToasts(container);
          expect(middle.tabIndex, 'middle is the Tab stop').toBe(0);
          ToastQueue.close(
            ToastQueue.entries.find((entry) => entry.message === 'B')!.key
          );
          await waitFor(() =>
            expect(renderedToasts(container).length, 'rendered toasts').toBe(2)
          );
          expect(tabStops(), 'tabindex').toEqual([0, -1]);
        }
      );

      await step('collapsing makes the front toast a Tab stop', async () => {
        controlOf(container, 'Collapse').click();
        await waitForExpanded(container, false);
        expect(tabStops(), 'tabindex').toEqual([0]);
      });
    } finally {
      ToastQueue.clear();
    }
  },
};

export const ExpandedAnnouncementTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const liveRegionOf = (toast: Toast): Element =>
      toast.shadowRoot!.querySelector('.swc-Toast-body')!;
    try {
      const front = await addQueue(container, ['A', 'B', 'C']);
      showAllOf(front)!.click();
      await waitForExpanded(container, true);

      await step(
        'toasts shown only in the list are not announced again',
        async () => {
          const [, ...behind] = renderedToasts(container);
          await Promise.all(behind.map((toast) => toast.updateComplete));
          await front.updateComplete;
          expect(liveRegionOf(front).hasAttribute('role'), 'front').toBe(false);
          expect(
            liveRegionOf(front).getAttribute('aria-hidden'),
            'front content'
          ).toBe('true');
          for (const toast of behind) {
            expect(
              liveRegionOf(toast).hasAttribute('role'),
              `${toast.textContent} live region`
            ).toBe(false);
            expect(
              liveRegionOf(toast).getAttribute('aria-hidden'),
              'listed content'
            ).toBe('true');
            expect(
              liveRegionOf(toast).querySelector('slot'),
              `${toast.textContent} content shown at once`
            ).not.toBeNull();
          }
        }
      );

      await step(
        'a toast added while expanded is the only live region',
        async () => {
          ToastQueue.add('Newest', {
            variant: 'positive',
            actionLabel: 'Undo',
            onAction: fn(),
          });
          await waitFor(() =>
            expect(renderedToasts(container).length, 'rendered toasts').toBe(4)
          );
          const toasts = renderedToasts(container);
          await Promise.all(toasts.map((toast) => toast.updateComplete));
          expect(
            toasts.map((toast) => liveRegionOf(toast).getAttribute('role')),
            'live regions'
          ).toEqual(['alert', null, null, null]);
          const arrival = toasts[0];
          expect(arrival.getAttribute('role'), 'arrival remains a cell').toBe(
            'gridcell'
          );
          expect(liveRegionOf(arrival).getAttribute('aria-atomic')).toBe(
            'true'
          );
          expect(liveRegionOf(arrival).hasAttribute('aria-hidden')).toBe(false);
          await waitFor(() =>
            expect(
              liveRegionOf(arrival).querySelector('slot'),
              'arrival content revealed'
            ).not.toBeNull()
          );
          expect(
            arrival.shadowRoot!.querySelector('.swc-Toast-statusLabel')
              ?.textContent
          ).toBe('Success');
          expect(
            arrival
              .shadowRoot!.querySelector('.swc-Toast-action')
              ?.textContent?.trim()
          ).toBe('Undo');
          expect(closeButtonOf(arrival).getAttribute('accessible-label')).toBe(
            'Close'
          );
          const action =
            arrival.shadowRoot!.querySelector<HTMLElement>(
              '.swc-Toast-action'
            )!;
          action.focus();
          await userEvent.keyboard('{ArrowDown}');
          expect(
            deepContains(action, getActiveElement(document)),
            'focus stays on the action'
          ).toBe(true);
        }
      );

      await step(
        'a later arrival silences the previous arrival without stealing focus',
        async () => {
          const previous = renderedToasts(container)[0];
          previous.focus();
          ToastQueue.add('Later');
          await waitFor(() =>
            expect(renderedToasts(container)).toHaveLength(5)
          );
          await Promise.all(
            renderedToasts(container).map((toast) => toast.updateComplete)
          );
          expect(
            renderedToasts(container).map((toast) =>
              liveRegionOf(toast).getAttribute('role')
            )
          ).toEqual(['alert', null, null, null, null]);
          expect(liveRegionOf(previous).getAttribute('aria-hidden')).toBe(
            'true'
          );
          expect(getActiveElement(document)).toBe(previous);
          expect(
            renderedToasts(container).map((toast) => toast.tabIndex)
          ).toEqual([-1, 0, -1, -1, -1]);
        }
      );

      await step(
        'collapsing and expanding again does not recreate an alert',
        async () => {
          controlOf(container, 'Collapse').click();
          await waitForExpanded(container, false);
          const collapsed = await getFront(container);
          expect(liveRegionOf(collapsed).hasAttribute('aria-hidden')).toBe(
            false
          );
          showAllOf(collapsed)!.click();
          await waitForExpanded(container, true);
          await Promise.all(
            renderedToasts(container).map((toast) => toast.updateComplete)
          );
          expect(
            renderedToasts(container).every(
              (toast) => !liveRegionOf(toast).hasAttribute('role')
            )
          ).toBe(true);
        }
      );
      await step(
        'an arrival in the same update as expansion still announces',
        async () => {
          controlOf(container, 'Collapse').click();
          await waitForExpanded(container, false);
          showAllOf(await getFront(container))!.click();
          ToastQueue.add('Arriving during expansion');
          await waitForExpanded(container, true);
          const arrival = await getFront(container);
          await arrival.updateComplete;
          expect(liveRegionOf(arrival).getAttribute('role')).toBe('alert');
          expect(liveRegionOf(arrival).hasAttribute('aria-hidden')).toBe(false);
        }
      );
    } finally {
      ToastQueue.clear();
    }
  },
};

export const ExpandedTimeoutTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    try {
      ToastQueue.add('Older', { timeout: 6000 });
      ToastQueue.add('Newer', { timeout: 6000 });
      const front = await getFront(container);
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
      showAllOf(front)!.click();
      await waitForExpanded(container, true);

      await step('no toast auto-dismisses while expanded', async () => {
        vi.advanceTimersByTime(20000);
        await container.updateComplete;
        expect(ToastQueue.entries.length, 'queue size').toBe(2);
      });

      await step(
        'the front toast gets a fresh timeout after collapsing',
        async () => {
          controlOf(container, 'Collapse').click();
          await waitForExpanded(container, false);
          // Focus on the region pauses the countdown, as it does for any focus in the region.
          container.blur();
          (getActiveElement(document) as HTMLElement | null)?.blur();
          await container.updateComplete;
          vi.advanceTimersByTime(5000);
          expect(ToastQueue.entries.length, 'before the timeout').toBe(2);
          vi.advanceTimersByTime(1500);
          vi.useRealTimers();
          await waitFor(() =>
            expect(ToastQueue.entries.length, 'after the timeout').toBe(1)
          );
        }
      );
    } finally {
      vi.useRealTimers();
      ToastQueue.clear();
    }
  },
};

export const PeekHoverPauseTest: Story = {
  render: () => html`
    <button id="away">Away from the toasts</button>
    <swc-toast-region></swc-toast-region>
  `,
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const away = canvasElement.querySelector<HTMLElement>('#away')!;
    try {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
      ToastQueue.add('Older', { timeout: 6000 });
      ToastQueue.add('Newer', { timeout: 6000 });
      await getFront(container);

      await step(
        'a pointer on the peek behind the front toast pauses its countdown',
        async () => {
          const layer = container.shadowRoot!.querySelector<HTMLElement>(
            '.swc-ToastRegion-layer'
          )!;
          await userEvent.hover(layer.parentElement!, {
            position: await peekPosition(layer),
          });
          await waitFor(() =>
            expect(
              layer.matches(':hover'),
              'the real pointer reaches the layer'
            ).toBe(true)
          );
          vi.advanceTimersByTime(20000);
          expect(ToastQueue.entries.length, 'queue size').toBe(2);
        }
      );

      await step('leaving the peek resumes the countdown', async () => {
        await userEvent.hover(away);
        vi.advanceTimersByTime(6500);
        vi.useRealTimers();
        await waitFor(() =>
          expect(ToastQueue.entries.length, 'queue size').toBe(1)
        );
      });
    } finally {
      vi.useRealTimers();
      ToastQueue.clear();
    }
  },
};

export const ExpandedActionTest: Story = {
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const onAction = fn();
    try {
      ToastQueue.add('Oldest');
      ToastQueue.add('With action', {
        actionLabel: 'Undo',
        onAction,
        shouldCloseOnAction: true,
      });
      const front = await addQueue(container, ['Newest']);
      showAllOf(front)!.click();
      await waitForExpanded(container, true);

      await step(
        'an action in the list calls onAction, closes that toast, and focuses the nearest toast',
        async () => {
          const [newest, withAction] = renderedToasts(container);
          const action =
            withAction.shadowRoot!.querySelector<HTMLElement>(
              '.swc-Toast-action'
            )!;
          action.focus();
          action.click();
          expect(onAction, 'onAction').toHaveBeenCalledTimes(1);
          await waitFor(() =>
            expect(
              ToastQueue.entries.map((entry) => entry.message),
              'queue'
            ).toEqual(['Newest', 'Oldest'])
          );
          expect(getActiveElement(document), 'focus').toBe(newest);
          expect(getDialog(container)?.open, 'still expanded').toBe(true);
        }
      );
    } finally {
      ToastQueue.clear();
    }
  },
};

// Q16: how the expanded view behaves next to other open surfaces.
export const ExpandedOverPopoverTest: Story = {
  render: () => html`
    <button id="popover-trigger">Open popover</button>
    <swc-popover for="popover-trigger" accessible-label="Background popover">
      <button id="in-popover">In popover</button>
    </swc-popover>
    <swc-toast-region></swc-toast-region>
  `,
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const popover = await getComponent<Popover>(canvasElement, 'swc-popover');
    try {
      const front = await addQueue(container, ['A', 'B']);
      await userEvent.click(
        canvasElement.querySelector<HTMLElement>('#popover-trigger')!
      );
      await waitFor(() => expect(popover.open, 'popover open').toBe(true));
      showAllOf(front)!.click();
      await waitForExpanded(container, true);
      // Chromium closes an open `popover="auto"` on `showModal()`; WebKit leaves it open under the scrim.
      const openAfterExpand = popover.open;

      await step('the popover cannot take focus behind the view', () => {
        const inPopover =
          canvasElement.querySelector<HTMLElement>('#in-popover')!;
        inPopover.focus();
        expect(getActiveElement(document), 'focus').not.toBe(inPopover);
      });

      await step(
        'Escape collapses the view and leaves the popover as it was',
        async () => {
          await userEvent.keyboard('{Escape}');
          await waitForExpanded(container, false);
          expect(popover.open, 'popover open').toBe(openAfterExpand);
        }
      );
    } finally {
      popover.open = false;
      ToastQueue.clear();
    }
  },
};

export const ExpandedOverTooltipTest: Story = {
  render: () => html`
    <swc-button id="tooltip-trigger">Tooltip trigger</swc-button>
    <swc-tooltip for="tooltip-trigger" manual>Background tooltip</swc-tooltip>
    <swc-toast-region></swc-toast-region>
  `,
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const tooltip = await getComponent<Tooltip>(canvasElement, 'swc-tooltip');
    try {
      const front = await addQueue(container, ['A', 'B']);
      tooltip.open = true;
      await waitFor(() => expect(tooltip.open, 'tooltip open').toBe(true));
      showAllOf(front)!.click();
      await waitForExpanded(container, true);

      await step(
        'Escape collapses the view first, because it registered on the dismissible stack last',
        async () => {
          await userEvent.keyboard('{Escape}');
          await waitForExpanded(container, false);
          expect(tooltip.open, 'tooltip open').toBe(true);
        }
      );
    } finally {
      tooltip.open = false;
      ToastQueue.clear();
    }
  },
};

export const ToastInsideModalTest: Story = {
  render: () => html`
    <dialog id="consumer-modal">
      <button id="in-modal">Inside the modal</button>
    </dialog>
    <swc-toast-region></swc-toast-region>
  `,
  play: async ({ canvasElement, step }) => {
    ToastQueue.clear();
    const container = await getComponent<ToastRegion>(
      canvasElement,
      'swc-toast-region'
    );
    const modal =
      canvasElement.querySelector<HTMLDialogElement>('#consumer-modal')!;
    try {
      modal.showModal();
      const front = await addQueue(container, ['A', 'B']);

      await step(
        'a consumer modal makes the collapsed toast inert, so it cannot be expanded by keyboard',
        () => {
          front.focus();
          expect(getActiveElement(document), 'toast focus').not.toBe(front);
          showAllOf(front)!.focus();
          expect(
            deepContains(front, getActiveElement(document)),
            'Show all focus'
          ).toBe(false);
        }
      );

      await step(
        'a view opened from script, not by the user, stacks above the modal and Escape returns to it',
        async () => {
          // Chromium groups a modal opened without user activation with the one below it,
          // so one Escape would close both. A real press inside the consumer modal first
          // matches an app that expands the view in response to the user.
          await userEvent.click(
            canvasElement.querySelector<HTMLElement>('#in-modal')!
          );
          showAllOf(front)!.click();
          await waitForExpanded(container, true);
          expect(getDialog(container)!.matches(':modal'), 'modal').toBe(true);
          await userEvent.keyboard('{Escape}');
          await waitForExpanded(container, false);
          expect(modal.open, 'consumer modal open').toBe(true);
        }
      );
    } finally {
      modal.close();
      ToastQueue.clear();
    }
  },
};
