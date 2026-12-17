/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import { readFile } from 'node:fs/promises';
import { basename, join, relative } from 'node:path';

import { compareNames, defaultRootDir, walkFiles } from '../paths.js';
import { balancedEnd, literal } from '../source.js';

/** Extract only literal union members, never quoted strings inside generic types. */
export function literalValues(type = '') {
  const members =
    type.match(
      /(?:[^|"'<>()[\]]+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|<[^>]*>|\([^)]*\)|\[[^\]]*\])+/g
    ) ?? [];
  return [
    ...new Set(
      members.flatMap((member) => {
        const value = member.trim();
        if (value.startsWith('(') && balancedEnd(value, 0) === value.length) {
          return literalValues(value.slice(1, -1));
        }
        if (/^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')$/.test(value)) {
          return [literal(value)];
        }
        return /^(?:-?\d+(?:\.\d+)?|true|false)$/.test(value) ? [value] : [];
      })
    ),
  ];
}

async function registrations(directory, packageName) {
  const result = new Map();
  for (const file of await walkFiles(directory)) {
    if (!/^(?:swc|sp)-.*\.ts$/.test(basename(file))) {
      continue;
    }
    const source = await readFile(file, 'utf8');
    const registerImport = `${packageName}/${relative(directory, file).replace(/\.ts$/, '.js')}`;
    let matched = false;
    for (const match of source.matchAll(
      /(?:defineElement|customElements\.define)\(\s*['"]([^'"]+)['"]\s*,\s*(\w+)/g
    )) {
      matched = true;
      result.set(match[1], {
        className: match[2],
        registerImport,
      });
    }
    if (!matched) {
      const definedClasses = new Set(
        [...source.matchAll(/\b(\w+)\.define\s*\(/g)].map((m) => m[1])
      );
      for (const match of source.matchAll(
        /['"]((?:swc|sp)-[\w-]+)['"]\s*:\s*(\w+)/g
      )) {
        if (definedClasses.has(match[2])) {
          result.set(match[1], {
            className: match[2],
            registerImport,
          });
        }
      }
    }
  }
  return result;
}

function normalizeAttribute(attribute, members) {
  const member =
    members.find(
      (item) =>
        item.name === attribute.fieldName || item.attribute === attribute.name
    ) ?? {};
  const type =
    attribute.parsedType?.text ??
    member.parsedType?.text ??
    attribute.type?.text ??
    member.type?.text ??
    'unknown';
  return {
    name: attribute.name,
    fieldName: attribute.fieldName ?? member.name ?? attribute.name,
    type,
    values: literalValues(type),
    default: attribute.default ?? member.default ?? null,
    reflects: attribute.reflects ?? member.reflects ?? false,
    description: attribute.description ?? member.description ?? '',
    deprecated: attribute.deprecated ?? member.deprecated ?? false,
  };
}

async function extractManifest(manifest, directory, packageName, generation) {
  const registered = await registrations(directory, packageName);
  const records = new Map();
  for (const module of manifest.modules ?? []) {
    // The gen2 manifest also includes tagged core base classes. The concrete
    // rendering declaration is the source of the public record.
    const modulePath = module.path.replace(/^\.\//, '');
    if (
      generation === 'gen2' &&
      !/^(?:components|patterns)\//.test(modulePath)
    ) {
      continue;
    }
    for (const declaration of module.declarations ?? []) {
      if (!declaration.tagName) {
        continue;
      }
      const registration = registered.get(declaration.tagName);
      if (registration && registration.className !== declaration.name) {
        continue;
      }
      const component = {
        tagName: declaration.tagName,
        className: declaration.name,
        generation,
        category: modulePath.startsWith('patterns/') ? 'pattern' : 'component',
        internal: Boolean(
          declaration.internal ||
          declaration.privacy === 'private' ||
          /(?:^|\/)(?:internal|_internal)(?:\/|$)/.test(modulePath)
        ),
        status:
          declaration.status ??
          (declaration.deprecated ? 'deprecated' : 'stable'),
        since: declaration.since ?? null,
        description: declaration.description ?? '',
        packageName,
        registerImport: registration?.registerImport ?? null,
        classImport: `${packageName}/${modulePath.replace(/\.[cm]?tsx?$/, '.js')}`,
        attributes: (declaration.attributes ?? []).map((attribute) =>
          normalizeAttribute(attribute, declaration.members ?? [])
        ),
        slots: (declaration.slots ?? []).map(
          ({ name = '', description = '' }) => ({ name, description })
        ),
        events: (declaration.events ?? []).map((event) => ({
          name: event.name,
          type: event.parsedType?.text ?? event.type?.text ?? 'Event',
          description: event.description ?? '',
        })),
        cssProperties: (declaration.cssProperties ?? []).map((property) => ({
          name: property.name,
          default: property.default ?? null,
          description: property.description ?? '',
        })),
        cssParts: (declaration.cssParts ?? []).map(
          ({ name, description = '' }) => ({ name, description })
        ),
      };
      records.set(component.tagName, component);
    }
  }
  return [...records.values()];
}

export async function extractComponents({ rootDir = defaultRootDir } = {}) {
  const directory = join(rootDir, 'gen2/packages/swc');
  const json = await readFile(
    join(directory, 'dist/custom-elements.json'),
    'utf8'
  );
  return (
    await extractManifest(
      JSON.parse(json),
      directory,
      '@adobe/spectrum-wc',
      'gen2'
    )
  ).sort(compareNames('tagName'));
}
