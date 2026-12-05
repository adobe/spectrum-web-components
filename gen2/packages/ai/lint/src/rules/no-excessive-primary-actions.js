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
import { walkElements } from '../core/walker.js';

const PRIMARY_VARIANTS = {
  'swc-button': ['accent'],
  'sp-button': ['accent', 'cta'],
};

export default defineRule({
  name: 'no-excessive-primary-actions',
  meta: {
    type: 'suggestion',
    description:
      'Limit accent (primary call-to-action) buttons per template to keep the Spectrum visual hierarchy. Option: `{ max }` (default 2).',
    category: 'anti-visual-drift',
    presets: { recommended: 'warn', strict: 'error', migration: 'warn' },
    schema: [
      {
        type: 'object',
        properties: { max: { type: 'integer', minimum: 0 } },
        additionalProperties: false,
      },
    ],
  },
  check({ doc, options, report }) {
    const max = options.max ?? 2;
    for (const template of doc.templates) {
      const accents = [];
      walkElements(template.elements, (element) => {
        const variant = element.attributes.get('variant');
        if (
          variant &&
          !variant.isDynamic &&
          PRIMARY_VARIANTS[element.tagName]?.includes(variant.value)
        ) {
          accents.push(element);
        }
      });
      if (accents.length > max) {
        report({
          at: accents[max],
          message: `${accents.length} accent buttons in one template; use at most ${max} so the primary action stands out.`,
          suggestion:
            'Use variant="primary" or variant="secondary" for supporting actions.',
        });
      }
    }
  },
});
