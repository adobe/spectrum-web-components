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

import { getDeclarationTargets } from '../adapters/css-adapter.js';
import { SP_TAG, SWC_TAG } from '../core/utils.js';
import {
  getSlotName,
  hasAccessibleText,
  walkElements,
} from '../core/walker.js';

/**
 * Helpers shared by several rules.
 *
 * @typedef {import('../core/types.js').ParsedElement} ParsedElement
 * @typedef {import('../core/types.js').SourceDocument} SourceDocument
 * @typedef {import('../core/types.js').StyleDeclaration} StyleDeclaration
 * @typedef {import('../descriptors/index.js').DescriptorSet} DescriptorSet
 */

/** Attributes valid on every HTML element. */
export const GLOBAL_ATTRIBUTES = new Set([
  'accesskey',
  'autocapitalize',
  'autocorrect',
  'autofocus',
  'class',
  'contenteditable',
  'dir',
  'draggable',
  'enterkeyhint',
  'exportparts',
  'hidden',
  'id',
  'inert',
  'inputmode',
  'is',
  'itemid',
  'itemprop',
  'itemref',
  'itemscope',
  'itemtype',
  'lang',
  'nonce',
  'part',
  'popover',
  'role',
  'slot',
  'spellcheck',
  'style',
  'tabindex',
  'title',
  'translate',
  'writingsuggestions',
]);

/** Attributes that are only presence flags, so an empty value is fine. */
const PRESENCE_ATTRIBUTES = new Set(['decorative', 'is-decorative']);

/**
 * True when an element satisfies one accessibility token (`@text`,
 * `@slot:<name>`, or an attribute name).
 *
 * @param {ParsedElement} element Element to check.
 * @param {string} token Accessibility token.
 * @param {DescriptorSet} descriptors Component metadata.
 * @returns {boolean} True when the element provides what the token requires.
 */
export function satisfiesToken(element, token, descriptors) {
  if (token === '@text') {
    return hasAccessibleText(element);
  }
  if (token.startsWith('@slot:')) {
    const slot = token.slice('@slot:'.length);
    return (
      element.hasDynamicContent ||
      element.children.some((child) => {
        const name = getSlotName(child, descriptors.components[child.tagName]);
        return name === null || name === slot;
      })
    );
  }
  const attribute = element.attributes.get(token);
  if (!attribute) {
    return false;
  }
  const descriptor =
    descriptors.components[element.tagName]?.attributes.get(token);
  if (
    attribute.isDynamic ||
    PRESENCE_ATTRIBUTES.has(token) ||
    descriptor?.boolean
  ) {
    return true;
  }
  return Boolean(attribute.value?.trim());
}

/**
 * Describes an accessibility token for messages.
 *
 * @param {string} token Accessibility token.
 * @returns {string} Readable description of the token.
 */
export function describeToken(token) {
  if (token === '@text') {
    return 'visible text content';
  }
  if (token.startsWith('@slot:')) {
    return `a \`slot="${token.slice('@slot:'.length)}"\` child`;
  }
  return `\`${token}\``;
}

/**
 * True for Spectrum element tags of either generation.
 *
 * @param {string} tagName Tag name to check.
 * @returns {boolean} True for `swc-*` and `sp-*` tags.
 */
export function isSpectrumTag(tagName) {
  return SWC_TAG.test(tagName) || SP_TAG.test(tagName);
}

/**
 * Returns the Gen 2 (`swc-*`) tags a declaration styles.
 *
 * @param {StyleDeclaration} declaration Declaration to inspect.
 * @returns {string[]} Styled `swc-*` tags.
 */
export function getGen2Targets(declaration) {
  return getDeclarationTargets(declaration).filter((tag) => SWC_TAG.test(tag));
}

/**
 * Summarizes which generations a document uses, from elements and selectors.
 *
 * @param {SourceDocument} doc Document to inspect.
 * @param {(visitor: Function) => void} walk Walks every element of the document.
 * @returns {{ gen1: boolean, gen2: boolean }} Which generations the document uses.
 */
export function getGenerations(doc, walk) {
  const result = { gen1: false, gen2: false };
  walk((element) => {
    if (SWC_TAG.test(element.tagName)) {
      result.gen2 = true;
    } else if (SP_TAG.test(element.tagName)) {
      result.gen1 = true;
    }
  });
  for (const declaration of doc.styles) {
    for (const tag of getDeclarationTargets(declaration)) {
      if (SWC_TAG.test(tag)) {
        result.gen2 = true;
      } else {
        result.gen1 = true;
      }
    }
  }
  return result;
}

/**
 * Summarizes which generations the elements of one template use.
 *
 * @param {import('../core/types.js').TemplateRoot} template Template to inspect.
 * @returns {{ gen1: boolean, gen2: boolean }} Which generations the template uses.
 */
export function getTemplateGenerations(template) {
  const result = { gen1: false, gen2: false };
  walkElements(template.elements, (element) => {
    result.gen2 ||= SWC_TAG.test(element.tagName);
    result.gen1 ||= SP_TAG.test(element.tagName);
  });
  return result;
}

/**
 * Replaces a range of `length` characters at `offset`.
 *
 * @param {number} offset Start offset of the range.
 * @param {number} length Number of characters to replace.
 * @param {string} text Replacement text.
 * @returns {import('../core/types.js').Fix[]} Single fix for the range.
 */
export function replaceAt(offset, length, text) {
  return [{ range: [offset, offset + length], text }];
}
