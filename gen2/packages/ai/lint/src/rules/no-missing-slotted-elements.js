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
import { formatList } from '../core/utils.js';
import { getSlotName } from '../core/walker.js';

export default defineRule({
  name: 'no-missing-slotted-elements',
  meta: {
    type: 'problem',
    description:
      'Require content in required slots, such as the `label` slot of `<swc-accordion-item>` or the `dismiss` slot of `<swc-thread-alert>`.',
    category: 'composition',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
  },
  check({ descriptors, report, walk }) {
    walk((element) => {
      const slots = descriptors.components[element.tagName]?.slots;
      if (!slots || element.hasDynamicContent || element.hasSpread) {
        return;
      }
      const assigned = element.children.map((child) =>
        child.opaque
          ? null
          : getSlotName(child, descriptors.components[child.tagName])
      );
      if (assigned.includes(null)) {
        return;
      }
      for (const slot of slots) {
        if (!slot.required) {
          continue;
        }
        const filled =
          assigned.includes(slot.name) ||
          (slot.name === '' && element.hasTextContent);
        if (filled) {
          continue;
        }
        const examples = slot.acceptedChildren
          ? ` (${formatList(slot.acceptedChildren.map((t) => `<${t}>`))})`
          : '';
        report({
          at: element,
          message:
            slot.name === ''
              ? `<${element.tagName}> requires at least one child${examples}.`
              : `<${element.tagName}> requires a child with slot="${slot.name}"${examples}.`,
        });
      }
    });
  },
});
