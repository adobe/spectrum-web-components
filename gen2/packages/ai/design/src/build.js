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

import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { generateContextDocs } from './context-docs.js';
import { generateDesignMd } from './design-md.js';
import {
  DEFAULT_PACKAGE_DIR,
  DEFAULT_ROOT_DIR,
  loadDesignSources,
} from './sources.js';

/**
 * Build `dist/DESIGN.md`, `dist/context/*.md`, and optionally sync repo-root `DESIGN.md`.
 *
 * @param {{ rootDir?: string, outDir?: string, syncRoot?: boolean }} [options] - Build options.
 * @returns {Promise<{ designMdPath: string, rootDesignMdPath: string | null, contextPaths: string[] }>} Written artifact file paths.
 */
export async function buildDesignPackage({
  rootDir = DEFAULT_ROOT_DIR,
  outDir = join(DEFAULT_PACKAGE_DIR, 'dist'),
  syncRoot = false,
} = {}) {
  const sources = await loadDesignSources({ rootDir });
  const [designMd, contextDocs] = await Promise.all([
    generateDesignMd({ rootDir, sources }),
    generateContextDocs({ rootDir, sources }),
  ]);

  const contextDir = join(outDir, 'context');
  await mkdir(contextDir, { recursive: true });

  const designMdPath = join(outDir, 'DESIGN.md');
  const writes = [writeFile(designMdPath, designMd, 'utf8')];

  const contextPaths = [];
  for (const [filename, content] of Object.entries(contextDocs)) {
    const targetPath = join(contextDir, filename);
    contextPaths.push(targetPath);
    writes.push(writeFile(targetPath, content, 'utf8'));
  }

  let rootDesignMdPath = null;
  if (syncRoot) {
    rootDesignMdPath = join(rootDir, 'DESIGN.md');
    writes.push(writeFile(rootDesignMdPath, designMd, 'utf8'));
  }

  await Promise.all(writes);

  return {
    designMdPath,
    rootDesignMdPath,
    contextPaths,
  };
}

const isMainModule =
  Boolean(process.argv[1]) &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const syncRoot = process.argv.includes('--sync-root');
  const result = await buildDesignPackage({ syncRoot });
  const summaryLines = [
    `Generated ${result.designMdPath}`,
    ...result.contextPaths.map((filePath) => `Generated ${filePath}`),
    ...(result.rootDesignMdPath ? [`Synced ${result.rootDesignMdPath}`] : []),
  ];
  process.stdout.write(`${summaryLines.join('\n')}\n`);
}
