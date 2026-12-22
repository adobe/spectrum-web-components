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
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

import {
  buildApiReport,
  changesetProblem,
  diffReports,
} from '../api-report.js';

const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/manifest.json', import.meta.url), 'utf8')
);

describe('api-report', () => {
  const report = buildApiReport(fixture);

  test('reports the concrete class, not the core base', () => {
    assert.deepEqual(Object.keys(report), ['swc-widget']);
    assert.equal(report['swc-widget'].class, 'Widget');
  });

  test('records the public API without descriptions or private members', () => {
    assert.deepEqual(report['swc-widget'], {
      class: 'Widget',
      attributes: [
        { name: 'fill-style', property: 'fillStyle', type: 'string' },
        {
          name: 'variant',
          property: 'variant',
          type: "'accent' | 'neutral'",
          default: "'neutral'",
          reflects: true,
        },
      ],
      properties: [
        { name: 'fillStyle', type: 'string', attribute: 'fill-style' },
        {
          name: 'variant',
          type: "'accent' | 'neutral'",
          default: "'neutral'",
          attribute: 'variant',
        },
      ],
      methods: [
        {
          name: 'toggle',
          parameters: [{ name: 'force', type: 'boolean', optional: true }],
          return: 'void',
        },
      ],
      events: [{ name: 'swc-change', type: 'CustomEvent' }],
      slots: ['', 'icon'],
      cssProperties: ['--swc-widget-gap'],
    });
  });

  test('a renamed attribute shows up as a removal and an addition', () => {
    const renamed = structuredClone(fixture);
    const widget = renamed.modules[1].declarations[0];
    widget.attributes[1].name = 'fill';
    widget.members[2].attribute = 'fill';

    const changes = diffReports(report, buildApiReport(renamed));
    assert.deepEqual(changes.slice(0, 2), [
      '<swc-widget> attributes: removed fill-style',
      '<swc-widget> attributes: added fill',
    ]);
  });

  test('a dropped reflect and a changed default are reported', () => {
    const changed = structuredClone(fixture);
    const widget = changed.modules[1].declarations[0];
    delete widget.members[1].reflects;
    widget.attributes[0].default = "'accent'";

    const changes = diffReports(report, buildApiReport(changed));
    assert.equal(changes.length, 1);
    assert.match(changes[0], /attributes: changed variant/);
    assert.match(changes[0], /"default":"'accent'"/);
    assert.doesNotMatch(changes[0], /now: .*"reflects":true/);
  });

  test('equal reports have no differences', () => {
    assert.deepEqual(diffReports(report, buildApiReport(fixture)), []);
  });
});

describe('changeset check', () => {
  const changeset = (frontmatter) => ({
    file: 'gen2/.changeset/x.md',
    text: `---\n${frontmatter}\n---\n\nChanged the API.\n`,
  });

  test('accepts a changeset that releases @adobe/spectrum-wc', () => {
    assert.equal(
      changesetProblem([changeset("'@adobe/spectrum-wc': minor")]),
      undefined
    );
    assert.equal(
      changesetProblem([
        changeset(
          '\'@adobe/spectrum-wc-core\': patch\n"@adobe/spectrum-wc": patch'
        ),
      ]),
      undefined
    );
  });

  test('rejects a changeset for another package only', () => {
    assert.match(
      changesetProblem([changeset("'@adobe/spectrum-wc-core': patch")]),
      /no added changeset releases @adobe\/spectrum-wc$/
    );
    assert.ok(changesetProblem([]));
  });

  test('rejects a changeset with malformed frontmatter', () => {
    assert.match(
      changesetProblem([
        { file: 'gen2/.changeset/bad.md', text: 'No frontmatter.\n' },
        // YAML doesn't allow an unquoted `@`, so `changeset version` fails.
        changeset('@adobe/spectrum-wc: minor'),
      ]),
      /bad\.md, gen2\/\.changeset\/x\.md has malformed frontmatter/
    );
  });
});
