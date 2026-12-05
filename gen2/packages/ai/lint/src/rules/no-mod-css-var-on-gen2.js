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

import { getVarReferences } from '../adapters/css-adapter.js';
import { defineRule } from '../core/rule-factory.js';
import { suggestCustomProperty } from './no-unknown-css-variable.js';
import { getGen2Targets, getGenerations, replaceAt } from './shared.js';

const LEGACY_PREFIX = /^--(mod|spectrum)-/;

export default defineRule({
  name: 'no-mod-css-var-on-gen2',
  meta: {
    type: 'problem',
    description:
      'Disallow 1st-gen `--mod-*` and `--spectrum-*` custom properties on `swc-*` elements and in Gen 2 styles; they have no effect on Gen 2.',
    category: 'anti-visual-drift',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
    hasSuggestions: true,
  },
  check({ doc, descriptors, report, walk }) {
    const generations = getGenerations(doc, walk);
    const gen2Only = generations.gen2 && !generations.gen1;

    const check = (name, offset, targets, reason) => {
      const mapped = name.replace(LEGACY_PREFIX, '--swc-');
      const target = descriptors.cssProperties.has(mapped)
        ? mapped
        : suggestCustomProperty(mapped, targets, descriptors);
      report({
        at: { offset },
        message: `"${name}" is a 1st-gen custom property and ${reason}.`,
        suggestion: target
          ? `Use "${target}".`
          : 'Use the matching `--swc-*` property or token.',
        ...(target
          ? { suggestFix: replaceAt(offset, name.length, target) }
          : {}),
      });
    };

    for (const declaration of doc.styles) {
      const targets = getGen2Targets(declaration);
      const targetText = targets.map((t) => `<${t}>`).join(', ');
      if (targets.length && LEGACY_PREFIX.test(declaration.property)) {
        check(
          declaration.property,
          declaration.offset,
          targets,
          `does not style ${targetText}`
        );
      }
      for (const reference of getVarReferences(declaration)) {
        if (!LEGACY_PREFIX.test(reference.name)) {
          continue;
        }
        if (targets.length) {
          check(
            reference.name,
            reference.offset,
            targets,
            `does not exist for ${targetText}`
          );
        } else if (gen2Only && reference.name.startsWith('--spectrum-')) {
          check(
            reference.name,
            reference.offset,
            [],
            'is not defined by Gen 2 tokens'
          );
        }
      }
    }
  },
});
