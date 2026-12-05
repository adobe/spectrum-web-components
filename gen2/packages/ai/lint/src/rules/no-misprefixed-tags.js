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

import { defineRule, renameTagFix } from '../core/rule-factory.js';
import { SP_TAG } from '../core/utils.js';
import { getTemplateGenerations } from './shared.js';

export default defineRule({
  name: 'no-misprefixed-tags',
  meta: {
    type: 'problem',
    description:
      'Disallow invented prefixes (`<spectrum-button>`, `<s2-button>`) and 1st-gen `sp-*` tags mixed into a template that uses Gen 2 elements.',
    category: 'anti-hallucination',
    presets: { recommended: 'error', strict: 'error', migration: 'error' },
    hasSuggestions: true,
  },
  check({ doc, descriptors, report, walk }) {
    const prefixes = [...descriptors.misprefixes].sort(
      (a, b) => b.length - a.length
    );
    const gen2Templates = new Set(
      doc.templates.filter((t) => getTemplateGenerations(t).gen2)
    );

    walk((element, _parent, _ancestors, template) => {
      const tag = element.tagName;
      const prefix = prefixes.find((p) => tag.startsWith(`${p}-`));
      if (prefix) {
        const rest = tag.slice(prefix.length + 1);
        const target =
          descriptors.components[`swc-${rest}`]?.generation === 2
            ? `swc-${rest}`
            : descriptors.tagSynonyms[rest];
        if (target) {
          report({
            at: element,
            message: `<${tag}> uses an invented "${prefix}-" prefix. Spectrum Web Components Gen 2 elements use "swc-".`,
            suggestion: `Use <${target}>.`,
            suggestFix: renameTagFix(element, target),
          });
        }
        return;
      }
      if (gen2Templates.has(template) && SP_TAG.test(tag)) {
        const target = descriptors.gen1ToGen2.get(tag);
        if (target) {
          report({
            at: element,
            message: `<${tag}> is a 1st-gen element mixed into Gen 2 markup.`,
            suggestion: `Use <${target}> (see ${descriptors.components[target]?.migrationGuide ?? 'the migration guide'}).`,
            suggestFix: renameTagFix(element, target),
          });
        }
      }
    });
  },
});
