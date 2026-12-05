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
import { getTemplateGenerations } from './shared.js';

export default defineRule({
  name: 'no-deprecated-sp-tags',
  meta: {
    type: 'suggestion',
    description:
      'Flag 1st-gen `sp-*` elements that have a Gen 2 `swc-*` replacement. Templates that mix both generations are reported by `no-misprefixed-tags` instead.',
    category: 'migration',
    presets: { recommended: 'off', strict: 'off', migration: 'warn' },
    hasSuggestions: true,
  },
  check({ doc, descriptors, report, walk }) {
    const gen2Templates = new Set(
      doc.templates.filter((t) => getTemplateGenerations(t).gen2)
    );
    walk((element, _parent, _ancestors, template) => {
      if (gen2Templates.has(template)) {
        return false;
      }
      const target = descriptors.gen1ToGen2.get(element.tagName);
      if (!target) {
        return;
      }
      const guide = descriptors.components[target]?.migrationGuide;
      report({
        at: element,
        message: `<${element.tagName}> has a Gen 2 replacement: <${target}>.`,
        suggestion: `Migrate to <${target}>${guide ? ` (see ${guide})` : ''}; attributes and slots may differ.`,
        suggestFix: renameTagFix(element, target),
      });
    });
  },
});
