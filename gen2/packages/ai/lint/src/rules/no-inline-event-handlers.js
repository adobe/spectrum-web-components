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
  name: 'no-inline-event-handlers',
  meta: {
    type: 'problem',
    description:
      'Disallow inline `on*="..."` event handler attributes; they bypass CSP and component events. Use `addEventListener`, Lit `@event`, or React `onEvent` props.',
    category: 'composition',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
  },
  check({ report, walk }) {
    walk((element) => {
      for (const attribute of element.attributes.values()) {
        if (attribute.bindingType === '@' || attribute.bindingType === '.') {
          continue;
        }
        if (/^on[a-z]+$/.test(attribute.name)) {
          const event = attribute.name.slice(2);
          report({
            at: attribute,
            message: `Inline "${attribute.name}" handler on <${element.tagName}>.`,
            suggestion: `Use addEventListener('${event}', ...), Lit @${event}=\${...}, or a React on${event[0].toUpperCase()}${event.slice(1)} prop.`,
          });
        }
      }
    });
  },
});
