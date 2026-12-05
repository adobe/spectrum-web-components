/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const defaultRootDir = fileURLToPath(
  new URL('../../../../../', import.meta.url)
);
export const metadataPath = 'gen2/packages/ai/metadata/dist';

export async function readOptional(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }
}

export async function walkFiles(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
  const excluded = new Set(['dist', 'node_modules', 'test', 'tests']);
  const files = await Promise.all(
    entries.map(async (entry) => {
      if (entry.name.startsWith('.') || excluded.has(entry.name)) {
        return [];
      }
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        return walkFiles(path);
      }
      return entry.isFile() ? [path] : [];
    })
  );
  return files.flat().sort();
}

export const compareNames = (key) => (a, b) =>
  a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0;
