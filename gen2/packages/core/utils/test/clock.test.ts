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

import { type Clock, defaultClock, lazyClock } from '../index.js';

export default {
  title: 'Utils/Clock/Tests',
  tags: ['!autodocs', 'dev'],
  render: () => html`
    <div></div>
  `,
} as Meta;

export const DefaultClockTest: Story = {
  play: async ({ step }) => {
    await step('runs and cancels timers', async () => {
      const ran: string[] = [];
      defaultClock.setTimeout(() => ran.push('kept'), 0);
      const cancelled = defaultClock.setTimeout(() => ran.push('cancelled'), 0);
      defaultClock.clearTimeout(cancelled);
      defaultClock.clearTimeout(null);
      defaultClock.clearTimeout(undefined);
      await waitFor(() => expect(ran).toEqual(['kept']));
    });

    await step('runs and cancels animation frames', async () => {
      const frames: string[] = [];
      defaultClock.requestAnimationFrame(() => frames.push('kept'));
      defaultClock.cancelAnimationFrame(
        defaultClock.requestAnimationFrame(() => frames.push('cancelled'))
      );
      await waitFor(() => expect(frames).toEqual(['kept']));
    });

    await step('reads a monotonic time', () => {
      const before = defaultClock.now();
      expect(defaultClock.now()).toBeGreaterThanOrEqual(before);
    });
  },
};

export const LazyClockTest: Story = {
  play: async ({ step }) => {
    await step('forwards every call to the clock it resolves', () => {
      const calls: string[] = [];
      const record =
        (name: string) =>
        (..._args: unknown[]): number => {
          calls.push(name);
          return 7;
        };
      let current: Clock = {
        setTimeout: record('setTimeout') as unknown as Clock['setTimeout'],
        clearTimeout: record('clearTimeout'),
        requestAnimationFrame: record('requestAnimationFrame'),
        cancelAnimationFrame: record('cancelAnimationFrame'),
        now: record('now'),
      };
      const clock = lazyClock(() => current);
      clock.setTimeout(() => {}, 1);
      clock.clearTimeout(null);
      clock.requestAnimationFrame(() => {});
      clock.cancelAnimationFrame(1);
      expect(clock.now()).toBe(7);
      expect(calls).toEqual([
        'setTimeout',
        'clearTimeout',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'now',
      ]);

      current = defaultClock;
      expect(clock.now()).toBeGreaterThan(0);
      expect(calls).toHaveLength(5);
    });
  },
};
