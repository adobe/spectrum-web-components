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
  name: 'valid-attribute-values',
  meta: {
    type: 'problem',
    description:
      'Require attribute values that exist in the component enum (from the CEM `parsedType`), and flag `="false"` on boolean attributes.',
    category: 'starter',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
    hasSuggestions: true,
  },
  check({ descriptors, report, walk }) {
    walk((element) => {
      const descriptor = descriptors.components[element.tagName];
      if (!descriptor) {
        return;
      }
      for (const attribute of element.attributes.values()) {
        if (
          attribute.isDynamic ||
          attribute.bindingType ||
          attribute.value === null
        ) {
          continue;
        }
        const allowed = descriptor.validAttributeValues[attribute.name];
        if (allowed && !allowed.includes(attribute.value)) {
          const closest =
            allowed.find(
              (v) => v.toLowerCase() === attribute.value.toLowerCase()
            ) ?? closestMatch(attribute.value, allowed);
          report({
            at: attribute,
            message: `"${attribute.value}" is not a valid value for "${attribute.name}" on <${element.tagName}>. Valid values: ${formatList(allowed)}.`,
            ...(closest
              ? {
                  suggestion: `Did you mean "${closest}"?`,
                  ...(attribute.valueRange
                    ? {
                        suggestFix: [
                          { range: attribute.valueRange, text: closest },
                        ],
                      }
                    : {}),
                }
              : {}),
          });
          continue;
        }
        if (
          descriptor.attributes.get(attribute.name)?.boolean &&
          attribute.value === 'false'
        ) {
          report({
            at: attribute,
            message: `${attribute.name}="false" still turns "${attribute.name}" on for <${element.tagName}>; boolean attributes are on when present.`,
            suggestion: `Remove the "${attribute.name}" attribute instead.`,
          });
        }
      }
    });
  },
});
