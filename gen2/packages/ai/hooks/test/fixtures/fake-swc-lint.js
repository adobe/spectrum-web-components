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

// Test double for @adobe/swc-lint. It flags unknown swc-* tags (error) and
// --mod-* custom properties (warning), and reports them like validatePaths().

import { readFileSync } from 'node:fs';

const KNOWN_TAGS = new Set([
  'swc-badge',
  'swc-button',
  'swc-status-light',
  'swc-text-field',
]);

export function lintSource(source) {
  const diagnostics = [];
  source.split('\n').forEach((text, index) => {
    for (const match of text.matchAll(/<(swc-[a-z-]+)/g)) {
      if (!KNOWN_TAGS.has(match[1])) {
        diagnostics.push({
          line: index + 1,
          column: match.index + 2,
          severity: 'error',
          rule: 'swc/no-unknown-tags',
          message: `Unknown element <${match[1]}>.`,
          suggestion: 'Did you mean <swc-button>?',
          fixable: false,
        });
      }
    }
    for (const match of text.matchAll(/--mod-[a-z-]+/g)) {
      diagnostics.push({
        line: index + 1,
        column: match.index + 1,
        severity: 'warning',
        rule: 'swc/no-mod-css-var-on-gen2',
        message: `${match[0]} has no effect on swc-* elements.`,
        suggestion: 'Use the documented --swc-* custom property.',
        fixable: false,
      });
    }
  });
  return diagnostics;
}

export async function validatePaths(paths) {
  const diagnostics = paths.flatMap((file) =>
    lintSource(readFileSync(file, 'utf8')).map((d) => ({ ...d, file }))
  );
  return {
    ok: !diagnostics.some((d) => d.severity === 'error'),
    diagnostics,
  };
}
