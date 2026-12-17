/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { compareNames, defaultRootDir } from '../paths.js';

export async function extractIcons({ rootDir = defaultRootDir } = {}) {
  const [workflow, ui] = await Promise.all([
    readFile(join(rootDir, 'gen2/packages/icons/src/manifest.ts'), 'utf8'),
    readFile(
      join(rootDir, 'gen2/packages/swc/components/ui-icons/icon-set.ts'),
      'utf8'
    ).catch(() =>
      readFile(
        join(
          rootDir,
          'gen2/packages/swc/components/ui-icons/icon-set/index.ts'
        ),
        'utf8'
      )
    ),
  ]);
  const icons = [];
  for (const [, name, tagName] of workflow.matchAll(
    /\{\s*name:\s*['"]([^'"]+)['"],\s*tag:\s*['"]([^'"]+)['"]\s*\}/g
  )) {
    icons.push({
      name,
      set: 'workflow',
      importPath: `@adobe/spectrum-wc-icons/${tagName}.js`,
      tagName,
    });
  }
  const registry =
    ui.match(/export\s+const\s+UI_ICONS\s*=\s*\{([\s\S]*?)\}/)?.[1] ?? '';
  for (const [, quoted, bare] of registry.matchAll(
    /^\s*(?:['"]([^'"]+)['"]|([\w-]+))\s*:/gm
  )) {
    icons.push({
      name: quoted ?? bare,
      set: 'ui',
      importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
      tagName: 'swc-ui-icon',
    });
  }
  return icons.sort(compareNames('name'));
}
