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
  name: 'required-attributes',
  meta: {
    type: 'problem',
    description:
      'Require attributes a component needs to work, such as `tab-id` on `<swc-tab>` or `icon` on `<swc-ui-icon>`.',
    category: 'starter',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
  },
  check({ descriptors, report, walk }) {
    walk((element) => {
      const required =
        descriptors.components[element.tagName]?.requiredAttributes;
      if (!required || element.hasSpread) {
        return;
      }
      for (const name of required) {
        if (!element.attributes.has(name)) {
          report({
            at: element,
            message: `<${element.tagName}> requires the "${name}" attribute.`,
          });
        }
      }
    });
  },
});
