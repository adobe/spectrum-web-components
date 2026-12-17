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

/**
 * @typedef {import('./types.js').ParsedElement} ParsedElement
 * @typedef {import('./types.js').TemplateRoot} TemplateRoot
 * @typedef {import('./types.js').SourceDocument} SourceDocument
 */

/**
 * Walks every element depth-first, including elements nested inside other
 * components (`<swc-dialog>`, `<sp-dialog-wrapper>`, `<swc-card>`, ...).
 *
 * The 1st-gen `eslint-plugin-spectrum-wc` rules only visited top-level
 * elements, so violations inside wrappers were missed. Every rule in this
 * package goes through this walker instead.
 *
 * Return `false` from the visitor to skip the children of an element.
 *
 * @param {ParsedElement[]} elements Elements to walk.
 * @param {(element: ParsedElement, parent: ParsedElement | null, ancestors: readonly ParsedElement[]) => void | false} visitor Called for each element with its parent and ancestors.
 * @param {readonly ParsedElement[]} [ancestors] Ancestors of `elements`, outermost first.
 */
export function walkElements(elements, visitor, ancestors = []) {
  for (const element of elements) {
    const parent = ancestors.length ? ancestors[ancestors.length - 1] : null;
    if (visitor(element, parent, ancestors) === false) {
      continue;
    }
    if (element.children.length) {
      walkElements(element.children, visitor, [...ancestors, element]);
    }
  }
}

/**
 * Walks every element of every template in a document.
 *
 * @param {SourceDocument} doc Document to walk.
 * @param {(element: ParsedElement, parent: ParsedElement | null, ancestors: readonly ParsedElement[], template: TemplateRoot) => void | false} visitor Called for each element with its parent, ancestors, and template root.
 */
export function walkDocument(doc, visitor) {
  for (const template of doc.templates) {
    walkElements(template.elements, (element, parent, ancestors) =>
      visitor(element, parent, ancestors, template)
    );
  }
}

/**
 * Returns the slot an element is assigned to (`''` for the default slot).
 *
 * @param {ParsedElement} element Element to inspect.
 * @param {{ autoSlot?: string } | undefined} [descriptor] Descriptor of the element; its `autoSlot` is the slot used when no `slot` attribute is set.
 * @returns {string | null} `null` when the slot is dynamic.
 */
export function getSlotName(element, descriptor) {
  const slot = element.attributes.get('slot');
  if (slot) {
    return slot.isDynamic ? null : (slot.value ?? '').trim();
  }
  return descriptor?.autoSlot ?? '';
}

/**
 * Returns the static class tokens of an element, including the static
 * parts of a Lit `class="a ${b}"` binding.
 *
 * @param {ParsedElement} element Element to inspect.
 * @returns {string[]} Static class names.
 */
export function getClassList(element) {
  const attr = element.attributes.get('class');
  if (!attr) {
    return [];
  }
  if (attr.value === null) {
    return attr.staticTokens ?? [];
  }
  return attr.value.split(/\s+/).filter(Boolean);
}

/**
 * Returns true when the element, or a descendant that is not an icon, has
 * text that can serve as an accessible name.
 *
 * @param {ParsedElement} element Element to inspect.
 * @returns {boolean} True when the element has an accessible name from text.
 */
export function hasAccessibleText(element) {
  if (element.hasTextContent || element.hasDynamicContent) {
    return true;
  }
  return element.children.some((child) => {
    const slot = child.attributes.get('slot');
    if (slot && slot.value !== '' && !slot.isDynamic) {
      return false;
    }
    if (child.opaque) {
      return true;
    }
    if (/^(svg|swc-icon|swc-ui-icon|sp-icon(-.*)?|img)$/.test(child.tagName)) {
      return Boolean(
        child.attributes.get('aria-label') || child.attributes.get('alt')?.value
      );
    }
    return hasAccessibleText(child);
  });
}

/**
 * True when an element or any ancestor hides what its subtree renders.
 *
 * @param {readonly ParsedElement[]} ancestors Ancestors of the element, outermost first.
 * @returns {boolean} True when an ancestor is opaque, a `<template>`, or a `<slot>`.
 */
export function hasOpaqueAncestor(ancestors) {
  return ancestors.some(
    (a) => a.opaque || a.tagName === 'template' || a.tagName === 'slot'
  );
}

/**
 * True when `tagName` matches an accepted-children list. A trailing `*`
 * matches a prefix, so `sp-icon-*` accepts every workflow icon.
 *
 * @param {string[]} accepted Accepted tag names or `*` prefixes.
 * @param {string} tagName Tag name to check.
 * @returns {boolean} True when the tag is accepted.
 */
export function acceptsTag(accepted, tagName) {
  return accepted.some((entry) =>
    entry.endsWith('*')
      ? tagName.startsWith(entry.slice(0, -1))
      : entry === tagName
  );
}
