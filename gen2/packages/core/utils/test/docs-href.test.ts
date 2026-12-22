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
import { expect } from 'storybook/test';

import { componentDocsHref, docsUrl } from '../../utils.js';

export default {
  title: 'Utils/Docs href/Tests',
  tags: ['!autodocs', 'dev'],
  render: () => html`
    <div></div>
  `,
} as Meta;

const DOCS = 'https://spectrum-web-components.adobe.com/?path=/docs/';

class DropZoneLike extends HTMLElement {
  static readonly tagName = 'swc-dropzone';
  static readonly docsSlug = 'components-drop-zone';
}

class BadgeLike extends HTMLElement {
  static readonly tagName = 'swc-badge';
}

customElements.define('docs-href-test-drop-zone', DropZoneLike);
customElements.define('docs-href-test-badge', BadgeLike);

export const ComponentDocsHrefTest: Story = {
  play: async ({ step }) => {
    await step('builds a docs URL from an explicit slug', () => {
      expect(docsUrl('guides-dev-mode-warnings')).toBe(
        `${DOCS}guides-dev-mode-warnings--docs`
      );
    });

    await step('uses the class docsSlug when it declares one', () => {
      const element = document.createElement('docs-href-test-drop-zone');
      expect(componentDocsHref(element)).toBe(
        `${DOCS}components-drop-zone--docs`
      );
    });

    await step(
      'derives the slug from the static tagName, not the registered name',
      () => {
        const element = document.createElement('docs-href-test-badge');
        expect(componentDocsHref(element)).toBe(
          `${DOCS}components-badge--docs`
        );
      }
    );
  },
};
