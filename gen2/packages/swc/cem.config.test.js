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
 * Tests for the CEM plugins in cem.config.js. They run the analyzer in-process,
 * without writing files, and check the manifest that Storybook reads.
 *
 * Usage:
 *   yarn workspace @adobe/spectrum-wc test:cem
 */

import { create, ts } from '@custom-elements-manifest/analyzer';
import { cli } from '@custom-elements-manifest/analyzer/cli.js';
import assert from 'node:assert/strict';
import path from 'node:path';
import process from 'node:process';
import { before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import config from './cem.config.js';

const packageDir = path.dirname(fileURLToPath(import.meta.url));

let manifest;

const declarations = () =>
  manifest.modules.flatMap((module) => module.declarations ?? []);

const element = (tagName) => {
  const declaration = declarations().find((d) => d.tagName === tagName);
  assert.ok(declaration, `${tagName} is in the manifest`);
  return declaration;
};

const field = (declaration, name) =>
  declaration.members?.find(
    (member) => member.kind === 'field' && member.name === name
  );

const attribute = (declaration, name) =>
  declaration.attributes?.find((entry) => entry.name === name);

/** Every `parsedType.text` in a manifest node, at any depth. */
const parsedTypes = (node, texts = []) => {
  if (node && typeof node === 'object') {
    if (node.parsedType) {
      texts.push(node.parsedType.text);
    }
    for (const value of Object.values(node)) {
      parsedTypes(value, texts);
    }
  }
  return texts;
};

describe('cem.config.js', () => {
  before(async () => {
    // type-parser looks for tsconfig.cem.json in the working directory.
    process.chdir(packageDir);
    manifest = await cli({
      argv: ['analyze', '--config', 'cem.config.js', '--quiet'],
      cwd: packageDir,
      noWrite: true,
    });
  });

  test('has no compiler symbol ids, which change between programs', () => {
    assert.doesNotMatch(JSON.stringify(manifest), /__@\w+@\d+/);
  });

  test('has no structural parsedType at any depth', () => {
    const structural = parsedTypes(manifest).filter((text) =>
      text.includes('{')
    );
    assert.deepEqual(structural, []);
  });

  test('expands union aliases on members that a mixin provides', () => {
    const meter = element('swc-meter');
    assert.equal(
      field(meter, 'labelPosition')?.parsedType?.text,
      "'top' | 'side'"
    );
    assert.equal(
      attribute(meter, 'label-position')?.parsedType?.text,
      "'top' | 'side'"
    );
  });

  test('records the defaults of accessor-backed properties', () => {
    const tabs = element('swc-tabs');
    assert.equal(field(tabs, 'density')?.default, 'regular');
    assert.equal(field(tabs, 'keyboardActivation')?.default, 'automatic');
    assert.equal(
      field(element('swc-accordion-item'), 'open')?.default,
      'false'
    );
  });

  test('resolves fields initialized from a named constant', () => {
    const tabs = element('swc-tabs');
    assert.equal(field(tabs, 'direction')?.default, 'horizontal');
    assert.equal(attribute(tabs, 'direction')?.default, 'horizontal');
    assert.equal(field(element('swc-avatar'), 'size')?.default, '100');
    assert.equal(field(element('swc-thumbnail'), 'fit')?.default, 'contain');
    assert.equal(field(element('swc-accordion'), 'level')?.default, '3');
    assert.equal(field(element('swc-dropzone'), 'dropEffect')?.default, 'copy');
  });

  test('keeps no accessor default from the previous watch pass', () => {
    // `cem analyze --watch` calls `create()` again with the same plugins.
    const plugins = config.plugins.filter(
      (plugin) => plugin.name === 'cem-plugin-accessor-defaults'
    );
    const densityDefault = (backingField) => {
      const source = ts.createSourceFile(
        'fixture.ts',
        `export class Fixture {
          private ${backingField};
          get density() { return this._density; }
        }`,
        ts.ScriptTarget.ES2015,
        true
      );
      const [fixture] = create({ modules: [source], plugins }).modules[0]
        .declarations;
      return field(fixture, 'density')?.default;
    };

    assert.equal(densityDefault("_density = 'regular'"), 'regular');
    assert.equal(densityDefault('_density?: string'), undefined);
  });

  test('drops the events that the analyzer cannot name', () => {
    for (const declaration of declarations()) {
      for (const event of declaration.events ?? []) {
        assert.ok(event.name, `${declaration.name} has an unnamed event`);
      }
    }
    const eventNames = (tagName) =>
      element(tagName).events?.map((event) => event.name);
    assert.deepEqual(eventNames('swc-tooltip'), [
      'swc-open',
      'swc-close',
      'swc-after-open',
      'swc-after-close',
    ]);
    assert.ok(!eventNames('swc-response-status').includes('type'));
    assert.ok(!eventNames('swc-response-status-step').includes('type'));
    assert.ok(
      eventNames('swc-accordion-item').includes('swc-accordion-item-toggle')
    );
  });

  test('exports class guidance tags in source order', () => {
    const button = element('swc-button');
    assert.deepEqual(
      button.usageGuidelines?.map((entry) => entry.title),
      [
        'Use icons only when necessary',
        "Don't override color",
        'When to use static black and static white',
        "Don't use the pending state for long progress",
        'Use a button group to show additional actions',
        'Display a popover when featuring subsequent options',
      ]
    );
    assert.equal(button.contentStandards?.length, 5);
    assert.match(
      button.usageGuidelines[3].description,
      /\[progress bar\]\(https:\/\/spectrum\.adobe\.com\/web\/swc\/components\/progress-bar\)/
    );
  });

  test('splits guidance on the first separator and keeps paragraphs', () => {
    const plugins = config.plugins.filter(
      (plugin) => plugin.name === 'cem-plugin-component-guidance'
    );
    const source = ts.createSourceFile(
      'fixture.ts',
      `/**
       * Fixture.
       *
       * @usageGuideline Title - Body with a - dash.
       *
       * Second paragraph.
       * @contentStandard Untitled body
       * @contentStandard
       */
      export class Fixture {}`,
      ts.ScriptTarget.ES2015,
      true
    );
    const [fixture] = create({ modules: [source], plugins }).modules[0]
      .declarations;

    assert.deepEqual(fixture.usageGuidelines, [
      {
        title: 'Title',
        description: 'Body with a - dash.\n\nSecond paragraph.',
      },
    ]);
    assert.deepEqual(fixture.contentStandards, [
      { description: 'Untitled body' },
    ]);
  });

  test('gives each attribute the parsedType of the field it reflects', () => {
    assert.equal(
      attribute(element('swc-action-button'), 'size')?.parsedType?.text,
      "'xs' | 's' | 'm' | 'l' | 'xl'"
    );
    assert.equal(
      attribute(element('swc-meter'), 'size')?.parsedType?.text,
      "'s' | 'm' | 'l' | 'xl'"
    );

    for (const declaration of declarations()) {
      for (const entry of declaration.attributes ?? []) {
        const source = field(declaration, entry.fieldName);
        if (!source || source.type?.text !== entry.type?.text) {
          continue;
        }
        assert.deepEqual(
          entry.parsedType,
          source.parsedType,
          `${declaration.name} ${entry.name}`
        );
      }
    }
  });
});
