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
import { expect, fn, userEvent } from '@storybook/test';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import '../swc-tool-call.js';

import type { ToolCall } from '../ToolCall.js';

export default {
  title: 'AI Toolkit/Tool call/Tests',
  component: 'swc-tool-call',
  parameters: { docs: { disable: true, page: null } },
  tags: ['!autodocs', 'dev'],
} as Meta;

export const Disclosure: Story = {
  render: () => html`
    <swc-tool-call tool-name="api_validate">
      <code slot="parameters">{"schema": "calibration"}</code>
      <p slot="result">Validation passed.</p>
      <p slot="error">The service is unavailable.</p>
      <button slot="actions" type="button">View log</button>
    </swc-tool-call>
  `,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('swc-tool-call') as ToolCall;
    await el.updateComplete;
    expect(el.shadowRoot).not.toBeNull();
    const button = el.shadowRoot!.querySelector('button')!;
    const panel = el.shadowRoot!.getElementById(
      button.getAttribute('aria-controls')!
    )!;
    const toggle = fn();
    canvasElement.addEventListener('swc-tool-call-toggle', toggle);

    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    await userEvent.click(button);
    await el.updateComplete;
    expect(el.expanded).toBe(true);
    expect(el.hasAttribute('expanded')).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    expect(toggle).toHaveBeenCalledTimes(1);
    const event = toggle.mock.calls[0][0] as CustomEvent;
    expect(event.detail).toEqual({ toolName: 'api_validate', expanded: true });
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
    for (const name of ['parameters', 'result', 'error', 'actions']) {
      expect(
        el
          .shadowRoot!.querySelector<HTMLSlotElement>(`slot[name="${name}"]`)!
          .assignedElements()
      ).toHaveLength(1);
    }

    button.focus();
    await userEvent.keyboard('{Enter}');
    await el.updateComplete;
    expect(el.expanded).toBe(false);
    await userEvent.keyboard(' ');
    await el.updateComplete;
    expect(el.expanded).toBe(true);
    expect(toggle).toHaveBeenCalledTimes(3);
    canvasElement.removeEventListener('swc-tool-call-toggle', toggle);
  },
};

export const Lifecycle: Story = {
  render: () => html`
    <swc-tool-call
      tool-name="apply_calibration"
      duration="140ms"
      summary="Updated the calibration profile."
      expanded
    ></swc-tool-call>
  `,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('swc-tool-call') as ToolCall;
    await el.updateComplete;
    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot!.textContent).toContain('140ms');
    expect(el.shadowRoot!.textContent).toContain(
      'Updated the calibration profile.'
    );
    const statuses = {
      pending: 'Pending',
      running: 'Running',
      complete: 'Complete',
      error: 'Error',
      'awaiting-approval': 'Awaiting approval',
      denied: 'Denied',
    } as const;
    for (const [status, label] of Object.entries(statuses)) {
      el.setAttribute('status', status);
      await el.updateComplete;
      expect(el.status).toBe(status);
      expect(
        el.shadowRoot!.querySelector('[role="status"]')!.textContent
      ).toContain(label);
      expect(
        el.shadowRoot!.querySelector('[data-action="approve"]') !== null
      ).toBe(status === 'awaiting-approval');
    }
    el.removeAttribute('status');
    await el.updateComplete;
    expect(el.status).toBe('pending');
    expect(
      el.shadowRoot!.querySelector('[role="status"]')!.textContent
    ).toContain('Pending');
    el.expanded = false;
    await el.updateComplete;
    expect(
      el.shadowRoot!.querySelector('button')!.getAttribute('aria-expanded')
    ).toBe('false');
    expect(el.hasAttribute('expanded')).toBe(false);
  },
};

export const Approval: Story = {
  render: () => html`
    <swc-tool-call tool-name="apply_calibration" status="awaiting-approval">
      <code slot="parameters">{"profile": "display-1"}</code>
    </swc-tool-call>
  `,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('swc-tool-call') as ToolCall;
    await el.updateComplete;
    expect(el.shadowRoot).not.toBeNull();
    for (const action of ['approve', 'deny']) {
      const listener = fn();
      const name = `swc-tool-call-${action}`;
      canvasElement.addEventListener(name, listener, { once: true });
      const button = el.shadowRoot!.querySelector<HTMLButtonElement>(
        `[data-action="${action}"]`
      )!;
      expect(button.hidden).toBe(false);
      button.focus();
      await userEvent.keyboard('{Enter}');
      expect(listener).toHaveBeenCalledTimes(1);
      const event = listener.mock.calls[0][0] as CustomEvent;
      expect(event.detail).toEqual({ toolName: 'apply_calibration' });
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(true);
      expect(el.status).toBe('awaiting-approval');
      expect(el.expanded).toBe(false);
    }
    el.status = 'running';
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('[data-action="approve"]')).toBeNull();
  },
};

export const IndependentDisclosures: Story = {
  render: () => html`
    <swc-tool-call tool-name="api_validate">
      <button slot="parameters" type="button">Inspect validation input</button>
    </swc-tool-call>
    <swc-tool-call tool-name="apply_calibration">
      <p slot="parameters">Apply the profile to display 1 only.</p>
    </swc-tool-call>
  `,
  play: async ({ canvasElement }) => {
    const [first, second] = Array.from(
      canvasElement.querySelectorAll('swc-tool-call')
    );
    await Promise.all([first.updateComplete, second.updateComplete]);
    const firstButton = first.shadowRoot!.querySelector('button')!;
    const secondButton = second.shadowRoot!.querySelector('button')!;
    const panelId = firstButton.getAttribute('aria-controls')!;
    expect(panelId).not.toBe(secondButton.getAttribute('aria-controls'));
    const listener = fn();
    canvasElement.addEventListener('swc-tool-call-toggle', listener);
    first.expanded = true;
    await first.updateComplete;
    expect(first.shadowRoot!.getElementById(panelId)!.hidden).toBe(false);
    expect(second.expanded).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    await userEvent.click(firstButton);
    await first.updateComplete;
    expect(
      first
        .querySelector<HTMLButtonElement>('[slot="parameters"]')!
        .checkVisibility()
    ).toBe(false);
    expect(firstButton.getAttribute('aria-controls')).toBe(panelId);
    canvasElement.removeEventListener('swc-tool-call-toggle', listener);
  },
};
