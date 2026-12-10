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

import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

import { moduleVisitors } from '../utils/ast.js';

const isInside = (child, parent) => {
  const path = relative(parent, child);
  return path === '' || (!path.startsWith('..') && !isAbsolute(path));
};

/**
 * Relative imports resolve without a module resolver, so this works for `.js`
 * specifiers that point at `.ts` sources, which `import/no-restricted-paths`
 * can't resolve and silently skips.
 *
 * @type {import('eslint').Rule.RuleModule}
 */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow relative imports that reach into a restricted directory, such as another package.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          zones: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                from: { type: 'string' },
                except: { type: 'array', items: { type: 'string' } },
                message: { type: 'string' },
              },
              required: ['from'],
              additionalProperties: false,
            },
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      restricted:
        '"{{specifier}}" reaches into "{{from}}" through a relative path.{{message}}',
    },
  },
  create(context) {
    const [{ zones = [] } = {}] = context.options;
    const cwd = context.cwd;
    const file = context.filename;
    const resolved = zones.map((zone) => ({
      ...zone,
      absoluteFrom: resolve(cwd, zone.from),
      absoluteExcept: (zone.except ?? []).map((path) => resolve(cwd, path)),
    }));

    return moduleVisitors((node, source) => {
      const specifier = source.value;
      if (!specifier.startsWith('.')) {
        return;
      }
      const target = resolve(dirname(file), specifier);
      for (const zone of resolved) {
        if (
          isInside(file, zone.absoluteFrom) ||
          !isInside(target, zone.absoluteFrom) ||
          zone.absoluteExcept.some((path) => isInside(target, path))
        ) {
          continue;
        }
        context.report({
          node: source,
          messageId: 'restricted',
          data: {
            specifier,
            from: zone.from.split(sep).join('/'),
            message: zone.message ? ` ${zone.message}` : '',
          },
        });
        return;
      }
    });
  },
};
