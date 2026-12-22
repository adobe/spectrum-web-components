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
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { getComponent } from '@swc-test-helpers/dom';
import { expect } from 'storybook/test';

import { Icon_AlertDiamond } from '@adobe/spectrum-wc-icons/AlertDiamond.js';
import { Icon_AlertTriangle } from '@adobe/spectrum-wc-icons/AlertTriangle.js';
import { Icon_CheckmarkCircle } from '@adobe/spectrum-wc-icons/CheckmarkCircle.js';
import { Icon_InfoCircle } from '@adobe/spectrum-wc-icons/InfoCircle.js';

import '../swc-thread-alert.js';

import {
  meta as threadAlertMeta,
  Playground,
} from '../stories/thread-alert.stories.js';
import type { ThreadAlert } from '../ThreadAlert.js';

/** The `d` attribute of every path under `root`, which identifies an icon. */
const iconPaths = (root: ParentNode | null | undefined) =>
  Array.from(root?.querySelectorAll('path') ?? [], (path) =>
    path.getAttribute('d')
  );

/** The paths of an `Icon_*` SVG string, to compare with a rendered icon. */
const expectedPaths = (svg: string) => {
  const template = document.createElement('template');
  template.innerHTML = svg;
  return iconPaths(template.content);
};

const meta: Meta = {
  title: 'AI Toolkit/Thread alert/Tests',
  component: 'swc-thread-alert',
  render: () => html`
    <swc-thread-alert>
      <span>Your response could not be completed.</span>
      <swc-button slot="actions" size="s">Try again</swc-button>
      <swc-close-button
        slot="dismiss"
        size="s"
        accessible-label="Dismiss message"
      ></swc-close-button>
    </swc-thread-alert>
  `,
  parameters: {
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
};

export default meta;

export const PlaygroundDefault: Story = {
  ...Playground,
  args: { ...threadAlertMeta.args, ...Playground.args },
  render: Playground.render ?? threadAlertMeta.render!,
  play: async ({ canvasElement }) => {
    expect(Playground.args?.showButton).toBe(false);
    expect(Playground.argTypes?.showButton?.control).toBe('boolean');
    expect(threadAlertMeta.args).not.toHaveProperty('heading-slot');
    expect(threadAlertMeta.argTypes ?? {}).not.toHaveProperty('heading-slot');
    const el = await getComponent(canvasElement, 'swc-thread-alert');
    expect(el.querySelector('[slot="actions"]')).toBeNull();
    expect(el.querySelector('swc-close-button[slot="dismiss"]')).not.toBeNull();
    expect(el.hasAttribute('showButton')).toBe(false);
    expect('showButton' in el).toBe(false);
  },
};
PlaygroundDefault.storyName = 'Playground default';

export const PlaygroundWithButton: Story = {
  ...Playground,
  args: { ...threadAlertMeta.args, ...Playground.args, showButton: true },
  render: Playground.render ?? threadAlertMeta.render!,
  play: async ({ canvasElement }) => {
    const el = await getComponent(canvasElement, 'swc-thread-alert');
    const action = el.querySelector('swc-button[slot="actions"]');
    expect(action).not.toBeNull();
    expect(action?.textContent).toBe('Try again');
    expect(el.hasAttribute('showButton')).toBe(false);
    expect('showButton' in el).toBe(false);
  },
};
PlaygroundWithButton.storyName = 'Playground with button';

export const Rendering: Story = {
  play: async ({ canvasElement, step }) => {
    await step('registers the rendering-only pattern', async () => {
      expect(customElements.get('swc-thread-alert')).toBeDefined();
    });

    await step(
      'renders one text span slot before inline controls',
      async () => {
        const el = await getComponent(canvasElement, 'swc-thread-alert');
        const slots = el?.shadowRoot?.querySelectorAll('slot');
        if (!slots) {
          throw new Error('Expected the thread alert shadow slots');
        }
        expect([...slots].map((slot) => slot.name)).toEqual([
          '',
          'actions',
          'dismiss',
        ]);
        expect(
          el.shadowRoot?.querySelector('.swc-ThreadAlert-content')?.tagName
        ).toBe('SPAN');
      }
    );

    await step(
      'leaves semantics and interaction with the consumer',
      async () => {
        const el = await getComponent(canvasElement, 'swc-thread-alert');
        expect(el.hasAttribute('role')).toBe(false);
        expect(el.hasAttribute('aria-live')).toBe(false);
        expect(el.hasAttribute('tabindex')).toBe(false);
        expect(el.tabIndex).toBe(-1);
        el.focus();
        expect(document.activeElement).not.toBe(el);
        expect(
          el.shadowRoot?.querySelector('[role], [aria-live], h1, h2, h3')
        ).toBeNull();
        expect('variant' in el).toBe(false);
        expect('closeButtonPlacement' in el).toBe(false);

        const dismiss = el.querySelector<HTMLElement>('[slot="dismiss"]');
        if (!dismiss) {
          throw new Error('Expected the consumer dismiss control');
        }
        let clicks = 0;
        dismiss.addEventListener('click', () => clicks++);
        dismiss.click();
        expect(clicks).toBe(1);
        expect(el.isConnected).toBe(true);
        expect(getComputedStyle(dismiss).position).toBe('static');
      }
    );
  },
};

export const VariantControl: Story = {
  args: { ...threadAlertMeta.args, variant: 'negative' },
  render: (args) => html`
    <swc-thread-alert variant=${args.variant}>
      <span>Message text</span>
      <swc-button size="s" slot="actions">Try again</swc-button>
      <swc-close-button
        size="s"
        accessible-label="Dismiss message"
        slot="dismiss"
      ></swc-close-button>
    </swc-thread-alert>
  `,
  play: async ({ canvasElement }) => {
    const el = await getComponent(canvasElement, 'swc-thread-alert');
    expect(el.getAttribute('variant')).toBe('negative');
    const icons = el.shadowRoot?.querySelectorAll<HTMLElement>(
      '.swc-ThreadAlert-icon'
    );
    expect(icons).toHaveLength(1);
    expect(
      icons?.[0].classList.contains('swc-ThreadAlert-icon--negative')
    ).toBe(true);
    const icon = icons?.[0].firstElementChild;
    expect(icon?.localName).toBe('swc-icon');
    expect(iconPaths(icon)).toEqual(expectedPaths(Icon_AlertTriangle()));
  },
};
VariantControl.storyName = 'Variant control';

export const VariantIcons: Story = {
  parameters: { expectedWarnings: ['SWC-ENUM-INVALID'] },
  render: () => html`
    <swc-thread-alert>
      <span>Request status</span>
      <swc-close-button
        slot="dismiss"
        size="s"
        accessible-label="Dismiss message"
      ></swc-close-button>
    </swc-thread-alert>
  `,
  play: async ({ canvasElement, step }) => {
    const el = await getComponent<ThreadAlert>(
      canvasElement,
      'swc-thread-alert'
    );
    const icons = () =>
      el.shadowRoot?.querySelectorAll<HTMLElement>('.swc-ThreadAlert-icon');

    const expectIcon = (variant: string, svg: string) => {
      const wrappers = icons();
      expect(wrappers).toHaveLength(1);
      const wrapper = wrappers?.[0];
      expect(wrapper?.className.trim()).toBe(
        `swc-ThreadAlert-icon swc-ThreadAlert-icon--${variant}`
      );
      expect(wrapper?.getAttribute('aria-hidden')).toBe('true');
      expect(wrapper?.children).toHaveLength(1);
      expect(wrapper?.firstElementChild?.localName).toBe('swc-icon');
      expect(
        iconPaths(wrapper?.firstElementChild),
        `the ${variant} icon`
      ).toEqual(expectedPaths(svg));
      expect(wrapper).toBeVisible();
    };

    await step(
      'defaults to the informative icon without reflecting',
      async () => {
        expectIcon('informative', Icon_InfoCircle());
        expect(el.hasAttribute('variant')).toBe(false);
        expect('variant' in el).toBe(false);
      }
    );

    const wrapper = icons()?.[0];
    for (const [variant, svg] of [
      ['positive', Icon_CheckmarkCircle()],
      ['notice', Icon_AlertDiamond()],
      ['negative', Icon_AlertTriangle()],
      ['informative', Icon_InfoCircle()],
    ]) {
      await step(`renders only the ${variant} icon`, async () => {
        el.setAttribute('variant', variant);
        await el.updateComplete;
        expectIcon(variant, svg);
        expect(icons()?.[0]).toBe(wrapper);
      });
    }

    for (const variant of ['neutral', '', 'unsupported']) {
      await step(`omits the icon for variant="${variant}"`, async () => {
        el.setAttribute('variant', variant);
        await el.updateComplete;
        expect(icons()).toHaveLength(0);
      });
    }

    await step(
      'restores the default icon when the attribute is removed',
      async () => {
        el.removeAttribute('variant');
        await el.updateComplete;
        expectIcon('informative', Icon_InfoCircle());
        expect(el.hasAttribute('variant')).toBe(false);
        expect('variant' in el).toBe(false);
      }
    );
  },
};
VariantIcons.storyName = 'Variant icons';

export const OptionalContent: Story = {
  render: () => html`
    <swc-thread-alert>
      <span>Message text</span>
      <swc-close-button
        slot="dismiss"
        size="s"
        accessible-label="Dismiss message"
      ></swc-close-button>
    </swc-thread-alert>
  `,
  play: async ({ canvasElement }) => {
    const el = await getComponent(canvasElement, 'swc-thread-alert');
    const shadow = el.shadowRoot;
    if (!shadow) {
      throw new Error('Expected a rendered thread alert');
    }
    expect(shadow.querySelector('slot[name="heading"]')).toBeNull();
    const actions = shadow.querySelector<HTMLSlotElement>(
      'slot[name="actions"]'
    );
    expect(actions?.assignedElements()).toHaveLength(0);
    expect(actions && getComputedStyle(actions).display).toBe('contents');
    expect(
      shadow
        .querySelector<HTMLSlotElement>('slot[name="dismiss"]')
        ?.assignedElements()
    ).toHaveLength(1);
    expect(
      el.querySelectorAll('swc-close-button[slot="dismiss"]')
    ).toHaveLength(1);
    expect(
      shadow.querySelector('swc-close-button, [tabindex], [role], [aria-live]')
    ).toBeNull();
    const text = shadow
      .querySelector<HTMLSlotElement>('slot:not([name])')
      ?.assignedElements();
    expect(text).toHaveLength(1);
    expect(text?.[0].tagName).toBe('SPAN');
    expect(text?.[0].textContent).toBe('Message text');
  },
};
OptionalContent.storyName = 'Optional action';

export const MinimumHeight: Story = {
  render: () => html`
    <swc-thread-alert>
      <span>Message text</span>
      <swc-close-button
        slot="dismiss"
        size="s"
        accessible-label="Dismiss message"
      ></swc-close-button>
    </swc-thread-alert>
  `,
  play: async ({ canvasElement }) => {
    const el = await getComponent(canvasElement, 'swc-thread-alert');
    const root = el.shadowRoot?.querySelector('.swc-ThreadAlert');
    const text = el.querySelector('span');
    if (!root || !text) {
      throw new Error('Expected the thread alert surface and message text');
    }
    expect(getComputedStyle(root).minBlockSize).toBe('32px');
    expect(root.getBoundingClientRect().height).toBeGreaterThanOrEqual(32);

    el.style.setProperty('--swc-thread-alert-min-block-size', '48px');
    expect(getComputedStyle(root).minBlockSize).toBe('48px');
    expect(root.getBoundingClientRect().height).toBe(48);

    el.style.inlineSize = '160px';
    text.textContent = 'Your response could not be completed. '.repeat(6);
    expect(root.getBoundingClientRect().height).toBeGreaterThan(48);
  },
};
MinimumHeight.storyName = 'Minimum height';

export const Styling: Story = {
  render: () => html`
    <swc-thread-alert>
      <span>Message text</span>
      <swc-close-button
        slot="dismiss"
        size="s"
        accessible-label="Dismiss message"
      ></swc-close-button>
    </swc-thread-alert>
  `,
  play: async ({ canvasElement }) => {
    const el = await getComponent(canvasElement, 'swc-thread-alert');
    const root = el.shadowRoot?.querySelector<HTMLElement>('.swc-ThreadAlert');
    if (!root) {
      throw new Error('Expected the thread alert surface');
    }
    el.style.setProperty(
      '--swc-thread-alert-background-color',
      'rgb(20, 30, 40)'
    );
    el.style.setProperty(
      '--swc-thread-alert-content-color',
      'rgb(240, 240, 240)'
    );
    el.style.setProperty('--swc-thread-alert-gap', '10px');
    el.style.setProperty('--swc-thread-alert-padding-block', '12px');
    el.style.setProperty('--swc-thread-alert-padding-inline-start', '14px');
    el.style.setProperty('--swc-thread-alert-padding-inline-end', '16px');
    el.style.setProperty('--swc-thread-alert-border-radius', '8px');
    const style = getComputedStyle(root);
    expect(style.backgroundColor).toBe('rgb(20, 30, 40)');
    expect(style.color).toBe('rgb(240, 240, 240)');
    expect(style.rowGap).toBe('10px');
    expect(style.paddingBlockStart).toBe('12px');
    expect(style.paddingInlineStart).toBe('14px');
    expect(style.paddingInlineEnd).toBe('16px');
    expect(style.borderRadius).toBe('8px');
  },
};

export const TranslucentSurface: Story = {
  render: () => html`
    <swc-thread-alert>
      <span>Your response was saved.</span>
      <swc-close-button
        slot="dismiss"
        size="s"
        accessible-label="Dismiss message"
      ></swc-close-button>
    </swc-thread-alert>
  `,
  play: async ({ canvasElement }) => {
    const el = await getComponent(canvasElement, 'swc-thread-alert');
    const root = el.shadowRoot?.querySelector('.swc-ThreadAlert');
    if (!root) {
      throw new Error('Expected the thread alert surface');
    }
    const originalScheme = el.style.colorScheme;
    for (const [scheme, color] of [
      ['light', '0, 0, 0'],
      ['dark', '255, 255, 255'],
    ]) {
      el.style.colorScheme = scheme;
      const style = getComputedStyle(root);
      expect(style.backgroundColor).toBe(`rgba(${color}, 0.02)`);
      expect(style.borderTopColor).toBe(`rgba(${color}, 0.03)`);
    }
    el.style.colorScheme = originalScheme;
  },
};
TranslucentSurface.storyName = 'Translucent surface';

export const ControlSpacing: Story = {
  play: async ({ canvasElement }) => {
    const el = await getComponent(canvasElement, 'swc-thread-alert');
    const content = el.shadowRoot?.querySelector('.swc-ThreadAlert-content');
    const action = el.querySelector('[slot="actions"]');
    const dismiss = el.querySelector('[slot="dismiss"]');
    const root = el.shadowRoot?.querySelector('.swc-ThreadAlert');
    if (!content || !action || !dismiss || !root) {
      throw new Error('Expected message content and both inline controls');
    }
    el.style.setProperty('--swc-thread-alert-gap', '10px');
    el.style.setProperty('--swc-thread-alert-trailing-gap', '18px');
    expect(
      action.getBoundingClientRect().left -
        content.getBoundingClientRect().right
    ).toBeCloseTo(10, 3);
    expect(
      dismiss.getBoundingClientRect().left -
        action.getBoundingClientRect().right
    ).toBeCloseTo(18, 3);

    action.remove();
    const style = getComputedStyle(root);
    expect(
      dismiss.getBoundingClientRect().left -
        content.getBoundingClientRect().right
    ).toBeCloseTo(18, 3);
    expect(dismiss.getBoundingClientRect().right).toBeCloseTo(
      root.getBoundingClientRect().right -
        parseFloat(style.paddingInlineEnd) -
        parseFloat(style.borderInlineEndWidth),
      3
    );

    el.insertBefore(action, dismiss);
    el.setAttribute('dir', 'rtl');
    expect(
      content.getBoundingClientRect().left -
        action.getBoundingClientRect().right
    ).toBeCloseTo(10, 3);
    expect(
      action.getBoundingClientRect().left -
        dismiss.getBoundingClientRect().right
    ).toBeCloseTo(18, 3);
  },
};
ControlSpacing.storyName = 'Control spacing';
