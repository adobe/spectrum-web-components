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

import { defineRule } from '../core/rule-factory.js';
import { closestMatch } from '../core/utils.js';
import { GLOBAL_ATTRIBUTES } from './shared.js';

export default defineRule({
  name: 'no-restricted-attributes',
  meta: {
    type: 'problem',
    description:
      'Disallow attributes on `swc-*` elements that are neither in the custom elements manifest nor global HTML, ARIA, or data attributes.',
    category: 'anti-hallucination',
    presets: { recommended: 'warn', strict: 'error', migration: 'warn' },
    hasSuggestions: true,
  },
  check({ descriptors, report, walk }) {
    walk((element) => {
      const descriptor = descriptors.components[element.tagName];
      if (!descriptor?.fromCem) {
        return;
      }
      for (const attribute of element.attributes.values()) {
        const name = attribute.name;
        if (
          attribute.bindingType === '.' ||
          attribute.bindingType === '@' ||
          descriptor.attributes.has(name) ||
          GLOBAL_ATTRIBUTES.has(name) ||
          /^(aria|data)-/.test(name) ||
          /^on[a-z]/.test(name) ||
          name.includes(':')
        ) {
          continue;
        }
        const renamed = descriptors.attributeRenames[name];
        const target =
          renamed && descriptor.attributes.has(renamed)
            ? renamed
            : closestMatch(name, descriptor.attributes.keys());
        const nameStart = attribute.offset + (attribute.bindingType ? 1 : 0);
        report({
          at: attribute,
          message: `"${name}" is not an attribute of <${element.tagName}>.`,
          ...(target
            ? {
                suggestion: `Use "${target}" instead.`,
                ...(element.source !== 'jsx'
                  ? {
                      suggestFix: [
                        {
                          range: [nameStart, nameStart + name.length],
                          text: target,
                        },
                      ],
                    }
                  : {}),
              }
            : {}),
        });
      }
    });
  },
});
