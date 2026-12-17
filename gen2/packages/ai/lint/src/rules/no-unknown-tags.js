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

import { defineRule, renameTagFix } from '../core/rule-factory.js';
import { closestMatch, SWC_TAG } from '../core/utils.js';

/**
 * Finds the closest real Gen 2 tag for a hallucinated one.
 *
 * @param {string} tagName Unknown `swc-*` tag name.
 * @param {import('../descriptors/index.js').DescriptorSet} descriptors Component metadata.
 * @returns {string | undefined} Suggested tag name, or `undefined` when none is close.
 */
export function suggestGen2Tag(tagName, descriptors) {
  const rest = tagName.replace(/^swc-/, '');
  const synonym = descriptors.tagSynonyms[rest];
  if (synonym) {
    return synonym;
  }
  const wantsIcon = tagName.startsWith('swc-icon-');
  const gen2Tags = Object.values(descriptors.components)
    .filter((d) => d.generation === 2 && Boolean(d.icon) === wantsIcon)
    .map((d) => d.tagName);
  return closestMatch(`swc-${rest}`, gen2Tags);
}

export default defineRule({
  name: 'no-unknown-tags',
  meta: {
    type: 'problem',
    description:
      'Disallow `swc-*` tags that do not exist in the Gen 2 custom elements manifest.',
    category: 'anti-hallucination',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
    hasSuggestions: true,
  },
  check({ descriptors, report, walk }) {
    walk((element) => {
      if (
        !SWC_TAG.test(element.tagName) ||
        descriptors.components[element.tagName]
      ) {
        return;
      }
      const suggestion = suggestGen2Tag(element.tagName, descriptors);
      report({
        at: element,
        message: `<${element.tagName}> is not a Spectrum Web Components Gen 2 element.`,
        ...(suggestion
          ? {
              suggestion: `Did you mean <${suggestion}>?`,
              suggestFix: renameTagFix(element, suggestion),
            }
          : {}),
      });
    });
  },
});
