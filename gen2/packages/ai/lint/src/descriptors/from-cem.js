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

import fs from 'node:fs';
import path from 'node:path';

/**
 * Normalized, compact view of a custom elements manifest. This is also the
 * shape of the bundled `snapshot.json` fallback.
 *
 * @typedef {object} CemAttribute
 * @property {string} name
 * @property {string} [fieldName]
 * @property {string} [type]
 * @property {string[] | null} values Enum values, or `null` when the type is open.
 * @property {boolean} [boolean]
 * @property {string} [deprecated]
 *
 * @typedef {object} CemComponent
 * @property {string} tagName
 * @property {string} modulePath
 * @property {string} [deprecated]
 * @property {CemAttribute[]} attributes
 * @property {Array<{ name: string, description?: string }>} slots
 * @property {string[]} cssProperties
 * @property {string[]} events
 *
 * @typedef {{ components: Record<string, CemComponent> }} NormalizedCem
 */

/**
 * Splits a TypeScript union (`'s' | 'm' | 'l'`) into literal values.
 * Returns `null` when the union includes an open type such as `string`.
 *
 * @param {string | undefined} text Union type text.
 * @returns {string[] | null} Literal values, or `null` when the type is open or missing.
 */
export function parseUnionValues(text) {
  if (!text) {
    return null;
  }
  const values = [];
  for (const raw of text.split('|')) {
    const part = raw.trim();
    if (part === 'undefined' || part === 'null' || part === '') {
      continue;
    }
    const quoted = /^(['"])(.*)\1$/.exec(part);
    if (quoted) {
      values.push(quoted[2]);
    } else if (/^-?\d+(\.\d+)?$/.test(part)) {
      values.push(part);
    } else {
      return null;
    }
  }
  return values.length ? values : null;
}

/**
 * Converts a raw `custom-elements.json` into a compact component map. When
 * a tag is declared twice (a core base class and the concrete element), the
 * concrete declaration from the `swc` package wins.
 *
 * @param {any} cem Raw custom elements manifest.
 * @returns {NormalizedCem} Components keyed by tag name.
 */
export function normalizeCem(cem) {
  /** @type {Record<string, CemComponent>} */
  const components = {};
  for (const module of cem?.modules ?? []) {
    for (const declaration of module.declarations ?? []) {
      const tagName = declaration.tagName;
      if (!tagName) {
        continue;
      }
      const existing = components[tagName];
      if (
        existing &&
        !existing.modulePath.startsWith('../') &&
        module.path.startsWith('../')
      ) {
        continue;
      }
      /** @type {Map<string, CemAttribute>} */
      const attributes = new Map();
      for (const attribute of declaration.attributes ?? []) {
        const typeText = attribute.parsedType?.text ?? attribute.type?.text;
        attributes.set(attribute.name, {
          name: attribute.name,
          fieldName: attribute.fieldName,
          type: attribute.type?.text,
          values: parseUnionValues(typeText),
          boolean: /^boolean(\s*\|\s*undefined)?$/.test(
            attribute.type?.text ?? ''
          ),
          ...(attribute.deprecated
            ? { deprecated: deprecationText(attribute.deprecated) }
            : {}),
        });
      }
      for (const member of declaration.members ?? []) {
        if (
          member.kind === 'field' &&
          member.attribute &&
          !attributes.has(member.attribute)
        ) {
          const typeText = member.parsedType?.text ?? member.type?.text;
          attributes.set(member.attribute, {
            name: member.attribute,
            fieldName: member.name,
            type: member.type?.text,
            values: parseUnionValues(typeText),
            boolean: /^boolean(\s*\|\s*undefined)?$/.test(
              member.type?.text ?? ''
            ),
            ...(member.deprecated
              ? { deprecated: deprecationText(member.deprecated) }
              : {}),
          });
        }
      }
      components[tagName] = {
        tagName,
        modulePath: module.path,
        ...(declaration.deprecated
          ? { deprecated: deprecationText(declaration.deprecated) }
          : {}),
        attributes: [...attributes.values()],
        slots: (declaration.slots ?? []).map((slot) => ({
          name: slot.name ?? '',
        })),
        cssProperties: (declaration.cssProperties ?? []).map((p) => p.name),
        events: (declaration.events ?? [])
          .map((event) => event.name)
          .filter(Boolean),
      };
    }
  }
  return { components };
}

function deprecationText(value) {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : 'This API is deprecated.';
}

/**
 * Compacts an icon manifest, where every icon element has the same API,
 * into a tag list and one shared shape. Used for the bundled snapshot.
 *
 * @param {NormalizedCem} normalized Normalized icon manifest.
 * @returns {{ tags: string[], shape: Omit<CemComponent, 'tagName' | 'modulePath'> | null }} Sorted icon tags and the shared element shape, or `null` when there are no icons.
 */
export function compactIcons(normalized) {
  const components = Object.values(normalized.components);
  const [first] = components;
  if (!first) {
    return { tags: [], shape: null };
  }
  const shape = { ...first };
  delete shape.tagName;
  delete shape.modulePath;
  return { tags: components.map((c) => c.tagName).sort(), shape };
}

/**
 * Expands `compactIcons` output back into a normalized manifest.
 *
 * @param {{ tags: string[], shape: Omit<CemComponent, 'tagName' | 'modulePath'> | null }} compact Output of `compactIcons`.
 * @returns {NormalizedCem} Icon components keyed by tag name.
 */
export function expandIcons(compact) {
  /** @type {Record<string, CemComponent>} */
  const components = {};
  for (const tagName of compact.tags) {
    components[tagName] = { tagName, modulePath: 'icons', ...compact.shape };
  }
  return { components };
}

/**
 * Collects every `--swc-*` custom property defined or referenced in CSS.
 *
 * @param {string} cssText CSS source text.
 * @returns {Set<string>} Unique `--swc-*` property names.
 */
export function extractSwcCustomProperties(cssText) {
  return new Set(cssText.match(/--swc-[A-Za-z0-9_-]+/g) ?? []);
}

/**
 * Reads and normalizes a `custom-elements.json` file.
 *
 * @param {string} cemPath Path to `custom-elements.json`.
 * @returns {NormalizedCem} Components keyed by tag name.
 */
export function readCem(cemPath) {
  return normalizeCem(JSON.parse(fs.readFileSync(cemPath, 'utf8')));
}

/**
 * Reads the global `--swc-*` tokens from every `.css` file in the given
 * directories (`tokens.css`, `swc.css`, `link.css`, `typography.css`,
 * and the `global/*.css` element styles).
 *
 * @param {string[]} directories Directories to scan recursively.
 * @returns {Set<string>} Unique `--swc-*` property names.
 */
export function readTokens(directories) {
  const tokens = new Set();
  for (const directory of directories) {
    for (const file of listCssFiles(directory)) {
      for (const token of extractSwcCustomProperties(
        fs.readFileSync(file, 'utf8')
      )) {
        tokens.add(token);
      }
    }
  }
  return tokens;
}

function listCssFiles(directory) {
  if (!fs.existsSync(directory)) {
    return [];
  }
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isFile() && entry.name.endsWith('.css')) {
      files.push(full);
    } else if (entry.isDirectory() && entry.name === 'global') {
      files.push(...listCssFiles(full));
    }
  }
  return files;
}
