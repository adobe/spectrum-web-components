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

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

/**
 * Reads the dependencies of a `package.json` with the source location of
 * each entry.
 *
 * @param {string} source `package.json` source text.
 * @param {(offset: number) => { offset: number, line: number, column: number }} lineIndex Maps an offset in `source` to an absolute source position.
 * @returns {{ dependencies: import('../core/types.js').PackageDependency[], error?: string }} Dependencies with their locations, and an error message when the JSON is invalid.
 */
export function extractDependencies(source, lineIndex) {
  let json;
  try {
    json = JSON.parse(source);
  } catch (error) {
    return { dependencies: [], error: `Invalid JSON: ${error.message}` };
  }
  if (!json || typeof json !== 'object') {
    return { dependencies: [] };
  }
  const dependencies = [];
  for (const field of DEPENDENCY_FIELDS) {
    const entries = json[field];
    if (!entries || typeof entries !== 'object') {
      continue;
    }
    const fieldMatch = new RegExp(`"${field}"\\s*:\\s*\\{`).exec(source);
    const searchFrom = fieldMatch ? fieldMatch.index : 0;
    for (const [name, version] of Object.entries(entries)) {
      const keyIndex = source.indexOf(JSON.stringify(name), searchFrom);
      const pos = lineIndex(keyIndex === -1 ? searchFrom : keyIndex);
      dependencies.push({ name, version: String(version), field, ...pos });
    }
  }
  return { dependencies };
}
