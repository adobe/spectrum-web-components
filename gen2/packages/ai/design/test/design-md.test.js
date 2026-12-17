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
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import YAML from 'yaml';

import {
  buildDesignFrontMatter,
  buildDesignPackage,
  DEFAULT_ROOT_DIR,
  generateContextDocs,
  generateDesignMd,
  loadDesignSources,
  resolveColorPair,
} from '../src/index.js';

/**
 * Extract the leading YAML front-matter block (`---\n...\n---`) and Markdown body.
 *
 * @param {string} markdown - Full `DESIGN.md` document.
 * @returns {{ yamlText: string, body: string }} Extracted YAML and Markdown prose.
 */
function splitFrontMatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n\n([\s\S]*)$/);
  assert.ok(
    match,
    'Expected DESIGN.md to begin with a YAML front-matter block'
  );
  return {
    yamlText: match[1],
    body: match[2],
  };
}

describe('@adobe/spectrum-wc-design', async () => {
  const tempOutDir = mkdtempSync(join(os.tmpdir(), 'swc-design-test-'));
  after(() => {
    if (existsSync(tempOutDir)) {
      rmSync(tempOutDir, { recursive: true, force: true });
    }
  });

  const sources = await loadDesignSources({ rootDir: DEFAULT_ROOT_DIR });
  const freshDesignMd = await generateDesignMd({
    rootDir: DEFAULT_ROOT_DIR,
    sources,
  });
  const freshContextDocs = await generateContextDocs({
    rootDir: DEFAULT_ROOT_DIR,
    sources,
  });
  await buildDesignPackage({
    rootDir: DEFAULT_ROOT_DIR,
    outDir: tempOutDir,
    syncRoot: false,
  });
  const { yamlText, body } = splitFrontMatter(freshDesignMd);

  it('parses YAML front matter cleanly with yaml and exposes required Spectrum 2 sections', () => {
    const parsed = YAML.parse(yamlText, { strict: true, uniqueKeys: true });

    assert.equal(parsed.version, 'alpha');
    assert.equal(parsed.name, 'Adobe Spectrum 2 (Spectrum Web Components)');
    assert.ok(
      typeof parsed.description === 'string' && parsed.description.length > 20
    );

    assert.ok(Object.keys(parsed.colors).length >= 50);
    assert.ok(Object.keys(parsed.typography).length >= 20);
    assert.ok(Object.keys(parsed.rounded).length >= 10);
    assert.ok(Object.keys(parsed.spacing).length >= 12);

    // Ensure buildDesignFrontMatter and YAML round-trip are identical.
    assert.deepEqual(parsed, buildDesignFrontMatter(sources));
  });

  it('keeps repo-root DESIGN.md in sync with freshly generated live token output (zero drift)', async () => {
    const [rootDesignMd, generatedDesignMd] = await Promise.all([
      readFile(join(DEFAULT_ROOT_DIR, 'DESIGN.md'), 'utf8'),
      readFile(join(tempOutDir, 'DESIGN.md'), 'utf8'),
    ]);

    assert.equal(
      rootDesignMd,
      freshDesignMd,
      'Repo-root DESIGN.md drifted from live token output. Run `node gen2/packages/ai/design/src/build.js --sync-root`.'
    );
    assert.equal(
      rootDesignMd,
      generatedDesignMd,
      'Repo-root DESIGN.md drifted from buildDesignPackage output. Run `node gen2/packages/ai/design/src/build.js --sync-root`.'
    );
  });

  it('contains zero --mod-* leaks and verifies every front-matter token exists in live tokens', () => {
    const parsed = YAML.parse(yamlText);
    assert.ok(
      !/--mod-|(?:\b)mod-/i.test(yamlText),
      'YAML front matter must never contain legacy --mod-* tokens'
    );

    const tokenMaps = [
      ['colors', parsed.colors],
      ['typography', parsed.typography],
      ['rounded', parsed.rounded],
      ['spacing', parsed.spacing],
    ];

    for (const [groupName, group] of tokenMaps) {
      for (const [frontMatterKey, value] of Object.entries(group)) {
        assert.ok(
          frontMatterKey.startsWith('swc-'),
          `Expected ${groupName} key '${frontMatterKey}' to start with 'swc-'`
        );
        const bareKey = frontMatterKey.slice(4);
        assert.ok(
          bareKey in sources.tokens,
          `Token '${frontMatterKey}' in ${groupName} does not exist in live @adobe/swc-tokens`
        );
        assert.ok(
          sources.cssTokens.has(bareKey),
          `Token '--${frontMatterKey}' in ${groupName} does not exist in stylesheets/tokens.css`
        );

        if (groupName === 'colors') {
          assert.equal(typeof value.light, 'string');
          assert.equal(typeof value.dark, 'string');
          assert.ok(
            !value.light.includes('var(') && !value.light.includes('{'),
            `Unresolved light color value on '${frontMatterKey}': ${value.light}`
          );
          assert.ok(
            !value.dark.includes('var(') && !value.dark.includes('{'),
            `Unresolved dark color value on '${frontMatterKey}': ${value.dark}`
          );
        }
      }
    }

    assert.ok(
      parsed.typography['swc-sans-font-family-stack'].fontFamily.includes(
        'Adobe Clean Spectrum VF'
      ),
      'Typography must expose Adobe Clean Spectrum VF font stack'
    );
  });

  it('includes all required authoritative Spectrum 2 prose sections and anti-drift rules', () => {
    const expectedHeadings = [
      '## Overview',
      '## Themes, color schemes, and scales',
      '## Colors and semantic roles',
      '## Typography',
      '## Elevation, layers, and shapes',
      '## Components and composition',
      "## Accessibility and do and don't rules",
    ];
    for (const heading of expectedHeadings) {
      assert.ok(
        body.includes(heading),
        `Expected DESIGN.md prose to include '${heading}'`
      );
    }

    const requiredTerms = [
      '@adobe/spectrum-wc',
      'llms.txt',
      'swc-theme',
      'swc-theme--light',
      'swc-theme--dark',
      'swc-theme--adaptive',
      'light-dark()',
      'Adobe Clean Spectrum VF',
      'swc-Typography--prose',
      'background-layer-1-color',
      'background-layer-2-color',
      'background-elevated-color',
      'background-pasteboard-color',
      '--mod-*',
      'Tailwind',
    ];
    for (const term of requiredTerms) {
      assert.ok(
        body.includes(term),
        `Expected DESIGN.md prose to document '${term}'`
      );
    }

    assert.ok(
      !freshDesignMd.includes('\u2014'),
      'Generated DESIGN.md must not contain em dashes per repo text-formatting rules'
    );
  });

  it('generates non-empty, drift-free context/*.md files in a temp directory with valid live tokens', async () => {
    const expectedFiles = ['tokens.md', 'icons.md', 'patterns.md', 'cdn.md'];

    for (const filename of expectedFiles) {
      const diskPath = join(tempOutDir, 'context', filename);
      assert.ok(existsSync(diskPath), `Expected generated ${diskPath}`);
      const diskContent = await readFile(diskPath, 'utf8');

      assert.ok(
        diskContent.trim().length > 500,
        `${filename} must be non-empty`
      );
      assert.equal(
        diskContent,
        freshContextDocs[filename],
        `context/${filename} drifted from generator output`
      );
      assert.ok(
        !diskContent.includes('\u2014'),
        `context/${filename} must not contain em dashes`
      );
    }

    // Verify zero --mod-* leaks in tokens.md and verify every --swc-* table token exists in live tokens.
    const tokensMd = freshContextDocs['tokens.md'];
    assert.ok(
      !tokensMd.includes('--mod-'),
      'dist/context/tokens.md must contain zero --mod-* leaks'
    );
    const tableTokens = [
      ...tokensMd.matchAll(/^\|\s*`(--swc-[\w-]+)`\s*\|/gm),
    ].map((match) => match[1].slice(6));
    assert.ok(
      tableTokens.length >= 90,
      `Expected at least 90 token rows in tokens.md, found ${tableTokens.length}`
    );
    for (const bareKey of tableTokens) {
      assert.ok(
        bareKey in sources.tokens || sources.cssTokens.has(bareKey),
        `Token '--swc-${bareKey}' in dist/context/tokens.md does not exist in live tokens`
      );
    }

    // Verify icons.md includes both workflow and UI icon inventories.
    const iconsMd = freshContextDocs['icons.md'];
    assert.ok(iconsMd.includes('@adobe/spectrum-wc-icons/swc-icon-star.js'));
    assert.ok(
      iconsMd.includes('@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js')
    );
    assert.ok(iconsMd.includes('<swc-ui-icon icon="chevron">'));

    // Verify patterns.md covers AI Toolkit and Forms composition trees.
    const patternsMd = freshContextDocs['patterns.md'];
    assert.ok(patternsMd.includes('<swc-conversation-thread>'));
    assert.ok(patternsMd.includes('<swc-prompt-field'));
    assert.ok(patternsMd.includes('<swc-tool-call'));
    assert.ok(patternsMd.includes('<swc-permission-request'));
    assert.ok(patternsMd.includes('new FormData('));

    // Verify cdn.md documents esm.sh + jsDelivr and bundler tradeoffs.
    const cdnMd = freshContextDocs['cdn.md'];
    assert.ok(cdnMd.includes('https://esm.sh/@adobe/spectrum-wc@'));
    assert.ok(
      cdnMd.includes('https://cdn.jsdelivr.net/npm/@adobe/spectrum-wc@')
    );
    assert.ok(cdnMd.includes('importmap'));
  });

  it('supports isolated output directories in buildDesignPackage and rejects missing tokens', async () => {
    const isolatedOutDir = mkdtempSync(
      join(os.tmpdir(), 'swc-design-isolated-')
    );
    try {
      const result = await buildDesignPackage({
        rootDir: DEFAULT_ROOT_DIR,
        outDir: isolatedOutDir,
        syncRoot: false,
      });
      assert.equal(result.rootDesignMdPath, null);
      assert.equal(result.contextPaths.length, 4);
      const written = await readFile(result.designMdPath, 'utf8');
      assert.equal(written, freshDesignMd);
    } finally {
      rmSync(isolatedOutDir, { recursive: true, force: true });
    }

    assert.throws(
      () =>
        resolveColorPair(sources.tokens, 'non-existent-spectrum-token', {
          'non-existent-spectrum-token': 'accent-visual-color',
        }),
      /renamed to 'accent-visual-color'/
    );
  });

  it('validates repo-root context7.json configuration for Gen 2 documentation', async () => {
    const context7Raw = await readFile(
      join(DEFAULT_ROOT_DIR, 'context7.json'),
      'utf8'
    );
    const config = JSON.parse(context7Raw);

    assert.equal(config.$schema, 'https://context7.com/schema/context7.json');
    assert.ok(
      config.description.includes('https://spectrum-web-components.adobe.com')
    );
    assert.ok(config.excludeFolders.includes('1st-gen'));
    assert.ok(config.folders.includes('gen2/packages/swc/components'));
    assert.ok(config.folders.includes('gen2/packages/ai/design/dist'));
    for (const file of config.excludeFiles) {
      assert.match(file, /^[^/\\]+$/);
    }
  });
});
