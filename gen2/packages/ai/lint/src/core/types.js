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

import { createLineIndex } from './utils.js';

/**
 * Intermediate representation (IR) shared by every adapter and rule.
 *
 * Adapters turn HTML, Lit, JSX, CSS, Markdown, and package.json sources into a
 * `SourceDocument`. Rules only read the IR, so one rule works for every syntax.
 *
 * @typedef {'html' | 'lit' | 'jsx'} TemplateKind
 *
 * @typedef {object} ParsedAttribute
 * @property {string} name Normalized (lowercase, kebab-case) attribute name.
 * @property {string} rawName Attribute name as written in the source.
 * @property {string | null} value Static value, or `null` when dynamic.
 * @property {boolean} isDynamic True when the value comes from an expression.
 * @property {'.' | '?' | '@' | undefined} [bindingType] Lit binding prefix, or `@` for JSX event props.
 * @property {number} offset Absolute source offset of the attribute.
 * @property {number} line 1-based line.
 * @property {number} col 1-based column.
 * @property {number} column Alias of `col`.
 * @property {[number, number]} [valueRange] Absolute source range of a static value (without quotes).
 * @property {string[]} [staticTokens] Whitespace-separated static parts of a dynamic Lit value (`class="a ${b}"`).
 *
 * @typedef {object} ParsedElement
 * @property {string} tagName Normalized lowercase tag name (`SwcButton` becomes `swc-button`).
 * @property {string} rawTagName Tag name as written in the source.
 * @property {Map<string, ParsedAttribute>} attributes
 * @property {ParsedElement[]} children Child elements (all tags, not only Spectrum ones).
 * @property {ParsedElement | null} parent
 * @property {boolean} hasTextContent True when the element has direct, static, non-whitespace text.
 * @property {boolean} hasDynamicContent True when a child expression may render content.
 * @property {boolean} hasSpread True when a spread or attribute-position expression may add attributes.
 * @property {boolean} opaque True for React components and other tags whose output is unknown.
 * @property {TemplateKind} source
 * @property {number} offset Absolute source offset of the start tag.
 * @property {number} line 1-based line.
 * @property {number} column 1-based column.
 * @property {Array<[number, number]>} tagNameRanges Absolute ranges of the tag name in the start and end tags.
 *
 * @typedef {object} TemplateRoot
 * @property {TemplateKind} kind
 * @property {'document' | 'fragment' | 'unknown'} context Whether root elements have a known parent.
 * @property {ParsedElement[]} elements
 *
 * @typedef {object} StyleDeclaration
 * @property {string} property Lowercase property name (custom properties keep their case).
 * @property {string} value
 * @property {boolean} important
 * @property {string | null} selector Full selector for stylesheet rules, `null` for inline styles.
 * @property {ParsedElement | null} element Owner element for inline `style` attributes.
 * @property {'stylesheet' | 'style-attribute' | 'style-element' | 'lit-css' | 'jsx-style'} origin
 * @property {number} offset
 * @property {number} line
 * @property {number} column
 * @property {number} valueOffset Absolute offset of the value start.
 *
 * @typedef {object} PackageDependency
 * @property {string} name
 * @property {string} version
 * @property {string} field `dependencies`, `devDependencies`, ...
 * @property {number} offset
 * @property {number} line
 * @property {number} column
 *
 * @typedef {object} SourceDocument
 * @property {string} filename
 * @property {string} lang
 * @property {string} source
 * @property {TemplateRoot[]} templates
 * @property {StyleDeclaration[]} styles
 * @property {PackageDependency[]} dependencies
 * @property {Array<{ message: string, line: number, column: number }>} parseErrors
 * @property {(offset: number) => { offset: number, line: number, column: number }} locate Maps an absolute offset to a 1-based line and column.
 *
 * @typedef {object} Fix
 * @property {[number, number]} range Absolute source range.
 * @property {string} text Replacement text.
 *
 * @typedef {object} Report
 * @property {{ offset: number, line: number, column: number }} at Location (any IR node works).
 * @property {string} message
 * @property {string} [suggestion] Human and agent readable hint.
 * @property {Fix[]} [fix] Safe autofix.
 * @property {Fix[]} [suggestFix] Fix applied only on request (ESLint suggestion).
 */

/**
 * Creates a `ParsedElement` with defaults for every field.
 *
 * @param {Partial<ParsedElement> & { tagName: string }} init Tag name and any fields to override.
 * @returns {ParsedElement} New element.
 */
export function createElement(init) {
  return {
    rawTagName: init.tagName,
    attributes: new Map(),
    children: [],
    parent: null,
    hasTextContent: false,
    hasDynamicContent: false,
    hasSpread: false,
    opaque: false,
    source: 'html',
    offset: 0,
    line: 1,
    column: 1,
    tagNameRanges: [],
    ...init,
  };
}

/**
 * Creates an empty `SourceDocument`.
 *
 * @param {{ filename: string, lang: string, source: string }} init File name, language, and source text.
 * @returns {SourceDocument} Document with no templates, styles, dependencies, or parse errors.
 */
export function createDocument({ filename, lang, source }) {
  return {
    filename,
    lang,
    source,
    templates: [],
    styles: [],
    dependencies: [],
    parseErrors: [],
    locate: createLineIndex(source),
  };
}
