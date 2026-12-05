#!/usr/bin/env node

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
 * Post-edit validation hook for Spectrum Web Components.
 *
 * Runs `@adobe/swc-lint` on a file that a coding agent just edited and reports
 * the diagnostics back to the agent, so that it fixes them on the same turn.
 *
 * Hook mode (reads the harness payload from stdin):
 *   node post-edit-validate.js --format claude    # Claude Code PostToolUse
 *   node post-edit-validate.js --format copilot   # GitHub Copilot CLI postToolUse
 *
 * CLI mode (validates the given files, exit 1 on errors):
 *   node post-edit-validate.js src/index.html src/app.ts
 *
 * Environment:
 *   SWC_HOOK_LINT_MODULE  Module specifier or path to load instead of
 *                         `@adobe/swc-lint`. It must export `validatePaths`
 *                         or `validateTemplate`.
 */

import { Buffer } from 'node:buffer';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, isAbsolute, join, relative, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const LINT_PACKAGE = '@adobe/swc-lint';
const LINT_ENTRIES = [LINT_PACKAGE, `${LINT_PACKAGE}/validate`];

export const VALIDATED_EXTENSIONS = new Set([
  '.css',
  '.htm',
  '.html',
  '.js',
  '.jsx',
  '.md',
  '.mdx',
  '.mjs',
  '.ts',
  '.tsx',
]);

/** Matches `swc-*` and `sp-*` tags, classes, and `--swc-*` custom properties. */
const SWC_MARKUP = /(?<![a-z0-9])(?:swc|sp)-[a-z]/i;

const READ_ONLY_TOOLS =
  /^(?:view|read|grep|glob|ls|list_dir|search|web_fetch|webfetch|websearch)$/i;

const PATH_KEYS = [
  'file_path',
  'filePath',
  'path',
  'target_file',
  'targetFile',
];
const PATH_LIST_KEYS = ['paths', 'files'];
const PATCH_FILE = /^\*\*\* (?:Add|Update) File: (.+)$/gm;
const NOT_FOUND_CODES = new Set([
  'ERR_MODULE_NOT_FOUND',
  'ERR_PACKAGE_PATH_NOT_EXPORTED',
  'MODULE_NOT_FOUND',
]);
const MAX_REPORTED = 20;
const FORMATS = new Set(['claude', 'copilot', 'text']);

const USAGE = `Usage:
  swc-post-edit-validate [--format claude|copilot|text] < hook-payload.json
  swc-post-edit-validate <file> [file...]`;

/**
 * Returns the file paths that a tool call edited. Supports Claude Code
 * (`tool_input.file_path`), GitHub Copilot CLI (`toolArgs.path`, including
 * `toolArgs` sent as a JSON string and `apply_patch` patches), and payloads
 * with a top-level `file_path`.
 */
export function extractEditedPaths(payload) {
  if (!payload || typeof payload !== 'object') {
    return [];
  }
  const found = new Set();

  const visit = (value, depth) => {
    if (value === null || value === undefined || depth > 4) {
      return;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.startsWith('{')) {
        try {
          visit(JSON.parse(trimmed), depth + 1);
        } catch {
          // Not JSON. Fall through to the patch check.
        }
      }
      for (const match of value.matchAll(PATCH_FILE)) {
        found.add(match[1].trim());
      }
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string' && !item.includes('\n')) {
          found.add(item);
        } else {
          visit(item, depth + 1);
        }
      }
      return;
    }
    if (typeof value === 'object') {
      for (const key of PATH_KEYS) {
        if (typeof value[key] === 'string') {
          found.add(value[key]);
        }
      }
      for (const key of PATH_LIST_KEYS) {
        if (Array.isArray(value[key])) {
          visit(value[key], depth + 1);
        }
      }
      for (const nested of Object.values(value)) {
        if (typeof nested === 'string' && nested.includes('*** ')) {
          visit(nested, depth + 1);
        }
      }
    }
  };

  for (const key of ['tool_input', 'toolArgs', 'toolInput', 'tool_args']) {
    visit(payload[key], 0);
  }
  for (const key of PATH_KEYS) {
    if (typeof payload[key] === 'string') {
      found.add(payload[key]);
    }
  }
  return [...found];
}

/** True when the file type is supported and the source mentions SWC markup. */
export function shouldValidate(file, source) {
  return (
    VALIDATED_EXTENSIONS.has(extname(file).toLowerCase()) &&
    SWC_MARKUP.test(source)
  );
}

function isPathLike(specifier) {
  return (
    specifier.startsWith('.') ||
    specifier.startsWith('file:') ||
    isAbsolute(specifier)
  );
}

function pickApi(mod) {
  for (const candidate of [mod, mod?.default]) {
    if (
      candidate &&
      (typeof candidate.validatePaths === 'function' ||
        typeof candidate.validateTemplate === 'function')
    ) {
      return candidate;
    }
  }
  return null;
}

/**
 * Loads the validator. Resolution order: `SWC_HOOK_LINT_MODULE`, then
 * `@adobe/swc-lint` (or its `/validate` entry) from the project in `cwd`, then
 * from this package. Returns `null` when no validator is installed.
 */
export async function loadLinter({
  cwd = process.cwd(),
  specifier = process.env.SWC_HOOK_LINT_MODULE,
} = {}) {
  const candidates = [];
  if (specifier) {
    candidates.push(
      isPathLike(specifier) && !specifier.startsWith('file:')
        ? pathToFileURL(resolve(cwd, specifier)).href
        : specifier
    );
  } else {
    const projectRequire = createRequire(join(cwd, 'package.json'));
    for (const entry of LINT_ENTRIES) {
      try {
        candidates.push(pathToFileURL(projectRequire.resolve(entry)).href);
      } catch {
        // Not resolvable from the project with CommonJS conditions.
      }
    }
    candidates.push(...LINT_ENTRIES);
  }

  for (const candidate of candidates) {
    try {
      const api = pickApi(await import(candidate));
      if (api) {
        return api;
      }
    } catch (error) {
      if (!NOT_FOUND_CODES.has(error?.code)) {
        throw error;
      }
    }
  }
  return null;
}

function normalizeSeverity(severity) {
  if (severity === 2 || /^err/i.test(String(severity ?? 'error'))) {
    return 'error';
  }
  if (severity === 1 || /^warn/i.test(String(severity))) {
    return 'warning';
  }
  return 'info';
}

function isDiagnostic(node) {
  return (
    node &&
    typeof node === 'object' &&
    typeof node.message === 'string' &&
    ('rule' in node || 'ruleId' in node || 'severity' in node)
  );
}

/**
 * Normalizes `@adobe/swc-lint` output to a flat list of diagnostics. Accepts a
 * diagnostics array, `{ diagnostics }`, or ESLint-style
 * `{ results: [{ filePath, messages }] }`.
 */
export function normalizeDiagnostics(result, file) {
  const diagnostics = [];

  const visit = (node, currentFile) => {
    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item, currentFile);
      }
      return;
    }
    if (!node || typeof node !== 'object') {
      return;
    }
    const nodeFile =
      node.file ?? node.filePath ?? node.filename ?? node.path ?? currentFile;
    if (isDiagnostic(node)) {
      diagnostics.push({
        file: nodeFile,
        line: node.line ?? node.location?.line ?? node.loc?.start?.line,
        column: node.column ?? node.location?.column ?? node.loc?.start?.column,
        severity: normalizeSeverity(node.severity),
        rule: node.rule ?? node.ruleId ?? 'swc-lint',
        message: node.message,
        suggestion: node.suggestion ?? node.hint,
        fixable: Boolean(node.fixable ?? node.fix),
      });
      return;
    }
    for (const key of ['diagnostics', 'messages', 'results', 'files']) {
      if (Array.isArray(node[key])) {
        visit(node[key], nodeFile);
      }
    }
  };

  visit(result, file);
  return diagnostics;
}

/** Validates one file with the loaded linter API. */
export async function validateFile(linter, file, { cwd = process.cwd() } = {}) {
  const result =
    typeof linter.validatePaths === 'function'
      ? await linter.validatePaths([file], { cwd })
      : await linter.validateTemplate(readFileSync(file, 'utf8'), {
          cwd,
          filename: file,
          filePath: file,
        });
  return normalizeDiagnostics(result, file);
}

/** Formats diagnostics as a short report that an agent can act on. */
export function formatReport(diagnostics, { cwd = process.cwd() } = {}) {
  const errors = diagnostics.filter((d) => d.severity === 'error').length;
  const warnings = diagnostics.filter((d) => d.severity === 'warning').length;
  const lines = [
    `Spectrum Web Components validation (${LINT_PACKAGE}): ${errors} error(s), ${warnings} warning(s).`,
  ];

  for (const d of diagnostics.slice(0, MAX_REPORTED)) {
    const location = [
      d.file && isAbsolute(d.file) ? relative(cwd, d.file) || d.file : d.file,
      d.line,
      d.column,
    ]
      .filter((part) => part !== undefined && part !== null && part !== '')
      .join(':');
    lines.push(
      `- ${location} ${d.severity} ${d.rule}: ${d.message}${d.fixable ? ' (auto-fixable)' : ''}`
    );
    if (d.suggestion) {
      lines.push(`  Fix: ${d.suggestion}`);
    }
  }
  if (diagnostics.length > MAX_REPORTED) {
    lines.push(`- ...and ${diagnostics.length - MAX_REPORTED} more.`);
  }

  lines.push(
    errors > 0
      ? 'Fix every error before you continue. Look up the exact API with `swc api.get <tag>` (MCP: api_get) instead of guessing, then validate again with `swc api.validate <file>`.'
      : 'Review the warnings and fix them when they apply.'
  );
  return lines.join('\n');
}

function parseArgs(argv) {
  const files = [];
  let format;
  let help = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--format') {
      format = argv[++i];
    } else if (arg.startsWith('--format=')) {
      format = arg.slice('--format='.length);
    } else {
      files.push(arg);
    }
  }
  return { files, format, help };
}

function detectFormat(payload) {
  if (payload?.hook_event_name) {
    return 'claude';
  }
  if (payload?.toolName) {
    return 'copilot';
  }
  return 'text';
}

function hookOutput(format, report, hasErrors) {
  if (format === 'claude') {
    const output = {
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        additionalContext: report,
      },
    };
    if (hasErrors) {
      output.decision = 'block';
      output.reason = report;
    }
    return JSON.stringify(output);
  }
  return JSON.stringify({ additionalContext: report });
}

/**
 * Runs the hook and returns its result instead of writing to the process, so
 * that callers and tests can inspect it.
 *
 * @returns {Promise<{ exitCode: number, stdout: string, stderr: string }>} The
 *   exit code and the text to write to stdout and stderr.
 */
export async function run({
  argv = [],
  stdin = '',
  cwd = process.cwd(),
  env = process.env,
} = {}) {
  const args = parseArgs(argv);
  if (args.help) {
    return { exitCode: 0, stdout: USAGE, stderr: '' };
  }
  if (args.format && !FORMATS.has(args.format)) {
    return {
      exitCode: 2,
      stdout: '',
      stderr: `swc-hooks: unknown format "${args.format}".\n${USAGE}`,
    };
  }

  const cliMode = args.files.length > 0;
  let payload = null;
  let baseDir = cwd;
  let candidates = args.files;

  if (!cliMode) {
    if (!stdin.trim()) {
      return { exitCode: 2, stdout: '', stderr: USAGE };
    }
    try {
      payload = JSON.parse(stdin);
    } catch {
      return {
        exitCode: 0,
        stdout: '',
        stderr: 'swc-hooks: ignored a hook payload that is not valid JSON.',
      };
    }
    const toolName = payload.tool_name ?? payload.toolName ?? '';
    if (READ_ONLY_TOOLS.test(toolName)) {
      return { exitCode: 0, stdout: '', stderr: '' };
    }
    if (typeof payload.cwd === 'string' && payload.cwd) {
      baseDir = payload.cwd;
    }
    candidates = extractEditedPaths(payload);
  }

  const format = args.format ?? (cliMode ? 'text' : detectFormat(payload));
  const hookMode = !cliMode;

  const files = [];
  for (const candidate of candidates) {
    const file = resolve(baseDir, candidate);
    if (!existsSync(file) || !statSync(file).isFile()) {
      continue;
    }
    if (shouldValidate(file, readFileSync(file, 'utf8'))) {
      files.push(file);
    }
  }
  if (files.length === 0) {
    return {
      exitCode: 0,
      stdout: cliMode ? 'No Spectrum Web Components markup to validate.' : '',
      stderr: '',
    };
  }

  let linter;
  try {
    linter = await loadLinter({
      cwd: baseDir,
      specifier: env.SWC_HOOK_LINT_MODULE,
    });
  } catch (error) {
    return {
      exitCode: hookMode ? 0 : 2,
      stdout: '',
      stderr: `swc-hooks: could not load the validator: ${error?.message ?? error}`,
    };
  }
  if (!linter) {
    return {
      exitCode: hookMode ? 0 : 2,
      stdout: '',
      stderr: `swc-hooks: skipped validation because ${LINT_PACKAGE} is not installed. Run \`npm install --save-dev ${LINT_PACKAGE}\`.`,
    };
  }

  const diagnostics = [];
  try {
    for (const file of files) {
      diagnostics.push(...(await validateFile(linter, file, { cwd: baseDir })));
    }
  } catch (error) {
    return {
      exitCode: hookMode ? 0 : 2,
      stdout: '',
      stderr: `swc-hooks: validation failed: ${error?.message ?? error}`,
    };
  }

  const reportable = diagnostics.filter((d) => d.severity !== 'info');
  const hasErrors = reportable.some((d) => d.severity === 'error');
  if (reportable.length === 0) {
    return {
      exitCode: 0,
      stdout:
        format === 'text'
          ? `No Spectrum Web Components issues in ${files.length} file(s).`
          : '',
      stderr: '',
    };
  }

  const report = formatReport(reportable, { cwd: baseDir });
  if (format === 'text') {
    return { exitCode: hasErrors ? 1 : 0, stdout: report, stderr: '' };
  }
  return {
    exitCode: 0,
    stdout: hookOutput(format, report, hasErrors),
    stderr: '',
  };
}

async function readStdin() {
  if (process.stdin.isTTY) {
    return '';
  }
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function isMainModule() {
  try {
    return (
      realpathSync(process.argv[1]) ===
      realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return false;
  }
}

if (isMainModule()) {
  const argv = process.argv.slice(2);
  const { files, help } = parseArgs(argv);
  const stdin = files.length > 0 || help ? '' : await readStdin();
  const { exitCode, stdout, stderr } = await run({ argv, stdin });
  if (stdout) {
    process.stdout.write(`${stdout}\n`);
  }
  if (stderr) {
    process.stderr.write(`${stderr}\n`);
  }
  process.exitCode = exitCode;
}
