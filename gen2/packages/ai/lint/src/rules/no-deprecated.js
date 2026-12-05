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

export default defineRule({
  name: 'no-deprecated',
  meta: {
    type: 'suggestion',
    description:
      'Disallow deprecated elements, attributes, attribute values, and slot usage (from the CEM `@deprecated` tags and the overlay).',
    category: 'starter',
    presets: { recommended: 'warn', strict: 'error', migration: 'warn' },
    fixable: true,
  },
  check({ descriptors, report, walk }) {
    walk((element) => {
      const descriptor = descriptors.components[element.tagName];
      if (!descriptor) {
        return;
      }
      if (descriptor.deprecated) {
        report({
          at: element,
          message: `<${element.tagName}> is deprecated. ${descriptor.deprecated}`,
        });
      }
      for (const attribute of element.attributes.values()) {
        const deprecated = descriptor.attributes.get(
          attribute.name
        )?.deprecated;
        if (deprecated && attribute.bindingType !== '@') {
          report({
            at: attribute,
            message: `The "${attribute.name}" attribute on <${element.tagName}> is deprecated. ${deprecated}`,
          });
        }
      }
      const deprecations = descriptor.deprecations;
      for (const entry of deprecations?.attributes ?? []) {
        const attribute = element.attributes.get(entry.attribute);
        if (!attribute) {
          continue;
        }
        if (entry.deprecatedValues) {
          if (attribute.isDynamic) {
            continue;
          }
          const match = entry.deprecatedValues.find(
            (d) => d.value === attribute.value
          );
          if (match) {
            report({
              at: attribute,
              message: match.message,
              ...(match.replacement
                ? {
                    suggestion: `Replace with ${entry.attribute}="${match.replacement}".`,
                    ...(attribute.valueRange
                      ? {
                          fix: [
                            {
                              range: attribute.valueRange,
                              text: match.replacement,
                            },
                          ],
                        }
                      : {}),
                  }
                : {}),
            });
          }
        } else if (entry.message) {
          report({ at: attribute, message: entry.message });
        }
      }
      if (deprecations?.warnOnTextContent && element.hasTextContent) {
        report({
          at: element,
          message: deprecations.warnOnTextContent.message,
        });
      }
    });
  },
});
