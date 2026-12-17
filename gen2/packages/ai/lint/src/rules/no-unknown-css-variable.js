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
import { closestMatch } from '../core/utils.js';
import { getGen2Targets, replaceAt } from './shared.js';

/** Abbreviations LLMs use, expanded to Spectrum property naming. */
const EXPANSIONS = [
  [/-bg(?=-|$)/, '-background-color'],
  [/-background(?!-)/, '-background-color'],
  [
    /(?<!-border|-background|-indicator|-content)-(?:fg|text-color|color)$/,
    '-content-color',
  ],
  [/(?<!-border)-radius$/, '-border-radius'],
];

/**
 * Closest known property, preferring the properties of the styled component.
 *
 * @param {string} name Unknown custom property name.
 * @param {string[]} targets Tags the declaration styles.
 * @param {import('../descriptors/index.js').DescriptorSet} descriptors Component and token metadata.
 * @returns {string | undefined} Suggested property name, or `undefined` when none is close.
 */
export function suggestCustomProperty(name, targets, descriptors) {
  const expanded = EXPANSIONS.reduce(
    (value, [pattern, text]) => value.replace(pattern, text),
    name
  );
  for (const candidate of [expanded, `${expanded}-default`]) {
    if (descriptors.cssProperties.has(candidate)) {
      return candidate;
    }
  }
  const local = targets.flatMap(
    (tag) => descriptors.components[tag]?.cssProperties ?? []
  );
  const pool = local.length ? local : [...descriptors.cssProperties];
  return (
    pool.find((candidate) => candidate.startsWith(`${expanded}-`)) ??
    closestMatch(expanded, pool, {
      maxDistance: Math.max(2, Math.floor(expanded.length / 6)),
    })
  );
}

export default defineRule({
  name: 'no-unknown-css-variable',
  meta: {
    type: 'problem',
    description:
      'Disallow `--swc-*` custom properties that are not component properties (CEM `cssProperties`) or global tokens (`tokens.css`).',
    category: 'anti-hallucination',
    presets: { recommended: 'warn', strict: 'error', migration: 'warn' },
    hasSuggestions: true,
  },
  check({ doc, descriptors, report }) {
    for (const declaration of doc.styles) {
      const names = [];
      if (declaration.property.startsWith('--swc-')) {
        names.push({ name: declaration.property, offset: declaration.offset });
      }
      names.push(
        ...getVarReferences(declaration).filter((r) =>
          r.name.startsWith('--swc-')
        )
      );
      for (const { name, offset } of names) {
        if (descriptors.cssProperties.has(name)) {
          continue;
        }
        const target = suggestCustomProperty(
          name,
          getGen2Targets(declaration),
          descriptors
        );
        report({
          at: { offset },
          message: `"${name}" is not a Spectrum Web Components custom property or token.`,
          ...(target
            ? {
                suggestion: `Did you mean "${target}"?`,
                suggestFix: replaceAt(offset, name.length, target),
              }
            : {}),
        });
      }
    }
  },
});
