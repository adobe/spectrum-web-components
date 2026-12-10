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
 * Checks that the dev-mode warning codes and invariant codes match the "Dev
 * mode warnings" guide, so every code a warning prints links to a section:
 *
 * - every `SWCWarningCode` (`core/utils/warning-codes.ts`) and every
 *   `InvariantCode` (`core/utils/dev-invariants.ts`) has a `### <CODE>`
 *   heading in `.storybook/guides/dev-mode/dev-mode-warnings.mdx`;
 * - every such heading names a declared code;
 * - every `code: 'SWC-...'` literal in gen2 source is a declared code (calls
 *   to `window.__swc.warn` aren't type-checked against the list).
 *
 * Usage:
 *   node scripts/check-warning-codes.js
 */

import { globSync } from 'glob';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { REPO_ROOT, SWC_DIR } from './manifest.js';

const CORE_DIR = path.resolve(SWC_DIR, '../core');
const GUIDE = '.storybook/guides/dev-mode/dev-mode-warnings.mdx';

/**
 * The string members of a TypeScript union type alias.
 *
 * @param {string} source - The TypeScript source.
 * @param {string} name - The type alias name.
 * @returns {string[]} The members, in source order.
 */
export function unionMembers(source, name) {
  const match = source.match(new RegExp(`export type ${name} =([^;]*);`, 'm'));
  if (!match) {
    throw new Error(`check-warning-codes: type ${name} not found.`);
  }
  return [...match[1].matchAll(/'([^']+)'/g)].map(([, code]) => code);
}

/**
 * Compares the declared codes with the guide headings and the codes used in
 * source.
 *
 * @param {{ codes: string[], guide: string, used: Map<string, string[]> }} input
 *   The declared codes, the guide MDX, and file -> codes used in it.
 * @returns {string[]} One message per problem.
 */
export function checkWarningCodes({ codes, guide, used }) {
  const problems = [];
  const declared = new Set(codes);
  const headings = new Set(
    [...guide.matchAll(/^### ((?:SWC|INV)-[A-Z0-9-]+)\s*$/gm)].map(
      ([, code]) => code
    )
  );
  for (const code of declared) {
    if (!headings.has(code)) {
      problems.push(
        `${code} has no "### ${code}" section in ${GUIDE}, so its docs link doesn't resolve.`
      );
    }
  }
  for (const code of headings) {
    if (!declared.has(code)) {
      problems.push(
        `${GUIDE} has a "### ${code}" section, but ${code} isn't a declared warning or invariant code.`
      );
    }
  }
  for (const [file, fileCodes] of used) {
    for (const code of fileCodes) {
      if (!declared.has(code)) {
        problems.push(
          `${file} uses the warning code ${code}, which isn't in SWCWarningCode (core/utils/warning-codes.ts).`
        );
      }
    }
  }
  return problems;
}

function readInput() {
  const read = (file) => readFileSync(file, 'utf-8');
  const codes = [
    ...unionMembers(
      read(path.join(CORE_DIR, 'utils/warning-codes.ts')),
      'SWCWarningCode'
    ),
    ...unionMembers(
      read(path.join(CORE_DIR, 'utils/dev-invariants.ts')),
      'InvariantCode'
    ),
  ];
  const files = [
    ...globSync('**/*.ts', { cwd: CORE_DIR, absolute: true }),
    ...globSync('{components,patterns}/**/*.ts', {
      cwd: SWC_DIR,
      absolute: true,
    }),
  ].filter((file) => !/[/\\](node_modules|dist)[/\\]/.test(file));
  const used = new Map();
  for (const file of files) {
    const fileCodes = [
      ...read(file).matchAll(/\bcode:\s*'(SWC-[A-Z0-9-]+)'/g),
    ].map(([, code]) => code);
    if (fileCodes.length) {
      used.set(path.relative(REPO_ROOT, file), fileCodes);
    }
  }
  return { codes, guide: read(path.join(SWC_DIR, GUIDE)), used };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const input = readInput();
  const problems = checkWarningCodes(input);
  if (problems.length) {
    console.error(
      `check-warning-codes: ${problems.length} problem(s):\n${problems.map((problem) => `  - ${problem}`).join('\n')}`
    );
    process.exit(1);
  }
  console.log(
    `check-warning-codes: ${input.codes.length} codes match the dev mode warnings guide.`
  );
}
