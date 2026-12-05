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

import { defineRule } from '../core/rule-factory.js';

export default defineRule({
  name: 'no-deprecated-packages',
  meta: {
    type: 'suggestion',
    description:
      'Flag `@spectrum-web-components/*` dependencies in `package.json` that `@adobe/spectrum-wc` replaces.',
    category: 'migration',
    presets: { recommended: 'off', strict: 'off', migration: 'warn' },
  },
  check({ doc, descriptors, report }) {
    for (const dependency of doc.dependencies) {
      const migrated = descriptors.migratedPackages.get(dependency.name);
      if (!migrated) {
        continue;
      }
      const tags = migrated.tags.map((t) => `<${t}>`).join(', ');
      report({
        at: dependency,
        message: `"${dependency.name}" (${dependency.field}) is replaced by "${migrated.replacement}"${tags ? ` (${tags})` : ''}.`,
        suggestion:
          migrated.message ??
          `Import the Gen 2 element from "${migrated.replacement}", then remove "${dependency.name}".`,
      });
    }
  },
});
