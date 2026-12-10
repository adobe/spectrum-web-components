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
 * Checks that every `swc-*` tag a component renders in its shadow DOM is
 * covered by its `static dependencies`. `SpectrumElement.define(registry)`
 * defines a component and its dependencies, and a scoped registry doesn't
 * fall back to the global one, so a rendered tag that isn't a dependency
 * stays undefined for scoped-registry consumers. Tests with the global
 * registry don't notice, because another component usually defined the tag.
 *
 * The check parses the `html` and `svg` tagged templates in each component
 * and pattern source file, and in the core components, directives, and
 * mixins they build on (not JSDoc examples or comments), and resolves
 * `dependencies` transitively, through the classes they name, through
 * `...Parent.dependencies` spreads, and through `extends`, including a
 * mixin-wrapped parent such as `extends PendingMixin(ButtonBase)`. A class
 * that doesn't declare `dependencies` inherits its parent's. A tag that a
 * module-level function or a mixin renders counts for every class that calls
 * or applies it. Tags built at runtime (`unsafeStatic`, `literal`) aren't
 * seen.
 *
 * Usage:
 *   node scripts/check-dependencies.js
 */

import { globSync } from 'glob';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import { SWC_DIR } from './manifest.js';

const TEMPLATE_TAGS = new Set(['html', 'svg']);
const SWC_TAG = /<(swc-[a-z0-9-]+)/g;

const staticMember = (node, name) =>
  node.members.find(
    (member) =>
      ts.isPropertyDeclaration(member) &&
      member.modifiers?.some((m) => m.kind === ts.SyntaxKind.StaticKeyword) &&
      member.name.getText() === name
  );

/** The names of the functions called under `node`, by identifier. */
function collectCalls(node, calls) {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
    calls.add(node.expression.text);
  }
  ts.forEachChild(node, (child) => collectCalls(child, calls));
}

/**
 * Splits an `extends` expression such as `PendingMixin(SizedMixin(Base))`
 * into the parent class and the mixins applied to it.
 */
function readHeritage(expression) {
  const mixins = [];
  let current = expression;
  while (current && ts.isCallExpression(current)) {
    if (ts.isIdentifier(current.expression)) {
      mixins.push(current.expression.text);
    }
    current = current.arguments[0];
  }
  return {
    parent: current && ts.isIdentifier(current) ? current.text : undefined,
    mixins,
  };
}

/**
 * The `swc-*` tags in the `html` and `svg` templates under `node`.
 *
 * @param {ts.Node} node - Where to look.
 * @param {Set<string>} tags - Collects the tags.
 */
function collectRenderedTags(node, tags) {
  if (
    ts.isTaggedTemplateExpression(node) &&
    ts.isIdentifier(node.tag) &&
    TEMPLATE_TAGS.has(node.tag.text)
  ) {
    const { template } = node;
    const parts = ts.isNoSubstitutionTemplateLiteral(template)
      ? [template.rawText ?? template.text]
      : [
          template.head.rawText ?? template.head.text,
          ...template.templateSpans.map(
            (span) => span.literal.rawText ?? span.literal.text
          ),
        ];
    for (const part of parts) {
      for (const [, tag] of part.matchAll(SWC_TAG)) {
        tags.add(tag);
      }
    }
  }
  ts.forEachChild(node, (child) => collectRenderedTags(child, tags));
}

/**
 * Reads the components declared in one source file.
 *
 * @param {string} file - The file path, for messages.
 * @param {string} source - The file contents.
 * @returns {Array<{ name: string, file: string, tagName?: string,
 *   dependencies?: string[], parent?: string, rendered: Set<string>,
 *   calls: Set<string> }>}
 *   One entry per class. Identifiers are the imported names, so an
 *   `import { A as B }` alias resolves to `A`. A `...X.dependencies` spread
 *   is listed as `...X`.
 */
export function readComponents(file, source) {
  return readModule(file, source).classes;
}

/**
 * Reads the classes and the module-level functions of one source file.
 *
 * @param {string} file - The file path, for messages.
 * @param {string} source - The file contents.
 * @returns {{ classes: ReturnType<typeof readComponents>,
 *   functions: Map<string, { rendered: Set<string>, calls: Set<string> }> }}
 *   Each function is listed by its name and by `<file>#<name>`.
 */
function readModule(file, source) {
  const sourceFile = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true
  );
  const importedNames = new Map();
  const classes = [];
  const moduleTags = new Set();
  const functions = new Map();
  for (const statement of sourceFile.statements) {
    if (ts.isImportDeclaration(statement)) {
      const bindings = statement.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) {
          importedNames.set(
            element.name.text,
            (element.propertyName ?? element.name).text
          );
        }
      }
      continue;
    }
    if (ts.isClassDeclaration(statement) && statement.name) {
      classes.push(statement);
      continue;
    }
    collectRenderedTags(statement, moduleTags);
    // Render helpers and mixins: `function f() {}` and `const f = () => {}`.
    const declared = ts.isFunctionDeclaration(statement)
      ? [statement]
      : ts.isVariableStatement(statement)
        ? statement.declarationList.declarations
        : [];
    for (const declaration of declared) {
      if (declaration.name && ts.isIdentifier(declaration.name)) {
        const rendered = new Set();
        const calls = new Set();
        collectRenderedTags(declaration, rendered);
        collectCalls(declaration, calls);
        functions.set(declaration.name.text, { rendered, calls });
      }
    }
  }
  const resolve = (name) => importedNames.get(name) ?? name;
  // A called function: an import by its exported name, or a function of this
  // file by `<file>#<name>`. Other calls (methods, globals) are dropped.
  const callee = (name) =>
    importedNames.has(name)
      ? importedNames.get(name)
      : functions.has(name)
        ? `${file}#${name}`
        : undefined;
  const callees = (names) =>
    new Set([...names].map(callee).filter((name) => name !== undefined));
  const classEntries = classes.map((node) => {
    const rendered = new Set();
    collectRenderedTags(node, rendered);
    // Module-level render helpers belong to the file's only class.
    if (classes.length === 1) {
      moduleTags.forEach((tag) => rendered.add(tag));
    }
    const tagInitializer = staticMember(node, 'tagName')?.initializer;
    const depsInitializer = staticMember(node, 'dependencies')?.initializer;
    const heritage = readHeritage(
      node.heritageClauses?.find(
        (clause) => clause.token === ts.SyntaxKind.ExtendsKeyword
      )?.types[0]?.expression
    );
    const called = new Set(heritage.mixins);
    collectCalls(node, called);
    const calls = callees(called);
    return {
      name: node.name.text,
      file,
      tagName:
        tagInitializer && ts.isStringLiteralLike(tagInitializer)
          ? tagInitializer.text
          : undefined,
      dependencies:
        depsInitializer && ts.isArrayLiteralExpression(depsInitializer)
          ? depsInitializer.elements.flatMap((element) => {
              if (ts.isIdentifier(element)) {
                return [resolve(element.text)];
              }
              // `...Parent.dependencies`
              if (
                ts.isSpreadElement(element) &&
                ts.isPropertyAccessExpression(element.expression) &&
                ts.isIdentifier(element.expression.expression) &&
                element.expression.name.text === 'dependencies'
              ) {
                return [`...${resolve(element.expression.expression.text)}`];
              }
              return [];
            })
          : undefined,
      parent: heritage.parent ? resolve(heritage.parent) : undefined,
      rendered,
      calls,
    };
  });
  const qualified = new Map();
  for (const [name, entry] of functions) {
    const resolved = { ...entry, calls: callees(entry.calls) };
    // Importers use the plain name; the file itself uses `<file>#<name>`.
    qualified.set(name, resolved);
    qualified.set(`${file}#${name}`, resolved);
  }
  return { classes: classEntries, functions: qualified };
}

/**
 * Checks that every component's rendered `swc-*` tags are covered by its
 * dependencies.
 *
 * @param {Map<string, string>} sources - File path -> contents.
 * @returns {string[]} One message per problem.
 */
export function checkDependencies(sources) {
  const byName = new Map();
  const functions = new Map();
  for (const [file, source] of sources) {
    const module = readModule(file, source);
    for (const component of module.classes) {
      byName.set(component.name, component);
    }
    module.functions.forEach((entry, name) => functions.set(name, entry));
  }
  // The tags a function renders, through the functions it calls.
  const functionTags = (name, tags, seen = new Set()) => {
    const entry = functions.get(name);
    if (!entry || seen.has(name)) {
      return;
    }
    seen.add(name);
    entry.rendered.forEach((tag) => tags.add(tag));
    entry.calls.forEach((callee) => functionTags(callee, tags, seen));
  };
  const dependenciesOf = (component) => {
    for (let current = component; current; ) {
      if (current.dependencies) {
        return current.dependencies;
      }
      current = byName.get(current.parent);
    }
    return [];
  };
  const renderedBy = (component) => {
    const tags = new Set();
    for (let current = component; current; ) {
      current.rendered.forEach((tag) => tags.add(tag));
      current.calls.forEach((name) => functionTags(name, tags));
      current = byName.get(current.parent);
    }
    return tags;
  };
  const problems = [];
  for (const component of byName.values()) {
    if (!component.tagName) {
      continue;
    }
    const covered = new Set([component.tagName]);
    const queue = [...dependenciesOf(component)];
    const seen = new Set();
    while (queue.length) {
      const name = queue.shift();
      if (seen.has(name)) {
        continue;
      }
      seen.add(name);
      if (name.startsWith('...')) {
        const spread = byName.get(name.slice(3));
        queue.push(...(spread ? dependenciesOf(spread) : []));
        continue;
      }
      const dependency = byName.get(name);
      if (!dependency) {
        problems.push(
          `${component.file}: <${component.tagName}> lists "${name}" in dependencies, but no component class has that name.`
        );
        continue;
      }
      if (dependency.tagName) {
        covered.add(dependency.tagName);
      }
      queue.push(...dependenciesOf(dependency));
    }
    for (const tag of renderedBy(component)) {
      if (!covered.has(tag)) {
        problems.push(
          `${component.file}: <${component.tagName}> renders <${tag}>, but no class in its static dependencies defines it. Add the class to \`static dependencies\` so scoped registries define it.`
        );
      }
    }
  }
  return problems;
}

/**
 * Reads the component and pattern source files of the swc package, and the
 * core components, directives, and mixins they build on.
 *
 * @returns {Map<string, string>} Relative path -> contents.
 */
export function readSwcSources() {
  const files = globSync(
    [
      '{components,patterns}/**/*.ts',
      '../core/{components,directives,mixins}/**/*.ts',
    ],
    {
      cwd: SWC_DIR,
      ignore: [
        '**/*.d.ts',
        '**/*.test.ts',
        '**/*.spec.ts',
        '**/*.stories.ts',
        '**/*.vrt.ts',
        '**/stories/**',
        '**/test/**',
      ],
    }
  ).sort();
  return new Map(
    files.map((file) => [file, readFileSync(path.join(SWC_DIR, file), 'utf-8')])
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sources = readSwcSources();
  const problems = checkDependencies(sources);
  if (problems.length) {
    console.error(
      `check-dependencies: ${problems.length} problem(s):\n${problems.map((problem) => `  - ${problem}`).join('\n')}`
    );
    process.exit(1);
  }
  console.log(
    `check-dependencies: the rendered swc-* tags of ${sources.size} files are covered by their dependencies.`
  );
}
