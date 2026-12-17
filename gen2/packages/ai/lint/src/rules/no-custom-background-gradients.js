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

const GRADIENT = /(?:repeating-)?(?:linear|radial|conic)-gradient\(/i;

export default defineRule({
  name: 'no-custom-background-gradients',
  meta: {
    type: 'suggestion',
    description:
      'Disallow decorative gradient backgrounds on `swc-*` elements; they break Spectrum 2 surface and contrast rules.',
    category: 'anti-visual-drift',
    presets: { recommended: 'warn', strict: 'error', migration: 'warn' },
  },
  check({ doc, report }) {
    for (const declaration of doc.styles) {
      const isBackground =
        declaration.property === 'background' ||
        declaration.property === 'background-image' ||
        (declaration.property.startsWith('--') &&
          declaration.property.includes('background'));
      if (!isBackground || !GRADIENT.test(declaration.value)) {
        continue;
      }
      const targets = getGen2Targets(declaration);
      if (targets.length) {
        report({
          at: declaration,
          message: `Custom gradient background on ${targets.map((t) => `<${t}>`).join(', ')}.`,
          suggestion:
            'Use the component variant or a documented `--swc-*` background token instead.',
        });
      }
    }
  },
});
