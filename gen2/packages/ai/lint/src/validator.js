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

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { langFromFilename, parseDocument } from './adapters/index.js';
import { runRule } from './core/rule-factory.js';
import { loadDescriptors } from './descriptors/index.js';
import { getPresetRules, ruleDefinitions } from './rules/index.js';

/**
 * @typedef {import('./core/rule-factory.js').Diagnostic} Diagnostic
 * @typedef {'off' | 'warn' | 'error' | 0 | 1 | 2} SeverityInput
 *
 * @typedef {object} ValidateOptions
 * @property {string} [lang] `html` (default), `lit`/`js`, `jsx`, `ts`, `tsx`, `css`, `markdown`/`md`, `mdx`, `json`. Inferred from `filename` when omitted.
 * @property {string} [filename]
 * @property {'recommended' | 'strict' | 'migration'} [preset]
 * @property {Record<string, SeverityInput | [SeverityInput, object]>} [rules] Per-rule overrides (`swc/` prefix optional).
 * @property {string} [rootDir] Project root, used to find `@adobe/spectrum-wc` metadata.
 * @property {string} [cemPath] Explicit `custom-elements.json`.
 * @property {string} [tokensDir] Directory with the token `.css` files.
 *
 * @typedef {object} ValidationResult
 * @property {boolean} ok True when there are no errors.
 * @property {{ errors: number, warnings: number, fixable: number }} summary
 * @property {Diagnostic[]} diagnostics Sorted by position.
 */

const SEVERITIES = {
  0: 'off',
  1: 'warn',
  2: 'error',
  off: 'off',
  warn: 'warn',
  error: 'error',
};

/**
 * Validates one template, stylesheet, Markdown file, or `package.json`.
 *
 * @param {string} content Source text to validate.
 * @param {ValidateOptions} [options] Language, preset, rule overrides, and metadata locations.
 * @returns {ValidationResult} The `ok` flag, counts, and diagnostics sorted by position.
 */
export function validateTemplate(content, options = {}) {
  const {
    preset = 'recommended',
    filename,
    rootDir,
    cemPath,
    tokensDir,
  } = options;
  const lang = options.lang ?? langFromFilename(filename) ?? 'html';
  const doc = parseDocument(String(content), {
    lang,
    filename: filename ?? `template.${lang}`,
  });
  const descriptors = loadDescriptors({ rootDir, cemPath, tokensDir });
  const config = resolveRules(preset, options.rules);

  /** @type {Diagnostic[]} */
  const diagnostics = doc.parseErrors.map((error) => ({
    rule: 'swc/parse-error',
    severity: 'error',
    message: error.message,
    line: error.line,
    column: error.column,
    offset: error.offset ?? 0,
    suggestion: undefined,
    fixable: false,
  }));

  for (const [name, { severity, options: ruleOptions }] of Object.entries(
    config
  )) {
    if (severity === 'off') {
      continue;
    }
    for (const diagnostic of runRule(
      ruleDefinitions[name],
      doc,
      descriptors,
      ruleOptions
    )) {
      diagnostics.push({
        ...diagnostic,
        severity: severity === 'error' ? 'error' : 'warning',
      });
    }
  }

  diagnostics.sort(
    (a, b) => a.offset - b.offset || a.rule.localeCompare(b.rule)
  );
  return {
    ok: !diagnostics.some((d) => d.severity === 'error'),
    summary: summarize(diagnostics),
    diagnostics,
  };
}

/**
 * @param {string} preset Preset name.
 * @param {ValidateOptions['rules']} overrides Per-rule severity overrides.
 * @returns {Record<string, { severity: 'off' | 'warn' | 'error', options: object }>} Severity and options for each rule, keyed by rule name without the `swc/` prefix.
 */
function resolveRules(preset, overrides = {}) {
  /** @type {Record<string, { severity: 'off' | 'warn' | 'error', options: object }>} */
  const config = {};
  for (const [id, severity] of Object.entries(getPresetRules(preset))) {
    config[id.slice('swc/'.length)] = { severity, options: {} };
  }
  for (const [id, value] of Object.entries(overrides)) {
    const name = id.replace(/^swc\//, '');
    if (!ruleDefinitions[name]) {
      throw new TypeError(`Unknown rule "${id}".`);
    }
    const [severity, ruleOptions] = Array.isArray(value) ? value : [value, {}];
    const normalized = SEVERITIES[severity];
    if (!normalized) {
      throw new TypeError(`Invalid severity "${severity}" for rule "${id}".`);
    }
    config[name] = { severity: normalized, options: ruleOptions ?? {} };
  }
  return config;
}

function summarize(diagnostics) {
  return {
    errors: diagnostics.filter((d) => d.severity === 'error').length,
    warnings: diagnostics.filter((d) => d.severity === 'warning').length,
    fixable: diagnostics.filter((d) => d.fixable).length,
  };
}

/**
 * Applies the safe autofixes of a validation result (and, optionally, the
 * suggested fixes). Overlapping fixes after the first are skipped; run
 * `validateTemplate` again to pick them up.
 *
 * @param {string} content Source text that was validated.
 * @param {Diagnostic[]} diagnostics Diagnostics from `validateTemplate`.
 * @param {{ includeSuggestions?: boolean }} [options] Set `includeSuggestions` to also apply suggested fixes.
 * @returns {string} Source text with the fixes applied.
 */
export function applyFixes(content, diagnostics, options = {}) {
  const fixes = diagnostics
    .flatMap((d) => [
      ...(d.fix ?? []),
      ...(options.includeSuggestions ? (d.suggestedFix ?? []) : []),
    ])
    .sort((a, b) => a.range[0] - b.range[0]);
  let output = '';
  let cursor = 0;
  for (const fix of fixes) {
    if (fix.range[0] < cursor) {
      continue;
    }
    output += content.slice(cursor, fix.range[0]) + fix.text;
    cursor = fix.range[1];
  }
  return output + content.slice(cursor);
}

const SKIPPED_DIRECTORIES = new Set(['node_modules', '.git']);

/**
 * @typedef {ValidateOptions & {
 *   maxFiles?: number,
 *   maxFileSize?: number,
 * }} ValidatePathsOptions
 *
 * @typedef {object} PathsResult
 * @property {boolean} ok
 * @property {{ files: number, errors: number, warnings: number, fixable: number, truncated: boolean, skipped: string[] }} summary
 * @property {Array<ValidationResult & { filename: string }>} results Files with at least one diagnostic.
 * @property {Array<Diagnostic & { filename: string }>} diagnostics Every diagnostic, with its file.
 */

/**
 * Validates files, directories, and glob patterns. Directories are walked
 * recursively; `node_modules` and `.git` are always skipped.
 *
 * @param {string | string[]} paths Files, directories, or glob patterns.
 * @param {ValidatePathsOptions} [options] Validation options and file limits.
 * @returns {Promise<PathsResult>} Combined summary, per-file results, and every diagnostic.
 */
export async function validatePaths(paths, options = {}) {
  const {
    maxFiles = 2000,
    maxFileSize = 1024 * 1024,
    ...validateOptions
  } = options;
  const rootDir = path.resolve(options.rootDir ?? process.cwd());
  const files = new Set();
  const skipped = [];
  let truncated = false;

  const add = (file) => {
    if (!isSupportedFile(file)) {
      return;
    }
    if (files.size >= maxFiles) {
      truncated = true;
      return;
    }
    files.add(path.resolve(file));
  };

  for (const entry of [paths].flat()) {
    const absolute = path.resolve(rootDir, entry);
    if (/[*?[\]{}]/.test(entry)) {
      if (typeof fs.promises.glob !== 'function') {
        throw new Error(
          'Glob patterns need Node.js 22 or later. Pass files or directories instead.'
        );
      }
      for await (const match of fs.promises.glob(entry, {
        cwd: rootDir,
        exclude: (name) => SKIPPED_DIRECTORIES.has(path.basename(name)),
      })) {
        add(path.resolve(rootDir, match));
      }
      continue;
    }
    const stat = await fs.promises.stat(absolute).catch(() => null);
    if (!stat) {
      skipped.push(entry);
    } else if (stat.isDirectory()) {
      for await (const file of walkDirectory(absolute)) {
        add(file);
        if (truncated) {
          break;
        }
      }
    } else {
      add(absolute);
    }
  }

  const results = [];
  const diagnostics = [];
  const summary = {
    files: 0,
    errors: 0,
    warnings: 0,
    fixable: 0,
    truncated,
    skipped,
  };
  for (const file of [...files].sort()) {
    const stat = await fs.promises.stat(file);
    if (stat.size > maxFileSize) {
      skipped.push(path.relative(rootDir, file));
      continue;
    }
    const content = await fs.promises.readFile(file, 'utf8');
    const filename = path.relative(rootDir, file) || path.basename(file);
    const result = validateTemplate(content, {
      ...validateOptions,
      rootDir,
      filename,
      lang: undefined,
    });
    summary.files++;
    summary.errors += result.summary.errors;
    summary.warnings += result.summary.warnings;
    summary.fixable += result.summary.fixable;
    if (result.diagnostics.length) {
      results.push({ filename, ...result });
      diagnostics.push(...result.diagnostics.map((d) => ({ filename, ...d })));
    }
  }
  return { ok: summary.errors === 0, summary, results, diagnostics };
}

function isSupportedFile(file) {
  const base = path.basename(file);
  if (base === 'package.json') {
    return true;
  }
  const lang = langFromFilename(file);
  return Boolean(lang && lang !== 'json');
}

async function* walkDirectory(directory) {
  const entries = await fs.promises.readdir(directory, { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (SKIPPED_DIRECTORIES.has(entry.name)) {
      continue;
    }
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* walkDirectory(full);
    } else if (entry.isFile()) {
      yield full;
    }
  }
}
