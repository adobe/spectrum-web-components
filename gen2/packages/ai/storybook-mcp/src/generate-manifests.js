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

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const DEFAULT_REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../..');
const DEFAULT_OUT_DIR = path.join(PACKAGE_ROOT, 'dist/manifests');
const MAX_SUMMARY_LENGTH = 200;

const HIDDEN_INFRA_MEMBERS = new Set(['VERSION', 'CORE_VERSION']);

/**
 * Convert a Storybook title or export name into a sanitized Storybook ID slug.
 *
 * @param {string} value - Raw title or story segment.
 * @returns {string} Lowercase hyphenated Storybook identifier segment.
 */
export function toStorybookId(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Build a full Storybook story ID from a hierarchy title and export name.
 *
 * @param {string} fullTitle - Full Storybook hierarchy title (for example, `Components/Button`).
 * @param {string} exportName - CSF export identifier or story name.
 * @returns {string} Combined `<componentId>--<storySlug>` identifier.
 */
export function toStoryId(fullTitle, exportName) {
  const storySlug = toStorybookId(
    exportName.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
  );
  return `${toStorybookId(fullTitle)}--${storySlug}`;
}

/**
 * Convert a PascalCase CSF story export name into Storybook's readable display name.
 *
 * @param {string} exportName - Export identifier such as `StaticColors` or `Playground`.
 * @returns {string} Space-separated story display name.
 */
function exportNameToStoryName(exportName) {
  return exportName
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .trim();
}

/**
 * Recursively collect files under `dir` whose filenames satisfy `predicate`.
 *
 * @param {string} dir - Root directory to traverse.
 * @param {(filePath: string) => boolean} predicate - Filter applied to each file path.
 * @returns {string[]} Sorted list of matching absolute file paths.
 */
function walkFiles(dir, predicate) {
  if (!existsSync(dir)) {
    return [];
  }
  const matches = [];
  const visit = (currentDir) => {
    const entries = readdirSync(currentDir).sort();
    for (const entryName of entries) {
      if (
        entryName === 'node_modules' ||
        entryName === 'dist' ||
        entryName === 'storybook-static' ||
        entryName === 'coverage'
      ) {
        continue;
      }
      const fullPath = path.join(currentDir, entryName);
      const stat = statSync(fullPath);
      if (stat.isDirectory()) {
        visit(fullPath);
      } else if (predicate(fullPath)) {
        matches.push(fullPath);
      }
    }
  };
  visit(dir);
  return matches.sort();
}

/**
 * Read expanded type text from a Custom Elements Manifest item, preferring
 * `@wc-toolkit/type-parser`'s `parsedType.text` just like Storybook 11.
 *
 * @param {object | undefined} item - CEM attribute, field, or CSS property node.
 * @returns {string | undefined} Resolved type text when available.
 */
export function readCemTypeText(item) {
  if (!item || typeof item !== 'object') {
    return undefined;
  }
  if (
    item.parsedType &&
    typeof item.parsedType === 'object' &&
    typeof item.parsedType.text === 'string' &&
    item.parsedType.text.trim()
  ) {
    return item.parsedType.text.trim();
  }
  if (
    item.type &&
    typeof item.type.text === 'string' &&
    item.type.text.trim()
  ) {
    return item.type.text.trim();
  }
  return undefined;
}

/**
 * Convert an expanded TypeScript type string into Storybook's structured `tsType` object.
 *
 * @param {string | undefined} typeText - Expanded type string such as `'s' | 'm' | 'l'`.
 * @returns {object} Structured type descriptor compatible with Storybook docgen consumers.
 */
function buildStructuredTsType(typeText) {
  const normalized = (typeText ?? 'unknown').replace(/\s+/g, ' ').trim();
  if (
    normalized === 'boolean' ||
    normalized === 'string' ||
    normalized === 'number'
  ) {
    return { name: normalized };
  }
  if (normalized.includes('|')) {
    const parts = normalized
      .split('|')
      .map((part) => part.trim())
      .filter((part) => part.length > 0 && part !== 'undefined');
    if (
      parts.length === 1 &&
      (parts[0] === 'boolean' || parts[0] === 'string' || parts[0] === 'number')
    ) {
      return { name: parts[0] };
    }
    return {
      name: 'union',
      raw: parts.join(' | '),
      elements: parts.map((part) =>
        /^'.*'$|^".*"$|^\d+$/.test(part)
          ? { name: 'literal', value: part }
          : { name: part }
      ),
    };
  }
  return { name: normalized, raw: normalized };
}

/**
 * Derive the public registering package subpath import for a gen2 custom element.
 *
 * @param {string} tagName - Custom element tag name (for example, `swc-button`).
 * @param {string} modulePath - Module path recorded in `custom-elements.json`.
 * @param {string} swcDir - Absolute path to `gen2/packages/swc`.
 * @returns {string | undefined} Consumer import specifier that registers the element.
 */
function resolveElementImportSpecifier(tagName, modulePath, swcDir) {
  if (!tagName) {
    return undefined;
  }
  if (tagName.startsWith('swc-icon-') && !modulePath.includes('ui-icons')) {
    return `@adobe/spectrum-wc-icons/${tagName}.js`;
  }
  const normalized = modulePath.replace(/\\/g, '/').replace(/^\.\//, '');
  if (normalized.startsWith('components/')) {
    const segments = normalized.split('/');
    const componentDir = segments[1];
    const registerFile = path.join(
      swcDir,
      'components',
      componentDir,
      `${tagName}.ts`
    );
    if (existsSync(registerFile)) {
      return `@adobe/spectrum-wc/components/${componentDir}/${tagName}.js`;
    }
  }
  if (normalized.startsWith('patterns/')) {
    const dirOfModule = path.posix.dirname(normalized);
    const candidateInSameDir = path.join(swcDir, dirOfModule, `${tagName}.ts`);
    if (existsSync(candidateInSameDir)) {
      return `@adobe/spectrum-wc/${dirOfModule}/${tagName}.js`;
    }
    const parentDir = path.posix.dirname(dirOfModule);
    const candidateInParent = path.join(swcDir, parentDir, `${tagName}.ts`);
    if (existsSync(candidateInParent)) {
      return `@adobe/spectrum-wc/${parentDir}/${tagName}.js`;
    }
  }
  return undefined;
}

/**
 * Build Storybook 11's Web Components `apiDescription` Markdown block from a CEM declaration.
 *
 * @param {object} declaration - Custom Elements Manifest class declaration.
 * @returns {string | undefined} Markdown contract describing attributes, properties, events, slots, and CSS hooks.
 */
export function buildWebComponentApiDescription(declaration) {
  const attributes = Array.isArray(declaration.attributes)
    ? declaration.attributes
    : [];
  const members = Array.isArray(declaration.members) ? declaration.members : [];
  const publicFields = members.filter(
    (member) =>
      member.kind === 'field' &&
      member.privacy !== 'private' &&
      member.privacy !== 'protected' &&
      !member.static &&
      !HIDDEN_INFRA_MEMBERS.has(member.name)
  );
  const publicMethods = members.filter(
    (member) =>
      member.kind === 'method' &&
      member.privacy !== 'private' &&
      member.privacy !== 'protected' &&
      !member.static &&
      !member.name.startsWith('_')
  );

  const fieldByName = new Map(publicFields.map((field) => [field.name, field]));
  const attrBackedFields = new Set(
    attributes.map((attr) => attr.fieldName).filter(Boolean)
  );
  const propertiesOnly = publicFields.filter(
    (field) => !attrBackedFields.has(field.name)
  );
  const events = (declaration.events ?? []).filter((item) => item.name);
  const slots = declaration.slots ?? [];
  const cssProperties = declaration.cssProperties ?? [];
  const cssParts = declaration.cssParts ?? [];

  const sections = [];
  const typePrefix = String(declaration.name ?? 'Component').replace(
    /\W+/g,
    ''
  );

  if (attributes.length > 0) {
    const lines = [];
    for (const attr of attributes) {
      const backingField = attr.fieldName
        ? fieldByName.get(attr.fieldName)
        : undefined;
      const typeText =
        readCemTypeText(attr) ?? readCemTypeText(backingField) ?? 'string';
      const defaultText = attr.default ?? backingField?.default;
      const desc = (attr.description ?? backingField?.description ?? '')
        .replace(/\s+/g, ' ')
        .trim();
      if (desc || defaultText !== undefined) {
        const defaultNote =
          defaultText !== undefined ? ` @default ${defaultText}` : '';
        lines.push(`  /** ${desc}${defaultNote} */`.replace(/\s+\*\//, ' */'));
      }
      lines.push(`  '${attr.name}'?: ${typeText};`);
    }
    sections.push(
      `### Attributes\n\n\`\`\`ts\ntype ${typePrefix}Attributes = {\n${lines.join('\n')}\n};\n\`\`\``
    );
  }

  if (propertiesOnly.length > 0) {
    const lines = [];
    for (const field of propertiesOnly) {
      const typeText = readCemTypeText(field) ?? 'unknown';
      const desc = (field.description ?? '').replace(/\s+/g, ' ').trim();
      if (desc || field.default !== undefined) {
        const defaultNote =
          field.default !== undefined ? ` @default ${field.default}` : '';
        lines.push(`  /** ${desc}${defaultNote} */`.replace(/\s+\*\//, ' */'));
      }
      lines.push(`  ${field.name}?: ${typeText};`);
    }
    sections.push(
      `### Properties\n\n\`\`\`ts\ntype ${typePrefix}Properties = {\n${lines.join('\n')}\n};\n\`\`\``
    );
  }

  if (events.length > 0) {
    const lines = events.map((item) => {
      const eventType = readCemTypeText(item) ?? 'CustomEvent';
      const desc = (item.description ?? '').replace(/\s+/g, ' ').trim();
      const comment = desc ? `  /** ${desc} */\n` : '';
      return `${comment}  '${item.name}': ${eventType};`;
    });
    sections.push(
      `### Events\n\n\`\`\`ts\ntype ${typePrefix}Events = {\n${lines.join('\n')}\n};\n\`\`\``
    );
  }

  if (publicMethods.length > 0) {
    const lines = publicMethods.map((method) => {
      const params = (method.parameters ?? [])
        .map(
          (param) => `${param.name}: ${param.type?.text?.trim() || 'unknown'}`
        )
        .join(', ');
      const returnType = method.return?.type?.text?.trim() || 'void';
      return `  ${method.name}(${params}): ${returnType};`;
    });
    sections.push(
      `### Methods\n\n\`\`\`ts\ntype ${typePrefix}Methods = {\n${lines.join('\n')}\n};\n\`\`\``
    );
  }

  if (slots.length > 0) {
    const items = slots.map((slot) => {
      const name = slot.name || 'default';
      const desc = (slot.description ?? '').replace(/\s+/g, ' ').trim();
      return desc ? `- \`${name}\`: ${desc}` : `- \`${name}\``;
    });
    sections.push(`### Slots\n\n${items.join('\n')}`);
  }

  if (cssProperties.length > 0) {
    const items = cssProperties.map((cssProp) => {
      const desc = (cssProp.description ?? '').replace(/\s+/g, ' ').trim();
      const defaultSuffix = cssProp.default
        ? ` (default: \`${cssProp.default}\`)`
        : '';
      return desc
        ? `- \`${cssProp.name}\`${defaultSuffix}: ${desc}`
        : `- \`${cssProp.name}\`${defaultSuffix}`;
    });
    sections.push(`### CSS Custom Properties\n\n${items.join('\n')}`);
  }

  if (cssParts.length > 0) {
    const items = cssParts.map((part) => {
      const desc = (part.description ?? '').replace(/\s+/g, ' ').trim();
      return desc ? `- \`${part.name}\`: ${desc}` : `- \`${part.name}\``;
    });
    sections.push(`### CSS Parts\n\n${items.join('\n')}`);
  }

  return sections.length > 0 ? sections.join('\n\n') : undefined;
}

/**
 * Extract an expanded props dictionary and structured web-component metadata from a CEM declaration.
 *
 * @param {object} declaration - CEM custom element declaration.
 * @returns {object} Expanded props, boolean attribute set, slots, events, CSS properties, and parts.
 */
function extractDeclarationMetadata(declaration) {
  const attributes = Array.isArray(declaration.attributes)
    ? declaration.attributes
    : [];
  const members = Array.isArray(declaration.members) ? declaration.members : [];
  const attrByField = new Map();
  for (const attr of attributes) {
    if (attr.fieldName) {
      attrByField.set(attr.fieldName, attr);
    }
  }

  const props = {};
  const booleanAttrs = new Set();

  for (const member of members) {
    if (
      member.kind !== 'field' ||
      member.privacy === 'private' ||
      member.privacy === 'protected' ||
      member.static ||
      HIDDEN_INFRA_MEMBERS.has(member.name)
    ) {
      continue;
    }

    const attr = attrByField.get(member.name);
    const propKey = attr?.name ?? member.name;
    const expandedType =
      readCemTypeText(member) ?? readCemTypeText(attr) ?? 'unknown';
    const defaultVal = member.default ?? attr?.default;

    if (expandedType === 'boolean' && attr?.name) {
      booleanAttrs.add(attr.name);
    }

    props[propKey] = {
      name: propKey,
      propertyName: member.name,
      ...(attr?.name ? { attribute: attr.name } : {}),
      ...(member.reflects ? { reflects: true } : {}),
      required: false,
      type: expandedType,
      tsType: buildStructuredTsType(expandedType),
      description: (member.description ?? attr?.description ?? '').trim(),
      ...(defaultVal !== undefined
        ? {
            defaultValue: {
              value: String(defaultVal),
              computed: false,
            },
          }
        : {}),
    };
  }

  for (const attr of attributes) {
    if (props[attr.name]) {
      continue;
    }
    const expandedType = readCemTypeText(attr) ?? 'string';
    if (expandedType === 'boolean') {
      booleanAttrs.add(attr.name);
    }
    props[attr.name] = {
      name: attr.name,
      attribute: attr.name,
      required: false,
      type: expandedType,
      tsType: buildStructuredTsType(expandedType),
      description: (attr.description ?? '').trim(),
      ...(attr.default !== undefined
        ? {
            defaultValue: {
              value: String(attr.default),
              computed: false,
            },
          }
        : {}),
    };
  }

  const jsDocTags = {};
  if (declaration.status) {
    jsDocTags.status = [String(declaration.status)];
  }
  if (declaration.since) {
    jsDocTags.since = [String(declaration.since)];
  }

  return {
    props,
    booleanAttrs,
    jsDocTags,
    apiDescription: buildWebComponentApiDescription(declaration),
    slots: (declaration.slots ?? []).map((slot) => ({
      name: slot.name || 'default',
      description: (slot.description ?? '').trim(),
    })),
    events: (declaration.events ?? [])
      .filter((item) => item.name)
      .map((item) => ({
        name: item.name,
        type: readCemTypeText(item) ?? 'CustomEvent',
        description: (item.description ?? '').trim(),
      })),
    cssProperties: (declaration.cssProperties ?? []).map((cssProp) => ({
      name: cssProp.name,
      default: cssProp.default,
      description: (cssProp.description ?? '').trim(),
    })),
    cssParts: (declaration.cssParts ?? []).map((part) => ({
      name: part.name,
      description: (part.description ?? '').trim(),
    })),
  };
}

/**
 * Index all custom element declarations in `custom-elements.json` by `tagName`.
 *
 * @param {string} cemPath - Path to `gen2/packages/swc/dist/custom-elements.json`.
 * @param {string} swcDir - Path to `gen2/packages/swc`.
 * @returns {Map<string, object>} Map from custom element tag name to enriched CEM entry.
 */
function loadCemIndex(cemPath, swcDir) {
  const index = new Map();
  if (!existsSync(cemPath)) {
    return index;
  }
  const cem = JSON.parse(readFileSync(cemPath, 'utf8'));
  for (const mod of cem.modules ?? []) {
    for (const decl of mod.declarations ?? []) {
      if (decl.tagName) {
        const importSpecifier = resolveElementImportSpecifier(
          decl.tagName,
          mod.path ?? '',
          swcDir
        );
        const extracted = extractDeclarationMetadata(decl);
        index.set(decl.tagName, {
          tagName: decl.tagName,
          className: decl.name,
          modulePath: mod.path ?? '',
          description: (decl.description ?? '').trim(),
          importSpecifier,
          ...extracted,
        });
      }
    }
  }
  return index;
}

/**
 * Advance past a quoted string or template literal starting at `startIndex`,
 * respecting escaped characters and nested `${...}` expressions.
 *
 * @param {string} source - Full source text.
 * @param {number} startIndex - Index of opening `'`, `"`, or `` ` ``.
 * @returns {number} Index immediately after the closing delimiter.
 */
function skipQuotedOrTemplate(source, startIndex) {
  const quote = source[startIndex];
  let idx = startIndex + 1;
  while (idx < source.length) {
    const ch = source[idx];
    if (ch === '\\') {
      idx += 2;
      continue;
    }
    if (quote === '`' && ch === '$' && source[idx + 1] === '{') {
      idx = skipBalancedBlock(source, idx + 1, '{', '}');
      continue;
    }
    if (ch === quote) {
      return idx + 1;
    }
    idx += 1;
  }
  return source.length;
}

/**
 * Advance past a balanced delimiter block (`{...}`, `[...]`, or `(...)`) while
 * ignoring delimiters inside comments, strings, and template literals.
 *
 * @param {string} source - Full source text.
 * @param {number} openIndex - Index of the opening delimiter.
 * @param {string} openChar - Opening character (`{`, `[`, or `(`).
 * @param {string} closeChar - Closing character (`}`, `]`, or `)`).
 * @returns {number} Index immediately after the matching closing character.
 */
function skipBalancedBlock(source, openIndex, openChar, closeChar) {
  let depth = 0;
  let idx = openIndex;
  while (idx < source.length) {
    const ch = source[idx];
    const next = source[idx + 1];
    if (ch === '/' && next === '/') {
      const newline = source.indexOf('\n', idx + 2);
      idx = newline === -1 ? source.length : newline + 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      const endComment = source.indexOf('*/', idx + 2);
      idx = endComment === -1 ? source.length : endComment + 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      idx = skipQuotedOrTemplate(source, idx);
      continue;
    }
    if (ch === openChar) {
      depth += 1;
    } else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) {
        return idx + 1;
      }
    }
    idx += 1;
  }
  return source.length;
}

/**
 * Extract the clean text of a JSDoc comment immediately preceding `declarationIndex`.
 *
 * @param {string} source - Story file text.
 * @param {number} declarationIndex - Start offset of a declaration (`const meta` or `export const`).
 * @returns {string} Cleaned JSDoc prose without license headers or section banners.
 */
function extractPrecedingJsDoc(source, declarationIndex) {
  const prefix = source.slice(0, declarationIndex);
  const match = prefix.match(/\/\*\*([\s\S]*?)\*\/\s*$/);
  if (!match) {
    return '';
  }
  const body = match[1];
  if (body.includes('Copyright ') && body.includes('Apache License')) {
    return '';
  }
  const lines = body
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, ''))
    .filter((line) => !line.startsWith('@'));
  return lines.join('\n').trim();
}

/**
 * Extract string literals from a shallow array property like `tags: ['migrated', 'dev']`.
 *
 * @param {string} objectText - Object literal text.
 * @param {string} propName - Property name to inspect.
 * @returns {string[]} Extracted string values.
 */
function parseStringArrayProperty(objectText, propName) {
  const regex = new RegExp(`\\b${propName}\\s*:\\s*\\[([\\s\\S]*?)\\]`, 'm');
  const match = objectText.match(regex);
  if (!match) {
    return [];
  }
  const values = [];
  const itemRegex = /['"`]([^'"`]+)['"`]/g;
  let itemMatch = itemRegex.exec(match[1]);
  while (itemMatch) {
    values.push(itemMatch[1]);
    itemMatch = itemRegex.exec(match[1]);
  }
  return values;
}

/**
 * Extract a scalar string property (single, double, or backtick quoted) from an object literal.
 *
 * @param {string} objectText - Object literal text.
 * @param {string} propName - Key name to extract.
 * @returns {string | undefined} Unquoted string value if present.
 */
function parseStringProperty(objectText, propName) {
  const regex = new RegExp(
    `\\b${propName}\\s*:\\s*(['"\`])([\\s\\S]*?)\\1`,
    'm'
  );
  const match = objectText.match(regex);
  return match ? match[2].trim() : undefined;
}

/**
 * Parse simple literal key-value entries from a CSF `args: { ... }` block.
 *
 * @param {string} argsBlock - Balanced `{ ... }` block text for `args`.
 * @returns {Record<string, string | boolean | number>} Parsed literal args map.
 */
function parseSimpleArgsObject(argsBlock) {
  const result = {};
  if (!argsBlock || argsBlock.length < 2) {
    return result;
  }
  const inner = argsBlock.slice(1, -1);
  let idx = 0;
  while (idx < inner.length) {
    while (idx < inner.length && /[\s,]/.test(inner[idx])) {
      idx += 1;
    }
    if (idx >= inner.length) {
      break;
    }
    if (inner[idx] === '/' && inner[idx + 1] === '/') {
      const nl = inner.indexOf('\n', idx + 2);
      idx = nl === -1 ? inner.length : nl + 1;
      continue;
    }
    if (inner[idx] === '/' && inner[idx + 1] === '*') {
      const endC = inner.indexOf('*/', idx + 2);
      idx = endC === -1 ? inner.length : endC + 2;
      continue;
    }
    if (inner.slice(idx, idx + 3) === '...') {
      while (idx < inner.length && inner[idx] !== ',' && inner[idx] !== '\n') {
        idx += 1;
      }
      continue;
    }

    let key = '';
    if (inner[idx] === "'" || inner[idx] === '"') {
      const endKey = skipQuotedOrTemplate(inner, idx);
      key = inner.slice(idx + 1, endKey - 1);
      idx = endKey;
    } else {
      const keyMatch = inner.slice(idx).match(/^([A-Za-z_$][\w$-]*)/);
      if (!keyMatch) {
        idx += 1;
        continue;
      }
      key = keyMatch[1];
      idx += keyMatch[1].length;
    }

    while (idx < inner.length && /\s/.test(inner[idx])) {
      idx += 1;
    }
    if (inner[idx] !== ':') {
      while (idx < inner.length && inner[idx] !== ',') {
        idx += 1;
      }
      continue;
    }
    idx += 1;
    while (idx < inner.length && /\s/.test(inner[idx])) {
      idx += 1;
    }

    const valChar = inner[idx];
    if (valChar === "'" || valChar === '"' || valChar === '`') {
      const endVal = skipQuotedOrTemplate(inner, idx);
      const rawVal = inner.slice(idx + 1, endVal - 1);
      if (valChar !== '`' || !rawVal.includes('${')) {
        result[key] = rawVal;
      }
      idx = endVal;
    } else if (valChar === '{') {
      idx = skipBalancedBlock(inner, idx, '{', '}');
    } else if (valChar === '[') {
      idx = skipBalancedBlock(inner, idx, '[', ']');
    } else if (valChar === '(') {
      idx = skipBalancedBlock(inner, idx, '(', ')');
    } else {
      const tokenMatch = inner.slice(idx).match(/^([^,\n]+)/);
      const rawToken = tokenMatch ? tokenMatch[1].trim() : '';
      if (rawToken === 'true') {
        result[key] = true;
      } else if (rawToken === 'false') {
        result[key] = false;
      } else if (/^-?\d+(\.\d+)?$/.test(rawToken)) {
        result[key] = Number(rawToken);
      }
      idx += tokenMatch ? tokenMatch[1].length : 1;
    }
  }
  return result;
}

/**
 * Find a balanced `{ ... }` property block such as `args: { ... }` inside an object literal.
 *
 * @param {string} objectText - Enclosing object literal text.
 * @param {string} propName - Property name whose object value should be returned.
 * @returns {string | undefined} Balanced `{ ... }` substring if found.
 */
function findNestedObjectProperty(objectText, propName) {
  const regex = new RegExp(`\\b${propName}\\s*:\\s*\\{`, 'm');
  const match = regex.exec(objectText);
  if (!match) {
    return undefined;
  }
  const braceStart = objectText.indexOf('{', match.index);
  if (braceStart === -1) {
    return undefined;
  }
  const braceEnd = skipBalancedBlock(objectText, braceStart, '{', '}');
  return objectText.slice(braceStart, braceEnd);
}

/**
 * Extract all `html\`...\`` template literal bodies inside a snippet of TypeScript code.
 *
 * @param {string} code - Source text to scan.
 * @returns {string[]} Extracted template bodies without surrounding `html\`` and `` ` ``.
 */
function extractHtmlTemplates(code) {
  const templates = [];
  const regex = /\b(?:staticHtml|html)\s*`/g;
  let match = regex.exec(code);
  while (match) {
    const backtickIndex = code.indexOf('`', match.index);
    const endIndex = skipQuotedOrTemplate(code, backtickIndex);
    templates.push(code.slice(backtickIndex + 1, endIndex - 1));
    regex.lastIndex = endIndex;
    match = regex.exec(code);
  }
  return templates;
}

/**
 * Strip common leading indentation from a multi-line code snippet.
 *
 * @param {string} text - Multi-line template body.
 * @returns {string} Dedented and trimmed snippet.
 */
function dedent(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  while (lines.length > 0 && lines[0].trim() === '') {
    lines.shift();
  }
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
    lines.pop();
  }
  let minIndent = Infinity;
  for (const line of lines) {
    if (line.trim().length === 0) {
      continue;
    }
    const indent = line.match(/^(\s*)/)?.[1].length ?? 0;
    if (indent < minIndent) {
      minIndent = indent;
    }
  }
  if (!Number.isFinite(minIndent) || minIndent === 0) {
    return lines.join('\n').trim();
  }
  return lines
    .map((line) => (line.length >= minIndent ? line.slice(minIndent) : line))
    .join('\n')
    .trim();
}

/**
 * Render a clean HTML element snippet from a tag name and merged CSF `args`.
 *
 * @param {string} tagName - Custom element tag name (for example, `swc-button`).
 * @param {Record<string, unknown>} mergedArgs - Combined meta + story args.
 * @param {Set<string>} booleanAttrs - Known boolean attribute names from CEM.
 * @returns {string} Concrete HTML element markup.
 */
function synthesizeElementHtml(tagName, mergedArgs, booleanAttrs = new Set()) {
  const attrs = [];
  const children = [];
  for (const [key, value] of Object.entries(mergedArgs)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    if (key === 'default-slot' || key === 'default') {
      children.push(String(value));
      continue;
    }
    if (key.endsWith('-slot')) {
      children.push(String(value));
      continue;
    }
    if (key.startsWith('--')) {
      attrs.push(`style="${key}: ${value}"`);
      continue;
    }
    if (typeof value === 'boolean' || booleanAttrs.has(key)) {
      if (value === true || value === 'true') {
        attrs.push(key);
      }
      continue;
    }
    attrs.push(`${key}="${String(value).replace(/"/g, '&quot;')}"`);
  }
  const attrSuffix = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
  if (children.length === 0) {
    return `<${tagName}${attrSuffix}></${tagName}>`;
  }
  const joinedChildren = children.join('\n  ');
  if (joinedChildren.includes('\n') || joinedChildren.includes('<')) {
    return `<${tagName}${attrSuffix}>\n  ${joinedChildren}\n</${tagName}>`;
  }
  return `<${tagName}${attrSuffix}>${joinedChildren}</${tagName}>`;
}

/**
 * Expand inline `${template({ ...args, ... })}` expressions inside a Lit `html` block
 * into concrete custom-element HTML when a `tagName` is known.
 *
 * @param {string} rawTemplate - Raw template string extracted from `html\`...\``.
 * @param {string | undefined} tagName - Primary custom element tag name.
 * @param {Record<string, unknown>} baseArgs - Merged meta + story args.
 * @param {Set<string>} booleanAttrs - Known boolean attribute names.
 * @returns {string} Cleaned HTML/Lit snippet.
 */
function cleanExtractedTemplate(rawTemplate, tagName, baseArgs, booleanAttrs) {
  let output = rawTemplate;
  if (tagName) {
    const callRegex = /\$\{\s*template\(\s*(\{[\s\S]*?\})\s*\)\s*\}/g;
    output = output.replace(callRegex, (_full, objLiteral) => {
      const callArgs = parseSimpleArgsObject(objLiteral);
      return synthesizeElementHtml(
        tagName,
        { ...baseArgs, ...callArgs },
        booleanAttrs
      );
    });
    output = output.replace(/\$\{\s*template\(\s*args\s*\)\s*\}/g, () =>
      synthesizeElementHtml(tagName, baseArgs, booleanAttrs)
    );
  }
  return dedent(output);
}

/**
 * Collect local helper functions and template constants in a story file (and optional sibling
 * `*.template.ts`) so stories delegating to helpers still yield concrete HTML snippets.
 *
 * @param {string} source - Story file text.
 * @param {string} storyDir - Directory containing the story file.
 * @returns {Map<string, string>} Helper identifier -> first `html\`...\`` template body.
 */
function collectHelperTemplates(source, storyDir) {
  const helpers = new Map();

  const fnRegex =
    /(?:function\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*(?::\s*[^{]+)?\{|const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*(?::\s*[^=]+)?=>\s*\{?)/gm;
  let fnMatch = fnRegex.exec(source);
  while (fnMatch) {
    const name = fnMatch[1] ?? fnMatch[2];
    const searchSlice = source.slice(
      fnMatch.index,
      Math.min(source.length, fnMatch.index + 3500)
    );
    const templates = extractHtmlTemplates(searchSlice);
    if (name && templates.length > 0) {
      helpers.set(name, dedent(templates[0]));
    }
    fnMatch = fnRegex.exec(source);
  }

  const relImportRegex =
    /import\s+\{([^}]+)\}\s+from\s+['"](\.[^'"]+\.template\.js)['"]/g;
  let relMatch = relImportRegex.exec(source);
  while (relMatch) {
    const importedNames = relMatch[1]
      .split(',')
      .map((part) => part.trim().replace(/^type\s+/, ''))
      .filter(Boolean);
    const tsTemplatePath = path.resolve(
      storyDir,
      relMatch[2].replace(/\.js$/, '.ts')
    );
    if (existsSync(tsTemplatePath)) {
      const templateSource = readFileSync(tsTemplatePath, 'utf8');
      const allTemplates = extractHtmlTemplates(templateSource);
      if (allTemplates.length > 0) {
        const largest = [...allTemplates].sort(
          (a, b) => b.length - a.length
        )[0];
        for (const importedName of importedNames) {
          if (!helpers.has(importedName)) {
            helpers.set(importedName, dedent(largest));
          }
        }
      }
    }
    relMatch = relImportRegex.exec(source);
  }

  return helpers;
}

/**
 * Extract consumer-ready import statements from a story file and CEM metadata.
 *
 * @param {string} source - Story file source text.
 * @param {string} storyFile - Absolute path to the story file.
 * @param {string | undefined} primaryTag - Primary custom element tag name.
 * @param {Map<string, object>} cemIndex - Loaded CEM map.
 * @param {string} swcDir - Absolute path to `gen2/packages/swc`.
 * @returns {{ importText: string | undefined, referencedTags: string[] }} Consumer import block and discovered `swc-*` tags.
 */
function extractStoryImports(source, storyFile, primaryTag, cemIndex, swcDir) {
  const imports = new Set();
  const referencedTags = new Set();

  if (primaryTag) {
    referencedTags.add(primaryTag);
    const primaryCem = cemIndex.get(primaryTag);
    if (primaryCem?.importSpecifier) {
      imports.add(`import '${primaryCem.importSpecifier}';`);
    }
  }

  const sideEffectRegex = /^\s*import\s+['"]([^'"]+)['"]\s*;/gm;
  let match = sideEffectRegex.exec(source);
  while (match) {
    const spec = match[1];
    if (
      spec.startsWith('@adobe/spectrum-wc/') ||
      spec.startsWith('@adobe/spectrum-wc-icons/')
    ) {
      imports.add(`import '${spec}';`);
      const tagMatch = spec.match(/\/(swc-[a-z0-9-]+)\.js$/);
      if (tagMatch) {
        referencedTags.add(tagMatch[1]);
      }
    } else if (spec.startsWith('.')) {
      const resolvedJs = path.resolve(path.dirname(storyFile), spec);
      const relToSwc = path.relative(swcDir, resolvedJs).replace(/\\/g, '/');
      if (
        !relToSwc.startsWith('..') &&
        (relToSwc.startsWith('components/') || relToSwc.startsWith('patterns/'))
      ) {
        imports.add(`import '@adobe/spectrum-wc/${relToSwc}';`);
        const tagMatch = relToSwc.match(/\/(swc-[a-z0-9-]+)\.js$/);
        if (tagMatch) {
          referencedTags.add(tagMatch[1]);
        }
      } else if (resolvedJs.includes('/packages/icons/src/swc-icon-')) {
        const iconFile = path.basename(resolvedJs);
        imports.add(`import '@adobe/spectrum-wc-icons/${iconFile}';`);
      }
    }
    match = sideEffectRegex.exec(source);
  }

  if (imports.size === 0) {
    if (storyFile.endsWith('/link.stories.ts')) {
      imports.add("import '@adobe/spectrum-wc/link.css';");
    } else if (storyFile.endsWith('/typography.stories.ts')) {
      imports.add("import '@adobe/spectrum-wc/typography.css';");
    }
  }

  return {
    importText: imports.size > 0 ? [...imports].join('\n') : undefined,
    referencedTags: [...referencedTags],
  };
}

/**
 * Truncate prose to a single-line summary suitable for `docs-list`.
 *
 * @param {string | undefined} text - Full description or lead paragraph.
 * @returns {string | undefined} Concise summary line.
 */
function toSummary(text) {
  if (!text) {
    return undefined;
  }
  const firstParagraph = text
    .trim()
    .split(/\n\s*\n/)[0]
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (!firstParagraph) {
    return undefined;
  }
  return firstParagraph.length > MAX_SUMMARY_LENGTH
    ? `${firstParagraph.slice(0, MAX_SUMMARY_LENGTH - 3).trimEnd()}...`
    : firstParagraph;
}

/**
 * Parse a public `.stories.ts` file into a Storybook 11 `ComponentManifestV0` entry.
 *
 * @param {object} params - Story parsing parameters.
 * @param {string} params.storyFile - Absolute path to the `.stories.ts` file.
 * @param {string} params.titlePrefix - Storybook directory title prefix (`Components`, `Patterns`, `Icons`).
 * @param {string} params.repoRoot - Repository root path.
 * @param {string} params.swcDir - Path to `gen2/packages/swc`.
 * @param {Map<string, object>} params.cemIndex - Custom Elements Manifest index.
 * @returns {object | null} Storybook 11 component manifest object, or `null` when excluded via `!manifest`.
 */
function parseStoryFileToManifest({
  storyFile,
  titlePrefix,
  repoRoot,
  swcDir,
  cemIndex,
}) {
  const source = readFileSync(storyFile, 'utf8');
  const storyDir = path.dirname(storyFile);

  let metaObjectText = '';
  let metaJsDoc = '';

  const metaVarMatch = /(?:export\s+)?const\s+meta\b[^=]*=\s*\{/m.exec(source);
  if (metaVarMatch) {
    const braceIdx = source.indexOf('{', metaVarMatch.index);
    const endIdx = skipBalancedBlock(source, braceIdx, '{', '}');
    metaObjectText = source.slice(braceIdx, endIdx);
    metaJsDoc = extractPrecedingJsDoc(source, metaVarMatch.index);
  }

  const defaultObjMatch = /export\s+default\s+\{/m.exec(source);
  let defaultObjectText = '';
  if (defaultObjMatch) {
    const braceIdx = source.indexOf('{', defaultObjMatch.index);
    const endIdx = skipBalancedBlock(source, braceIdx, '{', '}');
    defaultObjectText = source.slice(braceIdx, endIdx);
    if (!metaJsDoc) {
      metaJsDoc = extractPrecedingJsDoc(source, defaultObjMatch.index);
    }
  }

  const combinedMetaText = `${metaObjectText}\n${defaultObjectText}`;
  const metaTags = parseStringArrayProperty(combinedMetaText, 'tags');
  if (metaTags.includes('!manifest')) {
    return null;
  }

  const excludeStories = new Set(
    parseStringArrayProperty(combinedMetaText, 'excludeStories')
  );
  excludeStories.add('meta');

  const rawTitle =
    parseStringProperty(combinedMetaText, 'title') ??
    path.basename(storyFile, '.stories.ts');
  const fullTitle = rawTitle.startsWith(`${titlePrefix}/`)
    ? rawTitle
    : `${titlePrefix}/${rawTitle}`;
  const componentId = toStorybookId(fullTitle);

  const helperTagMatch = source.match(
    /getStorybookHelpers\(\s*['"](swc-[a-z0-9-]+)['"]\s*\)/
  );
  const componentTag =
    parseStringProperty(combinedMetaText, 'component') ??
    helperTagMatch?.[1] ??
    undefined;

  const cemEntry = componentTag ? cemIndex.get(componentTag) : undefined;
  const subtitle = parseStringProperty(combinedMetaText, 'subtitle');

  const metaArgs = {};
  const argAssignRegex =
    /\bargs(?:\[['"]([^'"]+)['"]\]|\.([A-Za-z_$][\w$]*))\s*=\s*(['"`])([\s\S]*?)\3/gm;
  let assignMatch = argAssignRegex.exec(source);
  while (assignMatch) {
    const key = assignMatch[1] ?? assignMatch[2];
    metaArgs[key] = assignMatch[4];
    assignMatch = argAssignRegex.exec(source);
  }
  const inlineMetaArgsBlock = findNestedObjectProperty(
    combinedMetaText,
    'args'
  );
  if (inlineMetaArgsBlock) {
    Object.assign(metaArgs, parseSimpleArgsObject(inlineMetaArgsBlock));
  }

  const helperTemplates = collectHelperTemplates(source, storyDir);
  const stringConstants = new Map();
  const constStrRegex = /const\s+([A-Za-z_$][\w$]*)\s*=\s*(['"`])/gm;
  let constStrMatch = constStrRegex.exec(source);
  while (constStrMatch) {
    const constName = constStrMatch[1];
    const quoteIdx = source.indexOf(constStrMatch[2], constStrMatch.index);
    const endQuoteIdx = skipQuotedOrTemplate(source, quoteIdx);
    stringConstants.set(
      constName,
      dedent(source.slice(quoteIdx + 1, endQuoteIdx - 1))
    );
    constStrRegex.lastIndex = endQuoteIdx;
    constStrMatch = constStrRegex.exec(source);
  }
  const { importText, referencedTags } = extractStoryImports(
    source,
    storyFile,
    componentTag,
    cemIndex,
    swcDir
  );

  const additionalTables = parseStringArrayProperty(
    combinedMetaText,
    'additionalApiTables'
  );
  const subcomponentTags = new Set([
    ...additionalTables,
    ...referencedTags.filter(
      (tag) =>
        tag !== componentTag &&
        !tag.startsWith('swc-icon-') &&
        componentTag &&
        tag.startsWith(`${componentTag}-`)
    ),
  ]);

  const subcomponents = {};
  for (const subTag of subcomponentTags) {
    const subCem = cemIndex.get(subTag);
    if (!subCem) {
      continue;
    }
    subcomponents[subTag] = {
      name: subTag,
      ...(subCem.modulePath
        ? { path: `./gen2/packages/swc/${subCem.modulePath}` }
        : {}),
      ...(subCem.description ? { description: subCem.description } : {}),
      ...(toSummary(subCem.description)
        ? { summary: toSummary(subCem.description) }
        : {}),
      ...(subCem.importSpecifier
        ? { import: `import '${subCem.importSpecifier}';` }
        : {}),
      ...(subCem.apiDescription
        ? { apiDescription: subCem.apiDescription }
        : {}),
      props: subCem.props,
    };
  }

  const stories = [];
  const exportRegex =
    /export\s+const\s+([A-Za-z_$][\w$]*)\s*(?::\s*[^=]+)?=\s*\{/gm;
  let exportMatch = exportRegex.exec(source);
  while (exportMatch) {
    const exportName = exportMatch[1];
    const openBrace = source.indexOf('{', exportMatch.index);
    const closeBrace = skipBalancedBlock(source, openBrace, '{', '}');
    const storyObjText = source.slice(openBrace, closeBrace);
    const storyJsDoc = extractPrecedingJsDoc(source, exportMatch.index);
    exportRegex.lastIndex = closeBrace;

    if (!excludeStories.has(exportName)) {
      const storyTags = parseStringArrayProperty(storyObjText, 'tags');
      if (!storyTags.includes('!manifest')) {
        const storyArgsBlock = findNestedObjectProperty(storyObjText, 'args');
        const storyArgs = storyArgsBlock
          ? parseSimpleArgsObject(storyArgsBlock)
          : {};
        const mergedArgs = { ...metaArgs, ...storyArgs };

        let snippet = '';
        const sourceBlock = findNestedObjectProperty(storyObjText, 'source');
        if (sourceBlock) {
          const inlineCode = parseStringProperty(sourceBlock, 'code');
          if (inlineCode) {
            snippet = dedent(inlineCode);
          } else {
            const codeIdentMatch = sourceBlock.match(
              /\bcode\s*:\s*([A-Za-z_$][\w$]*)/
            );
            if (codeIdentMatch && stringConstants.has(codeIdentMatch[1])) {
              snippet = stringConstants.get(codeIdentMatch[1]) ?? '';
            }
          }
        }

        const storyTemplates = snippet
          ? []
          : extractHtmlTemplates(storyObjText);
        if (!snippet && storyTemplates.length > 0) {
          snippet = cleanExtractedTemplate(
            storyTemplates[0],
            componentTag,
            mergedArgs,
            cemEntry?.booleanAttrs
          );
        } else if (!snippet) {
          for (const [helperName, helperBody] of helperTemplates.entries()) {
            const callOrRefPattern = new RegExp(
              `(?:\\b${helperName}\\s*\\(|\\brender\\s*:\\s*${helperName}\\b)`
            );
            if (callOrRefPattern.test(storyObjText)) {
              snippet = helperBody;
              break;
            }
          }
          if (!snippet && componentTag) {
            snippet = synthesizeElementHtml(
              componentTag,
              mergedArgs,
              cemEntry?.booleanAttrs
            );
          } else if (!snippet && helperTemplates.has('template')) {
            snippet = helperTemplates.get('template') ?? '';
          }
        }

        const postAssignMatch = source
          .slice(closeBrace, Math.min(source.length, closeBrace + 250))
          .match(
            new RegExp(
              `^\\s*;?\\s*${exportName}\\.storyName\\s*=\\s*(['"\`])([\\s\\S]*?)\\1`
            )
          );
        const explicitStoryName =
          parseStringProperty(storyObjText, 'storyName') ??
          parseStringProperty(storyObjText, 'name') ??
          postAssignMatch?.[2]?.trim();
        const displayName =
          explicitStoryName ?? exportNameToStoryName(exportName);
        const storyId = toStoryId(fullTitle, exportName);

        stories.push({
          id: storyId,
          name: displayName,
          ...(storyJsDoc ? { description: storyJsDoc } : {}),
          snippet,
        });
      }
    }

    exportMatch = exportRegex.exec(source);
  }

  const description = (
    metaJsDoc ||
    cemEntry?.description ||
    subtitle ||
    ''
  ).trim();
  const summary = toSummary(subtitle || description);
  const displayName = rawTitle.split('/').pop() ?? rawTitle;
  const relPath = `./${path.relative(repoRoot, storyFile).replace(/\\/g, '/')}`;

  return {
    id: componentId,
    name: componentTag ? `${displayName} (${componentTag})` : displayName,
    displayName,
    ...(componentTag ? { tagName: componentTag } : {}),
    title: fullTitle,
    path: relPath,
    ...(summary ? { summary } : {}),
    ...(description ? { description } : {}),
    ...(importText ? { import: importText } : {}),
    jsDocTags: cemEntry?.jsDocTags ?? {},
    renderer: 'web-components',
    ...(cemEntry?.apiDescription
      ? { apiDescription: cemEntry.apiDescription }
      : {}),
    props: cemEntry?.props ?? {},
    ...(cemEntry
      ? {
          slots: cemEntry.slots,
          events: cemEntry.events,
          cssProperties: cemEntry.cssProperties,
          cssParts: cemEntry.cssParts,
        }
      : {}),
    ...(Object.keys(subcomponents).length > 0 ? { subcomponents } : {}),
    stories,
  };
}

/**
 * Derive a fallback Storybook title for a standalone `.mdx` file when `<Meta>` has no `title`.
 *
 * @param {string} mdxFile - Absolute path to the `.mdx` file.
 * @param {string} baseDir - Base directory configured in `.storybook/main.ts`.
 * @param {string} titlePrefix - Title prefix configured in `.storybook/main.ts`.
 * @returns {string} Derived hierarchy title.
 */
function deriveFallbackMdxTitle(mdxFile, baseDir, titlePrefix) {
  const rel = path
    .relative(baseDir, mdxFile)
    .replace(/\\/g, '/')
    .replace(/\.mdx$/, '');
  const segments = rel
    .split('/')
    .map((seg) =>
      seg.replace(/[-_]+/g, ' ').replace(/^\w/, (ch) => ch.toUpperCase())
    );
  return `${titlePrefix}/${segments.join('/')}`;
}

/**
 * Extract a concise prose summary from raw MDX content (skipping imports, JSX tags, and headings).
 *
 * @param {string} content - Raw MDX file text.
 * @returns {string | undefined} First prose paragraph summary.
 */
export function extractMdxSummary(content) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const paragraphLines = [];
  let inCodeFence = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) {
      continue;
    }
    if (
      !trimmed ||
      trimmed.startsWith('import ') ||
      trimmed.startsWith('export ') ||
      trimmed.startsWith('<') ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('{/*')
    ) {
      if (paragraphLines.length > 0) {
        break;
      }
      continue;
    }
    paragraphLines.push(trimmed);
  }

  return toSummary(paragraphLines.join(' '));
}

/**
 * Parse a public `.mdx` documentation file and attach or register it in `docs.json`.
 *
 * @param {object} params - MDX parsing parameters.
 * @param {string} params.mdxFile - Absolute path to the `.mdx` file.
 * @param {string} params.baseDir - Base directory for title resolution.
 * @param {string} params.titlePrefix - Storybook `titlePrefix` for `baseDir`.
 * @param {string} params.repoRoot - Repository root path.
 * @param {Map<string, object>} params.storyByPath - Map from absolute `.stories.ts` path to parsed component manifest.
 * @returns {{ excluded?: boolean, attachedComponentId?: string, doc: object }} Parsed docs entry.
 */
function parseMdxFile({
  mdxFile,
  baseDir,
  titlePrefix,
  repoRoot,
  storyByPath,
}) {
  const content = readFileSync(mdxFile, 'utf8');
  const metaTagMatch = content.match(/<Meta\b([\s\S]*?)\/>/);
  const metaAttrs = metaTagMatch ? metaTagMatch[1] : '';

  if (
    /tags\s*=\s*\{\s*\[[^\]]*['"]!manifest['"][^\]]*\]\s*\}/.test(metaAttrs)
  ) {
    return { excluded: true, doc: {} };
  }

  const relPath = `./${path.relative(repoRoot, mdxFile).replace(/\\/g, '/')}`;
  const ofMatch = metaAttrs.match(/\bof\s*=\s*\{\s*([A-Za-z_$][\w$]*)\s*\}/);

  if (ofMatch) {
    const namespaceIdent = ofMatch[1];
    const importRegex = new RegExp(
      `import\\s+\\*\\s+as\\s+${namespaceIdent}\\s+from\\s+['"]([^'"]+)['"]`
    );
    const importMatch = content.match(importRegex);
    if (importMatch) {
      const rawImport = importMatch[1];
      const baseCandidate = path.resolve(
        path.dirname(mdxFile),
        rawImport.replace(/\.js$/, '')
      );
      const storyCandidate = existsSync(`${baseCandidate}.ts`)
        ? `${baseCandidate}.ts`
        : baseCandidate;
      const targetComponent = storyByPath.get(storyCandidate);
      if (targetComponent) {
        const docId = `${targetComponent.id}--docs`;
        const summary = extractMdxSummary(content) ?? targetComponent.summary;
        return {
          attachedComponentId: targetComponent.id,
          doc: {
            id: docId,
            name: 'Docs',
            title: targetComponent.title,
            path: relPath,
            ...(summary ? { summary } : {}),
            content,
          },
        };
      }
    }
  }

  const metaTitleMatch = metaAttrs.match(/\btitle\s*=\s*(['"])([\s\S]*?)\1/);
  const rawTitle = metaTitleMatch ? metaTitleMatch[2].trim() : undefined;
  const fullTitle = rawTitle
    ? rawTitle.startsWith(`${titlePrefix}/`) || rawTitle === titlePrefix
      ? rawTitle
      : `${titlePrefix}/${rawTitle}`
    : deriveFallbackMdxTitle(mdxFile, baseDir, titlePrefix);

  const docId = `${toStorybookId(fullTitle)}--docs`;
  const headingMatch = content.match(/^#\s+(.+)$/m);
  const summary = extractMdxSummary(content);

  return {
    doc: {
      id: docId,
      name: headingMatch ? headingMatch[1].trim() : 'Docs',
      title: fullTitle,
      path: relPath,
      ...(summary ? { summary } : {}),
      content,
    },
  };
}

/**
 * Generate Storybook-11-shaped `components.json` and `docs.json` manifests from SWC's Gen 2 sources.
 *
 * @param {object} [options] - Generation options.
 * @param {string} [options.repoRoot] - Repository root directory.
 * @param {string} [options.outDir] - Destination directory for `components.json` and `docs.json`.
 * @param {string} [options.cemPath] - Custom Elements Manifest JSON path.
 * @returns {{ componentsManifest: object, docsManifest: object, componentsPath: string, docsPath: string }} Generated manifest payloads and file paths.
 */
export function generateManifests(options = {}) {
  const startedAt = Date.now();
  const repoRoot = path.resolve(options.repoRoot ?? DEFAULT_REPO_ROOT);
  const outDir = path.resolve(options.outDir ?? DEFAULT_OUT_DIR);
  const swcDir = path.join(repoRoot, 'gen2/packages/swc');
  const iconsDir = path.join(repoRoot, 'gen2/packages/icons');
  const storybookDir = path.join(swcDir, '.storybook');
  const cemPath = path.resolve(
    options.cemPath ?? path.join(swcDir, 'dist/custom-elements.json')
  );

  const cemIndex = loadCemIndex(cemPath, swcDir);

  const storySources = [
    { dir: path.join(swcDir, 'components'), titlePrefix: 'Components' },
    { dir: path.join(swcDir, 'patterns'), titlePrefix: 'Patterns' },
    { dir: iconsDir, titlePrefix: 'Icons' },
  ];

  const isPublicStoryFile = (filePath) =>
    filePath.endsWith('.stories.ts') &&
    !filePath.endsWith('.internal.stories.ts') &&
    !filePath.endsWith('.vrt.ts') &&
    !filePath.endsWith('.test.ts');

  const components = {};
  const storyByPath = new Map();

  for (const { dir, titlePrefix } of storySources) {
    const files = walkFiles(dir, isPublicStoryFile);
    for (const storyFile of files) {
      const manifestEntry = parseStoryFileToManifest({
        storyFile,
        titlePrefix,
        repoRoot,
        swcDir,
        cemIndex,
      });
      if (manifestEntry) {
        components[manifestEntry.id] = manifestEntry;
        storyByPath.set(storyFile, manifestEntry);
      }
    }
  }

  const mdxSources = [
    {
      dir: path.join(storybookDir, 'learn-about-swc'),
      titlePrefix: 'Learn about SWC',
      filter: (filePath) =>
        path.dirname(filePath) === path.join(storybookDir, 'learn-about-swc') &&
        filePath.endsWith('.mdx'),
    },
    {
      dir: path.join(storybookDir, 'ai-and-tooling'),
      titlePrefix: 'AI and tooling',
      filter: (filePath) =>
        path.dirname(filePath) === path.join(storybookDir, 'ai-and-tooling') &&
        filePath.endsWith('.mdx'),
    },
    {
      dir: path.join(storybookDir, 'guides'),
      titlePrefix: 'Guides',
      filter: (filePath) =>
        filePath.endsWith('.mdx') && !filePath.endsWith('documentation.mdx'),
    },
    {
      dir: path.join(storybookDir, 'resources'),
      titlePrefix: 'Resources',
      filter: (filePath) => filePath.endsWith('.mdx'),
    },
    {
      dir: path.join(swcDir, 'components'),
      titlePrefix: 'Components',
      filter: (filePath) =>
        filePath.endsWith('.mdx') && !filePath.endsWith('.internal.mdx'),
    },
    {
      dir: path.join(swcDir, 'patterns'),
      titlePrefix: 'Patterns',
      filter: (filePath) =>
        filePath.endsWith('.mdx') && !filePath.endsWith('.internal.mdx'),
    },
    {
      dir: iconsDir,
      titlePrefix: 'Icons',
      filter: (filePath) =>
        filePath.endsWith('.mdx') && !filePath.endsWith('.internal.mdx'),
    },
  ];

  const docs = {};

  for (const { dir, titlePrefix, filter } of mdxSources) {
    const files = walkFiles(dir, filter);
    for (const mdxFile of files) {
      const parsed = parseMdxFile({
        mdxFile,
        baseDir: dir,
        titlePrefix,
        repoRoot,
        storyByPath,
      });
      if (parsed.excluded) {
        continue;
      }
      docs[parsed.doc.id] = parsed.doc;
      if (
        parsed.attachedComponentId &&
        components[parsed.attachedComponentId]
      ) {
        const target = components[parsed.attachedComponentId];
        target.docs = target.docs ?? {};
        target.docs[parsed.doc.id] = parsed.doc;
      }
    }
  }

  const durationMs = Date.now() - startedAt;
  const componentsManifest = {
    v: 0,
    components,
    meta: {
      docgen: 'custom-elements-manifest',
      durationMs,
    },
  };

  const docsManifest = {
    v: 0,
    docs,
  };

  mkdirSync(outDir, { recursive: true });
  const componentsPath = path.join(outDir, 'components.json');
  const docsPath = path.join(outDir, 'docs.json');

  writeFileSync(
    componentsPath,
    `${JSON.stringify(componentsManifest, null, 2)}\n`,
    'utf8'
  );
  writeFileSync(docsPath, `${JSON.stringify(docsManifest, null, 2)}\n`, 'utf8');

  return {
    componentsManifest,
    docsManifest,
    componentsPath,
    docsPath,
  };
}

/**
 * Parse CLI flags when invoked directly via `node src/generate-manifests.js`.
 *
 * @param {string[]} argv - Command-line argument vector.
 * @returns {{ outDir?: string, repoRoot?: string, cemPath?: string }} Parsed CLI options.
 */
function parseCliArgs(argv) {
  const parsed = {};
  for (let idx = 0; idx < argv.length; idx += 1) {
    const arg = argv[idx];
    if (arg === '--out' && argv[idx + 1]) {
      parsed.outDir = argv[idx + 1];
      idx += 1;
    } else if (arg === '--repo-root' && argv[idx + 1]) {
      parsed.repoRoot = argv[idx + 1];
      idx += 1;
    } else if (arg === '--cem' && argv[idx + 1]) {
      parsed.cemPath = argv[idx + 1];
      idx += 1;
    }
  }
  return parsed;
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const cliOptions = parseCliArgs(process.argv.slice(2));
  const result = generateManifests(cliOptions);
  const componentCount = Object.keys(
    result.componentsManifest.components
  ).length;
  const storyCount = Object.values(result.componentsManifest.components).reduce(
    (sum, item) => sum + (item.stories?.length ?? 0),
    0
  );
  const docsCount = Object.keys(result.docsManifest.docs).length;
  process.stdout.write(
    `[@adobe/swc-storybook-mcp] Generated ${componentCount} components (${storyCount} stories) -> ${result.componentsPath}\n` +
      `[@adobe/swc-storybook-mcp] Generated ${docsCount} docs entries -> ${result.docsPath}\n`
  );
}
