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
import { acceptsTag, getSlotName } from '../core/walker.js';

const TRANSPARENT_TAGS = new Set(['template', 'slot']);

export default defineRule({
  name: 'valid-slot-children',
  meta: {
    type: 'problem',
    description:
      'Require slotted children that the slot accepts, such as `<swc-accordion-item>` in `<swc-accordion>`.',
    category: 'starter',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
  },
  check({ descriptors, report, walk }) {
    walk((element) => {
      const slots = descriptors.components[element.tagName]?.slots;
      if (!slots?.some((slot) => slot.acceptedChildren)) {
        return;
      }
      for (const child of element.children) {
        if (child.opaque || TRANSPARENT_TAGS.has(child.tagName)) {
          continue;
        }
        const slotName = getSlotName(
          child,
          descriptors.components[child.tagName]
        );
        if (slotName === null) {
          continue;
        }
        const slot = slots.find((s) => s.name === slotName);
        if (
          !slot?.acceptedChildren ||
          acceptsTag(slot.acceptedChildren, child.tagName)
        ) {
          continue;
        }
        const where = slotName ? `the "${slotName}" slot of` : '';
        report({
          at: child,
          message: `<${child.tagName}> is not allowed in ${where || 'the default slot of'} <${element.tagName}>. Use ${formatList(slot.acceptedChildren)}.`,
        });
      }
    });
  },
});
