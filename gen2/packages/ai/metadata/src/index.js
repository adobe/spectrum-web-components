/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { extractComponents } from './extractors/components.js';
import { extractExamples } from './extractors/examples.js';
import { extractIcons } from './extractors/icons.js';
import { extractMigrations } from './extractors/migrations.js';
import { extractTokens } from './extractors/tokens.js';
import { defaultRootDir, metadataPath } from './paths.js';
import { generateVscodeCustomData } from './vscode-custom-data.js';

export { createMetadataService } from './service.js';
export { createSearchIndex, searchMetadata, tokenize } from './search.js';
export { generateVscodeCustomData } from './vscode-custom-data.js';

export async function generateMetadata({
  rootDir = defaultRootDir,
  outDir = join(rootDir, metadataPath),
} = {}) {
  const [components, tokens, icons, migrations] = await Promise.all([
    extractComponents({ rootDir }),
    extractTokens({ rootDir }),
    extractIcons({ rootDir }),
    extractMigrations({ rootDir }),
  ]);
  const examples = await extractExamples({ rootDir, components, icons });
  const metadata = {
    schemaVersion: 1,
    components,
    tokens,
    icons,
    examples,
    migrations,
  };
  const vscode = generateVscodeCustomData(metadata);
  await mkdir(outDir, { recursive: true });
  await Promise.all(
    [
      ['index.json', metadata],
      ['vscode.html-custom-data.json', vscode.html],
      ['vscode.css-custom-data.json', vscode.css],
    ].map(([file, value]) =>
      writeFile(join(outDir, file), `${JSON.stringify(value, null, 2)}\n`)
    )
  );
  return metadata;
}

export async function loadMetadata({ rootDir = defaultRootDir } = {}) {
  return JSON.parse(
    await readFile(join(rootDir, metadataPath, 'index.json'), 'utf8')
  );
}
