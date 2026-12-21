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
 * Generates two contributor tables from the filesystem, so nobody edits them by hand:
 *
 * - The gen2 migration status table in `01_status.md`, between
 *   `<!-- swc:status:start -->` and `<!-- swc:status:end -->`. One row per component
 *   (gen1 packages, gen2 units in `gen2/components.manifest.json`, and planning folders),
 *   one column per migration phase, filled from the files each phase produces.
 * - The "Used by" table in `16_gen2-shared-resources.md`, between
 *   `<!-- swc:used-by:start -->` and `<!-- swc:used-by:end -->`, from the imports of core
 *   controllers, mixins, utils, and directives, and `swc/utils`.
 *
 * Usage:
 *   node scripts/generate-status-tables.js           Check (default); exits 1 on drift
 *   node scripts/generate-status-tables.js --write   Regenerate the tables
 */

import { execFileSync } from 'child_process';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { expectedFiles } from './validate-layout.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const STATUS_DOC =
  'CONTRIBUTOR-DOCS/03_project-planning/02_workstreams/02_gen2-component-migration/01_status.md';
export const SHARED_DOC =
  'CONTRIBUTOR-DOCS/01_contributor-guides/16_gen2-shared-resources.md';
const PLANS = 'CONTRIBUTOR-DOCS/03_project-planning/03_components';
const WORKFLOW = '02_step-by-step/01_washing-machine-workflow';

/** gen1 package folders that hold icon sets, not components. */
const NOT_COMPONENTS = new Set([
  'icons',
  'icons-ui',
  'icons-workflow',
  'iconset',
]);
/** gen1 package names that gen2 spells differently. */
const ALIASES = { textfield: 'text-field' };

const PHASES = [
  ['Prep', 'phase-1-preparation'],
  ['Setup', 'phase-2-setup'],
  ['API', 'phase-3-api-migration'],
  ['Accessibility', 'phase-4-accessibility'],
  ['Styling', 'phase-5-styling'],
  ['Testing', 'phase-6-testing'],
  ['Docs', 'phase-7-documentation'],
  ['Review', 'phase-8-review'],
];

const title = (slug) =>
  slug === 'ui-icons'
    ? 'UI icons'
    : slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' ');

/**
 * Phase cells for one row. `unit` is the manifest entry (or undefined), `files` a Set of
 * tracked paths, `hasPlan` whether the planning folder has a migration plan.
 */
export function phaseCells(unit, files, hasPlan) {
  const DONE = '✓';
  const cells = [hasPlan ? DONE : '', '', '', '', '', '', '', ''];
  if (!unit) {
    return cells;
  }
  if (unit.kind === 'core-only') {
    cells[2] = 'core only';
    return cells;
  }
  const expected = expectedFiles(unit);
  const waived = new Set([...Object.keys(unit.exceptions ?? {})]);
  const todo = new Set(Object.keys(unit.todo ?? {}));
  const met = (check) => {
    const entries = expected.filter((entry) =>
      typeof check === 'string' ? entry.check === check : check(entry.check)
    );
    if (!entries.length) {
      return null;
    }
    return entries.every(
      (entry) =>
        waived.has(entry.check) ||
        (!todo.has(entry.check) &&
          (entry.check === 'vrt'
            ? [...files].some(
                (f) =>
                  f.startsWith(`${unit.path}/test/vrt/`) &&
                  f.endsWith('.vrt.ts')
              )
            : files.has(entry.file)))
    );
  };
  const mark = (...checks) => {
    const results = checks.map(met).filter((r) => r !== null);
    if (!results.length) {
      return 'n/a';
    }
    return results.every(Boolean) ? DONE : '';
  };
  cells[1] = DONE;
  cells[2] = mark(
    (c) => c.startsWith('class:') || c.startsWith('core') || c === 'index'
  );
  cells[3] = mark('a11y');
  cells[4] = mark((c) => c.startsWith('css:'));
  cells[5] = mark('test', 'vrt');
  cells[6] = mark('stories', 'mdx', 'migration-guide');
  cells[7] =
    cells.slice(1, 7).every((c) => c !== '') && todo.size === 0 ? DONE : '';
  return cells;
}

const table = (header, rows) => {
  const widths = header.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => String(r[i]).length), 3)
  );
  const line = (cells) =>
    `| ${cells.map((c, i) => String(c).padEnd(widths[i])).join(' | ')} |`;
  return [
    line(header),
    `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`,
    ...rows.map(line),
  ].join('\n');
};

/** The status block content. */
export function renderStatus(manifest, files) {
  const units = Object.entries(manifest.units).filter(
    ([, u]) => u.genre === 'component'
  );
  const slugs = new Set(units.map(([name]) => name));
  for (const f of files) {
    const pkg = f.match(/^1st-gen\/packages\/([^/]+)\/package\.json$/);
    if (pkg && !NOT_COMPONENTS.has(pkg[1])) {
      slugs.add(ALIASES[pkg[1]] ?? pkg[1]);
    }
    const plan = f.match(new RegExp(`^${PLANS}/([^/]+)/`));
    if (plan) {
      slugs.add(ALIASES[plan[1]] ?? plan[1]);
    }
  }
  // A gen1 package for a child element (`radio`) shares the gen2 unit that holds its
  // element (`radio-group`).
  const parents = new Map();
  for (const [name, unit] of units) {
    for (const element of unit.elements ?? []) {
      const tag = typeof element === 'string' ? element : element.tag;
      const child = tag.replace(/^swc-/, '');
      if (child !== name && !manifest.units[child]) {
        parents.set(child, name);
      }
    }
  }
  const rows = [...slugs].sort().map((slug) => {
    const parent = parents.get(slug);
    const unit = manifest.units[slug] ?? manifest.units[parent];
    const planned = [
      slug,
      ...Object.keys(ALIASES).filter((a) => ALIASES[a] === slug),
    ].some((s) => files.has(`${PLANS}/${s}/migration-plan.md`));
    const kind = parent
      ? `in ${title(parent)}`
      : unit && unit.genre === 'component'
        ? unit.kind
        : '';
    return [title(slug), kind, ...phaseCells(unit, files, planned)];
  });
  const header = [
    'Component',
    'Kind',
    ...PHASES.map(
      ([label, page], i) =>
        `[${i + 1} ${label}](${WORKFLOW}/0${i + 1}_${page}.md)`
    ),
  ];
  return [
    '_Generated by `yarn validate:status --write` from `gen2/components.manifest.json` and the files each phase produces. Do not edit this block by hand._',
    '',
    '✓ means the phase artifacts exist: 1 a migration plan; 2 the gen2 folder; 3 the class, registration, and core base; 4 the aXe spec; 5 the stylesheet; 6 unit and VRT tests; 7 stories, docs page, and migration guide; 8 all of these with no open `todo` in the manifest. `n/a` means the kind has no such artifact.',
    '',
    table(header, rows),
  ].join('\n');
}

const RESOURCE_KINDS = [
  ['Controller', 'gen2/packages/core/controllers'],
  ['Mixin', 'gen2/packages/core/mixins'],
  ['Utility', 'gen2/packages/core/utils'],
  ['Directive', 'gen2/packages/core/directives'],
  ['Utility', 'gen2/packages/swc/utils'],
];

const isSource = (f) =>
  f.endsWith('.ts') &&
  !f.endsWith('.d.ts') &&
  !/\/(test|stories)\//.test(f) &&
  !/\.(test|spec|stories)\.ts$/.test(f);

/** Shared resources: `{ id, kind, module, files, exports }` for every module. */
export function listResources(files) {
  const resources = [];
  for (const [kind, dir] of RESOURCE_KINDS) {
    const children = new Map();
    for (const f of files.filter(
      (x) => x.startsWith(`${dir}/`) && isSource(x)
    )) {
      const rest = f.slice(dir.length + 1);
      // Barrels, and Vitest setup files such as `fast-check-setup.ts`.
      if (rest === 'index.ts' || rest.endsWith('setup.ts')) {
        continue;
      }
      const id = rest.includes('/')
        ? rest.split('/')[0]
        : rest.replace(/\.ts$/, '');
      children.set(id, [...(children.get(id) ?? []), f]);
    }
    for (const [id, list] of children) {
      resources.push({ id, kind, module: `${dir}/${id}`, files: list });
    }
  }
  return resources;
}

const EXPORTED =
  /export\s+(?:declare\s+)?(?:abstract\s+)?(?:class|function|const|let|type|interface|enum)\s+([A-Za-z_]\w*)/g;
const IMPORT = /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+['"]([^'"]+)['"]/g;

/** The unit or resource that a source file belongs to, or `null`. */
function ownerOf(file, resources) {
  const unit =
    file.match(/^gen2\/packages\/(?:core|swc)\/components\/([^/]+)\//) ??
    file.match(/^gen2\/packages\/swc\/patterns\/[^/]+\/([^/]+)\//);
  if (unit && !['stories', 'utils'].includes(unit[1])) {
    return { type: 'unit', name: unit[1] };
  }
  const resource = resources.find((r) => r.files.includes(file));
  return resource ? { type: 'resource', name: resource.id, resource } : null;
}

/**
 * "Used by" for every resource: the units that import one of its exports, directly or
 * through another resource. Returns `[{ resource, exports, users }]`.
 */
export function usedBy(files, read) {
  const resources = listResources(files);
  const owner = new Map();
  for (const r of resources) {
    r.exports = new Set();
    for (const f of r.files) {
      for (const m of read(f).matchAll(EXPORTED)) {
        r.exports.add(m[1]);
        owner.set(m[1], r);
      }
    }
  }
  const direct = new Map(resources.map((r) => [r, new Set()]));
  // The subset of `direct` that a unit's core base class uses. Only these reach its
  // subclasses; what a concrete swc class adds (such as `PendingMixin` in `Button`) doesn't.
  const inCore = new Map(resources.map((r) => [r, new Set()]));
  const via = new Map(resources.map((r) => [r, new Set()]));
  // unit → [{ unit, base }]: the units whose `*Base` class it imports, so it inherits what
  // they use.
  const bases = new Map();
  for (const f of files.filter(isSource)) {
    const who = ownerOf(f, resources);
    if (!who) {
      continue;
    }
    const source = read(f);
    for (const m of source.matchAll(IMPORT)) {
      const spec = m[2];
      const from = spec.match(/(?:components\/|^\.\.\/)([\w-]+)(?:\/|$)/);
      if (who.type === 'unit' && from && from[1] !== who.name) {
        for (const base of (m[1].match(/\b\w+Base\b/g) ?? []).filter((b) =>
          new RegExp(`\\bextends\\s+(?:\\w+\\(\\s*)*${b}\\b`).test(source)
        )) {
          bases.set(who.name, [
            ...(bases.get(who.name) ?? []),
            { unit: from[1], base },
          ]);
        }
      }
      if (
        !/spectrum-wc-core\/(controllers|mixins|utils|directives)|\/(controllers|mixins|utils|directives)\/|\/utils\/id\.js$|^\.\.?\/[\w-]+\.js$/.test(
          spec
        )
      ) {
        continue;
      }
      for (const raw of m[1].split(',')) {
        const name = raw
          .replace(/^\s*type\s+/, '')
          .split(/\s+as\s+/)[0]
          .trim();
        const target = owner.get(name);
        if (!target || (who.type === 'resource' && who.resource === target)) {
          continue;
        }
        if (who.type === 'unit') {
          direct.get(target).add(who.name);
          if (f.startsWith('gen2/packages/core/')) {
            inCore.get(target).add(who.name);
          }
        } else {
          via.get(target).add(who.resource);
        }
      }
    }
  }
  const usersOf = (resource, units = direct, seen = new Set()) => {
    const users = new Map([...units.get(resource)].map((u) => [u, null]));
    for (const through of via.get(resource)) {
      if (seen.has(through)) {
        continue;
      }
      for (const [unit, path] of usersOf(
        through,
        units,
        new Set([...seen, resource])
      )) {
        if (!users.has(unit)) {
          users.set(unit, path ?? through.id);
        }
      }
    }
    return users;
  };
  // A unit that extends another unit's base class uses what that base uses.
  const withSubclasses = (users, inherited) => {
    // A Set keeps growing while `for…of` reads it, so this follows whole chains, also
    // through a unit that is already a direct user.
    const reached = new Set(inherited.keys());
    for (const parent of reached) {
      for (const [child, list] of bases) {
        const link = list.find((b) => b.unit === parent);
        if (link) {
          reached.add(child);
          if (!users.has(child)) {
            users.set(child, link.base);
          }
        }
      }
    }
    return users;
  };
  return resources.map((resource) => ({
    resource,
    users: withSubclasses(usersOf(resource), usersOf(resource, inCore)),
  }));
}

/** The "Used by" block content. */
export function renderUsedBy(files, read) {
  const rows = usedBy(files, read)
    .sort(
      (a, b) =>
        a.resource.kind.localeCompare(b.resource.kind) ||
        a.resource.id.localeCompare(b.resource.id)
    )
    .map(({ resource, users }) => {
      const values = [...resource.exports]
        .filter((name) =>
          new RegExp(
            `export\\s+(?:declare\\s+)?(?:abstract\\s+)?(?:class|function|const|let)\\s+${name}\\b`
          ).test(resource.files.map(read).join('\n'))
        )
        .sort();
      const list = [...users]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([unit, through]) =>
          through ? `\`${unit}\` (via \`${through}\`)` : `\`${unit}\``
        );
      return [
        resource.kind,
        `\`${resource.module.replace(/^gen2\/packages\//, '')}\``,
        values.map((v) => `\`${v}\``).join(', ') || 'types only',
        list.join(', ') || 'none',
      ];
    });
  return [
    '_Generated by `yarn validate:status --write` from the imports in `gen2/packages`. Do not edit this block by hand._',
    '',
    table(['Kind', 'Module', 'Exports', 'Used by'], rows),
  ].join('\n');
}

/** Replace the block between `<!-- swc:<key>:start -->` and its end marker. */
export function replaceBlock(text, key, content) {
  const start = `<!-- swc:${key}:start -->`;
  const end = `<!-- swc:${key}:end -->`;
  const i = text.indexOf(start);
  const j = text.indexOf(end);
  if (i === -1 || j === -1 || j < i || text.indexOf(start, i + 1) !== -1) {
    return { error: `expected one ${start} before one ${end}` };
  }
  return {
    text: `${text.slice(0, i + start.length)}\n\n${content}\n\n${text.slice(j)}`,
  };
}

export function generateTables({ write = false } = {}) {
  const files = execFileSync('git', ['ls-files', '-z'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  })
    .split('\0')
    .filter((f) => f && existsSync(path.join(ROOT, f)));
  const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
  const manifest = JSON.parse(read('gen2/components.manifest.json'));
  const targets = [
    [STATUS_DOC, 'status', renderStatus(manifest, new Set(files))],
    [SHARED_DOC, 'used-by', renderUsedBy(files, read)],
  ];
  const errors = [];
  for (const [doc, key, content] of targets) {
    const current = read(doc);
    const next = replaceBlock(current, key, content);
    if (next.error) {
      errors.push(`${doc}:1: status/markers: ${next.error}`);
    } else if (next.text !== current) {
      if (write) {
        writeFileSync(path.join(ROOT, doc), next.text);
      } else {
        errors.push(
          `${doc}:1: status/drift: the generated ${key} table is out of date; run \`yarn validate:status --write\``
        );
      }
    }
  }
  return errors;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const write = process.argv.includes('--write');
  const errors = generateTables({ write });
  errors.forEach((error) => console.error(error));
  console.log(
    errors.length
      ? `${errors.length} error(s)`
      : `Tables ${write ? 'written' : 'up to date'}`
  );
  process.exit(errors.length ? 1 : 0);
}
