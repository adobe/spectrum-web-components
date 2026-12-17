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
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

import { generateManifests } from '../src/generate-manifests.js';
import {
  createStorybookMcpHandler,
  createSwcStorybookMcpHandler,
} from '../src/handler.js';

/**
 * Send a JSON-RPC 2.0 `POST /mcp` `Request` to an MCP handler and parse its JSON response.
 *
 * @param {(request: Request) => Promise<Response>} handler - MCP Fetch handler.
 * @param {unknown} payload - JSON-RPC payload.
 * @returns {Promise<{ response: Response, body: any }>} Raw response and parsed JSON body.
 */
async function postMcp(handler, payload) {
  const request = new Request('http://localhost:6006/mcp', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify(payload),
  });
  const response = await handler(request);
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  return { response, body };
}

describe('@adobe/spectrum-wc-storybook-mcp', () => {
  let tempRootDir;
  let manifestsDir;
  let v1FixtureDir;
  let generated;
  let handler;

  before(async () => {
    tempRootDir = mkdtempSync(
      path.join(os.tmpdir(), 'swc-storybook-mcp-test-')
    );
    manifestsDir = path.join(tempRootDir, 'manifests');
    v1FixtureDir = path.join(tempRootDir, 'test-v1-fixture');
    generated = generateManifests({ outDir: manifestsDir });
    handler = await createSwcStorybookMcpHandler({
      manifestsDir,
    });
  });

  after(() => {
    if (tempRootDir && existsSync(tempRootDir)) {
      rmSync(tempRootDir, { recursive: true, force: true });
    }
  });

  describe('generateManifests (Storybook 11 manifest emitter)', () => {
    it('writes valid components.json and docs.json files to the target directory', () => {
      assert.ok(existsSync(generated.componentsPath));
      assert.ok(existsSync(generated.docsPath));

      const diskComponents = JSON.parse(
        readFileSync(generated.componentsPath, 'utf8')
      );
      const diskDocs = JSON.parse(readFileSync(generated.docsPath, 'utf8'));

      assert.equal(diskComponents.v, 0);
      assert.equal(diskComponents.meta.docgen, 'custom-elements-manifest');
      assert.equal('durationMs' in diskComponents.meta, false);
      assert.equal(diskDocs.v, 0);
      assert.ok(
        Object.keys(diskComponents.components).length >= 35,
        'Expected at least 35 public components/patterns/icons'
      );
      assert.ok(
        Object.keys(diskDocs.docs).length >= 60,
        'Expected at least 60 public guides and component docs'
      );
    });

    it('emits byte-for-byte identical components.json and docs.json across runs', () => {
      const dirA = mkdtempSync(
        path.join(os.tmpdir(), 'swc-storybook-mcp-test-')
      );
      const dirB = mkdtempSync(
        path.join(os.tmpdir(), 'swc-storybook-mcp-test-')
      );
      try {
        const runA = generateManifests({ outDir: dirA });
        const runB = generateManifests({ outDir: dirB });

        const componentsA = readFileSync(runA.componentsPath, 'utf8');
        const componentsB = readFileSync(runB.componentsPath, 'utf8');
        const docsA = readFileSync(runA.docsPath, 'utf8');
        const docsB = readFileSync(runB.docsPath, 'utf8');

        assert.equal(componentsA, componentsB);
        assert.equal(docsA, docsB);
      } finally {
        rmSync(dirA, { recursive: true, force: true });
        rmSync(dirB, { recursive: true, force: true });
      }
    });

    it('excludes .internal, .vrt.ts, .test.ts, core, and contributor-docs entries', () => {
      const componentIds = Object.keys(generated.componentsManifest.components);
      const docIds = Object.keys(generated.docsManifest.docs);

      for (const id of componentIds) {
        assert.ok(
          !id.includes('opacity-checkerboard'),
          `Internal component leaked into components.json: ${id}`
        );
        assert.ok(
          !id.includes('pixel-loader'),
          `Internal pattern leaked into components.json: ${id}`
        );
        assert.ok(
          !id.startsWith('core-'),
          `Core controller leaked into components.json: ${id}`
        );
        assert.ok(
          !id.includes('--vrt') && !id.endsWith('-vrt'),
          `VRT story file leaked into components.json: ${id}`
        );
      }

      for (const docId of docIds) {
        assert.ok(
          !docId.includes('opacity-checkerboard') &&
            !docId.includes('pixel-loader'),
          `Internal MDX doc leaked into docs.json: ${docId}`
        );
        assert.ok(
          !docId.startsWith('contributor-docs-') && !docId.startsWith('core-'),
          `Non-public doc leaked into docs.json: ${docId}`
        );
      }
    });

    it('captures registering subpath imports, expanded CEM prop unions, subcomponents, and real story snippets', () => {
      const button =
        generated.componentsManifest.components['components-button'];
      assert.ok(button, 'Expected components-button in components.json');
      assert.equal(button.tagName, 'swc-button');
      assert.match(
        button.import,
        /import '@adobe\/spectrum-wc\/components\/button\/swc-button\.js';/
      );
      assert.ok(
        !button.import.includes('/index.js'),
        'Must never emit non-registering /index.js import'
      );

      assert.ok(button.props.variant, 'Expected variant prop on swc-button');
      assert.match(button.props.variant.type, /'primary'/);
      assert.match(button.props.variant.type, /'accent'/);
      assert.match(button.props.variant.type, /'negative'/);
      assert.notEqual(button.props.variant.type, 'ButtonVariant');
      assert.ok(!('VERSION' in button.props));
      assert.ok(!('CORE_VERSION' in button.props));

      assert.ok(button.apiDescription?.includes('### Attributes'));
      assert.ok(button.apiDescription?.includes('### Slots'));

      const overviewStory = button.stories.find(
        (story) => story.id === 'components-button--overview'
      );
      assert.ok(overviewStory, 'Expected Overview story on Button');
      assert.match(
        overviewStory.snippet,
        /<swc-button[\s\S]*Save[\s\S]*<\/swc-button>/
      );

      const anatomyStory = button.stories.find(
        (story) => story.id === 'components-button--anatomy'
      );
      assert.ok(anatomyStory, 'Expected Anatomy story on Button');
      assert.match(anatomyStory.snippet, /swc-icon-add/);

      const tabs = generated.componentsManifest.components['components-tabs'];
      assert.ok(tabs, 'Expected components-tabs in components.json');
      assert.ok(
        tabs.subcomponents?.['swc-tab'],
        'Expected swc-tab subcomponent'
      );
      assert.ok(
        tabs.subcomponents?.['swc-tab-panel'],
        'Expected swc-tab-panel subcomponent'
      );

      const promptField =
        generated.componentsManifest.components[
          'patterns-ai-toolkit-prompt-field'
        ];
      assert.ok(promptField, 'Expected AI Toolkit Prompt field pattern');
      assert.match(
        promptField.import,
        /import '@adobe\/spectrum-wc\/patterns\/ai-toolkit\/prompt-field\/swc-prompt-field\.js';/
      );

      for (const comp of Object.values(
        generated.componentsManifest.components
      )) {
        assert.ok(comp.import, `Missing consumer import on ${comp.id}`);
        for (const story of comp.stories) {
          assert.ok(
            story.snippet && story.snippet.trim().length > 0,
            `Expected non-empty snippet on story ${story.id}`
          );
        }
      }
    });

    it('populates docs.json with both standalone guides and component MDX docs', () => {
      const { docs } = generated.docsManifest;
      assert.ok(docs['learn-about-swc-get-started--docs']);
      assert.match(
        docs['learn-about-swc-get-started--docs'].content,
        /npm install @adobe\/spectrum-wc/
      );
      assert.ok(docs['components-button--docs']);
      assert.ok(docs['components-button-migration-guide--docs']);
      assert.ok(docs['resources-build-with-ai--docs']);
    });
  });

  describe('HTTP POST /mcp JSON-RPC 2.0 handler', () => {
    it('exports createStorybookMcpHandler alias for drop-in @storybook/mcp parity', () => {
      assert.equal(createStorybookMcpHandler, createSwcStorybookMcpHandler);
    });

    it('handles initialize and notifications/initialized', async () => {
      const { response, body } = await postMcp(handler, {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-06-18',
          capabilities: {},
          clientInfo: { name: 'swc-test-client', version: '1.0.0' },
        },
      });

      assert.equal(response.status, 200);
      assert.equal(body.jsonrpc, '2.0');
      assert.equal(body.id, 1);
      assert.equal(body.result.protocolVersion, '2025-06-18');
      assert.equal(
        body.result.serverInfo.name,
        '@adobe/spectrum-wc-storybook-mcp'
      );
      assert.ok(body.result.instructions.includes('docs-list'));

      const notif = await postMcp(handler, {
        jsonrpc: '2.0',
        method: 'notifications/initialized',
      });
      assert.equal(notif.response.status, 202);
      assert.equal(notif.body, null);
    });

    it('lists docs-list, docs-show, and docs-show-story via tools/list', async () => {
      const { response, body } = await postMcp(handler, {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/list',
      });

      assert.equal(response.status, 200);
      const toolNames = body.result.tools.map((tool) => tool.name);
      assert.deepEqual(toolNames, [
        'docs-list',
        'docs-show',
        'docs-show-story',
      ]);
      for (const tool of body.result.tools) {
        assert.equal(tool.inputSchema.type, 'object');
        assert.ok(tool.description.length > 20);
      }
    });

    it('executes docs-list with and without withStoryIds', async () => {
      const basic = await postMcp(handler, {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'docs-list',
          arguments: {},
        },
      });

      assert.equal(basic.response.status, 200);
      assert.ok(!basic.body.result.isError);
      const basicText = basic.body.result.content[0].text;
      assert.match(basicText, /# Components/);
      assert.match(basicText, /# Docs/);
      assert.match(basicText, /components-button/);
      assert.match(basicText, /learn-about-swc-get-started--docs/);
      assert.ok(!basicText.includes('components-button--anatomy'));

      const expanded = await postMcp(handler, {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'docs-list',
          arguments: { withStoryIds: true },
        },
      });
      const expandedText = expanded.body.result.content[0].text;
      assert.match(expandedText, /components-button--anatomy/);
      assert.match(expandedText, /components-button--playground/);
    });

    it('executes docs-show for components, guides, and unknown IDs with suggestions', async () => {
      const compRes = await postMcp(handler, {
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'docs-show',
          arguments: { id: 'components-button' },
        },
      });
      assert.equal(compRes.response.status, 200);
      assert.ok(!compRes.body.result.isError);
      const compText = compRes.body.result.content[0].text;
      assert.match(compText, /ID: components-button/);
      assert.match(
        compText,
        /import '@adobe\/spectrum-wc\/components\/button\/swc-button\.js';/
      );
      assert.match(compText, /'primary'/);
      assert.match(compText, /## Stories/);

      const guideRes = await postMcp(handler, {
        jsonrpc: '2.0',
        id: 6,
        method: 'tools/call',
        params: {
          name: 'docs-show',
          arguments: { id: 'learn-about-swc-get-started--docs' },
        },
      });
      assert.ok(!guideRes.body.result.isError);
      assert.match(
        guideRes.body.result.content[0].text,
        /# Learn about SWC\/Get started/
      );
      assert.match(guideRes.body.result.content[0].text, /swc-theme--adaptive/);

      const missRes = await postMcp(handler, {
        jsonrpc: '2.0',
        id: 7,
        method: 'tools/call',
        params: {
          name: 'docs-show',
          arguments: { id: 'nonexistent-button-xyz' },
        },
      });
      assert.equal(missRes.body.result.isError, true);
      assert.match(missRes.body.result.content[0].text, /not found/i);
    });

    it('executes docs-show-story by storyId and by componentId + storyName', async () => {
      const byStoryId = await postMcp(handler, {
        jsonrpc: '2.0',
        id: 8,
        method: 'tools/call',
        params: {
          name: 'docs-show-story',
          arguments: { storyId: 'components-button--anatomy' },
        },
      });
      assert.equal(byStoryId.response.status, 200);
      assert.ok(!byStoryId.body.result.isError);
      const anatomyText = byStoryId.body.result.content[0].text;
      assert.match(anatomyText, /Story ID: components-button--anatomy/);
      assert.match(anatomyText, /swc-button\.js/);
      assert.match(anatomyText, /swc-icon-add/);

      const byNamePair = await postMcp(handler, {
        jsonrpc: '2.0',
        id: 9,
        method: 'tools/call',
        params: {
          name: 'docs-show-story',
          arguments: {
            componentId: 'components-tabs',
            storyName: 'Playground',
          },
        },
      });
      assert.ok(!byNamePair.body.result.isError);
      assert.match(
        byNamePair.body.result.content[0].text,
        /Story ID: components-tabs--playground/
      );
      assert.match(byNamePair.body.result.content[0].text, /<swc-tabs/);
    });

    it('handles malformed JSON, invalid requests, OPTIONS, and HTML GET splash', async () => {
      const badJsonRes = await handler(
        new Request('http://localhost:6006/mcp', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{invalid-json',
        })
      );
      assert.equal(badJsonRes.status, 400);
      const badJsonBody = await badJsonRes.json();
      assert.equal(badJsonBody.error.code, -32700);

      const optionsRes = await handler(
        new Request('http://localhost:6006/mcp', { method: 'OPTIONS' })
      );
      assert.equal(optionsRes.status, 204);

      const splashRes = await handler(
        new Request('http://localhost:6006/mcp', {
          method: 'GET',
          headers: { accept: 'text/html' },
        })
      );
      assert.equal(splashRes.status, 200);
      assert.match(await splashRes.text(), /docs-list/);
    });

    it('resolves native Storybook 11 v1 $ref split manifests without handler changes', async () => {
      mkdirSync(path.join(v1FixtureDir, 'snapshots'), { recursive: true });
      writeFileSync(
        path.join(v1FixtureDir, 'snapshots/badge.json'),
        JSON.stringify({
          components: {
            'components-badge': {
              import:
                "import '@adobe/spectrum-wc/components/badge/swc-badge.js';",
              apiDescription:
                "### Attributes\n\n```ts\ntype BadgeAttributes = { variant?: 'accent' | 'neutral' };\n```",
              stories: [
                {
                  id: 'components-badge--default',
                  name: 'Default',
                  snippet: '<swc-badge variant="accent">New</swc-badge>',
                },
              ],
              mdx: {
                content: '# Badge\n\nBadges display status metadata.',
              },
            },
          },
        }),
        'utf8'
      );
      writeFileSync(
        path.join(v1FixtureDir, 'components.json'),
        JSON.stringify({
          v: 1,
          components: {
            'components-badge': {
              id: 'components-badge',
              name: 'swc-badge',
              summary: 'Status badge component',
              docgen: {
                $ref: './snapshots/badge.json#/components/components-badge',
              },
              stories: {
                $ref: './snapshots/badge.json#/components/components-badge/stories',
              },
            },
          },
        }),
        'utf8'
      );
      writeFileSync(
        path.join(v1FixtureDir, 'docs.json'),
        JSON.stringify({
          v: 1,
          docs: {
            'components-badge--docs': {
              id: 'components-badge--docs',
              name: 'Docs',
              title: 'Components/Badge',
              summary: 'Badges display status metadata.',
              mdx: {
                $ref: './snapshots/badge.json#/components/components-badge/mdx',
              },
            },
          },
        }),
        'utf8'
      );

      const v1Handler = createSwcStorybookMcpHandler({
        manifestsDir: v1FixtureDir,
      });

      const showComp = await postMcp(v1Handler, {
        jsonrpc: '2.0',
        id: 10,
        method: 'tools/call',
        params: {
          name: 'docs-show',
          arguments: { id: 'components-badge' },
        },
      });
      assert.ok(!showComp.body.result.isError);
      assert.match(showComp.body.result.content[0].text, /BadgeAttributes/);
      assert.match(
        showComp.body.result.content[0].text,
        /<swc-badge variant="accent">/
      );

      const showDoc = await postMcp(v1Handler, {
        jsonrpc: '2.0',
        id: 11,
        method: 'tools/call',
        params: {
          name: 'docs-show',
          arguments: { id: 'components-badge--docs' },
        },
      });
      assert.ok(!showDoc.body.result.isError);
      assert.match(
        showDoc.body.result.content[0].text,
        /Badges display status metadata/
      );
    });
  });
});
