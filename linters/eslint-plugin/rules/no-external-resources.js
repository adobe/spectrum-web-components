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

const URL_PATTERN = /https?:\/\/([a-z0-9.-]+)/gi;

// Attributes and properties that only link to a URL; the browser doesn't
// fetch it while a story renders or a test runs.
const LINK_KEYS = new Set(['href', 'url', 'cite', 'action']);

// Hosts that appear as XML namespaces and documentation links, which stories
// and tests never fetch.
const DOCUMENTATION_HOSTS = [
  'www.w3.org',
  'spectrum.adobe.com',
  'spectrum-web-components.adobe.com',
  'opensource.adobe.com',
];

const LINK_CONTEXT = /\b(href|cite|action)\s*=\s*["']?$/i;

const keyName = (node) => {
  if (node.type === 'Identifier') {
    return node.name;
  }
  if (node.type === 'Literal') {
    return String(node.value);
  }
  return undefined;
};

/**
 * Whether a string literal is a link target: a `href`/`url` property value or
 * the right side of an `element.href = ...` assignment.
 *
 * @param {import('estree').Node} node - The literal.
 * @returns {boolean} Whether the literal is only linked to.
 */
function isLinkValue(node) {
  const parent = node.parent;
  if (parent?.type === 'Property' && parent.value === node) {
    return LINK_KEYS.has(keyName(parent.key));
  }
  if (
    parent?.type === 'AssignmentExpression' &&
    parent.right === node &&
    parent.left.type === 'MemberExpression' &&
    !parent.left.computed
  ) {
    return LINK_KEYS.has(parent.left.property.name);
  }
  return false;
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow loading resources from external hosts (image services, font kits, CDNs) in stories and tests. Network requests make tests flaky and slow.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowedHosts: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      external:
        '"{{url}}" loads from an external host. Use a local asset (for example from `.storybook/assets/`) or a `data:` URL so the story renders without network access.',
    },
  },
  create(context) {
    const [{ allowedHosts = DOCUMENTATION_HOSTS } = {}] = context.options;
    const allowed = new Set(allowedHosts.map((host) => host.toLowerCase()));

    const check = (text, node, isLink) => {
      for (const match of text.matchAll(URL_PATTERN)) {
        const host = match[1].toLowerCase();
        if (allowed.has(host) || isLink(text.slice(0, match.index))) {
          continue;
        }
        context.report({
          node,
          messageId: 'external',
          data: { url: match[0] },
        });
      }
    };

    return {
      Literal(node) {
        if (typeof node.value === 'string' && !isLinkValue(node)) {
          check(node.value, node, (before) => LINK_CONTEXT.test(before));
        }
      },
      TemplateElement(node) {
        check(node.value.raw, node, (before) => LINK_CONTEXT.test(before));
      },
    };
  },
};
