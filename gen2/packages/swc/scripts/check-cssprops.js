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
 * Checks the public styling API of gen2 components: the `--swc-*` custom
 * properties that component CSS reads or sets against the `@cssprop` tags
 * that the Custom Elements Manifest records.
 *
 * Rules:
 * - `undocumented`: a `--swc-*` property in component CSS is not a design
 *   token or a global stylesheet hook, isn't set by a controller (see
 *   `RUNTIME_PROPERTIES`), and has no `@cssprop` on any element. Document
 *   it, or make it private as `--_swc-*`.
 * - `unused-cssprop`: an `@cssprop` that the element's CSS never reads. A
 *   property that the element sets for its descendants to read, such as
 *   `swc-menu` setting `--swc-menu-item-padding-inline`, counts as used.
 * - `stale-runtime-property`: a `RUNTIME_PROPERTIES` entry that no core
 *   script mentions any more.
 * - `private-cssprop`: an `@cssprop` on a private `--_swc-*` property.
 * - `cssprop-prefix`: an `@cssprop` that doesn't start with `--swc-`.
 * - `set-never-read`: a property set in CSS that no CSS or TypeScript reads.
 *   TypeScript counts only in string and template literals, not comments.
 * - `read-never-defined`: a property read with `var()` that nothing sets, and
 *   that isn't a token or a documented hook.
 * - `foreign-prefix`: a custom property that is neither `--swc-*` nor `--_swc-*`.
 *
 * Usage:
 *   node scripts/check-cssprops.js
 */

import { globSync } from 'glob';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import ts from 'typescript';

import { customElementsByTag, loadGen2Manifest, SWC_DIR } from './manifest.js';

const VAR_REFERENCE = /var\(\s*(--[\w-]+)/g;
// `@container style(--name: value)` reads a property without var().
const STYLE_QUERY = /style\(\s*(--[\w-]+)/g;
const CUSTOM_PROPERTY = /--[A-Za-z_][\w-]*/g;

const isPrivate = (name) => name.startsWith('--_');

/**
 * Public-looking properties that a core controller sets on an element at
 * runtime, for component CSS to read. They aren't consumer hooks, so they
 * have no `@cssprop`. Each entry needs a reason, and the check fails when no
 * core script mentions the property any more.
 */
export const RUNTIME_PROPERTIES = {
  '--swc-placement-available-width':
    'PlacementController sets the usable inline space on the floating element.',
  '--swc-placement-available-height':
    'PlacementController sets the usable block space on the floating element.',
  '--swc-pending-inline-size':
    'PendingController freezes the host width while the pending visual shows.',
};

/**
 * The custom properties that a stylesheet reads with `var()` and sets as
 * declarations, each with its first line.
 *
 * @param {string} css The stylesheet source.
 * @returns {{ reads: Map<string, number>, sets: Map<string, number> }} Name
 *   -> line of the first read and of the first declaration.
 */
export function customPropertyUsage(css) {
  const reads = new Map();
  const sets = new Map();
  const note = (map, name, line) => {
    if (!map.has(name)) {
      map.set(name, line);
    }
  };
  postcss.parse(css).walk((node) => {
    const line = node.source?.start?.line ?? 0;
    const text =
      node.type === 'decl'
        ? node.value
        : node.type === 'atrule'
          ? node.params
          : node.type === 'rule'
            ? node.selector
            : '';
    if (node.type === 'decl' && node.prop.startsWith('--')) {
      note(sets, node.prop, line);
    }
    for (const [, name] of text.matchAll(VAR_REFERENCE)) {
      note(reads, name, line);
    }
    if (node.type === 'atrule') {
      for (const [, name] of text.matchAll(STYLE_QUERY)) {
        note(reads, name, line);
      }
    }
  });
  return { reads, sets };
}

const WRITE_CALLS = new Set(['setProperty', 'removeProperty']);
const READ_CALLS = new Set(['getPropertyValue']);

/**
 * The custom properties that a TypeScript source reads and sets, from its
 * string and template literals only, so a JSDoc `@cssprop` or another
 * comment doesn't count. `var(--x` reads, `--x:` sets, and a literal passed
 * to `setProperty()`/`removeProperty()` or `getPropertyValue()` sets or
 * reads. Any other literal that names a property counts as both.
 *
 * @param {string} source The TypeScript source.
 * @returns {{ reads: Set<string>, sets: Set<string> }} The property names.
 */
export function scriptPropertyUsage(source) {
  const reads = new Set();
  const sets = new Set();
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    true,
    ts.LanguageVariant.Standard,
    source
  );
  const recent = [];
  const LITERALS = new Set([
    ts.SyntaxKind.StringLiteral,
    ts.SyntaxKind.NoSubstitutionTemplateLiteral,
    ts.SyntaxKind.TemplateHead,
    ts.SyntaxKind.TemplateMiddle,
    ts.SyntaxKind.TemplateTail,
  ]);
  for (
    let kind = scanner.scan();
    kind !== ts.SyntaxKind.EndOfFileToken;
    kind = scanner.scan()
  ) {
    if (kind === ts.SyntaxKind.CloseBraceToken) {
      // Continues a template literal after `${...}`.
      const rescanned = scanner.reScanTemplateToken(false);
      if (rescanned !== ts.SyntaxKind.CloseBraceToken) {
        kind = rescanned;
      }
    }
    if (!LITERALS.has(kind)) {
      recent.push(scanner.getTokenText());
      recent.splice(0, recent.length - 3);
      continue;
    }
    const text = scanner.getTokenValue();
    // `el.style.setProperty('--x', ...)`: the call name is two tokens back.
    const call = recent.at(-1) === '(' ? recent.at(-2) : undefined;
    for (const match of text.matchAll(CUSTOM_PROPERTY)) {
      const [name] = match;
      const before = text.slice(0, match.index);
      const after = text.slice(match.index + name.length);
      if (/var\(\s*$/.test(before)) {
        reads.add(name);
      } else if (/^\s*:/.test(after)) {
        sets.add(name);
      } else if (WRITE_CALLS.has(call)) {
        sets.add(name);
      } else if (READ_CALLS.has(call)) {
        reads.add(name);
      } else {
        reads.add(name);
        sets.add(name);
      }
    }
    recent.push(text);
    recent.splice(0, recent.length - 3);
  }
  return { reads, sets };
}

/**
 * Runs every rule.
 *
 * @param {object} input The package to check.
 * @param {{ tagName: string, cssProperties: string[], cssFiles: string[] }[]} input.elements
 *   Each element with its documented properties and the stylesheets it adopts.
 * @param {Map<string, string>} input.stylesheets Path -> source of every
 *   component stylesheet, including those that no element adopts.
 * @param {Set<string>} input.tokens Properties that the token and global
 *   stylesheets define or read: design tokens and global hooks.
 * @param {Set<string>} [input.scriptMentions] Properties that TypeScript
 *   sources mention without saying how, which count as both read and set.
 * @param {Set<string>} [input.scriptReads] Properties that TypeScript
 *   sources read.
 * @param {Set<string>} [input.scriptSets] Properties that TypeScript
 *   sources set.
 * @param {Set<string>} [input.coreScriptMentions] Properties that core
 *   TypeScript sources mention, for `RUNTIME_PROPERTIES`.
 * @param {Record<string, string>} [input.runtimeProperties] Defaults to
 *   `RUNTIME_PROPERTIES`.
 * @returns {{ rule: string, file: string, line?: number, message: string }[]}
 *   The findings; empty when the package passes.
 */
export function checkCssProperties({
  elements,
  stylesheets,
  tokens,
  scriptMentions = new Set(),
  scriptReads = new Set(),
  scriptSets = new Set(),
  coreScriptMentions = scriptMentions,
  runtimeProperties = RUNTIME_PROPERTIES,
}) {
  const findings = [];
  for (const name of Object.keys(runtimeProperties)) {
    if (!coreScriptMentions.has(name)) {
      findings.push({
        rule: 'stale-runtime-property',
        file: 'scripts/check-cssprops.js',
        message: `${name} is listed in RUNTIME_PROPERTIES, but no core script mentions it. Remove the entry.`,
      });
    }
  }
  const usage = new Map(
    [...stylesheets].map(([file, css]) => [file, customPropertyUsage(css)])
  );
  const documented = new Set(
    elements.flatMap((element) => element.cssProperties)
  );
  const readAnywhere = new Set([...scriptMentions, ...scriptReads]);
  const setAnywhere = new Set([...scriptMentions, ...scriptSets]);
  for (const { reads, sets } of usage.values()) {
    reads.forEach((_, name) => readAnywhere.add(name));
    sets.forEach((_, name) => setAnywhere.add(name));
  }

  for (const element of elements) {
    const label = `<${element.tagName}>`;
    for (const name of element.cssProperties) {
      if (isPrivate(name)) {
        findings.push({
          rule: 'private-cssprop',
          file: element.module,
          message: `${label} documents the private property ${name} with @cssprop. Remove the tag, or rename the property to --swc-*.`,
        });
      } else if (!name.startsWith('--swc-')) {
        findings.push({
          rule: 'cssprop-prefix',
          file: element.module,
          message: `${label} documents ${name} with @cssprop. Public custom properties start with --swc-.`,
        });
      }
      const readHere = element.cssFiles.some((file) =>
        usage.get(file)?.reads.has(name)
      );
      const setForDescendants =
        readAnywhere.has(name) &&
        element.cssFiles.some((file) => usage.get(file)?.sets.has(name));
      if (!readHere && !setForDescendants) {
        findings.push({
          rule: 'unused-cssprop',
          file: element.module,
          message: `${label} documents ${name} with @cssprop, but its CSS never reads it with var(). Read it, or remove the tag.`,
        });
      }
    }
  }

  for (const [file, { reads, sets }] of usage) {
    const names = new Map([...sets, ...reads]);
    for (const [name, line] of names) {
      if (tokens.has(name) || name in runtimeProperties) {
        continue;
      }
      if (!name.startsWith('--swc-') && !name.startsWith('--_swc-')) {
        findings.push({
          rule: 'foreign-prefix',
          file,
          line,
          message: `${name} is not a gen2 custom property. Use --swc-* for a documented hook or --_swc-* for a private one.`,
        });
        continue;
      }
      if (!isPrivate(name) && !documented.has(name)) {
        findings.push({
          rule: 'undocumented',
          file,
          line,
          message: `${name} is a public hook that no @cssprop documents. Document it on the component class, or rename it to --_swc-*.`,
        });
        continue;
      }
      if (sets.has(name) && !readAnywhere.has(name)) {
        findings.push({
          rule: 'set-never-read',
          file,
          line: sets.get(name),
          message: `${name} is set, but no stylesheet or script reads it.`,
        });
      }
      if (reads.has(name) && isPrivate(name) && !setAnywhere.has(name)) {
        findings.push({
          rule: 'read-never-defined',
          file,
          line: reads.get(name),
          message: `${name} is read, but nothing sets it, so the var() always falls back.`,
        });
      }
    }
  }
  return findings;
}

/** Collects the inputs for the gen2 package. */
function gatherInputs(manifest) {
  const read = (file) => readFileSync(path.join(SWC_DIR, file), 'utf8');
  const stylesheets = new Map(
    globSync(
      [
        'components/**/*.css',
        'patterns/**/*.css',
        'stylesheets/_lit-styles/*.css',
      ],
      { cwd: SWC_DIR, ignore: ['**/node_modules/**', '**/dist/**'] }
    )
      .sort()
      .map((file) => [file, read(file)])
  );

  // Tokens, plus the hooks that global stylesheets such as `link.css` and
  // `typography.css` read; components may set those for their content.
  const tokens = new Set();
  for (const file of globSync('stylesheets/*.css', { cwd: SWC_DIR })) {
    const { reads, sets } = customPropertyUsage(read(file));
    sets.forEach((_, name) => tokens.add(name));
    reads.forEach((_, name) => tokens.add(name));
  }

  const usageOf = (patterns) => {
    const reads = new Set();
    const sets = new Set();
    for (const file of globSync(patterns, {
      cwd: SWC_DIR,
      ignore: ['**/*.d.ts', '**/stories/**', '**/test/**', '**/*.stories.ts'],
    })) {
      const usage = scriptPropertyUsage(read(file));
      usage.reads.forEach((name) => reads.add(name));
      usage.sets.forEach((name) => sets.add(name));
    }
    return { reads, sets };
  };
  const core = usageOf(['../core/**/*.ts']);
  const swc = usageOf(['components/**/*.ts', 'patterns/**/*.ts']);
  const coreScriptMentions = new Set([...core.reads, ...core.sets]);
  const scriptReads = new Set([...swc.reads, ...core.reads]);
  const scriptSets = new Set([...swc.sets, ...core.sets]);

  const elements = [...customElementsByTag(manifest).values()]
    .filter((declaration) => !declaration.modulePath.startsWith('../'))
    .map((declaration) => {
      const source = read(declaration.modulePath);
      const cssFiles = [...source.matchAll(/from\s+'([^']+\.css)'/g)].map(
        ([, specifier]) =>
          path.posix.normalize(
            path.posix.join(
              path.posix.dirname(declaration.modulePath),
              specifier
            )
          )
      );
      return {
        tagName: declaration.tagName,
        module: declaration.modulePath,
        cssProperties: (declaration.cssProperties ?? []).map(
          (property) => property.name
        ),
        cssFiles,
      };
    });

  return {
    elements,
    stylesheets,
    tokens,
    scriptReads,
    scriptSets,
    coreScriptMentions,
  };
}

function main() {
  const findings = checkCssProperties(gatherInputs(loadGen2Manifest()));
  if (findings.length === 0) {
    console.log('Every gen2 custom property is documented, used, and defined.');
    return;
  }
  for (const finding of findings) {
    const location = `gen2/packages/swc/${finding.file}${finding.line ? `:${finding.line}` : ''}`;
    console.error(`${location}  ${finding.message}  [${finding.rule}]`);
  }
  console.error(
    `\n${findings.length} custom property problem(s). See the rules in gen2/packages/swc/scripts/check-cssprops.js.`
  );
  process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
