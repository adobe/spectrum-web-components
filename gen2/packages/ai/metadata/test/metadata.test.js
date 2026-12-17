/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { literalValues } from '../src/extractors/components.js';
import { extractStoryExamples } from '../src/extractors/examples.js';
import { parseMigration } from '../src/extractors/migrations.js';
import { extractTokens, parseCssTokens } from '../src/extractors/tokens.js';
import { createSearchIndex, searchMetadata, tokenize } from '../src/search.js';

const rootDir = fileURLToPath(new URL('../../../../../', import.meta.url));
let metadata;
let service;
let api;

before(async () => {
  api = await import('../src/index.js');
  metadata = await api.generateMetadata({ rootDir });
  service = api.createMetadataService(metadata);
});

test('extracts the real button with expanded values and inherited reflection', () => {
  const button = service.getComponent('swc-button');
  assert.equal(button.className, 'Button');
  assert.equal(button.generation, 'gen2');
  assert.equal(button.category, 'component');
  assert.equal(button.internal, false);
  assert.match(button.since, /^2\./);
  assert.equal(button.packageName, '@adobe/spectrum-wc');
  assert.equal(
    button.registerImport,
    '@adobe/spectrum-wc/components/button/swc-button.js'
  );
  assert.equal(
    button.classImport,
    '@adobe/spectrum-wc/components/button/Button.js'
  );
  const variant = button.attributes.find(({ name }) => name === 'variant');
  assert.deepEqual(variant.values, [
    'primary',
    'secondary',
    'accent',
    'negative',
  ]);
  assert.equal(variant.type, "'primary' | 'secondary' | 'accent' | 'negative'");
  assert.equal(variant.reflects, true);
  assert.equal(variant.fieldName, 'variant');
  assert.ok(button.attributes.find(({ name }) => name === 'disabled').reflects);
  assert.ok(button.slots.some(({ name }) => name === 'icon'));
  assert.ok(button.events.some(({ name }) => name === 'click'));
  assert.ok(button.cssProperties.some(({ name }) => name.startsWith('--swc-')));
});

test('deduplicates core declarations and resolves every gen2 import on disk', async () => {
  const components = service.listComponents({ generation: 'gen2' });
  assert.ok(components.length > 35);
  assert.equal(
    new Set(components.map(({ tagName }) => tagName)).size,
    components.length
  );
  for (const component of components) {
    for (const key of ['registerImport', 'classImport']) {
      assert.ok(component[key], `${component.tagName}: ${key}`);
      const path = component[key].replace(
        '@adobe/spectrum-wc/',
        'gen2/packages/swc/'
      );
      await access(join(rootDir, path.replace(/\.js$/, '.ts')));
    }
  }
  const prompt = service.getComponent('PromptField');
  assert.equal(prompt.category, 'pattern');
  assert.equal(
    prompt.registerImport,
    '@adobe/spectrum-wc/patterns/ai-toolkit/prompt-field/swc-prompt-field.js'
  );
  assert.equal(service.getComponent('color-loupe').className, 'ColorLoupe');
  assert.equal(service.getComponent('nonexistent'), undefined);
});

test('extracts CSS-compatible token values including themes, scales, and shadows', () => {
  const tokens = service.listTokens();
  assert.ok(tokens.length > 1000);
  assert.equal(new Set(tokens.map(({ name }) => name)).size, tokens.length);
  assert.ok(
    tokens.every(
      ({ name, category, value }) =>
        name.startsWith('--swc-') &&
        category &&
        typeof value === 'string' &&
        !value.includes('[object Object]') &&
        !value.includes('undefined')
    )
  );
  const accent = tokens.find(
    ({ name }) => name === '--swc-accent-background-color-default'
  );
  assert.ok(accent.lightValue);
  assert.ok(accent.darkValue);
  assert.match(accent.value, /^light-dark\(/);
  assert.equal(
    tokens.find(({ name }) => name === '--swc-corner-radius-100').value,
    '4px'
  );
  assert.match(
    tokens.find(({ name }) => name === '--swc-ui-icon-2x-large').value,
    /--swc-theme--sizeM/
  );
  assert.match(
    tokens.find(({ name }) => name === '--swc-drop-shadow-dragged').value,
    /0px.*,/
  );
  assert.ok(service.listTokens({ category: 'color' }).length > 100);
});

test('discovers actual workflow registrations and logical UI registry names', async () => {
  const workflow = service.listIcons({ set: 'workflow' });
  const ui = service.listIcons({ set: 'ui' });
  assert.ok(workflow.length > 300);
  assert.ok(ui.length >= 10);
  assert.deepEqual(
    workflow.find(({ name }) => name === 'Add'),
    {
      name: 'Add',
      set: 'workflow',
      tagName: 'swc-icon-add',
      importPath: '@adobe/spectrum-wc-icons/swc-icon-add.js',
    }
  );
  assert.equal(
    ui.find(({ name }) => name === 'chevron').tagName,
    'swc-ui-icon'
  );
  assert.equal(
    ui.find(({ name }) => name === 'corner-triangle').importPath,
    '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js'
  );
  for (const icon of workflow) {
    await access(
      join(rootDir, 'gen2/packages/icons/src', `${icon.tagName}.ts`)
    );
  }
});

test('extracts copyable real component and AI toolkit examples without runtime bindings', () => {
  assert.ok(metadata.examples.length > 30);
  const buttons = service.listExamples({ componentTag: 'swc-button' });
  assert.ok(buttons.length);
  const overview = buttons.find(({ name }) => name === 'Overview');
  assert.match(overview.html, /<swc-button/);
  assert.match(overview.html, /Save/);
  assert.ok(
    overview.imports.includes(service.getComponent('button').registerImport)
  );
  assert.equal(service.getExample(overview.id), overview);
  assert.equal(service.getExample('absent'), undefined);
  assert.ok(
    metadata.examples.some(
      ({ componentTag }) =>
        service.getComponent(componentTag)?.category === 'pattern'
    )
  );
  assert.equal(
    new Set(metadata.examples.map(({ id }) => id)).size,
    metadata.examples.length
  );
  for (const example of metadata.examples) {
    assert.ok(example.summary);
    assert.ok(example.imports.length);
    assert.ok(example.html.includes(`<${example.componentTag}`));
    assert.doesNotMatch(example.html, /\$\{|(?:^|\s)[@.?][\w-]+\s*=/);
    assert.doesNotMatch(example.id, /internal|\.vrt/);
  }
});

test('parses migration renames and retains complete source for nonmechanical changes', () => {
  const migration = service.getMigration('Button');
  assert.equal(migration.component, 'button');
  assert.equal(migration.spTag, 'sp-button');
  assert.equal(migration.swcTag, 'swc-button');
  assert.match(migration.summary, /Replace/);
  assert.ok(
    migration.attributeChanges.some(
      ({ from, to }) => from === 'treatment' && to === 'fill-style'
    )
  );
  assert.ok(
    migration.cssVarMappings.some(
      ({ from, to }) => from === '--mod-button-*' && to === '--swc-button-*'
    )
  );
  assert.equal(service.getMigration('sp-textfield').swcTag, 'swc-text-field');
  assert.ok(service.listMigrations().length >= 25);
  assert.match(migration.markdown, /## Accessibility/);
  assert.equal(service.getMigration('missing'), undefined);
});

test('ranks exact component identities above secondary matches and supports prefixes and typos', () => {
  assert.equal(service.searchComponents('button')[0].tagName, 'swc-button');
  assert.equal(
    service.searchComponents('ActionButton')[0].tagName,
    'swc-action-button'
  );
  assert.equal(
    service.searchComponents('swc-action-but')[0].tagName,
    'swc-action-button'
  );
  assert.equal(service.searchComponents('buton')[0].tagName, 'swc-button');
  assert.equal(service.searchComponents('butotn')[0].tagName, 'swc-button');
  assert.equal(service.searchComponents('zzzznonexistent').length, 0);
  assert.equal(service.searchComponents('').length, 0);
  assert.equal(service.searchComponents('button', 0).length, 0);
  assert.equal(service.searchComponents('button', 2).length, 2);
  assert.equal(service.searchIcons('Add')[0].name, 'Add');
  assert.ok(service.searchTokens('accent background').length);
  assert.ok(service.searchExamples('button').length);
});

test('supports collection filters without mutating metadata', () => {
  const patterns = service.listComponents({ category: 'pattern' });
  assert.ok(patterns.length);
  assert.ok(patterns.every(({ category }) => category === 'pattern'));
  assert.ok(
    service
      .listComponents({ internal: false })
      .every(({ internal }) => !internal)
  );
  assert.equal(service.listIcons({ set: 'missing' }).length, 0);
  const result = service.listComponents();
  result.pop();
  assert.equal(service.listComponents().length, metadata.components.length);
});

test('generates standard VS Code 1.1 data with literal attribute values and CSS properties', () => {
  const { html, css } = service.generateVscodeCustomData();
  assert.equal(html.version, 1.1);
  assert.equal(css.version, 1.1);
  const button = html.tags.find(({ name }) => name === 'swc-button');
  assert.ok(button.description);
  assert.deepEqual(
    button.attributes.find(({ name }) => name === 'variant').values,
    ['primary', 'secondary', 'accent', 'negative'].map((name) => ({ name }))
  );
  assert.equal(
    new Set(html.tags.map(({ name }) => name)).size,
    html.tags.length
  );
  assert.equal(
    new Set(css.properties.map(({ name }) => name)).size,
    css.properties.length
  );
  assert.ok(html.tags.some(({ name }) => name === 'swc-icon-add'));
  assert.ok(
    css.properties.some(
      ({ name }) => name === '--swc-accent-background-color-default'
    )
  );
  assert.ok(css.properties.some(({ name }) => name === '--swc-button-gap'));
});

test('persists deterministic metadata and VS Code files that load without source dependencies', async () => {
  const loaded = await api.loadMetadata({ rootDir });
  assert.deepEqual(loaded, metadata);
  const outDir = join(rootDir, 'gen2/packages/ai/metadata/dist');
  const generated = service.generateVscodeCustomData();
  for (const [file, expected] of [
    ['index.json', metadata],
    ['vscode.html-custom-data.json', generated.html],
    ['vscode.css-custom-data.json', generated.css],
  ]) {
    assert.deepEqual(
      JSON.parse(await readFile(join(outDir, file), 'utf8')),
      expected
    );
  }
});

test('parses literal unions without treating generic type arguments as attribute values', () => {
  assert.deepEqual(literalValues("'a|b' | 'c' | undefined"), ['a|b', 'c']);
  assert.deepEqual(literalValues('Record<"a" | "b", string>'), []);
  assert.deepEqual(literalValues("('x' | 'y') | 'x' | undefined"), ['x', 'y']);
  assert.deepEqual(literalValues("'can\\'t' | \"two words\" | 0 | false"), [
    "can't",
    'two words',
    '0',
    'false',
  ]);
  assert.deepEqual(literalValues('boolean | string'), []);
});

test('keeps theme values when parsing built CSS without token build dependencies', async () => {
  const parsed = parseCssTokens(`
    /* --swc-not-a-token: nope; */
    :root {
      --swc-test-color: light-dark(var(--swc-white), rgb(0 0 0));
      --swc-test-spacing: 8px;
    }
  `);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].lightValue, 'var(--swc-white)');
  assert.equal(parsed[0].darkValue, 'rgb(0 0 0)');
  const rootDir = fileURLToPath(
    new URL('./fixtures/css-only/', import.meta.url)
  );
  const tokens = await extractTokens({ rootDir });
  assert.ok(tokens.some(({ name }) => name === '--swc-test-color'));
  assert.ok(tokens.some(({ name }) => name === '--swc-test-font-size'));
});

test('extracts literal stories but never executes event handlers or dynamic expressions', () => {
  const source = [
    "const { args, template } = getStorybookHelpers('swc-button');",
    "args['default-slot'] = 'Save';",
    "const meta = { component: 'swc-button', render: (args) => template(args) };",
    "export const Overview: Story = { tags: ['overview'] };",
    "export const Safe: Story = { render: () => html`<swc-button>${'A < B'}</swc-button>` };",
    'export const Conditional: Story = { render: () => html`<swc-button ?disabled=${false}>Go</swc-button>` };',
    'export const Dynamic: Story = { render: () => html`<swc-button>${globalThis.__metadataExecuted = true}</swc-button>` };',
    'export const Event: Story = { render: () => html`<swc-button @click=${() => {}}>Go</swc-button>` };',
    'export const OtherTag: Story = { render: () => html`<swc-button-group>Not a button example</swc-button-group>` };',
  ].join('\n');
  const examples = extractStoryExamples(source, {
    components: metadata.components,
    icons: metadata.icons,
    sourcePath: 'button.stories.ts',
  });
  assert.deepEqual(
    examples.map(({ name }) => name),
    ['Overview', 'Safe', 'Conditional']
  );
  assert.match(examples[1].html, /A &lt; B/);
  assert.doesNotMatch(examples[2].html, /disabled/);
  assert.equal(globalThis.__metadataExecuted, undefined);
});

test('does not invent helper examples when the default renderer is a custom demo', () => {
  const source = [
    "const { args, template } = getStorybookHelpers('swc-button');",
    "const meta = { component: 'swc-button', render: () => html`<my-button-demo></my-button-demo>` };",
    "export const Overview: Story = { args: { variant: 'accent' } };",
  ].join('\n');
  assert.deepEqual(
    extractStoryExamples(source, {
      components: metadata.components,
      sourcePath: 'button.stories.ts',
    }),
    []
  );
});

test('reads migration tables with escaped pipes and multiple values for one attribute', () => {
  const markdown = [
    '# Example migration guide',
    '',
    'Replace `<sp-example>` with `<swc-example>`.',
    '',
    '## Renamed',
    '',
    '| Area | Spectrum 1 | Spectrum 2 |',
    '| --- | --- | --- |',
    '| Treatment | `old="a"` / `old="b"` | `new="a\\|b"` |',
    '| CSS | `--mod-example-*` | `--swc-example-*` |',
  ].join('\n');
  const parsed = parseMigration(markdown, {
    component: 'example',
    guidePath: 'example.mdx',
  });
  assert.equal(parsed.spTag, 'sp-example');
  assert.equal(parsed.swcTag, 'swc-example');
  assert.deepEqual(parsed.attributeChanges, [
    {
      kind: 'renamed',
      from: 'old',
      to: 'new',
      description: 'Treatment',
    },
  ]);
  assert.deepEqual(parsed.cssVarMappings, [
    { from: '--mod-example-*', to: '--swc-example-*' },
  ]);
});

test('tokenizes acronyms and provides reusable weighted and unified indexes', () => {
  assert.deepEqual(tokenize('swc-action-button ActionButton AIChat'), [
    'swc',
    'action',
    'button',
    'action',
    'button',
    'ai',
    'chat',
  ]);
  const records = [
    { name: 'Other', description: 'button' },
    { name: 'Button', description: 'A control' },
  ];
  assert.equal(createSearchIndex(records).search('button')[0], records[1]);
  assert.equal(
    searchMetadata(metadata, 'swc-button', 1)[0].tagName,
    'swc-button'
  );
  assert.ok(
    searchMetadata(metadata, 'corner radius').some(
      ({ kind }) => kind === 'tokens'
    )
  );
});

test('preserves actual exported opacity names and classifies nonstandard color palettes', () => {
  const tokens = service.listTokens();
  assert.ok(!tokens.some(({ name }) => name === '--swc-overlay-opacity'));
  const opacity = tokens.find(
    ({ name }) => name === '--swc-overlay-opacity-light'
  );
  assert.ok(opacity);
  assert.doesNotMatch(opacity.value, /light-dark/);
  for (const name of [
    '--swc-brown-100',
    '--swc-transparent-static-black-1000',
  ]) {
    assert.equal(tokens.find((token) => token.name === name).category, 'color');
  }
});

test('finds migration tags that are only written out in the guide body', () => {
  assert.equal(service.getMigration('tabs').swcTag, 'swc-tabs');
  assert.equal(service.getMigration('sp-link').swcTag, null);
});

test('does not use a story-local constant as a different story global default', () => {
  const source = [
    "const { args, template } = getStorybookHelpers('swc-button');",
    "const meta = { component: 'swc-button', render: (args) => template(args) };",
    "export const Local: Story = { render: () => { const content = 'Local'; return html`<swc-button>${content}</swc-button>`; } };",
    'export const Unbound: Story = { render: () => html`<swc-button>${content}</swc-button>` };',
    'export const Custom: Story = {',
    '// Keep this interactive demo out of the stateless collection.',
    'render: () => html`<swc-button @click=${handler}>Go</swc-button>` };',
  ].join('\n');
  const examples = extractStoryExamples(source, {
    components: metadata.components,
    sourcePath: 'button.stories.ts',
  });
  assert.deepEqual(examples, []);
});
