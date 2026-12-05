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
import { hasOpaqueAncestor } from '../core/walker.js';

export default defineRule({
  name: 'no-invalid-parent-elements',
  meta: {
    type: 'problem',
    description:
      'Require composition parents, such as `<swc-accordion-item>` inside `<swc-accordion>` and `<swc-conversation-turn>` inside `<swc-conversation-thread>`.',
    category: 'composition',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
  },
  check({ descriptors, report, walk }) {
    walk((element, parent, ancestors, template) => {
      const allowed = descriptors.components[element.tagName]?.allowedParents;
      if (!allowed || ancestors.some((a) => allowed.includes(a.tagName))) {
        return;
      }
      // Lit and JSX roots can be rendered into any parent, so only a known wrong parent counts.
      if (
        hasOpaqueAncestor(ancestors) ||
        (!parent && template.context === 'unknown')
      ) {
        return;
      }
      report({
        at: element,
        message: parent
          ? `<${element.tagName}> must be inside ${formatList(allowed.map((t) => `<${t}>`))}, not <${parent.tagName}>.`
          : `<${element.tagName}> must be inside ${formatList(allowed.map((t) => `<${t}>`))}.`,
      });
    });
  },
});
