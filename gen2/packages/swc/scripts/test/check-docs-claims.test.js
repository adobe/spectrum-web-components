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
  applyAllowlist,
  checkDocsPage,
  createImportResolver,
  elementApis,
  resolveExport,
} from '../check-docs-claims.js';
import { REPO_ROOT } from '../manifest.js';

const element = (path, tagName, api) => ({
  kind: 'javascript-module',
  path,
  declarations: [{ kind: 'class', name: tagName, tagName, ...api }],
});

const gen2 = elementApis({
  modules: [
    element('components/menu/Menu.ts', 'swc-menu', {
      attributes: [{ name: 'size' }, { name: 'placement' }],
      members: [{ kind: 'field', name: 'triggerElement' }],
      events: [{ name: 'swc-open' }],
      cssProperties: [{ name: '--swc-menu-item-padding-inline' }],
    }),
    element('components/menu-item/MenuItem.ts', 'swc-menu-item', {
      attributes: [{ name: 'size' }, { name: 'disabled' }],
      slots: [{ name: 'label' }, { name: 'visual' }, { name: 'secondary' }],
    }),
    element('components/button/Button.ts', 'swc-button', {}),
    element('components/button-group/ButtonGroup.ts', 'swc-button-group', {
      attributes: [{ name: 'align' }],
    }),
  ],
});

// gen1 `sp-menu-item` gets `href` from a mixin, the way LikeAnchor does.
const gen1 = elementApis({
  modules: [
    element('packages/menu/src/Menu.js', 'sp-menu', {
      attributes: [{ name: 'label' }],
      mixins: [
        { name: 'SizedMixin', package: '@spectrum-web-components/base' },
      ],
    }),
    element('packages/menu/src/MenuItem.js', 'sp-menu-item', {
      attributes: [{ name: 'value' }],
      slots: [{ name: '' }, { name: 'icon' }, { name: 'value' }],
      mixins: [
        {
          name: 'LikeAnchor',
          package: '@spectrum-web-components/shared/src/like-anchor.js',
        },
      ],
    }),
    {
      kind: 'javascript-module',
      path: 'tools/base/src/sizedMixin.js',
      declarations: [
        { kind: 'mixin', name: 'SizedMixin', attributes: [{ name: 'size' }] },
      ],
    },
    {
      kind: 'javascript-module',
      path: 'tools/shared/src/like-anchor.js',
      declarations: [
        { kind: 'mixin', name: 'LikeAnchor', attributes: [{ name: 'href' }] },
      ],
    },
  ],
});

const check = (text, file = 'components/menu/migration-guide.mdx') =>
  checkDocsPage({
    file,
    text,
    gen2,
    gen1,
    knownCustomProperties: new Set(['--swc-menu-item-padding-inline']),
  });

const claims = (text, file) =>
  check(text, file).map((finding) => finding.claim);

describe('check-docs-claims', () => {
  test('replaying the #6949 "Before" snippet fails: sp-menu-item has no size', () => {
    const findings = check(
      [
        '```html',
        '<!-- Before -->',
        '<sp-menu size="l">',
        '  <sp-menu-item size="l">Cut</sp-menu-item>',
        '</sp-menu>',
        '```',
      ].join('\n')
    );
    assert.deepEqual(
      findings.map(({ rule, line, claim }) => ({ rule, line, claim })),
      [{ rule: 'unknown-attribute', line: 4, claim: '<sp-menu-item size>' }]
    );
  });

  test('inherited gen1 attributes and gen2 attributes pass', () => {
    assert.deepEqual(
      claims(
        '```html\n<sp-menu-item href="/a">A</sp-menu-item>\n<swc-menu size="l" placement="top" aria-label="Edit" .triggerElement=${t} @swc-open=${f}></swc-menu>\n```'
      ),
      []
    );
  });

  test('reports unknown tags, properties, and slots in snippets', () => {
    assert.deepEqual(
      claims(
        [
          '```html',
          '<swc-menu .trigger=${t}>',
          '  <swc-menu-item>',
          '    <span slot="label">Copy</span>',
          '    <kbd slot="value">C</kbd>',
          '  </swc-menu-item>',
          '  <swc-menu-group></swc-menu-group>',
          '</swc-menu>',
          '```',
        ].join('\n')
      ),
      [
        '<swc-menu .trigger>',
        '<swc-menu-group>',
        '<swc-menu-item> slot="value"',
      ]
    );
  });

  test('skips slot names bound with a Lit expression', () => {
    assert.deepEqual(
      claims(
        [
          '```ts',
          'html`<swc-menu-item>',
          "  <swc-menu-item slot=${'visual'}></swc-menu-item>",
          '  <swc-menu-item slot="${name}"></swc-menu-item>',
          '  <swc-menu-item slot="prefix-${name}"></swc-menu-item>',
          '  <swc-menu-item slot="nope"></swc-menu-item>',
          '</swc-menu-item>`;',
          '```',
        ].join('\n')
      ),
      ['<swc-menu-item> slot="nope"']
    );
  });

  test('checks backticked names next to attribute, slot, and event', () => {
    assert.deepEqual(
      claims(
        [
          'Set the `placement` attribute and the `swc-menu-item` `label` slot.',
          'Listen for the `swc-open` event, or the native `click` event.',
          'Use the `tone` attribute and the `badge` slot.',
          'The 1st-gen `icon` slot becomes `visual`.',
        ].join('\n')
      ),
      ['tone member', 'badge slot']
    );
  });

  test('a denial is not a claim, and per-unit pages skip gen1 names', () => {
    assert.deepEqual(
      claims('`swc-menu` has no `label` property.', 'components/menu/menu.mdx'),
      []
    );
    assert.deepEqual(
      claims('Use the `icon` slot.', 'components/menu/menu.mdx'),
      ['icon slot']
    );
  });

  test('prose names count for the page family and elements named nearby', () => {
    const menu = 'components/menu/menu.mdx';
    const item = 'components/menu-item/menu-item.mdx';
    assert.deepEqual(claims('Fill the `secondary` slot.', menu), []);
    assert.deepEqual(
      claims('Set the `placement` attribute of `swc-menu`.', item),
      []
    );
    assert.deepEqual(
      claims('Wrap it in `swc-menu`.\n\nSet the `placement` attribute.', item),
      ['placement member']
    );
  });

  test('a group is not a child of the element it groups', () => {
    const text = 'Set the `align` attribute.';
    assert.deepEqual(claims(text, 'components/button/button.mdx'), [
      'align member',
    ]);
    assert.deepEqual(
      claims(text, 'components/button-group/button-group.mdx'),
      []
    );
  });

  test('reports unknown --swc-* properties and ignores comments', () => {
    assert.deepEqual(
      claims(
        'Set `--swc-menu-item-padding-inline` or `--swc-menu-gap`.\n{/* `<swc-later>` */}'
      ),
      ['--swc-menu-gap']
    );
  });

  test('the allowlist removes matching findings and reports stale entries', () => {
    const findings = check('Use the `tone` attribute.');
    const remaining = applyAllowlist(findings, [
      {
        file: 'components/menu/migration-guide.mdx',
        claim: 'tone member',
        reason: 'Test.',
      },
      {
        file: 'components/menu/menu.mdx',
        claim: 'gone member',
        reason: 'Test.',
      },
    ]);
    assert.deepEqual(
      remaining.map((finding) => finding.rule),
      ['stale-allowlist']
    );
  });

  test('resolveExport prefers the exact key, then the longest pattern', () => {
    const exportsMap = {
      './*': { import: './dist/components/*/index.js' },
      './*.css': { default: './dist/*.css' },
      './components/*': { import: './dist/components/*/index.js' },
      './components/*.js': { default: './dist/components/*.js' },
      './link.css': { default: './dist/link.css' },
    };
    assert.equal(
      resolveExport(exportsMap, './components/menu/swc-menu.js'),
      './dist/components/menu/swc-menu.js'
    );
    assert.equal(resolveExport(exportsMap, './link.css'), './dist/link.css');
    assert.equal(
      resolveExport(exportsMap, './badge'),
      './dist/components/badge/index.js'
    );
  });

  test('imports resolve against the real package exports (#6295)', () => {
    const resolve = createImportResolver(REPO_ROOT);
    // The typography guide once documented a path that the exports map
    // doesn't ship; the stylesheet builds flat into dist/.
    assert.equal(
      resolve('@adobe/spectrum-wc/components/typography/typography.css'),
      false
    );
    assert.equal(resolve('@adobe/spectrum-wc/typography.css'), true);
    assert.equal(
      resolve('@adobe/spectrum-wc/components/menu/swc-menu.js'),
      true
    );
    assert.equal(
      resolve('@adobe/spectrum-wc/components/menu/swc-menuu.js'),
      false
    );
    assert.equal(resolve('@spectrum-web-components/menu/sp-menu.js'), true);
    assert.equal(resolve('@spectrum-web-components/tab-panel'), false);
  });

  test('reports unresolved imports in snippets and backticks', () => {
    const findings = checkDocsPage({
      file: 'components/menu/migration-guide.mdx',
      text: "Use `@adobe/spectrum-wc/menu.js` from `@adobe/spectrum-wc`.\n\n```js\nimport '@adobe/spectrum-wc';\nimport '@adobe/spectrum-wc/components/menu/swc-menu.js';\nimport '@adobe/spectrum-wc/components/menu/*';\n```",
      gen2,
      gen1,
      knownCustomProperties: new Set(),
      resolveImport: (specifier) => specifier.endsWith('swc-menu.js'),
    });
    // The bare name in prose names the package; importing it is an error.
    assert.deepEqual(
      findings.map((finding) => finding.claim),
      ['@adobe/spectrum-wc', '@adobe/spectrum-wc/menu.js']
    );
  });
});
