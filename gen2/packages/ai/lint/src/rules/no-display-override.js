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
import { getGen2Targets } from './shared.js';

export default defineRule({
  name: 'no-display-override',
  meta: {
    type: 'suggestion',
    description:
      'Disallow `display` overrides on `swc-*` hosts; they break component layout. `display: none` is allowed.',
    category: 'anti-visual-drift',
    presets: { recommended: 'warn', strict: 'error', migration: 'warn' },
  },
  check({ doc, report }) {
    for (const declaration of doc.styles) {
      if (declaration.property !== 'display') {
        continue;
      }
      const value = declaration.value
        .replace(/!important/i, '')
        .trim()
        .toLowerCase();
      const targets = getGen2Targets(declaration);
      if (value !== 'none' && targets.length) {
        report({
          at: declaration,
          message: `"display: ${value}" overrides the host layout of ${targets.map((t) => `<${t}>`).join(', ')}.`,
          suggestion:
            'Lay out a wrapper element instead, or use attributes such as `justified`.',
        });
      }
    }
  },
});
