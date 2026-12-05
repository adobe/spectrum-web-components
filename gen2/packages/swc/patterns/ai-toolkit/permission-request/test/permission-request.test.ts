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

import '../swc-permission-request.js';

import type { PermissionRequest } from '../PermissionRequest.js';

export default {
  title: 'AI Toolkit/Permission request/Tests',
  component: 'swc-permission-request',
  parameters: { docs: { disable: true, page: null } },
  tags: ['!autodocs', 'dev'],
} as Meta;

export const NamedRegion: Story = {
  render: () => html`
    <swc-permission-request resource="fs.write: src/app.ts">
      Update the application's theme setting.
      <p slot="details">Only src/app.ts is modified.</p>
      <button slot="actions" type="button">Inspect diff</button>
    </swc-permission-request>
  `,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector(
      'swc-permission-request'
    ) as PermissionRequest;
    await el.updateComplete;
    expect(el.shadowRoot).not.toBeNull();
    const region = el.shadowRoot!.querySelector('[role="region"]')!;
    expect(
      el.shadowRoot!.getElementById(region.getAttribute('aria-labelledby')!)!
        .textContent
    ).toContain('Permission required');
    expect(region.textContent).toContain('fs.write: src/app.ts');
    expect(region.textContent).toContain('Medium risk');
    for (const name of ['details', 'actions']) {
      expect(
        el
          .shadowRoot!.querySelector<HTMLSlotElement>(`slot[name="${name}"]`)!
          .assignedElements()
      ).toHaveLength(1);
    }
    expect(
      el
        .shadowRoot!.querySelector<HTMLSlotElement>('slot:not([name])')!
        .assignedNodes()
        .some((node) => node.textContent?.includes('theme setting'))
    ).toBe(true);
  },
};

export const AllowOnce: Story = {
  render: () => html`
    <swc-permission-request resource="fs.write: src/app.ts">
      Save this change.
    </swc-permission-request>
    <swc-permission-request resource="fs.write: src/other.ts">
      Save a different change.
    </swc-permission-request>
  `,
  play: async ({ canvasElement }) => {
    const [el, other] = Array.from(
      canvasElement.querySelectorAll('swc-permission-request')
    ) as PermissionRequest[];
    await el.updateComplete;
    expect(el.shadowRoot).not.toBeNull();
    const allow = el.shadowRoot!.querySelector<HTMLButtonElement>(
      '[data-action="allow"]'
    )!;
    const listener = fn<(event: Event) => void>(() =>
      expect(el.decision).toBe('allowed')
    );
    canvasElement.addEventListener('swc-permission-allow', listener);
    expect(allow.textContent).toContain('Allow once');
    allow.focus();
    await userEvent.keyboard('{Enter}');
    await el.updateComplete;
    expect(el.getAttribute('decision')).toBe('allowed');
    expect(
      el.shadowRoot!.querySelector('[role="status"]')!.textContent
    ).toContain('Allowed once');
    for (const button of el.shadowRoot!.querySelectorAll('button')) {
      expect(button.disabled).toBe(true);
    }
    allow.click();
    el.shadowRoot!.querySelector<HTMLButtonElement>(
      '[data-action="deny"]'
    )!.click();
    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0][0] as unknown as CustomEvent;
    expect(event.detail).toEqual({ resource: 'fs.write: src/app.ts' });
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
    expect(other.decision).toBe('pending');
    canvasElement.removeEventListener('swc-permission-allow', listener);
  },
};

export const DenyAndReset: Story = {
  render: () => html`
    <swc-permission-request
      heading="Publish this pull request?"
      resource="mcp: github/create_pull_request"
      allow-label="Publish once"
      deny-label="Keep local"
      risk="high"
    >
      This sends the branch to the selected repository.
    </swc-permission-request>
  `,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector(
      'swc-permission-request'
    ) as PermissionRequest;
    await el.updateComplete;
    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot!.textContent).toContain('Publish this pull request?');
    expect(el.shadowRoot!.textContent).toContain('High risk');
    const deny = el.shadowRoot!.querySelector<HTMLButtonElement>(
      '[data-action="deny"]'
    )!;
    expect(deny.textContent).toContain('Keep local');
    expect(
      el.shadowRoot!.querySelector('[data-action="allow"]')!.textContent
    ).toContain('Publish once');
    const listener = fn();
    canvasElement.addEventListener('swc-permission-deny', listener, {
      once: true,
    });
    deny.focus();
    await userEvent.keyboard(' ');
    await el.updateComplete;
    expect(el.decision).toBe('denied');
    expect(
      el.shadowRoot!.querySelector('[role="status"]')!.textContent
    ).toContain('Denied');
    expect(listener).toHaveBeenCalledTimes(1);
    const event = listener.mock.calls[0][0] as CustomEvent;
    expect(event.detail).toEqual({
      resource: 'mcp: github/create_pull_request',
    });
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
    el.decision = 'pending';
    el.risk = 'low';
    await el.updateComplete;
    expect(deny.disabled).toBe(false);
    expect(el.getAttribute('risk')).toBe('low');
    expect(el.shadowRoot!.textContent).toContain('Low risk');
    el.decision = 'allowed';
    await el.updateComplete;
    expect(deny.disabled).toBe(true);
    el.removeAttribute('decision');
    el.removeAttribute('risk');
    el.removeAttribute('heading');
    el.removeAttribute('allow-label');
    el.removeAttribute('deny-label');
    await el.updateComplete;
    expect(el.decision).toBe('pending');
    expect(el.risk).toBe('medium');
    expect(el.heading).toBe('Permission required');
    expect(el.allowLabel).toBe('Allow once');
    expect(el.denyLabel).toBe('Deny');
  },
};

export const OneDecisionBeforeRender: Story = {
  render: () => html`
    <swc-permission-request resource="fs.write: src/app.ts">
      Save this change once.
    </swc-permission-request>
  `,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('swc-permission-request')!;
    await el.updateComplete;
    const allow = el.shadowRoot!.querySelector<HTMLButtonElement>(
      '[data-action="allow"]'
    )!;
    const deny = el.shadowRoot!.querySelector<HTMLButtonElement>(
      '[data-action="deny"]'
    )!;
    const allowed = fn();
    const denied = fn();
    canvasElement.addEventListener('swc-permission-allow', allowed);
    canvasElement.addEventListener('swc-permission-deny', denied);
    allow.click();
    deny.click();
    allow.click();
    expect(el.decision).toBe('allowed');
    expect(allowed).toHaveBeenCalledTimes(1);
    expect(denied).not.toHaveBeenCalled();
    await el.updateComplete;
    expect(allow.disabled).toBe(true);
    expect(deny.disabled).toBe(true);
    canvasElement.removeEventListener('swc-permission-allow', allowed);
    canvasElement.removeEventListener('swc-permission-deny', denied);
  },
};
