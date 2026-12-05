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
import { closestMatch, formatList } from '../core/utils.js';

export default defineRule({
  name: 'valid-slot-names',
  meta: {
    type: 'problem',
    description:
      'Require `slot="..."` values that the parent component declares.',
    category: 'starter',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
    hasSuggestions: true,
  },
  check({ descriptors, report, walk }) {
    walk((element, parent) => {
      const slot = element.attributes.get('slot');
      if (!parent || !slot || slot.isDynamic || !slot.value) {
        return;
      }
      const slots = descriptors.components[parent.tagName]?.slots;
      if (!slots?.length) {
        return;
      }
      const names = slots.map((s) => s.name).filter(Boolean);
      if (names.includes(slot.value)) {
        return;
      }
      const closest = closestMatch(slot.value, names);
      report({
        at: slot,
        message: names.length
          ? `<${parent.tagName}> has no "${slot.value}" slot. Named slots: ${formatList(names)}.`
          : `<${parent.tagName}> has no named slots; remove slot="${slot.value}".`,
        ...(closest
          ? {
              suggestion: `Did you mean slot="${closest}"?`,
              ...(slot.valueRange
                ? { suggestFix: [{ range: slot.valueRange, text: closest }] }
                : {}),
            }
          : {}),
      });
    });
  },
});
