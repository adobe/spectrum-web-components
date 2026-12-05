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
import { SWC_TAG } from '../core/utils.js';
import { getClassList } from '../core/walker.js';

const THEME_CLASS = /^swc-theme(--[\w-]+)?$/;

export default defineRule({
  name: 'no-per-component-theme-class',
  meta: {
    type: 'suggestion',
    description:
      'Disallow `swc-theme` classes (`swc-theme--light`, `swc-theme--dark`, ...) on individual `swc-*` components; set them once on a root element.',
    category: 'composition',
    presets: { recommended: 'warn', strict: 'error', migration: 'warn' },
  },
  check({ report, walk }) {
    walk((element) => {
      if (!SWC_TAG.test(element.tagName)) {
        return;
      }
      const themeClasses = getClassList(element).filter((c) =>
        THEME_CLASS.test(c)
      );
      if (themeClasses.length) {
        report({
          at: element.attributes.get('class') ?? element,
          message: `Theme class ${themeClasses.map((c) => `"${c}"`).join(', ')} is set on <${element.tagName}>.`,
          suggestion:
            'Set `class="swc-theme swc-theme--light"` (or `--dark`) once on <html> or the app root, and nest a themed wrapper for local overrides.',
        });
      }
    });
  },
});
