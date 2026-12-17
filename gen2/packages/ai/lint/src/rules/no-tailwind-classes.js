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

const COLORS =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black|transparent|current|inherit';
const SCALE = String.raw`(?:\d+(?:\.\d+)?|px|auto|full|screen|min|max|fit|\d+\/\d+|\[[^\]]+\])`;

const TAILWIND_PATTERNS = [
  new RegExp(
    `^-?(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y|inset|inset-x|inset-y|top|right|bottom|left|start|end|translate-x|translate-y)-${SCALE}$`
  ),
  new RegExp(
    `^(?:w|h|min-w|min-h|max-w|max-h|size|basis)-(?:${SCALE.slice(3, -1)}|xs|sm|md|lg|xl|\\dxl|prose)$`
  ),
  new RegExp(
    `^(?:bg|text|border|ring|fill|stroke|from|via|to|outline|divide|placeholder|accent|caret|decoration|shadow)(?:-[xytrbl])?-(?:${COLORS})(?:-\\d{2,3})?(?:\\/\\d+)?$`
  ),
  /^text-(?:xs|sm|base|lg|xl|\dxl|left|center|right|justify)$/,
  /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black|sans|serif|mono)$/,
  /^rounded(?:-[setblr]{1,2})?(?:-(?:none|sm|md|lg|xl|2xl|3xl|full))?$/,
  /^shadow(?:-(?:sm|md|lg|xl|2xl|inner|none))?$/,
  /^(?:flex|inline-flex|grid|inline-grid|inline-block|contents|hidden|absolute|relative|fixed|sticky|truncate|uppercase|lowercase|capitalize|italic|underline|transition|transform)$/,
  /^flex-(?:row|col|wrap|nowrap|1|auto|initial|none|grow|shrink)(?:-reverse)?$/,
  /^(?:items|justify|content|self|place-items|place-content|place-self)-(?:start|end|center|between|around|evenly|stretch|baseline|normal)$/,
  /^(?:grid-cols|grid-rows|col-span|row-span)-(?:\d+|full|none)$/,
  /^(?:opacity|z|duration|delay|leading|tracking|border|ring|outline)-(?:\d+|none|tight|snug|normal|relaxed|loose|wide|wider|widest|tighter|auto)$/,
  /^(?:overflow|overflow-x|overflow-y)-(?:auto|hidden|scroll|visible|clip)$/,
  /^cursor-(?:pointer|default|not-allowed|wait|text|move)$/,
  /^border(?:-[xytrbl])?$/,
];

/**
 * True when a class token looks like a Tailwind utility. Variant prefixes
 * (`hover:`, `md:`, `dark:`) and the `!` important prefix are ignored.
 *
 * @param {string} token Class token.
 * @returns {boolean} True when the token matches a Tailwind utility pattern.
 */
export function isTailwindClass(token) {
  const utility = token.split(':').at(-1).replace(/^!/, '');
  return TAILWIND_PATTERNS.some((pattern) => pattern.test(utility));
}

export default defineRule({
  name: 'no-tailwind-classes',
  meta: {
    type: 'suggestion',
    description:
      'Disallow Tailwind utility classes on `swc-*` elements; they fight component styles. Use component attributes or `--swc-*` properties.',
    category: 'anti-visual-drift',
    presets: { recommended: 'warn', strict: 'error', migration: 'warn' },
  },
  check({ report, walk }) {
    walk((element) => {
      if (!SWC_TAG.test(element.tagName)) {
        return;
      }
      const utilities = getClassList(element).filter(isTailwindClass);
      if (utilities.length) {
        report({
          at: element.attributes.get('class') ?? element,
          message: `Tailwind utility classes on <${element.tagName}> override Spectrum styling: ${utilities.map((c) => `"${c}"`).join(', ')}.`,
          suggestion:
            'Use component attributes (size, variant, ...) or documented `--swc-*` custom properties, and put layout utilities on a wrapper element.',
        });
      }
    });
  },
});
