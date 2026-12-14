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
 * Report how a gen2 component's custom properties are exposed and used, to
 * support review of the judgment calls in
 * `CONTRIBUTOR-DOCS/02_style-guide/01_css/02_custom-properties.md` that
 * Stylelint can't decide.
 *
 * For each exposed `--swc-[component]-*` property it lists whether it has a
 * `@cssprop` tag, which rules set it, and which rules read it. For each private
 * `--_swc-*` property it lists where it's declared and how often it's read.
 * It then flags items worth a second look. A flag is a prompt to check the
 * guidance, not an error.
 *
 * Flags print first. Pass `--summary` to skip the per-property details.
 *
 * Usage:
 *   yarn css:exposure gen2/packages/swc/components/[component] [--summary]
 */

import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const swcRoot = path.join(repoRoot, 'gen2/packages/swc');

// postcss ships with stylelint, so resolve it from there.
const requireFromStylelint = createRequire(
  createRequire(import.meta.url).resolve('stylelint')
);
const postcss = requireFromStylelint('postcss');

// ────────────────────────────────────────────────────────────────────────────
//   Inputs
// ────────────────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const summaryOnly = args.includes('--summary');
const target = args.find((arg) => !arg.startsWith('--'));
if (!target) {
  console.error(
    'Usage: yarn css:exposure gen2/packages/swc/components/[component] [--summary]'
  );
  process.exit(1);
}
const targetDir = path.resolve(repoRoot, target);
if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
  console.error(`Not a directory: ${target}`);
  process.exit(1);
}

const listFiles = (dir, extension) =>
  fs
    .readdirSync(dir, { recursive: true })
    .map((file) => path.join(dir, file))
    .filter(
      (file) =>
        file.endsWith(extension) &&
        !/[/\\](dist|node_modules|test|stories)[/\\]/.test(file)
    );

const relative = (file) => path.relative(repoRoot, file);
const oneLine = (text) => text.replace(/\s+/g, ' ').trim();

// True when the selector targets the host itself, not an element inside it.
const isHostSelector = (selector) => {
  const trimmed = selector.trim();
  if (!trimmed.startsWith(':host')) {
    return false;
  }
  let index = ':host'.length;
  if (trimmed[index] === '(') {
    let depth = 0;
    for (; index < trimmed.length; index += 1) {
      if (trimmed[index] === '(') {
        depth += 1;
      } else if (trimmed[index] === ')' && --depth === 0) {
        index += 1;
        break;
      }
    }
  }
  return !/^\s+\S/.test(trimmed.slice(index));
};

const insideMedia = (node, pattern) => {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (
      parent.type === 'atrule' &&
      parent.name === 'media' &&
      pattern.test(parent.params)
    ) {
      return true;
    }
  }
  return false;
};

const ruleSelector = (node) => {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === 'rule') {
      return oneLine(parent.selector);
    }
  }
  return '(root)';
};

// ────────────────────────────────────────────────────────────────────────────
//   Collect
// ────────────────────────────────────────────────────────────────────────────

const components = listFiles(targetDir, '.ts')
  .map((file) => ({ file, source: fs.readFileSync(file, 'utf8') }))
  .map(({ file, source }) => ({
    file,
    source,
    tag: source.match(/tagName = '([^']+)'/)?.[1],
  }))
  .filter(({ tag }) => tag);

if (!components.length) {
  console.error(`No component classes with a tagName found in ${target}`);
  process.exit(1);
}

// Every other gen2 stylesheet, to find parents that set a component's
// properties for it.
const allStylesheets = [
  ...listFiles(path.join(swcRoot, 'components'), '.css'),
  ...listFiles(path.join(swcRoot, 'patterns'), '.css'),
  ...listFiles(path.join(swcRoot, 'stylesheets/_lit-styles'), '.css'),
];
const parsed = new Map(
  allStylesheets.map((file) => [
    file,
    postcss.parse(fs.readFileSync(file, 'utf8'), { from: file }),
  ])
);

// Every gen2 tag, so a component's prefix doesn't claim a longer tag's
// properties (swc-accordion vs. swc-accordion-item).
const allTags = [
  ...listFiles(path.join(swcRoot, 'components'), '.ts'),
  ...listFiles(path.join(swcRoot, 'patterns'), '.ts'),
]
  .map(
    (file) => fs.readFileSync(file, 'utf8').match(/tagName = '([^']+)'/)?.[1]
  )
  .filter(Boolean);

const ownsProperty = (tag, name) =>
  name.startsWith(`--${tag}-`) &&
  !allTags.some(
    (other) => other.startsWith(`${tag}-`) && name.startsWith(`--${other}-`)
  );

const importedStylesheets = ({ file, source }) =>
  [...source.matchAll(/import \w+ from '([^']+\.css)'/g)]
    .map(([, specifier]) =>
      specifier.startsWith('.')
        ? path.resolve(path.dirname(file), specifier)
        : path.join(
            swcRoot,
            'stylesheets',
            specifier.split('/stylesheets/')[1] ?? ''
          )
    )
    .filter((stylesheet) => parsed.has(stylesheet));

// ────────────────────────────────────────────────────────────────────────────
//   Report
// ────────────────────────────────────────────────────────────────────────────

for (const component of components) {
  const { tag } = component;
  const stylesheets = importedStylesheets(component);
  const documented = new Set(
    [...component.source.matchAll(/@cssprop(?:erty)?\s+(--[\w-]+)/g)].map(
      ([, name]) => name
    )
  );

  const exposed = new Map();
  const privates = new Map();
  const entry = (map, name) => {
    if (!map.has(name)) {
      map.set(name, { set: [], read: [], parents: [] });
    }
    return map.get(name);
  };

  for (const stylesheet of stylesheets) {
    parsed.get(stylesheet).walkDecls((decl) => {
      const where = insideMedia(decl, /forced-colors/)
        ? 'forced colors'
        : isHostSelector(ruleSelector(decl))
          ? 'host'
          : 'internal';
      const location = `${ruleSelector(decl)} (${relative(stylesheet)}:${decl.source.start.line})`;
      if (ownsProperty(tag, decl.prop)) {
        entry(exposed, decl.prop).set.push({ where, location });
      }
      if (decl.prop.startsWith('--_swc-')) {
        entry(privates, decl.prop).set.push({
          where,
          location,
          value: oneLine(decl.value),
        });
      }
      for (const [, name] of decl.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
        if (ownsProperty(tag, name)) {
          entry(exposed, name).read.push(location);
        }
        if (name.startsWith('--_swc-')) {
          entry(privates, name).read.push(location);
        }
      }
    });
  }

  for (const name of documented) {
    if (ownsProperty(tag, name)) {
      entry(exposed, name);
    }
  }

  for (const [file, root] of parsed) {
    if (stylesheets.includes(file)) {
      continue;
    }
    root.walkDecls((decl) => {
      if (exposed.has(decl.prop)) {
        exposed
          .get(decl.prop)
          .parents.push(
            `${ruleSelector(decl)} (${relative(file)}:${decl.source.start.line})`
          );
      }
    });
  }

  const details = [];
  const log = (line) => details.push(line);
  const flags = [];

  log(`\n## Exposed properties (${exposed.size})`);
  for (const [name, { set, read, parents }] of [...exposed].sort()) {
    const host = set.filter(({ where }) => where === 'host');
    const internal = set.filter(({ where }) => where === 'internal');
    log(`\n${name}${documented.has(name) ? '' : '  [no @cssprop]'}`);
    for (const { where, location } of set) {
      log(`  set (${where}): ${location}`);
    }
    for (const location of parents) {
      log(`  set by another component: ${location}`);
    }
    log(`  read: ${read.length}`);

    if (read.length && !documented.has(name)) {
      flags.push(`${name}: read but has no @cssprop tag.`);
    }
    if (!read.length) {
      flags.push(
        `${name}: never read by these stylesheets. Remove it, or check that a shared stylesheet reads it.`
      );
    }
    if (read.length && !host.length && !internal.length && !parents.length) {
      flags.push(
        `${name}: the component never changes it. Exposure is for values the component varies by size, variant, or state, unless it's a nested-component or shared utility property.`
      );
    }
    if (!host.length && internal.length) {
      flags.push(
        `${name}: only set on internal elements, which wins over a consumer's override on the host. Fine for derived states and exclusions; otherwise set it from :host().`
      );
    }
  }

  log(`\n## Private properties (${privates.size})`);
  for (const [name, { set, read }] of [...privates].sort()) {
    log(`\n${name}`);
    for (const { where, location, value } of set) {
      log(`  declared (${where}): ${location} = ${value}`);
    }
    log(`  read: ${read.length}`);

    if (!set.length) {
      flags.push(
        `${name}: read but never declared here. Check it comes from a shared stylesheet.`
      );
    }
    if (set.length && !read.length) {
      flags.push(`${name}: declared but never read.`);
    }
    if (set.some(({ where }) => where === 'host')) {
      flags.push(
        `${name}: declared on :host, which makes it public. Move it to the internal wrapper.`
      );
    }
  }

  console.log(`\n# ${tag}`);
  console.log(
    `Stylesheets: ${stylesheets.map(relative).join(', ') || '(none found)'}`
  );
  console.log(
    `${exposed.size} exposed, ${privates.size} private, ${flags.length} worth a second look`
  );

  console.log(`\n## Worth a second look (${flags.length})`);
  console.log(
    flags.length
      ? flags.map((flag) => `- ${flag}`).join('\n')
      : 'Nothing flagged.'
  );

  if (!summaryOnly) {
    console.log(details.join('\n'));
  }
}
