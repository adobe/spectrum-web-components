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
import { expect, waitFor } from 'storybook/test';

import { ToastQueue } from '@adobe/spectrum-wc-core/components/toast-container/index.js';
import { supportsScopedRegistries } from '@adobe/spectrum-wc-core/element/index.js';

import { Button } from '../../button/Button.js';
import { CloseButton } from '../../close-button/CloseButton.js';
import { Icon } from '../../icon/Icon.js';
import { Toast } from '../Toast.js';
import { ToastContainer } from '../ToastContainer.js';

export default {
  title: 'Toast container/Scoped registry tests',
  tags: ['!autodocs', 'dev'],
  render: () => html`
    <div></div>
  `,
} as Meta;

export const ClassImportTest: Story = {
  play: () => {
    for (const tag of [
      'swc-toast-container',
      'swc-toast',
      'swc-button',
      'swc-close-button',
      'swc-icon',
    ]) {
      expect(
        customElements.get(tag),
        `${tag} is not registered globally`
      ).toBeUndefined();
    }
  },
};

export const ScopedRegistryTest: Story = {
  play: async ({ canvasElement }) => {
    if (!supportsScopedRegistries()) {
      return;
    }
    const registry = new CustomElementRegistry();
    ToastContainer.define(registry);
    const host = document.createElement('div');
    canvasElement.append(host);
    const root = host.attachShadow({
      mode: 'open',
      customElementRegistry: registry,
    });
    ToastQueue.clear();
    try {
      root.innerHTML = '<swc-toast-container></swc-toast-container>';
      const container = root.querySelector<ToastContainer>(
        'swc-toast-container'
      )!;
      await container.updateComplete;
      ToastQueue.add('File saved', {
        variant: 'positive',
        actionLabel: 'Undo',
      });

      await waitFor(async () => {
        await container.updateComplete;
        const toast = container.shadowRoot?.querySelector<Toast>('swc-toast');
        expect(toast, 'queued toast').toBeInstanceOf(Toast);
        await toast?.updateComplete;
        expect(toast?.open, 'queued toast is open').toBe(true);
        expect(toast?.customElementRegistry, 'queued toast registry').toBe(
          registry
        );
        expect(toast?.shadowRoot?.querySelector('swc-button')).toBeInstanceOf(
          Button
        );
        expect(
          toast?.shadowRoot?.querySelector('swc-close-button')
        ).toBeInstanceOf(CloseButton);
        expect(toast?.shadowRoot?.querySelector('swc-icon')).toBeInstanceOf(
          Icon
        );
      });
    } finally {
      ToastQueue.clear();
      host.remove();
    }
  },
};
