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

// Test double that exposes only validateTemplate() and returns ESLint-style
// results, to cover the hook's fallback path and output normalization.

import { lintSource } from './fake-swc-lint.js';

export function validateTemplate(source, { filename }) {
  return {
    results: [
      {
        filePath: filename,
        messages: lintSource(source).map((d) => ({
          ruleId: d.rule,
          severity: d.severity === 'error' ? 2 : 1,
          message: d.message,
          line: d.line,
          column: d.column,
        })),
      },
    ],
  };
}
