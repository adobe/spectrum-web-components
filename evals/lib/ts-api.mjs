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
 * A small TypeScript AST reader for gen2 component sources. It works on any
 * commit without a build, so the placement (E1) and API (E3) graders can read
 * the merged reference and the agent's output the same way.
 *
 * - `extractMembers`: class members and exported declarations, with their layer
 *   (`core` or `swc`) from the file path.
 * - `extractApi`: a manifest-like public API: reactive properties and their
 *   attributes, events, slots, and `@cssprop` custom properties.
 */

import ts from 'typescript';

/**
 * The gen2 layer of a file.
 *
 * @param {string} file - Repository-relative path.
 * @returns {'core' | 'swc' | 'directives' | 'other'} The layer.
 */
export function layerOf(file) {
  if (/(^|\/)(gen2|2nd-gen)\/packages\/core\/directives\//.test(file)) {
    return 'directives';
  }
  if (/(^|\/)(gen2|2nd-gen)\/packages\/core\//.test(file)) {
    return 'core';
  }
  if (/(^|\/)(gen2|2nd-gen)\/packages\/swc\//.test(file)) {
    return 'swc';
  }
  return 'other';
}

const has = (node, kind) =>
  ts.canHaveModifiers(node) &&
  (ts.getModifiers(node) ?? []).some((m) => m.kind === kind);

function memberName(node) {
  const name = node.name;
  if (!name) {
    return null;
  }
  if (ts.isIdentifier(name) || ts.isPrivateIdentifier(name)) {
    return name.text;
  }
  if (ts.isStringLiteral(name)) {
    return name.text;
  }
  return null;
}

function decoratorCalls(node) {
  return (ts.canHaveDecorators(node) ? (ts.getDecorators(node) ?? []) : [])
    .map((d) => d.expression)
    .filter(
      (expr) => ts.isCallExpression(expr) && ts.isIdentifier(expr.expression)
    )
    .map((call) => ({ name: call.expression.text, args: call.arguments }));
}

function objectLiteralProp(arg, key) {
  if (!arg || !ts.isObjectLiteralExpression(arg)) {
    return undefined;
  }
  for (const prop of arg.properties) {
    if (
      ts.isPropertyAssignment(prop) &&
      ts.isIdentifier(prop.name) &&
      prop.name.text === key
    ) {
      return prop.initializer;
    }
  }
  return undefined;
}

function jsDocText(node, source) {
  const ranges =
    ts.getLeadingCommentRanges(source.text, node.getFullStart()) ?? [];
  return ranges
    .map((r) => source.text.slice(r.pos, r.end))
    .filter((t) => t.startsWith('/**'))
    .join('\n');
}

/**
 * Class members and exported declarations in one file.
 *
 * @param {string} text - Source.
 * @param {string} file - Repository-relative path.
 * @returns {{ file: string, layer: string, owner: string, name: string, kind: string, static: boolean, visibility: string, reactive: string | null, attribute: string | null, internal: boolean }[]} Members.
 */
export function extractMembers(text, file) {
  const source = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const layer = layerOf(file);
  const out = [];
  const visit = (node) => {
    if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
      const owner = node.name?.text ?? '(anonymous)';
      for (const member of node.members) {
        const name = memberName(member);
        if (!name || ts.isConstructorDeclaration(member)) {
          continue;
        }
        let kind = 'property';
        if (ts.isMethodDeclaration(member)) {
          kind = 'method';
        } else if (
          ts.isGetAccessorDeclaration(member) ||
          ts.isSetAccessorDeclaration(member)
        ) {
          kind = 'accessor';
        }
        const decorators = decoratorCalls(member);
        const reactive =
          decorators.find((d) => d.name === 'property' || d.name === 'state')
            ?.name ?? null;
        const options = decorators.find((d) => d.name === 'property')?.args[0];
        const attributeNode = objectLiteralProp(options, 'attribute');
        let attribute = null;
        if (reactive === 'property') {
          if (attributeNode && ts.isStringLiteral(attributeNode)) {
            attribute = attributeNode.text;
          } else if (attributeNode?.kind === ts.SyntaxKind.FalseKeyword) {
            attribute = null;
          } else {
            attribute = name.toLowerCase();
          }
        }
        let visibility = 'public';
        if (
          has(member, ts.SyntaxKind.PrivateKeyword) ||
          ts.isPrivateIdentifier(member.name)
        ) {
          visibility = 'private';
        } else if (has(member, ts.SyntaxKind.ProtectedKeyword)) {
          visibility = 'protected';
        }
        out.push({
          file,
          layer,
          owner,
          name,
          kind,
          static: has(member, ts.SyntaxKind.StaticKeyword),
          visibility,
          reactive,
          attribute,
          internal: /@internal\b/.test(jsDocText(member, source)),
          declare: has(member, ts.SyntaxKind.DeclareKeyword),
        });
      }
    } else if (
      (ts.isTypeAliasDeclaration(node) ||
        ts.isInterfaceDeclaration(node) ||
        ts.isFunctionDeclaration(node)) &&
      has(node, ts.SyntaxKind.ExportKeyword) &&
      node.name
    ) {
      out.push({
        file,
        layer,
        owner: '(module)',
        name: node.name.text,
        kind: ts.isFunctionDeclaration(node) ? 'function' : 'type',
        static: false,
        visibility: 'public',
        reactive: null,
        attribute: null,
        internal: false,
        declare: false,
      });
    } else if (
      ts.isVariableStatement(node) &&
      has(node, ts.SyntaxKind.ExportKeyword)
    ) {
      for (const decl of node.declarationList.declarations) {
        if (ts.isIdentifier(decl.name)) {
          out.push({
            file,
            layer,
            owner: '(module)',
            name: decl.name.text,
            kind: 'const',
            static: false,
            visibility: 'public',
            reactive: null,
            attribute: null,
            internal: false,
            declare: false,
          });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return out;
}

/**
 * Members keyed by `member:<Class>.<name>` (the `Base` suffix dropped, statics
 * prefixed `static `) or `export:<name>`, with the set
 * of layers that declare them. `declare` re-declarations and members of
 * classes outside core and swc are left out.
 *
 * @param {{ path: string, text: string }[]} files - Sources.
 * @returns {Map<string, Set<string>>} Member key to layers.
 */
export function memberLayers(files) {
  const map = new Map();
  for (const { path, text } of files) {
    for (const m of extractMembers(text, path)) {
      if (m.declare || m.layer === 'other' || m.name === 'tagName') {
        continue;
      }
      const isExport = m.owner === '(module)';
      // `FooBase` and `Foo` share a key, so a member that moved between the
      // base and the concrete class counts as misplaced, not missing.
      const owner = m.owner.replace(/Base$/, '');
      const key = isExport
        ? `export:${m.name}`
        : `member:${owner}.${m.static ? 'static ' : ''}${m.name}`;
      if (!map.has(key)) {
        map.set(key, new Set());
      }
      map.get(key).add(m.layer);
    }
  }
  return map;
}

/**
 * Scores placement: the share of the found reference members whose layers
 * match, and the share of reference members found.
 *
 * @param {Map<string, Set<string>>} reference - Reference member layers.
 * @param {Map<string, Set<string>>} actual - Actual member layers.
 * @returns {{ score: number, recall: number, correct: string[], misplaced: string[], missing: string[], extra: string[] }} The score.
 */
export function scorePlacement(reference, actual) {
  const correct = [];
  const misplaced = [];
  const missing = [];
  for (const [key, layers] of reference) {
    const got = actual.get(key);
    if (!got) {
      missing.push(key);
    } else if ([...layers].sort().join() === [...got].sort().join()) {
      correct.push(key);
    } else {
      misplaced.push(
        `${key} (${[...got].join('+')}, expected ${[...layers].join('+')})`
      );
    }
  }
  const extra = [...actual.keys()].filter((k) => !reference.has(k));
  const graded = correct.length + misplaced.length;
  return {
    score: graded ? Number((correct.length / graded).toFixed(3)) : 0,
    // The share of reference members that exist at all, so a change that
    // adds one member correctly and nothing else doesn't score 1.
    recall: reference.size ? Number((graded / reference.size).toFixed(3)) : 1,
    correct,
    misplaced,
    missing,
    extra,
  };
}

/**
 * Placement rule violations, path-agnostic so they apply to old commits too.
 *
 * - core component files: no `render` method, `static styles`, `tagName`,
 *   `lit` `html`/`css` import, or import of the swc package
 * - swc component files: no `abstract class`
 *
 * @param {{ path: string, text: string }[]} files - Sources.
 * @returns {string[]} Violations.
 */
export function placementViolations(files) {
  const problems = [];
  for (const { path, text } of files) {
    const isCoreComponent =
      /(gen2|2nd-gen)\/packages\/core\/components\//.test(path) &&
      !/\/(test|stories)\//.test(path);
    const isSwcComponent =
      /(gen2|2nd-gen)\/packages\/swc\/components\//.test(path) &&
      !/\/(test|stories)\//.test(path);
    if (isCoreComponent) {
      for (const m of extractMembers(text, path)) {
        if (m.owner === '(module)') {
          continue;
        }
        if (m.name === 'render' && m.kind === 'method') {
          problems.push(`${path}: core class ${m.owner} renders`);
        }
        if (m.name === 'styles' && m.static) {
          problems.push(`${path}: core class ${m.owner} has static styles`);
        }
        if (m.name === 'tagName' && m.static) {
          problems.push(`${path}: core class ${m.owner} sets tagName`);
        }
      }
      if (/import\s*\{[^}]*\b(html|css)\b[^}]*\}\s*from\s*'lit'/.test(text)) {
        problems.push(`${path}: core imports html or css from lit`);
      }
      if (/from\s*'@adobe\/spectrum-wc(\/|')/.test(text)) {
        problems.push(`${path}: core imports the swc package`);
      }
    }
    if (isSwcComponent && /\babstract\s+class\b/.test(text)) {
      problems.push(`${path}: swc declares an abstract class`);
    }
  }
  return problems;
}

/**
 * A manifest-like public API for a component's sources.
 *
 * @param {{ path: string, text: string }[]} files - Sources (core and swc).
 * @returns {{ properties: string[], attributes: string[], events: string[], slots: string[], cssprops: string[] }} API names.
 */
export function extractApi(files) {
  const properties = new Set();
  const attributes = new Set();
  const events = new Set();
  const slots = new Set();
  const cssprops = new Set();
  for (const { path, text } of files) {
    for (const m of extractMembers(text, path)) {
      if (
        m.reactive === 'property' &&
        m.visibility === 'public' &&
        !m.internal &&
        !m.static
      ) {
        properties.add(m.name);
        if (m.attribute) {
          attributes.add(m.attribute);
        }
      }
    }
    for (const match of text.matchAll(
      /new\s+(?:Custom)?Event\s*(?:<[^>]*>)?\(\s*['"`]([\w:-]+)['"`]/g
    )) {
      events.add(match[1]);
    }
    for (const match of text.matchAll(/@fires\s+([\w:-]+)/g)) {
      events.add(match[1]);
    }
    for (const match of text.matchAll(/<slot\b([^>]*)>/g)) {
      const name = /\bname=["']?([\w-]+)/.exec(match[1])?.[1];
      slots.add(name ?? '(default)');
    }
    for (const match of text.matchAll(
      /@cssprop(?:erty)?\s+\{?[^}\s]*\}?\s*(--[\w-]+)/g
    )) {
      cssprops.add(match[1]);
    }
  }
  return {
    properties: [...properties].sort(),
    attributes: [...attributes].sort(),
    events: [...events].sort(),
    slots: [...slots].sort(),
    cssprops: [...cssprops].sort(),
  };
}

/**
 * Precision and recall of `actual` names against `gold` names.
 *
 * @param {string[]} gold - Reference names.
 * @param {string[]} actual - Names to score.
 * @returns {{ precision: number, recall: number, missing: string[], extra: string[] }} Scores.
 */
export function precisionRecall(gold, actual) {
  const g = new Set(gold);
  const a = new Set(actual);
  const hit = [...a].filter((x) => g.has(x));
  return {
    precision: a.size
      ? Number((hit.length / a.size).toFixed(3))
      : g.size
        ? 0
        : 1,
    recall: g.size ? Number((hit.length / g.size).toFixed(3)) : 1,
    missing: [...g].filter((x) => !a.has(x)),
    extra: [...a].filter((x) => !g.has(x)),
  };
}

/**
 * Convention problems in a public API (repository conventions that a migration
 * must follow).
 *
 * @param {{ attributes: string[], cssprops: string[], properties: string[] }} api - API names.
 * @returns {string[]} Problems.
 */
export function conventionProblems(api) {
  const problems = [];
  for (const attribute of api.attributes) {
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(attribute)) {
      problems.push(`attribute ${attribute} is not kebab-case`);
    }
  }
  for (const prop of api.cssprops) {
    if (!prop.startsWith('--swc-')) {
      problems.push(`custom property ${prop} doesn't start with --swc-`);
    }
  }
  const booleans = ['invalid', 'valid', 'warning'];
  const triple = booleans.filter((b) => api.properties.includes(b));
  if (triple.length >= 2) {
    problems.push(
      `boolean status properties (${triple.join(', ')}) instead of one field-status property`
    );
  }
  return problems;
}
