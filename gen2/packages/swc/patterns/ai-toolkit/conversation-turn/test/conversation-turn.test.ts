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

import { expect } from 'storybook/test';

import '../swc-conversation-turn.js';
import '../../response-status/swc-response-status.js';

import preview from '../../../../.storybook/preview';
import { ConversationTurn } from '../ConversationTurn.js';
import {
  meta as storyMeta,
  Overview,
} from '../stories/conversation-turn.stories.js';

const meta = preview.meta({
  ...storyMeta.input,
  title: 'AI Toolkit/Conversation turn/Tests',
  parameters: {
    ...storyMeta.input.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
});

export const OverviewTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const els = canvasElement.querySelectorAll('swc-conversation-turn');
    const first = els[0] as ConversationTurn;

    await step('type reflects on host', async () => {
      expect(first.type).toBe('user');
      expect(first.getAttribute('type')).toBe('user');
    });

    await step('type updates when set', async () => {
      first.type = 'system';
      await first.updateComplete;
      expect(first.getAttribute('type')).toBe('system');
    });

    await step('turn host exposes role group and aria-label', async () => {
      first.type = 'user';
      first.accessibleLabel = '';
      await first.updateComplete;

      expect(first.getAttribute('role')).toBe('group');
      expect(first.getAttribute('aria-label')).toBe('User message');

      first.type = 'system';
      await first.updateComplete;
      expect(first.getAttribute('aria-label')).toBe('System message');
    });

    await step('accessible-label overrides type-derived label', async () => {
      first.type = 'system';
      first.accessibleLabel = 'Mensaje del sistema';
      await first.updateComplete;

      expect(first.accessibleLabel).toBe('Mensaje del sistema');
      expect(first.getAttribute('aria-label')).toBe('Mensaje del sistema');

      first.accessibleLabel = '   ';
      await first.updateComplete;
      expect(first.getAttribute('aria-label')).toBe('System message');
    });
  },
});

export const NarrowUserTurnTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const turn = canvasElement.querySelector<ConversationTurn>(
      'swc-conversation-turn[type="user"]'
    );
    const body = turn?.shadowRoot?.querySelector<HTMLElement>(
      '.swc-ConversationTurn'
    );

    await step('keeps user content readable in a narrow column', async () => {
      expect(turn).toBeTruthy();
      expect(body).toBeTruthy();

      turn!.style.inlineSize = '160px';
      expect(body!.getBoundingClientRect().width).toBeGreaterThan(160 * 0.75);

      turn!.style.inlineSize = '80px';
      expect(body!.getBoundingClientRect().width).toBeLessThanOrEqual(80);

      turn!.style.inlineSize = '1000px';
      expect(body!.getBoundingClientRect().width).toBeLessThanOrEqual(536);
    });
  },
});

export const SystemTurnDirectChildWidthTest = meta.story({
  ...Overview.input,
  play: async ({ canvasElement, step }) => {
    const turn = canvasElement.querySelector<ConversationTurn>(
      'swc-conversation-turn[type="system"]'
    );

    await step(
      'a response-status slotted directly (no system-message wrapper) still honors its own width clamp',
      async () => {
        expect(turn).toBeTruthy();

        const status = document.createElement('swc-response-status');
        turn!.appendChild(status);
        turn!.style.inlineSize = '1000px';
        await status.updateComplete;

        // response-status's own `:host` clamp caps it at 90% of a
        // 1000px container; the turn's system-message stretch rule is
        // scoped to `swc-system-message` and must not touch it here.
        expect(status.getBoundingClientRect().width).toBeLessThanOrEqual(900);

        status.remove();
      }
    );
  },
});
