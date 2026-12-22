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
 * One command that proves a gen2 change is correct, with the same settings CI
 * uses.
 *
 *   yarn verify:changed   Fast gate for the files changed since the base:
 *                         ESLint, Stylelint, and Prettier on changed files,
 *                         type-check, `yarn validate`, the CEM when it is
 *                         missing or stale, Vitest on related tests, and the
 *                         Node tool suites that cover changed tool files.
 *   yarn verify           The full gen2 gate: whole-repo lint (gen1
 *                         excluded; warnings fail only in files changed since
 *                         the base), type-check, `yarn validate`, Knip, jscpd,
 *                         the whole gen2 Vitest suite, and every tool suite.
 *
 * Options:
 *   --changed         Run the changed-files gate (default: full gate).
 *   --base <ref>      Compare against the merge base of <ref> and HEAD.
 *                     Default: the merge base with origin/main, or main.
 *                     Without either, --changed fails and the full gate
 *                     treats no file as changed.
 *   --json            Print one JSON object on stdout and nothing else.
 *   --only <a,b>      Run only these checks.
 *   --skip <a,b>      Skip these checks.
 *   --help            Show this help.
 *
 * Checks: eslint, stylelint, prettier, typecheck, lit, validate, ai, knip,
 * duplication, tools, cem, tests.
 *
 * Exit code: 0 when every check passes or is skipped, 1 otherwise.
 */

import { execFileSync, spawn } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { cemState } from '../gen2/packages/swc/.storybook/scripts/ensure-cem.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SWC = path.join(ROOT, 'gen2/packages/swc');
const VITEST_JSON = path.join(SWC, 'test-results/verify-vitest.json');
const BIN = (name) => path.join(ROOT, 'node_modules/.bin', name);

export const CHECK_NAMES = [
  'eslint',
  'stylelint',
  'prettier',
  'typecheck',
  'lit',
  'validate',
  'ai',
  'knip',
  'duplication',
  'tools',
  'cem',
  'tests',
];

const ESLINT_EXTENSIONS = /\.(js|mjs|cjs|ts|tsx|json|md|mdx)$/;
const PRETTIER_EXTENSIONS =
  /\.(js|mjs|cjs|ts|tsx|json|jsonc|css|md|mdx|ya?ml|html)$/;

// Changing any of these can change lint results in files the diff doesn't
// touch, so the changed-files gate lints the whole repo (gen1 excluded).
const LINT_CONFIG_FILES = [
  /^eslint\.config\.js$/,
  /^eslint-suppressions\.json$/,
  /^stylelint\.config\.js$/,
  /^\.stylelintignore$/,
  /^linters\//,
  /(^|\/)tsconfig[^/]*\.json$/,
];

// The same for Prettier, which only depends on its own config.
const PRETTIER_CONFIG_FILES = [/^\.prettierrc\.yaml$/, /^\.prettierignore$/];

// Files that every gen2 test depends on. A change here runs the whole suite.
const TEST_INFRA_FILES = [
  /^gen2\/packages\/swc\/\.storybook\//,
  /^gen2\/packages\/swc\/(vitest|vite)\.config\./,
  /^gen2\/packages\/swc\/cem\.config\.js$/,
  /^gen2\/packages\/[^/]+\/package\.json$/,
  /^package\.json$/,
  /^yarn\.lock$/,
];

// Files that the gen2 Vitest project can import.
const GEN2_RUNTIME_FILES =
  /^gen2\/(packages\/(core|swc|icons)\/|test\/helpers\/)(?!.*\/node_modules\/).*\.(ts|tsx|js|mjs|css|mdx)$/;

// Node and Vitest suites outside the gen2 browser project. `paths` decides
// which suites the changed-files gate runs; the full gate runs all of them.
export const TOOL_SUITES = [
  {
    name: 'test-helpers',
    paths: [/^gen2\/test\/helpers\//],
    command: ['yarn', 'test:helper'],
  },
  {
    name: 'swc-tokens',
    paths: [/^gen2\/packages\/tools\/swc-tokens\//],
    command: ['yarn', 'workspace', '@adobe/swc-tokens', 'test'],
  },
  {
    name: 'postcss-token',
    paths: [
      /^gen2\/packages\/tools\/postcss-token\//,
      /^gen2\/packages\/tools\/swc-tokens\//,
    ],
    command: ['yarn', 'workspace', '@adobe/postcss-token', 'test'],
  },
  {
    name: 'swc-vscode-token',
    paths: [
      /^gen2\/packages\/tools\/swc-vscode-token\//,
      /^gen2\/packages\/tools\/swc-tokens\//,
    ],
    command: ['yarn', 'workspace', 'swc-vscode-token', 'test'],
  },
  {
    name: 'vite-global-elements-css',
    paths: [/^gen2\/packages\/tools\/vite-global-elements-css\//],
    command: ['yarn', 'workspace', '@adobe/vite-global-elements-css', 'test'],
  },
  {
    name: 'icons-generator',
    paths: [/^gen2\/packages\/icons\/scripts\//],
    command: [
      'node',
      '--test',
      'gen2/packages/icons/scripts/test/generate-workflow-icons.test.mjs',
    ],
  },
  {
    // Node property, model, and kernel tests for core (vitest.unit.config.js).
    name: 'core-unit',
    paths: [
      /^gen2\/packages\/core\//,
      /^gen2\/test\/helpers\/unit\//,
      /^gen2\/packages\/swc\/(vitest\.unit\.config\.js|utils\/fast-check)/,
    ],
    command: ['yarn', 'workspace', '@adobe/spectrum-wc', 'test:unit'],
  },
  {
    name: 'cem-plugins',
    paths: [
      /^gen2\/packages\/swc\/cem\.config/,
      /^gen2\/packages\/swc\/scripts\//,
    ],
    command: ['yarn', 'workspace', '@adobe/spectrum-wc', 'test:cem'],
  },
  {
    name: 'linters',
    paths: [/^linters\//],
    command: ['yarn', 'test:linters'],
  },
  {
    name: 'verify-scripts',
    paths: [
      /^scripts\/(verify|flake-report)/,
      /^gen2\/packages\/swc\/\.storybook\/scripts\/ensure-cem\.mjs$/,
      /^\.github\/renovate\.json$/,
      /^\.circleci\/continue_config\.yml$/,
    ],
    command: ['yarn', 'test:verify'],
  },
];

const HELP = readFileSync(fileURLToPath(import.meta.url), 'utf8')
  .split('/**')[2]
  .split('*/')[0]
  .replace(/^ \* ?/gm, '')
  .trim();

/** Parses command-line arguments. Throws on unknown options. */
export function parseArgs(argv) {
  const options = {
    changed: false,
    base: undefined,
    json: false,
    only: undefined,
    skip: [],
    help: false,
  };
  const list = (value, flag) => {
    if (!value) {
      throw new Error(`${flag} needs a comma-separated list of checks`);
    }
    const names = value.split(',').map((name) => name.trim());
    const unknown = names.filter((name) => !CHECK_NAMES.includes(name));
    if (unknown.length) {
      throw new Error(
        `Unknown check: ${unknown.join(', ')}. Checks: ${CHECK_NAMES.join(', ')}`
      );
    }
    return names;
  };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    const [flag, inline] = arg.split('=', 2);
    const value = () => inline ?? argv[++index];
    switch (flag) {
      case '--changed':
        options.changed = true;
        break;
      case '--base':
        options.base = value();
        if (!options.base) {
          throw new Error('--base needs a git ref');
        }
        break;
      case '--json':
        options.json = true;
        break;
      case '--only':
        options.only = list(value(), '--only');
        break;
      case '--skip':
        options.skip = list(value(), '--skip');
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        throw new Error(`Unknown option: ${arg}. Run with --help.`);
    }
  }
  return options;
}

/**
 * Sorts changed files into the work each check has to do. Deleted files count
 * for the decisions (a deleted lint config lints the whole repo, a deleted gen2
 * module runs every test), but only existing files are passed to commands.
 *
 * @param {string[]} files Repo-relative paths of changed files.
 * @param {(file: string) => boolean} [isPresent] Whether a file still exists.
 */
export function classifyFiles(files, isPresent = () => true) {
  const present = files.filter(isPresent);
  // gen1 (`1st-gen/`) is not linted, as before this script existed.
  const lintable = present.filter((file) => !file.startsWith('1st-gen/'));
  const gen2Runtime = present.filter((file) => GEN2_RUNTIME_FILES.test(file));
  // Related-test mode can't trace the importers of a deleted module.
  const deletedRuntime = files.some(
    (file) => !isPresent(file) && GEN2_RUNTIME_FILES.test(file)
  );
  return {
    // Fail on any error or warning.
    eslintStrict: lintable.filter(
      (file) => ESLINT_EXTENSIONS.test(file) && !file.endsWith('.d.ts')
    ),
    stylelint: lintable.filter((file) => file.endsWith('.css')),
    prettier: lintable.filter((file) => PRETTIER_EXTENSIONS.test(file)),
    wholeLint: files.some((file) =>
      LINT_CONFIG_FILES.some((pattern) => pattern.test(file))
    ),
    wholePrettier: files.some((file) =>
      PRETTIER_CONFIG_FILES.some((pattern) => pattern.test(file))
    ),
    ai: files.some(
      (file) =>
        /^(\.ai|\.github\/instructions|\.cursor\/rules)\//.test(file) ||
        /(^|\/)AGENTS\.md$/.test(file) ||
        file.startsWith('CONTRIBUTOR-DOCS/')
    ),
    gen2Runtime,
    wholeTestSuite:
      deletedRuntime ||
      files.some((file) =>
        TEST_INFRA_FILES.some((pattern) => pattern.test(file))
      ),
    toolSuites: TOOL_SUITES.filter((suite) =>
      files.some((file) => suite.paths.some((pattern) => pattern.test(file)))
    ).map((suite) => suite.name),
    typecheck: files.some(
      (file) =>
        file.startsWith('gen2/') ||
        /(^|\/)tsconfig[^/]*\.json$/.test(file) ||
        file === 'package.json' ||
        file === 'yarn.lock'
    ),
    // A template can break when another element's API changes, so any
    // template-relevant change runs lit-analyzer over all of gen2.
    lit: files.some(
      (file) =>
        /^gen2\/packages\/(core|swc|icons)\/.*\.ts$/.test(file) ||
        /^gen2\/tsconfig[^/]*\.json$/.test(file) ||
        file === 'tsconfig.base.json' ||
        file.startsWith('scripts/lint-lit.') ||
        file === 'package.json' ||
        file === 'yarn.lock'
    ),
  };
}

/**
 * Decides which checks run and why the others are skipped.
 *
 * @returns {Array<{name: string, run: boolean, reason?: string}>} One entry
 *   per check, in run order.
 */
export function planChecks({ changed, only, skip }, classification) {
  const plan = (name, run, reason) => {
    if (only && !only.includes(name)) {
      return { name, run: false, reason: 'not selected (--only)' };
    }
    if (skip.includes(name)) {
      return { name, run: false, reason: 'skipped (--skip)' };
    }
    return run ? { name, run: true } : { name, run: false, reason };
  };
  if (!changed) {
    return CHECK_NAMES.map((name) => plan(name, true));
  }
  const c = classification;
  const runsTests = c.wholeTestSuite || c.gen2Runtime.length > 0;
  const checks = [
    plan(
      'eslint',
      c.wholeLint || c.eslintStrict.length > 0,
      'no changed files that ESLint checks'
    ),
    plan(
      'stylelint',
      c.wholeLint || c.stylelint.length > 0,
      'no changed CSS outside gen1'
    ),
    plan(
      'prettier',
      c.wholePrettier || c.prettier.length > 0,
      'no changed files to format'
    ),
    plan('typecheck', c.typecheck, 'no changed gen2 or TypeScript config'),
    plan('lit', c.lit, 'no changed gen2 core or swc TypeScript'),
    plan('validate', true),
    plan('ai', c.ai, 'no changed AI instructions or contributor docs'),
    plan('knip', false, 'runs in the full gate (yarn verify)'),
    plan('duplication', false, 'runs in the full gate (yarn verify)'),
    plan('tools', c.toolSuites.length > 0, 'no changed tool files'),
    plan('tests', runsTests, 'no changed gen2 source, tests, or stories'),
  ];
  // The CEM is only needed by the tests.
  const tests = checks.find((check) => check.name === 'tests');
  checks.splice(
    checks.length - 1,
    0,
    plan('cem', tests.run, tests.run ? undefined : "tests don't run")
  );
  return checks;
}

/** Parses `tsc --pretty false` output into diagnostics. */
export function parseTsc(output) {
  const diagnostics = [];
  const pattern =
    /^(?<file>[^\s(][^(]*)\((?<line>\d+),(?<column>\d+)\): (?<severity>error|warning) (?<rule>TS\d+): (?<message>.*)$/;
  for (const line of output.split(/\r?\n/)) {
    const match = pattern.exec(line.trim());
    if (match) {
      const { file, line: row, column, severity, rule, message } = match.groups;
      diagnostics.push({
        file: relative(file),
        line: Number(row),
        column: Number(column),
        severity,
        rule,
        message,
      });
    }
  }
  return diagnostics;
}

/** Parses `node scripts/lint-lit.js` output into diagnostics. */
export function parseLitAnalyzer(output) {
  const pattern =
    /^(?<file>[^\s:][^:]*):(?<line>\d+):(?<column>\d+): (?<rule>[\w-]+): (?<message>.*)$/;
  return output
    .split(/\r?\n/)
    .map((line) => pattern.exec(line.trim())?.groups)
    .filter(Boolean)
    .map(({ file, line, column, rule, message }) => ({
      file,
      line: Number(line),
      column: Number(column),
      severity: 'error',
      rule,
      message,
    }));
}

/** Parses `prettier --check` output into diagnostics. */
export function parsePrettier(output) {
  return output
    .split(/\r?\n/)
    .map((line) => /^\[warn\] (?<file>.+)$/.exec(line.trim())?.groups.file)
    .filter(
      (file) =>
        file &&
        !file.startsWith('Code style issues') &&
        !file.includes('Forgot to run Prettier?')
    )
    .map((file) => ({
      file: relative(file),
      severity: 'error',
      rule: 'prettier',
      message: 'File is not formatted. Run `yarn prettier --write <file>`.',
    }));
}

/** Parses ESLint `-f json` output into diagnostics. */
export function parseEslint(json, { strict }) {
  const diagnostics = [];
  for (const result of JSON.parse(json || '[]')) {
    for (const message of result.messages) {
      if (!strict && message.severity !== 2) {
        continue;
      }
      diagnostics.push({
        file: relative(result.filePath),
        line: message.line,
        column: message.column,
        severity: message.severity === 2 ? 'error' : 'warning',
        rule: message.ruleId ?? 'eslint',
        message: message.message,
      });
    }
  }
  return diagnostics;
}

/** Parses Stylelint `-f json` output into diagnostics. */
export function parseStylelint(json) {
  const diagnostics = [];
  for (const result of JSON.parse(json || '[]')) {
    for (const warning of result.warnings ?? []) {
      diagnostics.push({
        file: relative(result.source),
        line: warning.line,
        column: warning.column,
        severity: warning.severity,
        rule: warning.rule,
        message: warning.text,
      });
    }
    for (const option of result.invalidOptionWarnings ?? []) {
      diagnostics.push({
        file: relative(result.source),
        severity: 'error',
        rule: 'stylelint-config',
        message: option.text,
      });
    }
  }
  return diagnostics;
}

/** Parses a Vitest JSON report into one diagnostic per failed test. */
export function parseVitest(json) {
  const diagnostics = [];
  const report = JSON.parse(json);
  for (const file of report.testResults ?? []) {
    const failed = (file.assertionResults ?? []).filter(
      (test) => test.status === 'failed'
    );
    for (const test of failed) {
      diagnostics.push({
        file: relative(file.name),
        line: test.location?.line,
        column: test.location?.column,
        severity: 'error',
        rule: 'vitest',
        message: `${test.fullName}: ${firstLines(test.failureMessages?.[0] ?? '', 6)}`,
      });
    }
    if (!failed.length && file.status === 'failed') {
      diagnostics.push({
        file: relative(file.name),
        severity: 'error',
        rule: 'vitest',
        message: firstLines(file.message || 'Test file failed to run', 6),
      });
    }
  }
  return diagnostics;
}

function relative(file) {
  return path.isAbsolute(file) ? path.relative(ROOT, file) : file;
}

function firstLines(text, count) {
  return text
    .split(/\r?\n/)
    .filter((line) => !/^\s+at /.test(line))
    .slice(0, count)
    .join('\n');
}

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

/**
 * Resolves the base commit to compare with. Throws when `ref`, or by default
 * both origin/main and main, can't be found.
 */
export function resolveBase(ref, runGit = git) {
  const candidates = ref ? [ref] : ['origin/main', 'main'];
  for (const candidate of candidates) {
    try {
      return {
        ref: candidate,
        sha: runGit(['merge-base', candidate, 'HEAD']),
      };
    } catch {
      if (ref) {
        throw new Error(
          `Can't find a merge base for "${ref}". Fetch it first, for example \`git fetch origin main\`.`
        );
      }
    }
  }
  // Comparing with HEAD would drop every committed change from the gate.
  throw new Error(
    "Can't find origin/main or main to compare against. Fetch it with `git fetch origin main`, or pass `--base <ref>`."
  );
}

/**
 * Lists files changed since `sha`, including uncommitted, untracked, and
 * deleted files. Symlinks (the generated `.claude/rules/*.md` links) are left
 * out: Prettier rejects them by name, and their targets are listed themselves.
 */
function changedFiles(sha) {
  const tracked = git(['diff', '--name-only', sha]);
  const untracked = git(['ls-files', '--others', '--exclude-standard']);
  return [
    ...new Set(
      `${tracked}\n${untracked}`
        .split('\n')
        .filter(Boolean)
        .filter(
          (file) =>
            !exists(file) || !lstatSync(path.join(ROOT, file)).isSymbolicLink()
        )
    ),
  ].sort();
}

/**
 * Files that only this clone ignores, through `.git/info/exclude`. Prettier
 * reads `.gitignore` but not that file.
 */
export function locallyExcluded(cwd = ROOT) {
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' });
  const excludeFile = git('rev-parse', '--git-path', 'info/exclude').trim();
  if (!existsSync(path.resolve(cwd, excludeFile))) {
    return [];
  }
  return git(
    'ls-files',
    '-z',
    '--others',
    '--ignored',
    `--exclude-from=${excludeFile}`
  )
    .split('\0')
    .filter(Boolean);
}

/** A Prettier pattern that ignores exactly this file, not what its name matches as a glob. */
export const ignorePattern = (file) =>
  `!${file.replace(/[\\()[\]{}!*?+@|]/g, '\\$&')}`;

const exists = (file) => existsSync(path.join(ROOT, file));

/** Runs a command and resolves with its exit code and output. Never rejects. */
function run(command, { cwd = ROOT, env } = {}) {
  return new Promise((resolve) => {
    const [bin, ...args] = command;
    const childEnv = { ...process.env, NO_COLOR: '1', ...env };
    delete childEnv.FORCE_COLOR;
    const child = spawn(bin, args, {
      cwd,
      env: childEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', (error) =>
      resolve({ code: 127, stdout, stderr: `${stderr}${error.message}` })
    );
    child.on('close', (code) =>
      resolve({
        code: code ?? 1,
        stdout: stripAnsi(stdout),
        stderr: stripAnsi(stderr),
      })
    );
  });
}

function stripAnsi(text) {
  // eslint-disable-next-line no-control-regex -- ANSI color codes start with ESC.
  return text.replace(/\u001b\[[0-9;]*m/g, '');
}

function tail(text, lines = 60) {
  return text.trim().split(/\r?\n/).slice(-lines).join('\n');
}

function display(command) {
  return command
    .map((part) =>
      part.startsWith(ROOT) ? path.relative(ROOT, part) || '.' : part
    )
    .join(' ');
}

/** Builds the runner for each check. Each runner resolves with a result. */
function runners({ changed, classification, base }) {
  const c = classification;
  const lintAll = !changed || c.wholeLint;

  return {
    async eslint() {
      const results = [];
      if (lintAll) {
        const command = [
          BIN('eslint'),
          '.',
          '--ignore-pattern',
          '1st-gen/**',
          '--cache',
          '--no-warn-ignored',
          '-f',
          'json',
        ];
        const { code, stdout, stderr } = await run(command);
        const all = safeParse(() => parseEslint(stdout, { strict: true }));
        if (all === undefined) {
          return crashed(command, code, stdout, stderr);
        }
        results.push({
          command,
          ...wholeRepoLint({ code, all, strict: c.eslintStrict, stderr }),
        });
        return merge(results);
      }
      const command = [
        BIN('eslint'),
        '--cache',
        '--no-warn-ignored',
        '--max-warnings',
        '0',
        '-f',
        'json',
        ...c.eslintStrict,
      ];
      const { code, stdout, stderr } = await run(command);
      const diagnostics = safeParse(() =>
        parseEslint(stdout, { strict: true })
      );
      if (diagnostics === undefined) {
        return crashed(command, code, stdout, stderr);
      }
      results.push({
        command,
        ok: code === 0,
        diagnostics,
        output:
          code === 0 || diagnostics.length
            ? ''
            : `Exit code ${code}\n${stderr}`,
      });
      return merge(results);
    },

    async stylelint() {
      const command = lintAll
        ? [
            BIN('stylelint'),
            '**/*.css',
            '--ignore-pattern',
            '1st-gen/**',
            '--cache',
            '--allow-empty-input',
            '-f',
            'json',
          ]
        : [
            BIN('stylelint'),
            ...c.stylelint,
            '--max-warnings',
            '0',
            '--cache',
            '--allow-empty-input',
            '-f',
            'json',
          ];
      const { code, stdout, stderr } = await run(command);
      const json = [stdout, stderr].find((text) => text.trim().startsWith('['));
      const all = safeParse(() => parseStylelint(json));
      if (all === undefined) {
        return crashed(command, code, stdout, stderr);
      }
      return {
        command,
        ...wholeRepoLint({ code, all, strict: c.stylelint, stderr }),
      };
    },

    async prettier() {
      // The whole repository except gen1, which `lint:prettier` still covers.
      const targets =
        changed && !c.wholePrettier
          ? c.prettier
          : ['.', '!1st-gen/**', ...locallyExcluded().map(ignorePattern)];
      const command = [
        BIN('prettier'),
        '--check',
        '--cache',
        '--ignore-unknown',
        ...targets,
      ];
      const { code, stdout, stderr } = await run(command);
      const output = `${stdout}\n${stderr}`;
      return {
        command,
        ok: code === 0,
        diagnostics: parsePrettier(output),
        output: code === 0 || code === 1 ? '' : output,
      };
    },

    async typecheck() {
      const command = ['yarn', 'type-check:gen2'];
      const { code, stdout, stderr } = await run(command);
      const output = `${stdout}\n${stderr}`;
      return {
        command,
        ok: code === 0,
        diagnostics: parseTsc(output),
        output: code === 0 ? '' : output,
      };
    },

    async lit() {
      const command = ['yarn', 'lint:lit'];
      const { code, stdout, stderr } = await run(command);
      const output = `${stdout}\n${stderr}`;
      return {
        command,
        ok: code === 0,
        diagnostics: parseLitAnalyzer(output),
        output: code === 0 ? '' : output,
      };
    },

    // The API report check compares with the same base as the other checks.
    validate: () =>
      simple(
        ['yarn', 'validate'],
        base ? { env: { API_REPORT_BASE: base.sha } } : undefined
      ),
    ai: () => simple(['yarn', 'lint:ai']),
    knip: () => simple(['yarn', 'lint:knip']),
    duplication: () => simple(['yarn', 'lint:duplication']),

    async tools() {
      const suites = changed
        ? TOOL_SUITES.filter((suite) => c.toolSuites.includes(suite.name))
        : TOOL_SUITES;
      const results = await Promise.all(
        suites.map(async (suite) => {
          const result = await run(suite.command);
          return {
            command: suite.command,
            ok: result.code === 0,
            diagnostics: result.code
              ? [
                  {
                    severity: 'error',
                    rule: suite.name,
                    message: `${suite.name} tests failed. Run \`${display(suite.command)}\`.`,
                  },
                ]
              : [],
            output: result.code ? `${result.stdout}\n${result.stderr}` : '',
          };
        })
      );
      return merge(results);
    },

    async cem() {
      const state = cemState();
      const command = ['yarn', 'workspace', '@adobe/spectrum-wc', 'analyze'];
      if (state === 'fresh') {
        return { command, ok: true, diagnostics: [], note: 'up to date' };
      }
      const result = await simple(command);
      return { ...result, note: `was ${state}` };
    },

    async tests() {
      const whole = !changed || c.wholeTestSuite;
      const command = [
        'yarn',
        'vitest',
        ...(whole ? [] : ['related', '--passWithNoTests']),
        '--run',
        '--project',
        'storybook',
        '--reporter=default',
        '--reporter=json',
        `--outputFile.json=${VITEST_JSON}`,
        ...(whole ? [] : c.gen2Runtime.map((file) => path.join(ROOT, file))),
      ];
      mkdirSync(path.dirname(VITEST_JSON), { recursive: true });
      rmSync(VITEST_JSON, { force: true });
      const { code, stdout, stderr } = await run(command, { cwd: SWC });
      let diagnostics = [];
      if (existsSync(VITEST_JSON)) {
        diagnostics =
          safeParse(() => parseVitest(readFileSync(VITEST_JSON, 'utf8'))) ?? [];
      }
      return {
        command,
        diagnostics,
        ...vitestOutcome({ code, stdout, stderr }),
      };
    },
  };
}

/**
 * Result of an ESLint or Stylelint run: it fails on errors anywhere and on
 * warnings in `strict` (changed) files; other warnings are reported but
 * don't fail. Warnings alone exit 0, so any other exit code (errors, a crash,
 * a missing binary, a killed process) fails, even when the output parsed as
 * empty.
 */
export function wholeRepoLint({ code, all, strict, stderr = '' }) {
  const strictFiles = new Set(strict);
  const diagnostics = all.filter(
    (d) => d.severity === 'error' || strictFiles.has(d.file)
  );
  const warnings = all.length - diagnostics.length;
  return {
    ok: code === 0 && diagnostics.length === 0,
    diagnostics,
    note: warnings
      ? `${warnings} warnings outside changed files (not failing)`
      : undefined,
    output:
      code === 0 || diagnostics.length ? '' : `Exit code ${code}\n${stderr}`,
  };
}

/** Outcome of a Vitest run. Only the exit code decides whether it passed. */
export function vitestOutcome({ code, stdout, stderr }) {
  const ok = code === 0;
  return {
    ok,
    note:
      ok && /No test files found/.test(`${stdout}${stderr}`)
        ? 'no related tests'
        : undefined,
    output: ok ? '' : `${stdout}\n${stderr}`,
  };
}

function safeParse(parse) {
  try {
    return parse();
  } catch {
    return undefined;
  }
}

function crashed(command, code, stdout, stderr) {
  return {
    command,
    ok: false,
    diagnostics: [],
    output: `Exit code ${code}\n${stdout}\n${stderr}`,
  };
}

async function simple(command, options) {
  const { code, stdout, stderr } = await run(command, options);
  return {
    command,
    ok: code === 0,
    diagnostics: [],
    output: code === 0 ? '' : `${stdout}\n${stderr}`,
  };
}

function merge(results) {
  return {
    command: results.flatMap((result, index) =>
      index ? ['&&', ...result.command] : result.command
    ),
    ok: results.every((result) => result.ok),
    diagnostics: results.flatMap((result) => result.diagnostics),
    note: results
      .map((result) => result.note)
      .filter(Boolean)
      .join('; '),
    output: results
      .map((result) => result.output)
      .filter(Boolean)
      .join('\n'),
  };
}

// Static checks run in parallel; the CEM must exist before the tests run.
const PARALLEL = [
  'eslint',
  'stylelint',
  'prettier',
  'typecheck',
  'lit',
  'validate',
  'ai',
  'knip',
  'duplication',
  'tools',
];

function escapeAnnotation(text, property = false) {
  const escaped = String(text)
    .replace(/%/g, '%25')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A');
  return property ? escaped.replace(/:/g, '%3A').replace(/,/g, '%2C') : escaped;
}

function formatDiagnostic(d) {
  const location = d.file
    ? `${d.file}${d.line ? `:${d.line}` : ''}${d.column ? `:${d.column}` : ''}`
    : '';
  return `${location ? `${location}  ` : ''}${d.severity}  ${d.message}${d.rule ? `  (${d.rule})` : ''}`;
}

function seconds(ms) {
  return `${(ms / 1000).toFixed(1)}s`;
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
  if (options.help) {
    console.log(HELP);
    return;
  }

  const started = Date.now();
  const log = options.json ? () => {} : (...args) => console.log(...args);
  let base;
  let files = [];
  try {
    base = resolveBase(options.base);
    files = changedFiles(base.sha);
  } catch (error) {
    // The full gate still runs without a base; it then has no changed files
    // whose warnings fail.
    if (options.changed || options.base) {
      console.error(error.message);
      process.exit(2);
    }
    base = undefined;
  }
  const classification = classifyFiles(files, exists);
  const plan = planChecks(options, classification);
  const checks = runners({ changed: options.changed, classification, base });

  log(
    `${
      options.changed
        ? `verify:changed: ${files.length} changed files since ${base.sha.slice(0, 10)} (merge base with ${base.ref})`
        : 'verify: full gen2 gate'
    }${options.only ? ` (only ${options.only.join(', ')})` : ''}`
  );

  const results = new Map();
  const execute = async ({ name }) => {
    const checkStarted = Date.now();
    const result = await checks[name]();
    const entry = {
      name,
      status: result.ok ? 'pass' : 'fail',
      durationMs: Date.now() - checkStarted,
      command: display(result.command),
      note: result.note || undefined,
      diagnostics: result.diagnostics,
      output: result.ok ? undefined : tail(result.output || '') || undefined,
    };
    results.set(name, entry);
    log(
      `${entry.status === 'pass' ? '✔' : '✖'} ${name.padEnd(12)} ${seconds(entry.durationMs).padStart(7)}${entry.note ? `  ${entry.note}` : ''}`
    );
  };
  const selected = plan.filter((check) => check.run);
  await Promise.all(
    selected.filter((check) => PARALLEL.includes(check.name)).map(execute)
  );
  for (const check of selected.filter(
    (item) => !PARALLEL.includes(item.name)
  )) {
    await execute(check);
  }
  for (const check of plan.filter((item) => !item.run)) {
    results.set(check.name, {
      name: check.name,
      status: 'skip',
      reason: check.reason,
    });
    if (!options.only) {
      log(`- ${check.name.padEnd(12)}    skip  ${check.reason}`);
    }
  }

  const ordered = CHECK_NAMES.map((name) => results.get(name));
  const ok = ordered.every((check) => check.status !== 'fail');
  const summary = {
    ok,
    mode: options.changed ? 'changed' : 'full',
    base: base ? { ref: base.ref, sha: base.sha } : null,
    changedFiles: files,
    durationMs: Date.now() - started,
    checks: ordered,
  };

  if (options.json) {
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  } else {
    for (const check of ordered.filter((item) => item.status === 'fail')) {
      console.log(`\n✖ ${check.name}: ${check.command}`);
      for (const diagnostic of check.diagnostics) {
        console.log(`  ${formatDiagnostic(diagnostic)}`);
      }
      if (!check.diagnostics.length && check.output) {
        console.log(check.output.replace(/^/gm, '  '));
      }
    }
    console.log(
      `\n${ok ? '✔ verify passed' : '✖ verify failed'} in ${seconds(summary.durationMs)}`
    );
  }

  if (process.env.GITHUB_ACTIONS === 'true') {
    for (const check of ordered.filter((item) => item.status === 'fail')) {
      for (const d of check.diagnostics) {
        const properties = [
          d.file && `file=${escapeAnnotation(d.file, true)}`,
          d.line && `line=${d.line}`,
          d.column && `col=${d.column}`,
          `title=${escapeAnnotation(`${check.name}${d.rule ? ` ${d.rule}` : ''}`, true)}`,
        ].filter(Boolean);
        console.error(
          `::error ${properties.join(',')}::${escapeAnnotation(d.message)}`
        );
      }
    }
    if (process.env.GITHUB_STEP_SUMMARY) {
      const rows = ordered.map(
        (check) =>
          `| ${check.name} | ${{ pass: '✅ pass', fail: '❌ fail', skip: '⏭️ skip' }[check.status]} | ${check.durationMs === undefined ? '' : seconds(check.durationMs)} | ${(check.reason ?? check.note ?? (check.diagnostics?.length ? `${check.diagnostics.length} problems` : '')).replace(/\|/g, '\\|')} |`
      );
      appendFileSync(
        process.env.GITHUB_STEP_SUMMARY,
        [
          `### ${summary.mode === 'changed' ? 'yarn verify:changed' : 'yarn verify'}`,
          '',
          '| Check | Result | Time | Details |',
          '| --- | --- | --- | --- |',
          ...rows,
          '',
          'Reproduce locally with the same command. Add `--json` for a machine-readable report.',
          '',
        ].join('\n')
      );
    }
  }

  process.exitCode = ok ? 0 : 1;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
