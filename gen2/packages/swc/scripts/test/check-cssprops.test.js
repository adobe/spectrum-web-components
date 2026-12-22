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

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  checkCssProperties,
  customPropertyUsage,
  scriptPropertyUsage,
} from '../check-cssprops.js';

const WIDGET_CSS = `
:host {
  --_swc-widget-gap: var(--swc-widget-gap, var(--swc-spacing-100));
  --swc-child-color: red;
}
.swc-Widget {
  gap: var(--_swc-widget-gap);
  color: var(--swc-widget-color);
}
`;

/** A clean package: one element whose CSS matches its `@cssprop` tags. */
const cleanInput = () => ({
  elements: [
    {
      tagName: 'swc-widget',
      module: 'components/widget/Widget.ts',
      cssProperties: [
        '--swc-widget-gap',
        '--swc-widget-color',
        '--swc-child-color',
      ],
      cssFiles: ['components/widget/widget.css'],
    },
    {
      tagName: 'swc-child',
      module: 'components/child/Child.ts',
      cssProperties: [],
      cssFiles: ['components/child/child.css'],
    },
  ],
  stylesheets: new Map([
    ['components/widget/widget.css', WIDGET_CSS],
    [
      'components/child/child.css',
      '.swc-Child { color: var(--swc-child-color); }',
    ],
  ]),
  tokens: new Set(['--swc-spacing-100']),
  scriptMentions: new Set(),
  runtimeProperties: {},
});

const rules = (input) =>
  checkCssProperties(input).map((finding) => finding.rule);

describe('check-cssprops', () => {
  test('a documented, used, and defined API passes', () => {
    assert.deepEqual(checkCssProperties(cleanInput()), []);
  });

  test('reports an undocumented public hook with its line', () => {
    const input = cleanInput();
    input.stylesheets.set(
      'components/widget/widget.css',
      `${WIDGET_CSS}\n.swc-Widget-icon { size: var(--swc-widget-icon-size); }`
    );
    const [finding] = checkCssProperties(input);
    assert.equal(finding.rule, 'undocumented');
    assert.equal(finding.file, 'components/widget/widget.css');
    assert.equal(finding.line, 11);
    assert.match(finding.message, /--swc-widget-icon-size/);
  });

  test('reports an @cssprop that no CSS reads', () => {
    const input = cleanInput();
    input.elements[0].cssProperties.push('--swc-widget-radius');
    assert.deepEqual(rules(input), ['unused-cssprop']);
  });

  test('a hook set for descendants to read counts as used', () => {
    const input = cleanInput();
    input.stylesheets.set(
      'components/child/child.css',
      '.swc-Child { color: blue; }'
    );
    // Nothing reads --swc-child-color now, so setting it is not enough.
    assert.deepEqual(rules(input), ['unused-cssprop', 'set-never-read']);
  });

  test('reports @cssprop on a private property and a wrong prefix', () => {
    const input = cleanInput();
    input.elements[0].cssProperties.push(
      '--_swc-widget-gap',
      '--mod-widget-gap'
    );
    assert.deepEqual(rules(input), [
      'private-cssprop',
      'cssprop-prefix',
      'unused-cssprop',
    ]);
  });

  test('reports a private property that is set but never read', () => {
    const input = cleanInput();
    input.stylesheets.set(
      'components/child/child.css',
      '.swc-Child { --_swc-child-unused: 1px; color: var(--swc-child-color); }'
    );
    assert.deepEqual(rules(input), ['set-never-read']);
  });

  test('a script that mentions a property counts as reading and setting it', () => {
    const input = cleanInput();
    input.stylesheets.set(
      'components/child/child.css',
      '.swc-Child { --_swc-child-width: 1px; color: var(--swc-child-color); inline-size: var(--_swc-child-fill); }'
    );
    input.scriptMentions = new Set(['--_swc-child-width', '--_swc-child-fill']);
    assert.deepEqual(rules(input), []);
  });

  test('reports a private property that is read but never set', () => {
    const input = cleanInput();
    input.stylesheets.set(
      'components/child/child.css',
      '.swc-Child { color: var(--swc-child-color); padding: var(--_swc-child-padding, 4px); }'
    );
    assert.deepEqual(rules(input), ['read-never-defined']);
  });

  test('a container style query reads a property', () => {
    const input = cleanInput();
    input.stylesheets.set(
      'components/child/child.css',
      `.swc-Child { --_swc-child-layout: grid; color: var(--swc-child-color); }
       @container style(--_swc-child-layout: grid) { .swc-Child { display: grid; } }`
    );
    assert.deepEqual(rules(input), []);
  });

  test('reports a custom property without the gen2 prefix', () => {
    const input = cleanInput();
    input.stylesheets.set(
      'components/child/child.css',
      '.swc-Child { color: var(--swc-child-color); --spectrum-child-gap: 1px; }'
    );
    assert.deepEqual(rules(input), ['foreign-prefix']);
  });

  test('runtime properties are exempt, but a stale entry fails', () => {
    const input = cleanInput();
    input.stylesheets.set(
      'components/child/child.css',
      '.swc-Child { color: var(--swc-child-color); inline-size: var(--swc-runtime-size); }'
    );
    input.runtimeProperties = { '--swc-runtime-size': 'Set by a controller.' };
    assert.deepEqual(rules(input), ['stale-runtime-property']);
    input.coreScriptMentions = new Set(['--swc-runtime-size']);
    assert.deepEqual(rules(input), []);
  });

  test('scriptPropertyUsage reads literals only and tells reads from sets', () => {
    const { reads, sets } = scriptPropertyUsage(`
/**
 * @cssprop --swc-doc-only - Documented, but no code uses it.
 */
// --swc-line-comment
this.style.setProperty('--swc-set', '1px');
getComputedStyle(this).getPropertyValue('--swc-get');
const t = html\`<div style="--swc-inline: 1px; width: var(--swc-read)">\${x}\`;
const both = '--swc-other';
`);
    assert.deepEqual([...reads].sort(), [
      '--swc-get',
      '--swc-other',
      '--swc-read',
    ]);
    assert.deepEqual([...sets].sort(), [
      '--swc-inline',
      '--swc-other',
      '--swc-set',
    ]);
  });

  test('a property that only a JSDoc comment mentions is not read', () => {
    const input = cleanInput();
    input.stylesheets.set(
      'components/child/child.css',
      '.swc-Child { --_swc-child-width: 1px; color: var(--swc-child-color); }'
    );
    const usage = scriptPropertyUsage(
      '/** @cssprop --_swc-child-width - Doc. */\nexport class Child {}'
    );
    input.scriptReads = usage.reads;
    input.scriptSets = usage.sets;
    assert.deepEqual(rules(input), ['set-never-read']);
  });

  test('scriptPropertyUsage ignores a comment after a closing brace', () => {
    const { reads, sets } = scriptPropertyUsage(
      'if (x) { y(); }\n/** Uses --swc-doc-only. */\nconst t = `a ${{ b: 1 }.b} --swc-tail`;'
    );
    assert.deepEqual([...reads], ['--swc-tail']);
    assert.deepEqual([...sets], ['--swc-tail']);
  });

  test('customPropertyUsage ignores comments', () => {
    const { reads, sets } = customPropertyUsage(
      '/* var(--swc-commented) */ .a { --_swc-a: 1px; width: var(--_swc-a); }'
    );
    assert.deepEqual([...reads.keys()], ['--_swc-a']);
    assert.deepEqual([...sets.keys()], ['--_swc-a']);
  });
});
