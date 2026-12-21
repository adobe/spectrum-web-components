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

// Seeded violations linted with the repository's eslint.config.js at real
// file paths, so a change to a block's `files` globs, or a later block that
// replaces a rule's options, can't silently switch a check off.

import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));
// The type-aware rules read `parserOptions.project`, whose programs only hold
// files on disk. The seeded files below don't exist, so they go to a default
// project instead; every rule still runs as configured.
const eslint = new ESLint({
  cwd: repoRoot,
  overrideConfig: {
    files: ['gen2/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        project: false,
        projectService: {
          allowDefaultProject: [
            'gen2/packages/*/*/example/*.ts',
            'gen2/packages/*/*/example/*/*.ts',
            'gen2/packages/*/*/example/*/*/*.ts',
            'gen2/packages/core/*/example*.ts',
            'gen2/packages/icons/src/Example.ts',
          ],
          // One per seeded path below.
          maximumDefaultProjectFileMatchCount_THIS_WILL_SLOW_DOWN_LINTING: 16,
        },
        tsconfigRootDir: repoRoot,
      },
    },
  },
});

/**
 * Lints `code` as the file at `path` and returns the IDs of the rules that
 * reported an error. Unused disable directives report as `unused-directive`.
 *
 * @param {string} code - The source.
 * @param {string} path - The repository-relative file path.
 * @returns {Promise<string[]>} The rule IDs.
 */
async function errorsFor(code, path) {
  const [result] = await eslint.lintText(code, { filePath: path });
  return result.messages
    .filter((message) => message.severity === 2)
    .map((message) => message.ruleId ?? 'unused-directive');
}

const CORE = 'gen2/packages/core/components/example/Example.base.ts';
const SWC = 'gen2/packages/swc/components/example/Example.ts';
const SWC_TEST = 'gen2/packages/swc/components/example/test/example.test.ts';
const SWC_STORIES =
  'gen2/packages/swc/components/example/stories/example.stories.ts';

const cases = [
  // Type-aware rules
  [
    'swc source leaves a promise floating',
    'export function f(): void {\n  Promise.resolve(1);\n}',
    SWC,
    '@typescript-eslint/no-floating-promises',
  ],
  [
    'core source asserts a type it already has',
    'export const n = (1 as number) as number;',
    CORE,
    '@typescript-eslint/no-unnecessary-type-assertion',
  ],
  [
    'core source awaits a non-promise',
    'export async function f(): Promise<void> {\n  await 1;\n}',
    CORE,
    '@typescript-eslint/await-thenable',
  ],
  [
    'a swc test uses @ts-ignore',
    '// @ts-ignore\nexport const x: number = 1;',
    SWC_TEST,
    '@typescript-eslint/ban-ts-comment',
  ],
  // S2: dependency boundaries
  [
    'core imports html from lit',
    "import { html } from 'lit';\nexport const t = html``;",
    CORE,
    'no-restricted-imports',
  ],
  [
    'core imports css from lit',
    "import { css } from 'lit';\nexport const s = css``;",
    CORE,
    'no-restricted-imports',
  ],
  [
    'core imports swc',
    "import { Badge } from '@adobe/spectrum-wc/components/badge/Badge.js';\nexport { Badge };",
    CORE,
    'no-restricted-imports',
  ],
  [
    'core imports icons',
    "import { Icon_Edit } from '@adobe/spectrum-wc-icons/Edit.js';\nexport { Icon_Edit };",
    CORE,
    'no-restricted-imports',
  ],
  [
    'core imports swc through a relative path',
    "import { x } from '../../../swc/components/badge/Badge.js';\nexport { x };",
    CORE,
    'swc/no-restricted-relative-imports',
  ],
  [
    'core directives import swc',
    "import { Badge } from '@adobe/spectrum-wc/components/badge/Badge.js';\nexport { Badge };",
    'gen2/packages/core/directives/example/src/example.ts',
    'no-restricted-imports',
  ],
  [
    'core directives import icons',
    "import { Icon_Edit } from '@adobe/spectrum-wc-icons/Edit.js';\nexport { Icon_Edit };",
    'gen2/packages/core/directives/example/src/example.ts',
    'no-restricted-imports',
  ],
  [
    'core directives import swc through a relative path',
    "import { x } from '../../../../swc/components/badge/Badge.js';\nexport { x };",
    'gen2/packages/core/directives/example/src/example.ts',
    'swc/no-restricted-relative-imports',
  ],
  [
    'core base class renders',
    'export abstract class ExampleBase {\n  protected render(): unknown {\n    return null;\n  }\n}',
    CORE,
    'no-restricted-syntax',
  ],
  [
    'core base class has styles',
    'export abstract class ExampleBase {\n  public static get styles(): unknown[] {\n    return [];\n  }\n}',
    CORE,
    'no-restricted-syntax',
  ],
  [
    'core base class has a tag name',
    "export abstract class ExampleBase {\n  public static readonly tagName = 'swc-example';\n}",
    CORE,
    'no-restricted-syntax',
  ],
  [
    'core registers an element',
    "customElements.define('swc-example', class extends HTMLElement {});",
    'gen2/packages/core/utils/example.ts',
    'no-restricted-syntax',
  ],
  [
    'gen2 imports a gen1 package',
    "import '@spectrum-web-components/button/sp-button.js';",
    SWC_STORIES,
    'no-restricted-imports',
  ],
  [
    'swc imports core through a relative path',
    "import { X } from '../../../../core/components/example/Example.types.js';\nexport { X };",
    SWC_TEST,
    'swc/no-restricted-relative-imports',
  ],
  [
    'swc imports core through a relative path that starts in its own directory',
    "import { X } from './../../../core/components/example/Example.types.js';\nexport { X };",
    SWC,
    'swc/no-restricted-relative-imports',
  ],
  [
    'swc component imports a registration file',
    "import '@adobe/spectrum-wc/components/badge/swc-badge.js';",
    SWC,
    'no-restricted-imports',
  ],
  [
    'icons import swc',
    "import { x } from '@adobe/spectrum-wc/components/icon/Icon.js';\nexport { x };",
    'gen2/packages/icons/src/Example.ts',
    'no-restricted-imports',
  ],
  // S3 and A7: gen1 names, external resources
  [
    'gen2 template uses a --spectrum-* token',
    'export const s = "color: var(--spectrum-gray-800, #000)";',
    'gen2/packages/core/controllers/example/stories/demo-hosts.ts',
    'swc/no-legacy-spectrum-names',
  ],
  [
    'gen2 JSDoc uses an sp-* element',
    '/**\n * @example\n * <sp-icon-edit slot="icon"></sp-icon-edit>\n */\nexport const x = 1;',
    SWC,
    'swc/no-legacy-spectrum-names',
  ],
  [
    'gen2 story loads an external image',
    'export const t = `<img src="https://picsum.photos/200" alt="" />`;',
    SWC_STORIES,
    'swc/no-external-resources',
  ],
  // S10: suppressions and warnings
  [
    'gen2 source uses any',
    'export const x: any = 1;',
    SWC,
    '@typescript-eslint/no-explicit-any',
  ],
  [
    'a disable comment has no reason',
    '// eslint-disable-next-line @typescript-eslint/no-explicit-any\nexport const x: any = 1;',
    SWC,
    'swc/require-disable-description',
  ],
  [
    'a disable comment is unused',
    '// eslint-disable-next-line no-console -- not needed\nexport const x = 1;',
    SWC,
    'unused-directive',
  ],
  // S11e: gen2 conventions
  [
    'a concrete element has no @example',
    '/**\n * An example.\n *\n * @element swc-example\n */\nexport class Example extends HTMLElement {}',
    SWC,
    'swc/require-element-example',
  ],
  [
    'a component calls window.__swc.warn',
    'export function check(el: HTMLElement): void {\n  window.__swc?.warn(el, "message", "url");\n}',
    SWC,
    'swc/no-direct-dev-warning',
  ],
  [
    'a story export has JSDoc',
    '/** Story docs. */\nexport const Overview = {};',
    SWC_STORIES,
    'swc/no-story-jsdoc',
  ],
  [
    'a lifecycle override skips super',
    "import { LitElement } from 'lit';\nexport class Example extends LitElement {\n  public override connectedCallback(): void {\n    this.toggleAttribute('ready', true);\n  }\n}",
    SWC,
    'lit/lifecycle-super',
  ],
  [
    'a template has an invalid ARIA attribute',
    'import { html } from \'lit\';\nexport const t = html`<div aria-labeledby="x"></div>`;',
    SWC,
    'lit-a11y/aria-attrs',
  ],
  // R4: empty catch
  [
    'gen2 has an empty catch',
    'try {\n  JSON.parse("x");\n} catch {}',
    SWC,
    'no-empty',
  ],
  // T3: false-confidence tests
  [
    'a play function never asserts',
    'export default {};\nexport const ATest = {\n  play: async () => {\n    await Promise.resolve();\n  },\n};',
    SWC_TEST,
    'swc/play-requires-assertion',
  ],
  [
    'a play function returns before asserting',
    "import { expect } from '@storybook/test';\nexport default {};\nexport const ATest = {\n  play: async () => {\n    if (!('x' in window)) {\n      return;\n    }\n    expect(1).toBe(1);\n  },\n};",
    SWC_TEST,
    'swc/no-early-return-in-play',
  ],
  [
    'an assertion runs only in an if',
    "import { expect } from '@storybook/test';\nexport default {};\nexport const ATest = {\n  play: async () => {\n    if (window.innerWidth > 0) {\n      expect(1).toBe(1);\n    }\n  },\n};",
    SWC_TEST,
    'swc/no-conditional-expect-in-play',
  ],
  [
    'a test sleeps',
    "import { expect } from '@storybook/test';\nexport default {};\nexport const ATest = {\n  play: async () => {\n    await new Promise((r) => setTimeout(r, 100));\n    expect(1).toBe(1);\n  },\n};",
    SWC_TEST,
    'swc/no-test-sleep',
  ],
  [
    'a story uses !test without a reason',
    "export default {};\nexport const A = { tags: ['!test'] };",
    SWC_STORIES,
    'swc/test-tag-requires-reason',
  ],
  [
    'a story sets chromatic parameters',
    'export default {};\nexport const A = { parameters: { chromatic: { delay: 1 } } };',
    SWC_STORIES,
    'swc/chromatic-only-in-vrt',
  ],
  [
    'a core controller test outside test/ has no default export',
    "import { expect } from '@storybook/test';\nexport const ATest = { play: async () => { expect(1).toBe(1); } };",
    'gen2/packages/core/controllers/example/stories/example.test.ts',
    'storybook/default-exports',
  ],
];

describe('eslint.config.js reports seeded violations', () => {
  for (const [name, code, path, rule] of cases) {
    test(`${name} (${rule})`, async () => {
      const errors = await errorsFor(code, path);
      assert.ok(
        errors.includes(rule),
        `expected ${rule} in ${path}, got ${JSON.stringify(errors)}`
      );
    });
  }
});

const allowed = [
  [
    'core directives render templates',
    "import { html } from 'lit';\nexport const t = html``;",
    'gen2/packages/core/directives/example/src/example.ts',
    'no-restricted-imports',
  ],
  [
    'the scoped-registry helper renders a probe',
    "import { html, render } from 'lit';\nexport const r = [html, render];",
    'gen2/packages/core/element/scoped-registry.ts',
    'no-restricted-imports',
  ],
  [
    'SpectrumElement defines its dependencies',
    'export class SpectrumElement {\n  static define(registry: CustomElementRegistry): void {\n    registry.define("x", SpectrumElement as never);\n  }\n}',
    'gen2/packages/core/element/spectrum-element.ts',
    'no-restricted-syntax',
  ],
  [
    'the swc ui-icons generator uses core build tools',
    "import { cleanSvg } from '../../../../core/tools/icons/svg.mjs';\nexport { cleanSvg };",
    'gen2/packages/swc/components/ui-icons/scripts/generate.mjs',
    'swc/no-restricted-relative-imports',
  ],
  [
    'VRT files set chromatic parameters',
    'export default {};\nexport const A = { parameters: { chromatic: { delay: 1 } } };',
    'gen2/packages/swc/components/example/test/vrt/example.vrt.ts',
    'swc/chromatic-only-in-vrt',
  ],
  [
    'a !test tag with a reason',
    "export default {};\nexport const A = {\n  // test-exempt: docs-only gallery\n  tags: ['!test'],\n};",
    SWC_STORIES,
    'swc/test-tag-requires-reason',
  ],
  [
    'a commented catch',
    'try {\n  JSON.parse("x");\n} catch {\n  // Invalid JSON keeps the default.\n}',
    SWC,
    'no-empty',
  ],
  [
    'a mixin constructor type with a reasoned disable',
    '// eslint-disable-next-line @typescript-eslint/no-explicit-any -- TS2545 requires any[] for mixin constructors\nexport type Constructor = new (...args: any[]) => object;',
    'gen2/packages/core/mixins/example-mixin.ts',
    'swc/require-disable-description',
  ],
  [
    'gen1 keeps its sp-* names',
    'export const t = `<sp-button></sp-button>`;',
    '1st-gen/packages/example/src/Example.ts',
    'swc/no-legacy-spectrum-names',
  ],
];

describe('eslint.config.js allows the documented exceptions', () => {
  for (const [name, code, path, rule] of allowed) {
    test(`${name} (${rule})`, async () => {
      const errors = await errorsFor(code, path);
      assert.ok(
        !errors.includes(rule),
        `unexpected ${rule} in ${path}: ${JSON.stringify(errors)}`
      );
    });
  }
});
