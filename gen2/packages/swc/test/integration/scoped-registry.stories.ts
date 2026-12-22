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

// Registers every gen2 element, for the scoped registry integration spec,
// which defines each one again in its own registry. Dev and ci-a11y only.

import { html } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

const modules = import.meta.glob(
  [
    '../../components/*/swc-*.ts',
    '../../patterns/*/swc-*.ts',
    '../../patterns/*/*/swc-*.ts',
  ],
  { eager: true }
);

// Each module is named after the element it defines.
const TAGS = Object.keys(modules)
  .map((path) => path.split('/').pop()!.replace(/\.ts$/, ''))
  .sort();

export default {
  title: 'Scoped registry',
  parameters: { docs: { disable: true, page: null } },
  tags: ['!autodocs', 'dev'],
} satisfies Meta;

export const AllElements: Story = {
  render: () => html`
    <p id="scoped-registry-host" data-tags=${TAGS.join(' ')}>
      Every element is registered for the scoped registry spec.
    </p>
  `,
};
