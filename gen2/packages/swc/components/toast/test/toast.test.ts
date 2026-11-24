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
import { expect, waitFor } from '@storybook/test';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import {
  getComponent,
  waitForEvent,
  withWarningSpy,
} from '@swc-test-helpers/dom';

import {
  SWC_TOAST_ACTION_EVENT,
  TOAST_VARIANTS,
  type ToastVariant,
} from '@adobe/spectrum-wc-core/components/toast/Toast.types.js';
import { Icon_AlertTriangle } from '@adobe/spectrum-wc-icons/AlertTriangle.js';
import { Icon_CheckmarkCircle } from '@adobe/spectrum-wc-icons/CheckmarkCircle.js';
import { Icon_InfoCircle } from '@adobe/spectrum-wc-icons/InfoCircle.js';

import '../swc-toast.js';

import { Toast } from '../Toast.js';

// These tests cover standalone Toast only; queue and region behavior is tested in toast-region.

export default {
  title: 'Toast/Toast/Tests',
  id: 'components-toast-region-tests-toast',
  component: 'swc-toast',
  parameters: {
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => requestAnimationFrame(() => resolve()));

// Engines differ on whether ElementInternals can name a host from elements in its own shadow tree:
// Chromium and Firefox keep them, WebKit drops them. Ask the engine, so a test expects what that
// engine supports and starts expecting more on its own if WebKit ever keeps them.
let keepsShadowNameParts: boolean | undefined;
const engineKeepsShadowNameParts = (): boolean => {
  if (keepsShadowNameParts === undefined) {
    if (!customElements.get('swc-test-name-probe')) {
      customElements.define(
        'swc-test-name-probe',
        class extends HTMLElement {
          public readonly internals = this.attachInternals();
        }
      );
    }
    const probe = document.createElement(
      'swc-test-name-probe'
    ) as HTMLElement & {
      internals: ElementInternals;
    };
    const inner = probe
      .attachShadow({ mode: 'open' })
      .appendChild(document.createElement('span'));
    const outer = probe.appendChild(document.createElement('span'));
    document.body.append(probe);
    probe.internals.ariaLabelledByElements = [inner, outer];
    keepsShadowNameParts = probe.internals.ariaLabelledByElements?.length === 2;
    probe.remove();
  }
  return keepsShadowNameParts;
};

const messageSlot = (toast: Toast): HTMLSlotElement | null =>
  toast.shadowRoot?.querySelector('.swc-Toast-text slot') ?? null;

// Cancels the next swc-close on the toast.
const cancelNextClose = (
  toast: Toast,
  onClose?: (event: Event) => void
): void => {
  toast.addEventListener(
    'swc-close',
    (event) => {
      onClose?.(event);
      event.preventDefault();
    },
    { once: true }
  );
};

// ──────────────────────────────────────────────────────────────
// TEST: API
// ──────────────────────────────────────────────────────────────

export const OverviewTest: Story = {
  render: () => html`
    <swc-toast><span id="toast-message">File saved</span></swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step('registers the custom element', () => {
      expect(customElements.get('swc-toast'), 'registered element').toBe(Toast);
    });

    await step('creates an instance of Toast', () => {
      expect(toast, 'swc-toast instance').toBeInstanceOf(Toast);
    });

    await step('exposes reflected open and variant properties', async () => {
      expect(toast.open, 'default open').toBe(false);
      expect(toast.hasAttribute('open'), 'default open attribute').toBe(false);
      expect(toast.variant, 'default variant').toBe('neutral');
      expect(toast.getAttribute('variant'), 'default variant attribute').toBe(
        'neutral'
      );

      toast.open = true;
      toast.variant = 'positive';
      await toast.updateComplete;

      expect(toast.hasAttribute('open'), 'reflected open attribute').toBe(true);
      expect(toast.getAttribute('variant'), 'reflected variant attribute').toBe(
        'positive'
      );
    });
  },
};

// Chrome and Edge with VoiceOver speak a labeled image's label twice inside a live region, so the
// status label is text and the icon stays decorative.
export const VariantIconTest: Story = {
  render: () => html`
    <swc-toast open>Update available</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');
    const icon = (): Element | null =>
      toast.shadowRoot?.querySelector('.swc-Toast-icon') ?? null;
    const statusLabel = (): Element | null =>
      toast.shadowRoot?.querySelector('.swc-Toast-statusLabel') ?? null;
    const expectDecorativeIcon = (label: string): void => {
      expect(
        icon()?.hasAttribute('accessible-label'),
        `${label} icon accessible-label presence`
      ).toBe(false);
      expect(
        icon()?.getAttribute('aria-hidden'),
        `${label} icon aria-hidden`
      ).toBe('true');
    };

    await step('each variant renders its icon', async () => {
      const expectedIcons: Record<ToastVariant, (() => string) | null> = {
        neutral: null,
        info: Icon_InfoCircle,
        positive: Icon_CheckmarkCircle,
        negative: Icon_AlertTriangle,
      };

      for (const [variant, svg] of Object.entries(expectedIcons)) {
        toast.variant = variant as ToastVariant;
        await toast.updateComplete;

        expect(icon()?.localName ?? null, `icon for ${variant}`).toBe(
          svg ? 'swc-icon' : null
        );
        if (svg) {
          const template = document.createElement('template');
          template.innerHTML = svg();
          expect(
            Array.from(icon()?.querySelectorAll('path') ?? [], (path) =>
              path.getAttribute('d')
            ),
            `icon artwork for ${variant}`
          ).toEqual(
            Array.from(template.content.querySelectorAll('path'), (path) =>
              path.getAttribute('d')
            )
          );
        }
      }
    });

    await step(
      'labels each semantic variant with status text by default without reflecting icon-label',
      async () => {
        const expectedLabels: Record<string, string> = {
          info: 'Information',
          positive: 'Success',
          negative: 'Error',
        };

        for (const [variant, label] of Object.entries(expectedLabels)) {
          toast.variant = variant as ToastVariant;
          await toast.updateComplete;

          expect(
            statusLabel()?.textContent?.trim(),
            `default status label for ${variant}`
          ).toBe(label);
          expect(
            statusLabel()?.closest('.swc-Toast-body'),
            `status label for ${variant} is in the live region`
          ).not.toBeNull();
          expectDecorativeIcon(variant);
          expect(
            toast.hasAttribute('icon-label'),
            `icon-label attribute for ${variant}`
          ).toBe(false);
        }
      }
    );

    await step('icon-label overrides the default label', async () => {
      toast.variant = 'info';
      toast.iconLabel = 'Nouvelle version';
      await toast.updateComplete;

      expect(
        statusLabel()?.textContent?.trim(),
        'overridden status label'
      ).toBe('Nouvelle version');
      expectDecorativeIcon('overridden');
    });

    await step('an empty icon-label removes the status label', async () => {
      toast.iconLabel = '';
      await toast.updateComplete;

      expect(statusLabel(), 'status label').toBeNull();
      expectDecorativeIcon('empty');
    });

    await step('removing icon-label restores the default label', async () => {
      toast.iconLabel = undefined;
      await toast.updateComplete;

      expect(
        statusLabel()?.textContent?.trim(),
        'restored default status label'
      ).toBe('Information');
    });

    await step(
      'neutral ignores icon-label and renders no icon or status label',
      async () => {
        toast.variant = 'neutral';
        toast.iconLabel = 'Ignored';
        await toast.updateComplete;

        expect(icon(), 'neutral icon').toBeNull();
        expect(statusLabel(), 'neutral status label').toBeNull();
      }
    );
  },
};

// Focusing the host reads its name, not the live region, so the status label leads the name too.
export const VariantNameTest: Story = {
  render: () => html`
    <swc-toast open variant="info">
      <span id="variant-name-message">File saved</span>
    </swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');
    const icon = (): Element | null =>
      toast.shadowRoot?.querySelector('.swc-Toast-icon') ?? null;
    const statusLabel = (): Element | null =>
      toast.shadowRoot?.querySelector('.swc-Toast-statusLabel') ?? null;
    const message = (): Element | null =>
      toast.querySelector('#variant-name-message');
    // The host names itself through ElementInternals, so read it back from there.
    const nameParts = (): readonly Element[] | null =>
      toast['internals'].ariaLabelledByElements;
    // Where the engine keeps the status label it leads the name through ElementInternals. Elsewhere the
    // host names itself with an aria-label made of the status label followed by the message text.
    const expectLabeledName = (label: string, iconLabel: string): void => {
      expect(
        toast.hasAttribute('aria-labelledby'),
        `${label} aria-labelledby presence`
      ).toBe(false);
      if (engineKeepsShadowNameParts()) {
        expect(nameParts()?.length, `${label} count`).toBe(2);
        expect(nameParts()?.[0], `${label} first`).toBe(statusLabel());
        expect(nameParts()?.[1], `${label} second`).toBe(message());
        expect(
          toast.hasAttribute('aria-label'),
          `${label} aria-label presence`
        ).toBe(false);
        return;
      }
      expect(nameParts(), `${label} ElementInternals parts`).toBeNull();
      expect(toast.getAttribute('aria-label'), `${label} aria-label`).toBe(
        `${iconLabel} ${message()?.textContent}`
      );
    };
    const expectMessageOnlyName = (label: string): void => {
      expect(nameParts(), `${label} ElementInternals parts`).toBeNull();
      expect(
        toast.getAttribute('aria-labelledby'),
        `${label} aria-labelledby`
      ).toBe('variant-name-message');
      expect(
        toast.hasAttribute('aria-label'),
        `${label} aria-label presence`
      ).toBe(false);
    };

    await step(
      'names the host from the status label, then the message, with no extra light DOM',
      async () => {
        await toast.updateComplete;

        expectLabeledName('name', 'Information');
        expect(
          toast.querySelector('[slot="variant-label"]'),
          'hidden variant label node'
        ).toBeNull();
      }
    );

    await step(
      'the name follows the icon when the variant changes',
      async () => {
        for (const variant of ['positive', 'negative'] as const) {
          toast.variant = variant;
          await toast.updateComplete;

          expectLabeledName(
            `name for ${variant}`,
            variant === 'positive' ? 'Success' : 'Error'
          );
          expect(icon()?.localName, `icon for ${variant}`).toBe('swc-icon');
        }
      }
    );

    await step('icon-label overrides the label the name reads', async () => {
      toast.iconLabel = 'Nouvelle version';
      await toast.updateComplete;

      expectLabeledName('name', 'Nouvelle version');
      expect(statusLabel()?.textContent?.trim(), 'status label').toBe(
        'Nouvelle version'
      );
    });

    await step(
      'an empty icon-label names the host from the message alone',
      async () => {
        toast.iconLabel = '';
        await toast.updateComplete;

        expectMessageOnlyName('empty icon-label');
      }
    );

    await step('neutral names the host from the message alone', async () => {
      toast.iconLabel = undefined;
      toast.variant = 'neutral';
      await toast.updateComplete;

      expectMessageOnlyName('neutral');
    });

    await step(
      'returning to a semantic variant restores the icon',
      async () => {
        toast.variant = 'info';
        await toast.updateComplete;

        expectLabeledName('name', 'Information');
      }
    );

    await step('the name follows the message text', async () => {
      const text = message() as HTMLElement;
      text.textContent = 'File archived';

      if (engineKeepsShadowNameParts()) {
        // The browser reads the message element itself, so there is no copy to keep in sync.
        await nextFrame();
        expect(toast.hasAttribute('aria-label'), 'aria-label presence').toBe(
          false
        );
        return;
      }
      await waitFor(() =>
        expect(toast.getAttribute('aria-label'), 'aria-label').toBe(
          'Information File archived'
        )
      );
    });

    await step('an author-provided aria-label is never replaced', async () => {
      toast.setAttribute('aria-label', 'Custom name');
      toast.variant = 'positive';
      await toast.updateComplete;
      expect(toast.getAttribute('aria-label'), 'author aria-label').toBe(
        'Custom name'
      );

      toast.removeAttribute('aria-label');
      toast.variant = 'info';
      await toast.updateComplete;
      expect(
        toast.getAttribute('aria-label'),
        'aria-label after the author removes theirs'
      ).toBe(engineKeepsShadowNameParts() ? null : 'Information File archived');
    });
  },
};

// Older browsers lack element reflection on ElementInternals, so this test removes it to reach that path.
export const NoElementReflectionNameTest: Story = {
  render: () => html`
    <div></div>
  `,
  play: async ({ canvasElement, step }) => {
    const prototype = ElementInternals.prototype;
    const original = Object.getOwnPropertyDescriptor(
      prototype,
      'ariaLabelledByElements'
    );
    expect(original, 'ElementInternals.ariaLabelledByElements').toBeDefined();
    Reflect.deleteProperty(prototype, 'ariaLabelledByElements');

    try {
      const toast = document.createElement('swc-toast') as Toast;
      toast.variant = 'positive';
      toast.setAttribute('open', '');
      const message = document.createElement('span');
      message.id = 'no-reflection-message';
      message.textContent = 'File saved';
      toast.append(message);
      canvasElement.append(toast);
      await toast.updateComplete;

      await step(
        'names the host with the icon label and the message text',
        () => {
          expect(
            'ariaLabelledByElements' in toast['internals'],
            'element reflection available'
          ).toBe(false);
          expect(toast.getAttribute('aria-label'), 'aria-label').toBe(
            'Success File saved'
          );
          expect(
            toast.hasAttribute('aria-labelledby'),
            'aria-labelledby presence'
          ).toBe(false);
        }
      );

      await step(
        'a toast without a labeled icon names the host from the message',
        async () => {
          toast.variant = 'neutral';
          await toast.updateComplete;

          expect(toast.hasAttribute('aria-label'), 'aria-label presence').toBe(
            false
          );
          expect(toast.getAttribute('aria-labelledby'), 'aria-labelledby').toBe(
            'no-reflection-message'
          );
        }
      );
    } finally {
      Object.defineProperty(prototype, 'ariaLabelledByElements', original!);
    }
  },
};

export const ActionButtonTest: Story = {
  render: () => html`
    <swc-toast open>File archived</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');
    const action = (): HTMLElement | null =>
      toast.shadowRoot?.querySelector('swc-button') ?? null;

    await step('no action renders without action-label', () => {
      expect(action(), 'action button').toBeNull();
      expect(
        toast.shadowRoot?.querySelector('slot[name="action"]'),
        'action slot'
      ).toBeNull();
    });

    await step('renders the action with its label', async () => {
      toast.actionLabel = 'Undo';
      await toast.updateComplete;

      expect(action()?.textContent?.trim(), 'action label').toBe('Undo');
    });

    await step('applies the fixed Spectrum 2 treatment to the action', () => {
      expect(action()?.getAttribute('size'), 'action size').toBe('m');
      expect(action()?.getAttribute('variant'), 'action variant').toBe(
        'secondary'
      );
      expect(action()?.getAttribute('fill-style'), 'action fill-style').toBe(
        'outline'
      );
      expect(
        action()?.getAttribute('static-color'),
        'action static-color'
      ).toBe('white');
    });

    await step('emits an action event without closing the toast', () => {
      let actionEvent: Event | undefined;
      canvasElement.addEventListener(
        SWC_TOAST_ACTION_EVENT,
        (event) => {
          actionEvent = event;
        },
        { once: true }
      );

      action()?.click();

      expect(actionEvent, 'action event').toBeInstanceOf(Event);
      expect(actionEvent?.target, 'action event target').toBe(toast);
      expect(actionEvent?.bubbles, 'action event bubbles').toBe(true);
      expect(actionEvent?.composed, 'action event composed').toBe(true);
      expect(toast.open, 'open after action').toBe(true);
    });

    await step('clearing action-label removes the action', async () => {
      toast.actionLabel = undefined;
      await toast.updateComplete;

      expect(action(), 'action button').toBeNull();
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Accessibility
// ──────────────────────────────────────────────────────────────

export const AccessibilitySemanticsTest: Story = {
  render: () => html`
    <swc-toast><span id="toast-message">File saved</span></swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step('exposes alert dialog semantics on the closed host', () => {
      expect(toast.getAttribute('role'), 'host role').toBe('alertdialog');
      expect(toast.getAttribute('aria-modal'), 'host aria-modal').toBe('false');
      expect(toast.getAttribute('tabindex'), 'host tabindex').toBe('0');
      expect(
        toast.getAttribute('aria-labelledby'),
        'host aria-labelledby'
      ).toBe('toast-message');
      expect(toast.getAttribute('aria-hidden'), 'host aria-hidden').toBe(
        'true'
      );
    });

    await step('exposes an atomic alert on the inner wrapper', () => {
      const alert = toast.shadowRoot?.querySelector('[role="alert"]');
      expect(alert, 'inner alert wrapper').toBeTruthy();
      expect(alert?.getAttribute('aria-atomic'), 'alert aria-atomic').toBe(
        'true'
      );
    });

    await step(
      'updates the accessible name when the message changes',
      async () => {
        toast.innerHTML =
          '<span id="updated-toast-message">Upload complete</span>';
        await Promise.resolve();
        await toast.updateComplete;

        expect(
          toast.getAttribute('aria-labelledby'),
          'host aria-labelledby'
        ).toBe('updated-toast-message');
      }
    );
  },
};

export const LabelledMessageTest: Story = {
  render: () => html`
    <swc-toast open><span id="toast-message">File saved</span></swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step('labels the host by reference for an ID-bearing message', () => {
      expect(
        toast.getAttribute('aria-labelledby'),
        'host aria-labelledby'
      ).toBe('toast-message');
      expect(toast.hasAttribute('aria-label'), 'host aria-label presence').toBe(
        false
      );
    });

    await step('bare text does not create an aria-label fallback', async () => {
      toast.textContent = 'Upload complete';
      await Promise.resolve();
      await toast.updateComplete;

      expect(toast.hasAttribute('aria-label'), 'host aria-label presence').toBe(
        false
      );
      expect(
        toast.hasAttribute('aria-labelledby'),
        'host aria-labelledby presence'
      ).toBe(false);
    });

    await step(
      'more than one message element does not create an aria-label fallback',
      async () => {
        toast.innerHTML =
          '<span id="first-part">File</span> <span>saved</span>';
        await Promise.resolve();
        await toast.updateComplete;

        expect(
          toast.hasAttribute('aria-label'),
          'host aria-label presence'
        ).toBe(false);
        expect(
          toast.hasAttribute('aria-labelledby'),
          'host aria-labelledby presence'
        ).toBe(false);
      }
    );
    await step(
      'naming updates leave a caller-provided aria-label untouched',
      async () => {
        toast.setAttribute('aria-label', 'Caller label');
        toast.innerHTML = '<span id="updated-message">Upload complete</span>';
        await Promise.resolve();
        await toast.updateComplete;

        expect(
          toast.getAttribute('aria-labelledby'),
          'host aria-labelledby'
        ).toBe('updated-message');
        expect(toast.getAttribute('aria-label'), 'host aria-label').toBe(
          'Caller label'
        );

        toast.replaceChildren();
        await Promise.resolve();
        await toast.updateComplete;

        expect(
          toast.hasAttribute('aria-labelledby'),
          'host aria-labelledby presence after clearing'
        ).toBe(false);
        expect(
          toast.getAttribute('aria-label'),
          'host aria-label after clearing'
        ).toBe('Caller label');
      }
    );
  },
};

export const EmptySlotMessageTest: Story = {
  render: () => html`
    <swc-toast>
      <span slot="">File saved</span>
    </swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step(
      'a slot="" element without an ID does not create a naming fallback',
      () => {
        expect(
          toast.hasAttribute('aria-label'),
          'host aria-label presence'
        ).toBe(false);
        expect(
          toast.hasAttribute('aria-labelledby'),
          'host aria-labelledby presence'
        ).toBe(false);
      }
    );
  },
};

export const EmptySlotLabelledMessageTest: Story = {
  render: () => html`
    <swc-toast>
      <span slot="" id="toast-message">File saved</span>
    </swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step(
      'labels the host by reference from a slot="" ID-bearing element',
      () => {
        expect(
          toast.getAttribute('aria-labelledby'),
          'host aria-labelledby'
        ).toBe('toast-message');
        expect(
          toast.hasAttribute('aria-label'),
          'host aria-label presence'
        ).toBe(false);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Lifecycle
// ──────────────────────────────────────────────────────────────

export const OpenLifecycleTest: Story = {
  render: () => html`
    <swc-toast>File saved</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');
    const events: string[] = [];
    const openAttributesDuringEvent: boolean[] = [];
    toast.addEventListener('swc-open', () => {
      openAttributesDuringEvent.push(toast.hasAttribute('open'));
      events.push('swc-open');
    });
    toast.addEventListener('swc-after-open', () =>
      events.push('swc-after-open')
    );
    const afterOpen = waitForEvent(toast, 'swc-after-open');
    const activeElement = document.activeElement;

    await step('opening exposes the host without moving focus', async () => {
      toast.open = true;
      await toast.updateComplete;

      expect(
        toast.hasAttribute('aria-hidden'),
        'host aria-hidden presence'
      ).toBe(false);
      expect(document.activeElement, 'focused element').toBe(activeElement);
      expect(
        openAttributesDuringEvent,
        'open attribute during swc-open'
      ).toEqual([false]);
      expect(events, 'events after opening').toEqual(['swc-open']);
    });

    await step(
      'keeps the live region empty for two frames, then adds the message (Q10, Q11)',
      async () => {
        expect(
          messageSlot(toast),
          'message slot before first frame'
        ).toBeNull();

        await nextFrame();
        expect(messageSlot(toast), 'message slot after one frame').toBeNull();

        await nextFrame();
        await toast.updateComplete;
        expect(
          messageSlot(toast),
          'message slot after two frames'
        ).not.toBeNull();
      }
    );

    await step('swc-after-open follows swc-open', async () => {
      await afterOpen;
      expect(events, 'events after swc-after-open').toEqual([
        'swc-open',
        'swc-after-open',
      ]);
    });

    await step('reopening repeats the two-frame delay', async () => {
      const afterClose = waitForEvent(toast, 'swc-after-close');
      toast.close();
      await afterClose;

      toast.open = true;
      await toast.updateComplete;
      expect(messageSlot(toast), 'message slot after reopening').toBeNull();

      await nextFrame();
      await nextFrame();
      await toast.updateComplete;
      expect(
        messageSlot(toast),
        'message slot after two frames on reopen'
      ).not.toBeNull();
    });
  },
};

export const InitiallyOpenTest: Story = {
  render: () => html`
    <swc-toast open>File saved</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step('shows the message at once when rendered open', () => {
      expect(
        toast.hasAttribute('aria-hidden'),
        'host aria-hidden presence'
      ).toBe(false);
      expect(messageSlot(toast), 'message slot').not.toBeNull();
    });

    await step('makes the open host focusable', () => {
      toast.focus();
      expect(document.activeElement, 'focused element').toBe(toast);
      toast.blur();
    });
  },
};

export const SameTurnOpenTest: Story = {
  render: () => html`
    <div></div>
  `,
  play: async ({ canvasElement, step }) => {
    await step(
      'skips the delay when opened in the turn it is created (Q11)',
      async () => {
        const toast = document.createElement('swc-toast') as Toast;
        toast.textContent = 'File saved';
        canvasElement.append(toast);
        toast.open = true;
        await toast.updateComplete;

        expect(messageSlot(toast), 'message slot').not.toBeNull();
      }
    );
  },
};

export const CloseInteractionTest: Story = {
  render: () => html`
    <swc-toast open>File saved</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');
    const closeButton = toast.shadowRoot?.querySelector(
      'swc-close-button'
    ) as HTMLElement;

    await step(
      'gives the close button an accessible name and treatment',
      () => {
        expect(closeButton, 'close button').toBeTruthy();
        expect(
          closeButton.getAttribute('accessible-label'),
          'close button accessible-label'
        ).toBe('Close');
        expect(
          closeButton.getAttribute('static-color'),
          'close button static-color'
        ).toBe('white');
      }
    );

    await step('close-label overrides the close button name', async () => {
      toast.closeLabel = 'Fermer';
      await toast.updateComplete;

      expect(
        closeButton.getAttribute('accessible-label'),
        'overridden close button label'
      ).toBe('Fermer');

      toast.closeLabel = '';
      await toast.updateComplete;

      expect(
        closeButton.getAttribute('accessible-label'),
        'close button label for an empty close-label'
      ).toBe('Close');
    });

    await step('swc-close can cancel dismissal', async () => {
      cancelNextClose(toast);
      closeButton.click();
      await toast.updateComplete;

      expect(toast.open, 'open after canceled swc-close').toBe(true);
    });

    await step('close() can be canceled the same way', async () => {
      cancelNextClose(toast);
      toast.close();
      await toast.updateComplete;

      expect(toast.open, 'open after canceled close()').toBe(true);
    });

    await step(
      'assigning open = false fires a cancelable swc-close before state changes',
      async () => {
        const openAttributesDuringEvent: boolean[] = [];
        cancelNextClose(toast, () =>
          openAttributesDuringEvent.push(toast.hasAttribute('open'))
        );

        toast.open = false;
        await toast.updateComplete;

        expect(
          openAttributesDuringEvent,
          'open attribute during swc-close'
        ).toEqual([true]);
        expect(toast.open, 'open after canceled swc-close').toBe(true);
        expect(
          toast.hasAttribute('open'),
          'open attribute after canceled swc-close'
        ).toBe(true);
      }
    );

    await step('accepted dismissal emits lifecycle events', async () => {
      const events: string[] = [];
      toast.addEventListener('swc-close', () => events.push('swc-close'));
      toast.addEventListener('swc-after-close', () =>
        events.push('swc-after-close')
      );
      const afterClose = waitForEvent(toast, 'swc-after-close');

      closeButton.click();
      await toast.updateComplete;

      expect(toast.open, 'open after accepted dismissal').toBe(false);
      expect(
        toast.getAttribute('aria-hidden'),
        'host aria-hidden after accepted dismissal'
      ).toBe('true');
      expect(events, 'events after swc-close').toEqual(['swc-close']);

      await afterClose;
      expect(events, 'events after swc-after-close').toEqual([
        'swc-close',
        'swc-after-close',
      ]);
    });
  },
};

export const ReconnectTest: Story = {
  render: () => html`
    <swc-toast variant="positive">
      <span id="toast-message">File saved</span>
    </swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step('variant and semantics survive reconnection', async () => {
      toast.remove();
      canvasElement.append(toast);
      await toast.updateComplete;

      expect(toast.getAttribute('variant'), 'host variant').toBe('positive');
      expect(toast.getAttribute('role'), 'host role').toBe('alertdialog');
      expect(
        toast['internals'].ariaLabelledByElements?.map((part: Element) =>
          part.classList.contains('swc-Toast-statusLabel')
            ? 'status label'
            : part.id
        ),
        'host name parts'
      ).toEqual(
        engineKeepsShadowNameParts()
          ? ['status label', 'toast-message']
          : undefined
      );
      expect(
        toast.hasAttribute('aria-labelledby'),
        'host aria-labelledby presence'
      ).toBe(false);
      expect(toast.getAttribute('aria-label'), 'host aria-label').toBe(
        engineKeepsShadowNameParts() ? null : 'Success File saved'
      );
    });

    await step(
      'disconnecting during the two-frame delay still shows the message after reconnection',
      async () => {
        toast.open = true;
        await toast.updateComplete;
        expect(messageSlot(toast), 'message slot after opening').toBeNull();

        toast.remove();
        canvasElement.append(toast);
        await nextFrame();
        await nextFrame();
        await toast.updateComplete;

        expect(
          messageSlot(toast),
          'message slot after reconnection'
        ).not.toBeNull();
      }
    );

    await step(
      'emits swc-close once when moved right after close()',
      async () => {
        const closes: Event[] = [];
        const record = (event: Event): void => {
          closes.push(event);
        };
        toast.addEventListener('swc-close', record);

        toast.close();
        toast.remove();
        canvasElement.append(toast);
        await toast.updateComplete;
        toast.removeEventListener('swc-close', record);

        expect(closes, 'swc-close events').toHaveLength(1);
      }
    );
  },
};

export const ReconnectAfterOpenTest: Story = {
  render: () => html`
    <swc-toast>File saved</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step(
      'fires swc-after-open when moved during the fade-in',
      async () => {
        const afterOpen: Event[] = [];
        toast.addEventListener('swc-after-open', (event) => {
          afterOpen.push(event);
        });

        toast.open = true;
        await toast.updateComplete;
        toast.remove();
        canvasElement.append(toast);

        await waitFor(() =>
          expect(afterOpen, 'swc-after-open events').toHaveLength(1)
        );
      }
    );
  },
};

export const ReconnectAfterCloseTest: Story = {
  render: () => html`
    <swc-toast open>File saved</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step(
      'fires swc-after-close when moved during the fade-out',
      async () => {
        const afterClose: Event[] = [];
        toast.addEventListener('swc-after-close', (event) => {
          afterClose.push(event);
        });

        toast.close();
        await toast.updateComplete;
        toast.remove();
        canvasElement.append(toast);

        await waitFor(() =>
          expect(afterClose, 'swc-after-close events').toHaveLength(1)
        );
      }
    );
  },
};

export const HiddenHostAfterCloseTest: Story = {
  render: () => html`
    <swc-toast open>File saved</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step(
      'fires swc-after-close without waiting for the fade when the host is already hidden',
      async () => {
        // Turning off the host's `display` transition hides it at once, as Firefox does.
        toast.style.transition = 'none';
        const afterClose = waitForEvent(toast, 'swc-after-close');
        const start = performance.now();

        toast.close();
        await afterClose;

        // The fallback timer would take longer than the whole fade.
        expect(
          performance.now() - start,
          'milliseconds until swc-after-close'
        ).toBeLessThan(100);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Dev mode warnings
// ──────────────────────────────────────────────────────────────

export const InvalidVariantWarningTest: Story = {
  render: () => html`
    <swc-toast>File saved</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step('warns when variant is invalid', async () => {
      await withWarningSpy(async (warnCalls) => {
        toast.variant = 'invalid' as ToastVariant;
        await toast.updateComplete;

        expect(warnCalls, 'warning count for invalid variant').toHaveLength(1);
        expect(warnCalls[0][1], 'invalid variant warning message').toContain(
          'expects "variant" to be one of: neutral, info, positive, negative'
        );
      });
    });
  },
};

export const ValidVariantNoWarningTest: Story = {
  render: () => html`
    <swc-toast>File saved</swc-toast>
  `,
  play: async ({ canvasElement, step }) => {
    const toast = await getComponent<Toast>(canvasElement, 'swc-toast');

    await step('does not warn for valid variants', async () => {
      await withWarningSpy(async (warnCalls) => {
        for (const variant of TOAST_VARIANTS) {
          toast.variant = variant;
          await toast.updateComplete;
        }

        expect(warnCalls, 'warnings for valid variants').toHaveLength(0);
      });
    });
  },
};
