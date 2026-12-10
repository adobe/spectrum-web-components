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
 * Generic tests driven by the Custom Elements Manifest. For every gen2 custom
 * element they check that the runtime matches what the manifest documents:
 * default values, attribute reflection, and a dev warning for an invalid
 * value of every enum-like attribute. A new element is covered without
 * writing a test.
 *
 * Needs `dist/custom-elements.json`: run `yarn workspace @adobe/spectrum-wc
 * analyze` first.
 */

import { html } from 'lit';
import { expect } from '@storybook/test';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import { setupSwcWarningSpy } from '@swc-test-helpers/dom';

import apiReport from '../../api/swc.api.json';
import manifest from '../../dist/custom-elements.json';

// Registers every gen2 element.
import.meta.glob(['../*/swc-*.ts', '../../patterns/**/swc-*.ts'], {
  eager: true,
});

export default {
  title: 'Custom elements manifest/Tests',
  parameters: { docs: { disable: true, page: null } },
  tags: ['!autodocs', 'dev'],
  render: () => html`
    <div></div>
  `,
} satisfies Meta;

// ──────────────────────────────
//     MANIFEST
// ──────────────────────────────

type TypeEntry = { type?: { text?: string }; parsedType?: { text?: string } };

type Member = TypeEntry & {
  kind: string;
  name: string;
  privacy?: string;
  static?: boolean;
  readonly?: boolean;
  default?: string;
  attribute?: string;
  reflects?: boolean;
};

type Attribute = TypeEntry & {
  name: string;
  fieldName?: string;
  default?: string;
};

type Declaration = {
  name: string;
  tagName?: string;
  members?: Member[];
  attributes?: Attribute[];
  modulePath: string;
};

type ReportElement = { properties?: { name: string; default?: string }[] };

const report = apiReport as Record<string, ReportElement>;

/**
 * The custom element declarations, one per tag. A core base class that
 * documents the same `@element` as its concrete class loses to the concrete
 * class, which is the one that is registered.
 */
const elements: Declaration[] = (() => {
  const byTag = new Map<string, Declaration>();
  for (const module of manifest.modules) {
    for (const declaration of module.declarations as unknown as Declaration[]) {
      if (!declaration.tagName) {
        continue;
      }
      const existing = byTag.get(declaration.tagName);
      if (existing && !existing.modulePath.startsWith('../')) {
        continue;
      }
      byTag.set(declaration.tagName, {
        ...declaration,
        modulePath: module.path,
      });
    }
  }
  return [...byTag.values()].sort((a, b) =>
    a.tagName!.localeCompare(b.tagName!)
  );
})();

const isPublicField = (member: Member): boolean =>
  member.kind === 'field' &&
  !member.static &&
  member.privacy !== 'private' &&
  member.privacy !== 'protected' &&
  !member.name.startsWith('_');

const typeOf = (entry: TypeEntry): string =>
  entry.parsedType?.text ?? entry.type?.text ?? '';

/** The members of a union type text, such as `'s' | 'm'` -> `["'s'", "'m'"]`. */
const unionParts = (type: string): string[] =>
  type.split('|').map((part) => part.trim());

/** The string literals of a union type that has only literal members. */
const stringLiterals = (type: string): string[] | undefined => {
  const parts = unionParts(type).filter(
    (part) => part !== 'undefined' && part !== 'null'
  );
  if (parts.length < 2 || !parts.every((part) => /^'[^']*'$/.test(part))) {
    return undefined;
  }
  return parts.map((part) => part.slice(1, -1));
};

/** Whether a type is a union of string or number literals, such as `3 | 4`. */
const isLiteralUnion = (type: string): boolean => {
  const parts = unionParts(type).filter(
    (part) => part !== 'undefined' && part !== 'null'
  );
  return (
    parts.length > 1 &&
    (parts.every((part) => /^'[^']*'$/.test(part)) ||
      parts.every((part) => /^-?\d+(\.\d+)?$/.test(part)))
  );
};

const isNumericType = (type: string): boolean =>
  unionParts(type).some((part) => part === 'number' || /^-?\d/.test(part));

const UNVERIFIABLE = Symbol('unverifiable');

/**
 * Parses a manifest `default`, which is source text (`'neutral'`, `false`,
 * `100`) or the text of a JSDoc `@default` tag (`m`). Returns `UNVERIFIABLE`
 * for an expression this test can't evaluate.
 */
const parseDefault = (raw: string, type: string): unknown => {
  const text = raw.trim();
  const quoted = text.match(/^(['"])(.*)\1$/s);
  if (quoted) {
    return quoted[2];
  }
  if (text === 'true' || text === 'false') {
    return text === 'true';
  }
  if (text === 'null') {
    return null;
  }
  if (text === 'undefined') {
    return undefined;
  }
  if (text === '[]') {
    return [];
  }
  if (/^-?\d+(\.\d+)?$/.test(text)) {
    return isNumericType(type) ? Number(text) : text;
  }
  if (stringLiterals(type)?.includes(text) || type === 'string') {
    return text;
  }
  return UNVERIFIABLE;
};

const create = async (
  canvasElement: HTMLElement,
  tagName: string
): Promise<HTMLElement & Record<string, unknown>> => {
  const element = document.createElement(tagName) as HTMLElement &
    Record<string, unknown>;
  canvasElement.append(element);
  await (element as { updateComplete?: Promise<unknown> }).updateComplete;
  return element;
};

const settle = (element: HTMLElement): Promise<unknown> | undefined =>
  (element as { updateComplete?: Promise<unknown> }).updateComplete;

const format = (value: unknown): string =>
  typeof value === 'string'
    ? `'${value}'`
    : (JSON.stringify(value) ?? 'undefined');

// ──────────────────────────────
//     KNOWN EXCEPTIONS
// ──────────────────────────────

/**
 * `tag.member` entries whose runtime behavior intentionally differs from the
 * check, with the reason. Keep the reasons specific; each entry is a place
 * where the manifest and the runtime are allowed to disagree.
 */
const SKIP: Record<string, string> = {
  'swc-asset.loadState':
    "Tracks the slotted <img>: a bare asset has nothing to load, so it settles on 'loaded'.",
};

// ──────────────────────────────
//     TESTS
// ──────────────────────────────

export const DefaultsMatchManifestTest: Story = {
  play: async ({ canvasElement }) => {
    // Bare elements warn about missing content; capture those warnings.
    const { restore } = setupSwcWarningSpy();
    const mismatches: string[] = [];
    let checked = 0;
    for (const declaration of elements) {
      const tagName = declaration.tagName!;
      const element = await create(canvasElement, tagName);
      const reportProperties = report[tagName]?.properties ?? [];

      for (const member of (declaration.members ?? []).filter(isPublicField)) {
        if (member.default === undefined || SKIP[`${tagName}.${member.name}`]) {
          continue;
        }
        const expected = parseDefault(member.default, typeOf(member));
        if (expected === UNVERIFIABLE) {
          continue;
        }
        checked += 1;
        const actual = element[member.name];
        const matches = Array.isArray(expected)
          ? JSON.stringify(actual) === JSON.stringify(expected)
          : Object.is(actual, expected);
        if (!matches) {
          mismatches.push(
            `<${tagName}> ${member.name}: the manifest documents ${format(expected)}, the element has ${format(actual)}`
          );
        }

        // The committed API report is the reviewed contract. A default that
        // changes in both the code and its docs still has to update it.
        const reported = reportProperties.find(
          (entry) => entry.name === member.name
        );
        if (reported && reported.default !== member.default) {
          mismatches.push(
            `<${tagName}> ${member.name}: the default changed from ${reported.default} (gen2/packages/swc/api/swc.api.json) to ${member.default}. If intended, run \`yarn api:update\` and add a changeset.`
          );
        }
      }
      element.remove();
    }
    restore();
    expect(checked).toBeGreaterThan(0);
    expect(mismatches).toEqual([]);
  },
};

/** A valid value for a property, different from `current` where possible. */
const sampleValue = (type: string, current: unknown): unknown => {
  const literals = stringLiterals(type);
  if (literals) {
    return literals.find((literal) => literal !== current) ?? literals[0];
  }
  const parts = unionParts(type).filter(
    (part) => part !== 'undefined' && part !== 'null'
  );
  if (parts.length === 1 && parts[0] === 'boolean') {
    return !current;
  }
  const numbers = parts.filter((part) => /^-?\d/.test(part)).map(Number);
  if (numbers.length === parts.length && numbers.length > 0) {
    return numbers.find((number) => number !== current) ?? numbers[0];
  }
  if (parts.length === 1 && parts[0] === 'string') {
    return 'cem-test-value';
  }
  if (parts.length === 1 && parts[0] === 'number') {
    return current === 7 ? 8 : 7;
  }
  return UNVERIFIABLE;
};

export const ReflectedAttributesTest: Story = {
  play: async ({ canvasElement }) => {
    const { restore } = setupSwcWarningSpy();
    const mismatches: string[] = [];
    for (const declaration of elements) {
      const tagName = declaration.tagName!;
      const reflected = (declaration.members ?? []).filter(
        (member) =>
          isPublicField(member) &&
          member.reflects &&
          member.attribute &&
          !member.readonly &&
          !SKIP[`${tagName}.${member.name}`]
      );
      for (const member of reflected) {
        const element = await create(canvasElement, tagName);
        const attribute = member.attribute!;
        const value = sampleValue(typeOf(member), element[member.name]);
        if (value === UNVERIFIABLE) {
          element.remove();
          continue;
        }
        element[member.name] = value;
        await settle(element);
        const expected =
          typeof value === 'boolean' ? (value ? '' : null) : String(value);
        const actual = element.getAttribute(attribute);
        if (actual !== expected) {
          mismatches.push(
            `<${tagName}> ${member.name} = ${format(value)} reflects as ${attribute}=${format(actual)}, expected ${format(expected)}`
          );
        }
        element.remove();
      }
    }
    restore();
    expect(mismatches).toEqual([]);
  },
};

const INVALID_VALUE = 'cem-invalid-value';

export const InvalidEnumValueWarnsTest: Story = {
  parameters: {
    expectedWarnings: [
      'SWC-ACCESSIBLE-NAME-MISSING',
      'SWC-ENUM-INVALID',
      'SWC-SLOT-REQUIRED',
    ],
  },
  play: async ({ canvasElement }) => {
    const missing: string[] = [];
    let checked = 0;
    for (const declaration of elements) {
      const tagName = declaration.tagName!;
      for (const attribute of declaration.attributes ?? []) {
        if (
          !isLiteralUnion(typeOf(attribute)) ||
          SKIP[`${tagName}.${attribute.fieldName ?? attribute.name}`]
        ) {
          continue;
        }
        const element = await create(canvasElement, tagName);
        const { warnCalls, restore } = setupSwcWarningSpy();
        try {
          element.setAttribute(attribute.name, INVALID_VALUE);
          await settle(element);
          checked += 1;
          // The element itself warns, and the warning names the attribute.
          // A warning from a child that receives the value doesn't count.
          const warned = warnCalls.some(
            ([target, message, , options]) =>
              target === element &&
              (String(message).includes(`"${attribute.name}"`) ||
                JSON.stringify(
                  (options as { issues?: unknown } | undefined)?.issues ?? []
                ).includes(attribute.name))
          );
          if (!warned) {
            missing.push(
              `<${tagName} ${attribute.name}="${INVALID_VALUE}"> did not warn in dev mode; validate it with \`validateEnum\``
            );
          }
        } finally {
          restore();
          element.remove();
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  },
};
