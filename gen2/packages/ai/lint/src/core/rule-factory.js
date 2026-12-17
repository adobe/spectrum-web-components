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

import {
  addScriptAst,
  langFromFilename,
  parseDocument,
} from '../adapters/index.js';
import { loadDescriptors } from '../descriptors/index.js';
import { createDocument } from './types.js';
import { walkDocument } from './walker.js';

/**
 * @typedef {import('./types.js').SourceDocument} SourceDocument
 * @typedef {import('./types.js').Report} Report
 * @typedef {import('./types.js').Fix} Fix
 * @typedef {import('../descriptors/index.js').DescriptorSet} DescriptorSet
 * @typedef {'off' | 'warn' | 'error'} Severity
 *
 * @typedef {object} RuleMeta
 * @property {'problem' | 'suggestion' | 'layout'} type
 * @property {string} description
 * @property {'starter' | 'anti-hallucination' | 'anti-visual-drift' | 'composition' | 'migration'} category
 * @property {{ recommended: Severity, strict: Severity, migration: Severity }} presets
 * @property {boolean} [fixable] Some reports carry a safe autofix.
 * @property {boolean} [hasSuggestions] Some reports carry a suggestion fix.
 * @property {object[]} [schema] JSON schema for rule options.
 *
 * @typedef {object} RuleContext
 * @property {SourceDocument} doc
 * @property {DescriptorSet} descriptors
 * @property {Record<string, any>} options
 * @property {(report: Report) => void} report
 * @property {(visitor: Parameters<typeof walkDocument>[1]) => void} walk Recursive walk over every template.
 *
 * @typedef {object} RuleDefinition
 * @property {string} name
 * @property {RuleMeta} meta
 * @property {(context: RuleContext) => void} check
 *
 * @typedef {object} Diagnostic
 * @property {string} rule Rule id, for example `swc/no-unknown-tags`.
 * @property {'error' | 'warning'} severity
 * @property {string} message
 * @property {number} line 1-based.
 * @property {number} column 1-based.
 * @property {number} offset 0-based absolute offset.
 * @property {string | undefined} suggestion
 * @property {boolean} fixable True when `fix` is a safe autofix.
 * @property {Fix[]} [fix]
 * @property {Fix[]} [suggestedFix] Fix to apply only when the suggestion is accepted.
 */

export const PLUGIN_PREFIX = 'swc';
export const DOCS_URL =
  'https://github.com/adobe/spectrum-web-components/tree/main/gen2/packages/ai/lint#rules';

/**
 * Declares a rule. The same definition runs in ESLint and in the
 * programmatic validator.
 *
 * @param {RuleDefinition} definition Rule name, metadata, and check function.
 * @returns {Readonly<RuleDefinition>} Frozen rule definition.
 */
export function defineRule(definition) {
  return Object.freeze(definition);
}

/**
 * Runs one rule against a parsed document.
 *
 * @param {RuleDefinition} rule Rule to run.
 * @param {SourceDocument} doc Parsed document to check.
 * @param {DescriptorSet} descriptors Component, token, and migration metadata.
 * @param {Record<string, any>} [options] Rule options.
 * @returns {Omit<Diagnostic, 'severity'>[]} Deduplicated diagnostics without severity.
 */
export function runRule(rule, doc, descriptors, options = {}) {
  /** @type {Omit<Diagnostic, 'severity'>[]} */
  const diagnostics = [];
  const seen = new Set();
  rule.check({
    doc,
    descriptors,
    options,
    walk: (visitor) => walkDocument(doc, visitor),
    report(report) {
      const position = doc.locate(report.at.offset);
      const key = `${position.offset}:${report.message}`;
      if (seen.has(key)) {
        return;
      }
      seen.add(key);
      diagnostics.push({
        rule: `${PLUGIN_PREFIX}/${rule.name}`,
        message: report.message,
        line: position.line,
        column: position.column,
        offset: position.offset,
        suggestion: report.suggestion,
        fixable: Boolean(report.fix?.length),
        ...(report.fix?.length ? { fix: report.fix } : {}),
        ...(report.suggestFix?.length
          ? { suggestedFix: report.suggestFix }
          : {}),
      });
    },
  });
  return diagnostics;
}

/** First line of the virtual JS file the ESLint processor creates. */
export const VIRTUAL_PREFIX =
  '/* @adobe/swc-lint virtual source */\nexport default ';

const VIRTUAL_LANGS = new Set(['html', 'css', 'markdown', 'mdx', 'json']);

/** @type {WeakMap<object, SourceDocument>} */
const documentCache = new WeakMap();

/**
 * Builds (once per file) the document ESLint rules share.
 *
 * @param {any} context ESLint rule context.
 * @returns {SourceDocument} Parsed document for the current file.
 */
function getEslintDocument(context) {
  const sourceCode = context.sourceCode ?? context.getSourceCode();
  const cached = documentCache.get(sourceCode);
  if (cached) {
    return cached;
  }
  const physicalFilename = context.physicalFilename ?? context.filename;
  const physicalLang = langFromFilename(physicalFilename);
  let doc;
  const declaration = sourceCode.ast.body?.[0]?.declaration;
  if (
    physicalLang &&
    VIRTUAL_LANGS.has(physicalLang) &&
    sourceCode.text.startsWith(VIRTUAL_PREFIX) &&
    declaration?.type === 'Literal'
  ) {
    doc = parseDocument(String(declaration.value), {
      lang: physicalLang,
      filename: physicalFilename,
    });
  } else {
    doc = createDocument({
      filename: context.filename,
      lang: langFromFilename(context.filename) ?? 'js',
      source: sourceCode.text,
    });
    addScriptAst(doc, sourceCode.ast);
  }
  documentCache.set(sourceCode, doc);
  return doc;
}

/**
 * Wraps a rule definition as an ESLint 9+ `RuleModule`.
 *
 * Settings: `settings.swc = { cemPath, tokensDir, rootDir }` overrides
 * where descriptors are loaded from.
 *
 * @param {RuleDefinition} rule Rule definition to wrap.
 * @returns {import('eslint').Rule.RuleModule} ESLint rule module.
 */
export function createEslintRule(rule) {
  return {
    meta: {
      type: rule.meta.type,
      docs: {
        description: rule.meta.description,
        recommended: rule.meta.presets.recommended !== 'off',
        url: `${DOCS_URL}`,
      },
      ...(rule.meta.fixable ? { fixable: 'code' } : {}),
      ...(rule.meta.hasSuggestions ? { hasSuggestions: true } : {}),
      schema: rule.meta.schema ?? [],
    },
    create(context) {
      return {
        Program() {
          const doc = getEslintDocument(context);
          const settings = context.settings?.swc ?? {};
          const descriptors = loadDescriptors({
            rootDir: settings.rootDir ?? context.cwd,
            cemPath: settings.cemPath,
            tokensDir: settings.tokensDir,
          });
          const diagnostics = runRule(
            rule,
            doc,
            descriptors,
            context.options?.[0] ?? {}
          );
          for (const diagnostic of diagnostics) {
            const toFixer = (fixes) => (fixer) =>
              fixes.map((fix) => fixer.replaceTextRange(fix.range, fix.text));
            context.report({
              loc: {
                start: { line: diagnostic.line, column: diagnostic.column - 1 },
                end: { line: diagnostic.line, column: diagnostic.column },
              },
              message: diagnostic.suggestion
                ? `${diagnostic.message} ${diagnostic.suggestion}`
                : diagnostic.message,
              ...(diagnostic.fix && rule.meta.fixable
                ? { fix: toFixer(diagnostic.fix) }
                : {}),
              ...(diagnostic.suggestedFix && rule.meta.hasSuggestions
                ? {
                    suggest: [
                      {
                        desc:
                          diagnostic.suggestion ?? 'Apply the suggested fix.',
                        fix: toFixer(diagnostic.suggestedFix),
                      },
                    ],
                  }
                : {}),
            });
          }
        },
      };
    },
  };
}

/**
 * Replaces a tag name in the start and end tags. Keeps PascalCase for JSX
 * React wrappers (`<SwcBtn>` becomes `<SwcButton>`).
 *
 * @param {import('./types.js').ParsedElement} element Element to rename.
 * @param {string} tagName New kebab-case tag name.
 * @returns {Fix[] | undefined} Fixes for the start and end tag names, or `undefined` when a safe rename is not possible.
 */
export function renameTagFix(element, tagName) {
  if (!element.tagNameRanges.length || element.rawTagName.includes('.')) {
    return undefined;
  }
  const text = /^[A-Z]/.test(element.rawTagName)
    ? tagName.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase())
    : tagName;
  return element.tagNameRanges.map((range) => ({ range, text }));
}
