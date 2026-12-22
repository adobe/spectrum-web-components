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
import { expect } from 'storybook/test';

import { a11yExceptionsWithoutReason } from './a11y-exceptions.js';

export default {
  title: 'a11yExceptionsWithoutReason/Tests',
  tags: ['!autodocs', 'dev'],
} as Meta;

export const ReasonsRequiredTest: Story = {
  render: () => document.createElement('div'),
  play: async ({ step }) => {
    await step('a story without exceptions needs no reason', async () => {
      expect(a11yExceptionsWithoutReason(undefined)).toEqual([]);
      expect(a11yExceptionsWithoutReason({ reasons: {} })).toEqual([]);
      expect(
        a11yExceptionsWithoutReason({
          config: { rules: [{ id: 'region', enabled: true }] },
        }),
        'turning a rule on is not an exception'
      ).toEqual([]);
    });

    await step('a turned-off or scoped rule needs its reason', async () => {
      expect(
        a11yExceptionsWithoutReason({
          config: {
            rules: [
              { id: 'color-contrast', enabled: false },
              { id: 'label', selector: '#host' },
            ],
          },
          reasons: { 'color-contrast': 'Disabled text.', label: '  ' },
        })
      ).toEqual(['label']);
    });

    await step('context.exclude needs reasons.exclude', async () => {
      expect(
        a11yExceptionsWithoutReason({ context: { exclude: ['#host'] } })
      ).toEqual(['exclude']);
      expect(
        a11yExceptionsWithoutReason({
          context: { exclude: ['#host'] },
          reasons: { exclude: 'axe cannot read element references.' },
        })
      ).toEqual([]);
    });

    await step('options.rules and turning axe off need a reason', async () => {
      expect(
        a11yExceptionsWithoutReason({
          options: {
            rules: { region: { enabled: true }, label: { enabled: false } },
          },
        })
      ).toEqual(['label']);
      for (const off of [
        { disable: true },
        { manual: true },
        { test: 'off' },
      ]) {
        expect(a11yExceptionsWithoutReason(off)).toEqual(['disable']);
      }
      expect(a11yExceptionsWithoutReason({ test: 'todo' })).toEqual([]);
    });
  },
};
