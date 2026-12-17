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
import { acceptsTag, getSlotName } from '../core/walker.js';

/**
 * @param {import('../core/types.js').ParsedElement} element Element to check.
 * @param {import('../descriptors/index.js').DescriptorSet} descriptors Component metadata.
 */
function isInteractive(element, descriptors) {
  const tag = element.tagName;
  if (descriptors.components[tag]?.interactive || tag === 'swc-link') {
    return true;
  }
  if (tag === 'a') {
    return element.attributes.has('href');
  }
  if (tag === 'input') {
    return element.attributes.get('type')?.value !== 'hidden';
  }
  return descriptors.nativeInteractive.has(tag);
}

export default defineRule({
  name: 'no-nested-interactive-elements',
  meta: {
    type: 'problem',
    description:
      'Disallow interactive elements inside other interactive elements, such as `<swc-button>` inside `<a href>` or another button.',
    category: 'composition',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
  },
  check({ descriptors, report, walk }) {
    walk((element, _parent, ancestors) => {
      if (!isInteractive(element, descriptors)) {
        return;
      }
      for (let i = ancestors.length - 1; i >= 0; i--) {
        const ancestor = ancestors[i];
        if (ancestor.opaque) {
          return;
        }
        const ancestorDescriptor = descriptors.components[ancestor.tagName];
        // Containers such as <sp-action-menu> own their items (<sp-menu-item>).
        if (
          ancestorDescriptor?.ownsItems?.includes(element.tagName) ||
          ancestorDescriptor?.slots?.some(
            (s) =>
              s.acceptedChildren &&
              acceptsTag(s.acceptedChildren, element.tagName)
          )
        ) {
          return;
        }
        const interactiveSlots = ancestorDescriptor?.interactiveSlots;
        const pathChild = ancestors[i + 1] ?? element;
        const inControlSlot = interactiveSlots?.includes(
          getSlotName(pathChild, descriptors.components[pathChild.tagName]) ??
            ''
        );
        if (inControlSlot || isInteractive(ancestor, descriptors)) {
          report({
            at: element,
            message: inControlSlot
              ? `<${element.tagName}> is inside the "${getSlotName(pathChild)}" slot of <${ancestor.tagName}>, which renders inside its own control.`
              : `<${element.tagName}> is nested inside interactive <${ancestor.tagName}>. Nested controls confuse keyboard and screen reader users.`,
            suggestion: 'Move the control out, next to its parent control.',
          });
          return;
        }
      }
    });
  },
});
