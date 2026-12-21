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

import type { ArgTypes } from '@storybook/web-components';

import manifest from '../../dist/custom-elements.json' with { type: 'json' };

type CssPropertyDeclaration = {
  tagName?: string;
  cssProperties?: Array<{ name: string; description?: string }>;
};

/**
 * Builds Controls rows for the CSS custom properties that `tagName` declares
 * in the custom elements manifest. Use it when a story styles an element that
 * is not `meta.component` (for example the items inside a container), so its
 * custom properties still get controls without restating the manifest.
 *
 * @param tagName - The custom element tag, for example `swc-accordion-item`.
 * @param category - The Controls category the rows appear under.
 * @returns ArgTypes keyed by custom property name, with a `color` control for
 *   names containing `color` and a `text` control otherwise.
 */
export const cssPropertyArgTypes = (
  tagName: string,
  category: string
): ArgTypes => {
  const declaration = manifest.modules
    .flatMap(
      (module) => (module.declarations ?? []) as CssPropertyDeclaration[]
    )
    .find((candidate) => candidate.tagName === tagName);
  return Object.fromEntries(
    (declaration?.cssProperties ?? []).map(({ name, description }) => [
      name,
      {
        ...(description === undefined ? {} : { description }),
        control: { type: name.includes('color') ? 'color' : 'text' },
        table: { category },
      },
    ])
  );
};
