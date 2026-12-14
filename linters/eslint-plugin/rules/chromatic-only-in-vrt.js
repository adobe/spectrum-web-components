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

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow `chromatic` story parameters outside VRT files. Chromatic builds only `*.vrt.ts` stories, so the parameter has no effect elsewhere.',
    },
    schema: [],
    messages: {
      rejected:
        "Chromatic only snapshots `*.vrt.ts` stories, so this `chromatic` parameter does nothing here. Move the visual case to the component's `test/vrt/*.vrt.ts` file.",
    },
  },
  create(context) {
    return {
      Property(node) {
        const key = node.key;
        const name =
          key.type === 'Identifier' && !node.computed
            ? key.name
            : key.type === 'Literal'
              ? key.value
              : undefined;
        if (name !== 'chromatic' || node.parent.type !== 'ObjectExpression') {
          return;
        }
        const container = node.parent.parent;
        if (
          container?.type === 'Property' &&
          !container.computed &&
          container.key.type === 'Identifier' &&
          container.key.name === 'parameters'
        ) {
          context.report({ node: key, messageId: 'rejected' });
        }
      },
    };
  },
};
