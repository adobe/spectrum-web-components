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
import { describe, it } from 'node:test';

import {
  checkSource,
  collectDocsIds,
  HELPER_FILE,
  sanitize,
} from './validate-docs-urls.js';

const SOURCE = 'gen2/packages/swc/components/dropzone/Dropzone.ts';

const docsIds = collectDocsIds([
  {
    relPath:
      'gen2/packages/swc/components/dropzone/stories/dropzone.stories.ts',
    content: "const meta = {\n  title: 'Drop zone',\n};",
  },
  {
    relPath:
      'gen2/packages/swc/.storybook/guides/dev-mode/dev-mode-warnings.mdx',
    content: '<Meta title="Dev mode warnings" />',
  },
]);

describe('validate-docs-urls', () => {
  it('builds Storybook docs ids from stories and MDX titles', () => {
    assert.equal(
      sanitize('Patterns/AI Toolkit/AI button'),
      'patterns-ai-toolkit-ai-button'
    );
    assert.deepEqual([...docsIds].sort(), [
      'components-drop-zone',
      'guides-dev-mode-warnings',
    ]);
  });

  it('fails on a literal docs URL outside the helper', () => {
    const content =
      "const url = 'https://spectrum-web-components.adobe.com/?path=/docs/components-drop-zone--docs';";
    assert.equal(checkSource(SOURCE, content, docsIds).length, 1);
    assert.deepEqual(checkSource(HELPER_FILE, content, docsIds), []);
  });

  it('fails on a docsUrl() slug that names no docs page', () => {
    assert.equal(
      checkSource(SOURCE, "docsUrl('components-dropzone')", docsIds).length,
      1
    );
    assert.deepEqual(
      checkSource(SOURCE, "docsUrl('guides-dev-mode-warnings')", docsIds),
      []
    );
  });

  it('fails when an element would link to a missing page', () => {
    const tag = "static override readonly tagName = 'swc-dropzone';";
    assert.equal(checkSource(SOURCE, tag, docsIds).length, 1);
    assert.deepEqual(
      checkSource(
        SOURCE,
        `${tag}\nstatic override readonly docsSlug = 'components-drop-zone';`,
        docsIds
      ),
      []
    );
    assert.equal(
      checkSource(
        SOURCE,
        `${tag}\nstatic override readonly docsSlug = 'components-dropzone';`,
        docsIds
      ).length,
      1
    );
  });
});
