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
 * Runs lit-analyzer over the gen2 core and swc templates, so template bindings
 * are type-checked like the rest of the code: unknown `swc-*` tags, unknown
 * attributes, properties, and slots, and binding values whose type the element
 * doesn't accept. The rules live in the `ts-lit-plugin` entry of
 * `gen2/tsconfig.json`, which the Lit editor plugin reads too.
 *
 * lit-analyzer 2.0.3 predates Lit 3, where `nothing` is a unique symbol. This
 * wrapper teaches it what Lit 3 does with `nothing`: an attribute or boolean
 * binding removes the attribute, and a property binding sets `undefined`.
 *
 * Its HTML data is dated too: the wrapper adds the WAI-ARIA 1.2 roles (for
 * example `meter`) and accepts autofill token lists in `autocomplete`.
 *
 * To skip one template node on purpose (for example a test that passes an
 * invalid value), put `<!-- @ts-ignore: <reason> -->` before it. Don't use a
 * backtick in the reason: it would end the template literal.
 *
 * Usage:
 *   node scripts/lint-lit.js            # all gen2 core and swc files
 *   node scripts/lint-lit.js <file...>  # only these files (paths from the repo root)
 */

import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GEN2 = path.join(ROOT, 'gen2');
const require = createRequire(import.meta.url);

/** Files lit-analyzer reads, relative to `gen2/`. */
export const DEFAULT_GLOBS = ['packages/{core,swc}/**/!(*.css|*.d).ts'];

const isNothing = (type) =>
  type.kind === 'ES_SYMBOL_UNIQUE' && /^__@nothing@\d+$/.test(type.value);

/**
 * Returns the bound type `typeB` with Lit 3's `nothing` resolved for a binding
 * with the given lit-html modifier (`.`, `?`, `@`, or `''`) to a target of type
 * `typeA`.
 */
export function resolveNothing(typeB, modifier, typeA) {
  const replacement = modifier === '.' ? { kind: 'UNDEFINED' } : null;
  if (isNothing(typeB)) {
    // A binding of only `nothing` removes the attribute, whatever it accepts.
    return replacement ?? typeA;
  }
  if (typeB.kind !== 'UNION' || !typeB.types.some(isNothing)) {
    return typeB;
  }
  const types = typeB.types.flatMap((type) =>
    isNothing(type) ? (replacement ? [replacement] : []) : [type]
  );
  return types.length === 1 ? types[0] : { ...typeB, types };
}

function patchNothing() {
  const bindingTypes = require('lit-analyzer/lib/rules/util/type/extract-binding-types.js');
  const extract = bindingTypes.extractBindingTypes;
  bindingTypes.extractBindingTypes = (assignment, context) => {
    const result = extract(assignment, context);
    return {
      ...result,
      typeB: resolveNothing(
        result.typeB,
        assignment.htmlAttr.modifier,
        result.typeA
      ),
    };
  };
}

/** WAI-ARIA 1.2 roles that lit-analyzer's role list lacks. */
export const ARIA_1_2_ROLES = [
  'blockquote',
  'caption',
  'code',
  'deletion',
  'emphasis',
  'generic',
  'insertion',
  'meter',
  'paragraph',
  'strong',
  'subscript',
  'superscript',
  'time',
];

/**
 * Corrects lit-analyzer's built-in HTML data: the `role` attribute accepts the
 * WAI-ARIA 1.2 roles, and `<input autocomplete>` accepts any autofill token
 * list (`"shipping email"`), not only the single tokens it lists.
 */
function patchHtmlData() {
  const builtIn = require('lit-analyzer/lib/analyze/data/get-built-in-html-collection.js');
  const getCollection = builtIn.getBuiltInHtmlCollection;
  const retype = (attribute, getType) => {
    if (attribute) {
      const original = attribute.getType;
      attribute.getType = () => getType(original());
    }
  };
  builtIn.getBuiltInHtmlCollection = () => {
    const collection = getCollection();
    retype(
      collection.global.attributes.find(({ name }) => name === 'role'),
      (type) =>
        type.kind === 'UNION'
          ? {
              ...type,
              types: [
                ...type.types,
                ...ARIA_1_2_ROLES.map((value) => ({
                  kind: 'STRING_LITERAL',
                  value,
                })),
              ],
            }
          : type
    );
    retype(
      collection.tags
        .find(({ tagName }) => tagName === 'input')
        ?.attributes.find(({ name }) => name === 'autocomplete'),
      () => ({ kind: 'STRING' })
    );
    return collection;
  };
}

async function analyze(globs) {
  const lib = (file) => require(`lit-analyzer/lib/${file}`);
  const { DefaultLitAnalyzerContext } = lib(
    'analyze/default-lit-analyzer-context.js'
  );
  const { LitAnalyzer } = lib('analyze/lit-analyzer.js');
  const { makeConfig } = lib('analyze/lit-analyzer-config.js');
  const { analyzeGlobs } = lib('cli/analyze-globs.js');
  const { readLitAnalyzerConfigFromTsConfig } = lib('cli/compile.js');

  let program;
  const context = new DefaultLitAnalyzerContext({ getProgram: () => program });
  const config = readLitAnalyzerConfigFromTsConfig();
  if (!config) {
    throw new Error(
      'gen2/tsconfig.json has no "ts-lit-plugin" entry, so there are no rules to run.'
    );
  }
  context.updateConfig(makeConfig(config));
  const analyzer = new LitAnalyzer(context);
  const findings = [];
  const files = new Set();
  await analyzeGlobs(
    globs,
    {},
    {
      analyzeSourceFile(file, options) {
        program = options.program;
        const rel = path
          .relative(ROOT, file.fileName)
          .split(path.sep)
          .join('/');
        files.add(rel);
        for (const diagnostic of analyzer.getDiagnosticsInFile(file)) {
          const { line, character } = file.getLineAndCharacterOfPosition(
            diagnostic.location.start
          );
          findings.push({
            file: rel,
            line: line + 1,
            column: character + 1,
            rule: diagnostic.source,
            message: diagnostic.message.replace(/\s+/g, ' ').trim(),
          });
        }
      },
    }
  );
  return { findings, files };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const files = process.argv.slice(2);
  const globs = files.length
    ? files.map((file) => path.relative(GEN2, path.resolve(ROOT, file)))
    : DEFAULT_GLOBS;

  patchNothing();
  patchHtmlData();
  // lit-analyzer reads the nearest tsconfig.json from the working directory;
  // `gen2/tsconfig.json` resolves the packages through their source.
  process.chdir(GEN2);
  const { findings, files: analyzed } = await analyze(globs);
  if (analyzed.size === 0) {
    console.error(
      `lit-analyzer analyzed no files for ${globs.join(', ')}. Check the paths.`
    );
    process.exit(1);
  }
  for (const { file, line, column, rule, message } of findings) {
    console.error(`${file}:${line}:${column}: ${rule}: ${message}`);
  }
  console.log(`${analyzed.size} file(s), ${findings.length} finding(s)`);
  process.exit(findings.length ? 1 : 0);
}
