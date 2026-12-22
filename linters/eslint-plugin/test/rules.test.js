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

import tsparser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

import { swcPlugin } from '../index.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({
  languageOptions: {
    parser: tsparser,
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
});

const { rules } = swcPlugin;
const cwd = process.cwd();

tester.run(
  'no-restricted-relative-imports',
  rules['no-restricted-relative-imports'],
  {
    valid: [
      {
        code: "import { x } from '../shared/x.js';",
        filename: resolve(cwd, 'gen2/packages/core/utils/a.ts'),
        options: [{ zones: [{ from: 'gen2/packages/swc' }] }],
      },
      {
        code: "import '@adobe/spectrum-wc/components/badge/swc-badge.js';",
        filename: resolve(cwd, 'gen2/packages/core/utils/a.ts'),
        options: [{ zones: [{ from: 'gen2/packages/swc' }] }],
      },
      {
        code: "import { x } from '../../core/tools/icons/format.mjs';",
        filename: resolve(cwd, 'gen2/packages/icons/scripts/a.mjs'),
        options: [
          {
            zones: [
              {
                from: 'gen2/packages/core',
                except: ['gen2/packages/core/tools'],
              },
            ],
          },
        ],
      },
      {
        // Files inside the zone may import each other.
        code: "import { x } from './x.js';",
        filename: resolve(cwd, 'gen2/packages/swc/components/a.ts'),
        options: [{ zones: [{ from: 'gen2/packages/swc' }] }],
      },
    ],
    invalid: [
      {
        code: "import { Badge } from '../../swc/components/badge/Badge.js';",
        filename: resolve(cwd, 'gen2/packages/core/utils/a.ts'),
        options: [{ zones: [{ from: 'gen2/packages/swc', message: 'No.' }] }],
        errors: [{ messageId: 'restricted' }],
      },
      {
        code: "export * from '../../../../1st-gen/packages/base/src/index.js';",
        filename: resolve(cwd, 'gen2/packages/swc/components/a.ts'),
        options: [{ zones: [{ from: '1st-gen' }] }],
        errors: [{ messageId: 'restricted' }],
      },
      {
        code: "await import('../../gen2/packages/core/utils/index.js');",
        filename: resolve(cwd, '1st-gen/packages/a.ts'),
        options: [{ zones: [{ from: 'gen2' }] }],
        errors: [{ messageId: 'restricted' }],
      },
    ],
  }
);

tester.run(
  'require-disable-description',
  rules['require-disable-description'],
  {
    valid: [
      '// eslint-disable-next-line no-console -- debug output for the CLI\nconsole.log(1);',
      '/* eslint-disable no-console -- CLI output */',
      '// eslint-enable no-console',
      '// a comment that mentions eslint-disable in prose',
    ],
    invalid: [
      {
        code: '// eslint-disable-next-line no-console\nconsole.log(1);',
        errors: [{ messageId: 'missing' }],
      },
      {
        code: '/* eslint-disable no-console */\nconsole.log(1);',
        errors: [{ messageId: 'missing' }],
      },
    ],
  }
);

tester.run('require-element-example', rules['require-element-example'], {
  valid: [
    '/**\n * A badge.\n *\n * @element swc-badge\n *\n * @example\n * <swc-badge>New</swc-badge>\n */\nexport class Badge {}',
    '/** A base class. */\nexport abstract class BadgeBase {}',
    '/**\n * @element swc-x\n */\nexport abstract class XBase {}',
    'class Helper {}',
  ],
  invalid: [
    {
      code: '/**\n * A badge.\n *\n * @element swc-badge\n */\nexport class Badge {}',
      errors: [{ messageId: 'missing' }],
    },
  ],
});

tester.run('no-story-jsdoc', rules['no-story-jsdoc'], {
  valid: [
    '/** Meta docs. */\nconst meta = {};\nexport default meta;',
    '/** Meta docs. */\nexport const meta = {};',
    '// A note for maintainers.\nexport const Overview = {};',
    '/** Helper docs. */\nconst helper = () => {};\nexport const Overview = { render: helper };',
  ],
  invalid: [
    {
      code: '/** Story docs. */\nexport const Overview = {};',
      errors: [{ messageId: 'rejected' }],
    },
    {
      code: '/** Story docs. */\n// @todo follow-up\nexport const Overview = {};',
      errors: [{ messageId: 'rejected' }],
    },
  ],
});

tester.run('no-direct-dev-warning', rules['no-direct-dev-warning'], {
  valid: [
    'warnIf(this, true, "message", URL);',
    'if (isDebug()) { check(); }',
    'window.__swc = {};',
  ],
  invalid: [
    {
      code: 'window.__swc.warn(this, "message", URL);',
      errors: [{ messageId: 'warn' }],
    },
    {
      code: 'window.__swc?.warn(this, "message", URL);',
      errors: [{ messageId: 'warn' }],
    },
    {
      code: 'if (!window.__swc?.DEBUG) { return; }',
      errors: [{ messageId: 'debug' }],
    },
  ],
});

tester.run('require-dev-guard', rules['require-dev-guard'], {
  valid: [
    "if (process.env.NODE_ENV !== 'production') { warnIf(this, c, 'm', URL, { code: 'SWC-X' }); }",
    "if ('production' !== process.env.NODE_ENV && isDebug()) validateEnum(this, opts);",
    "if (process.env.NODE_ENV !== 'production') { if (c) { validateEnum(this, opts); } }",
    "process.env.NODE_ENV !== 'production' && warnIf(this, c, 'm', URL, o);",
    "function warnX() { if (process.env.NODE_ENV === 'production') { return; } warnIf(this, c, 'm', URL, o); }",
    "function warnX() { if (process.env.NODE_ENV === 'production' || !isDebug()) return; window.__swc?.warn(el, 'm', URL); }",
    "if (process.env.NODE_ENV !== 'production') { list.forEach((x) => warnIf(x, c, 'm', URL, o)); }",
    'other(this, "message");',
  ],
  invalid: [
    {
      code: "warnIf(this, c, 'm', URL, { code: 'SWC-X' });",
      errors: [{ messageId: 'unguarded' }],
    },
    {
      code: 'if (isDebug()) { validateEnum(this, opts); }',
      errors: [{ messageId: 'unguarded' }],
    },
    {
      code: "if (process.env.NODE_ENV === 'production') { warnIf(this, c, 'm', URL, o); }",
      errors: [{ messageId: 'unguarded' }],
    },
    {
      code: "if (process.env.NODE_ENV !== 'production' || force) { warnIf(this, c, 'm', URL, o); }",
      errors: [{ messageId: 'unguarded' }],
    },
    {
      code: "function warnX() { warnIf(this, c, 'm', URL, o); if (process.env.NODE_ENV === 'production') { return; } }",
      errors: [{ messageId: 'unguarded' }],
    },
    {
      code: "window.__swc?.warn(el, 'm', URL);",
      errors: [{ messageId: 'unguarded' }],
    },
  ],
});

tester.run('no-legacy-spectrum-names', rules['no-legacy-spectrum-names'], {
  valid: [
    'const style = "color: var(--swc-gray-800)";',
    'const t = html`<swc-badge></swc-badge>`;',
    '// Matches spectrum-css --spectrum-spacing-100.\nconst gap = 8;',
    'const name = "speaker-notes";',
  ],
  invalid: [
    {
      code: 'const style = "color: var(--spectrum-gray-800)";',
      errors: [{ messageId: 'legacy' }],
    },
    {
      code: 'const t = html`<div style="--mod-badge-height: 1px"></div>`;',
      errors: [{ messageId: 'legacy' }],
    },
    {
      code: 'const t = html`<sp-icon-edit slot="icon"></sp-icon-edit>`;',
      errors: [{ messageId: 'legacy' }],
    },
    {
      code: '/**\n * @example\n * <swc-badge><sp-icon-checkmark slot="icon"></sp-icon-checkmark></swc-badge>\n */\nclass Badge {}',
      errors: [{ messageId: 'legacy' }],
    },
    {
      code: 'document.createElement("sp-action-button");',
      errors: [{ messageId: 'legacy' }],
    },
    {
      code: 'document.createElement("sp-button");',
      errors: [{ messageId: 'legacy' }],
    },
    {
      code: "el.querySelector('sp-checkbox');",
      errors: [{ messageId: 'legacy' }],
    },
  ],
});

tester.run('no-external-resources', rules['no-external-resources'], {
  valid: [
    'const t = html`<a href="https://example.com/profile">Profile</a>`;',
    'anchor.href = "https://example.com";',
    'const parameters = { design: { url: "https://www.figma.com/file" } };',
    'const ns = "http://www.w3.org/2000/svg";',
    'const docs = "https://spectrum-web-components.adobe.com/?path=/docs";',
    'const t = html`<img src="data:image/png;base64,AAAA" alt="" />`;',
    'const markup = \'<p><a href="https://example.com/terms">Terms</a></p>\';',
  ],
  invalid: [
    {
      code: 'const markup = \'<img src="https://picsum.photos/200" alt="" />\';',
      errors: [{ messageId: 'external' }],
    },
    {
      code: 'const t = html`<img src="https://picsum.photos/200" alt="" />`;',
      errors: [{ messageId: 'external' }],
    },
    {
      code: 'const kit = "https://use.typekit.net/abc.js";',
      errors: [{ messageId: 'external' }],
    },
    {
      code: 'await fetch("https://cdn.jsdelivr.net/npm/x");',
      errors: [{ messageId: 'external' }],
    },
  ],
});

tester.run('play-requires-assertion', rules['play-requires-assertion'], {
  valid: [
    'export const A = { play: async () => { expect(1).toBe(1); } };',
    'export const A = { play: async ({ step }) => { await step("x", () => { expect.soft(1).toBe(1); }); } };',
    'export const A = { play: async (context) => { await Other.play?.(context); } };',
    'export const A = { render: () => html`` };',
    'const open = async (el) => { await waitFor(() => expect(el.open).toBe(true)); };\nexport const A = { play: async ({ canvasElement }) => { await open(canvasElement); } };',
    'function check(el) { assert.ok(el); }\nconst open = async (el) => { check(el); };\nexport const A = { play: async ({ canvasElement }) => { await open(canvasElement); } };',
  ],
  invalid: [
    {
      code: 'export const A = { play: async ({ canvasElement }) => { await open(canvasElement); } };',
      errors: [{ messageId: 'missing' }],
    },
    {
      code: 'const open = async (el) => { el.open = true; };\nexport const A = { play: async ({ canvasElement }) => { await open(canvasElement); } };',
      errors: [{ messageId: 'missing' }],
    },
  ],
});

tester.run('no-early-return-in-play', rules['no-early-return-in-play'], {
  valid: [
    'export const A = { play: async () => { expect(1).toBe(1); if (x) { return; } expect(2).toBe(2); } };',
    'export const A = { play: async () => { const f = () => { return 1; }; expect(f()).toBe(1); } };',
    'export const A = { play: async () => { return waitFor(() => expect(1).toBe(1)); } };',
  ],
  invalid: [
    {
      code: 'export const A = { play: async () => { if (!supported) { return; } expect(1).toBe(1); } };',
      errors: [{ messageId: 'early' }],
    },
    {
      code: 'export const A = { play: async () => { if (!supported) return; } };',
      errors: [{ messageId: 'early' }],
    },
  ],
});

tester.run(
  'no-conditional-expect-in-play',
  rules['no-conditional-expect-in-play'],
  {
    valid: [
      'export const A = { play: async () => { expect(x).toBe(1); } };',
      'export const A = { play: async () => { if (expect(x).toBe(1)) {} } };',
      'export const A = { play: async () => { for (const i of items) { expect(i).toBe(1); } } };',
      'function helper() { if (x) { expect(x).toBe(1); } }',
    ],
    invalid: [
      {
        code: 'export const A = { play: async () => { if (opacity > 0) { expect(x).toBe(1); } } };',
        errors: [{ messageId: 'conditional' }],
      },
      {
        code: 'export const A = { play: async ({ step }) => { await step("s", () => { try { run(); } catch { expect(x).toBe(1); } }); } };',
        errors: [{ messageId: 'conditional' }],
      },
      {
        code: 'export const A = { play: async () => { ready && expect(x).toBe(1); } };',
        errors: [{ messageId: 'conditional' }],
      },
    ],
  }
);

tester.run('test-tag-requires-reason', rules['test-tag-requires-reason'], {
  valid: [
    "export const A = {\n  // test-exempt: docs-only gallery\n  tags: ['options', '!test'],\n};",
    "export const A = {\n  tags: ['options', '!test'], // test-exempt: docs-only gallery\n};",
    "export const A = { tags: ['options', '!dev'] };",
  ],
  invalid: [
    {
      code: "export const A = {\n  tags: ['options', '!test'],\n};",
      errors: [{ messageId: 'missing' }],
    },
    {
      code: "export const A = {\n  // Skipped: flaky.\n  tags: ['!test'],\n};",
      errors: [{ messageId: 'missing' }],
    },
  ],
});

tester.run('chromatic-only-in-vrt', rules['chromatic-only-in-vrt'], {
  valid: [
    'export const A = { parameters: { docs: {} } };',
    'const chromatic = { delay: 1 };',
  ],
  invalid: [
    {
      code: "export const A = { parameters: { chromatic: { forcedColors: 'active' } } };",
      errors: [{ messageId: 'rejected' }],
    },
  ],
});

tester.run('no-test-sleep', rules['no-test-sleep'], {
  valid: [
    'await waitFor(() => expect(x).toBe(1));',
    'const p = new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error("timeout")), 2000); });',
    'await nextFrame();',
    'await wait();',
  ],
  invalid: [
    {
      code: 'await new Promise((r) => setTimeout(r, 100));',
      errors: [{ messageId: 'sleep' }],
    },
    {
      code: 'await new Promise((resolve) => { setTimeout(() => resolve(), 100); });',
      errors: [{ messageId: 'sleep' }],
    },
    {
      code: 'await wait(350);',
      errors: [{ messageId: 'sleep' }],
    },
    {
      code: 'await page.waitForTimeout(500);',
      errors: [{ messageId: 'sleep' }],
    },
  ],
});
