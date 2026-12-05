/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import { createSearchIndex, tokenize } from './search.js';
import { generateVscodeCustomData } from './vscode-custom-data.js';

const key = (name) =>
  tokenize(name)
    .filter((part) => !['swc', 'sp'].includes(part))
    .join('');
const filtered = (records, filter = {}) =>
  records.filter((record) =>
    Object.entries(filter).every(
      ([name, value]) =>
        value === undefined ||
        (Array.isArray(record[name])
          ? record[name].includes(value)
          : record[name] === value)
    )
  );

/** Read-only queries over a generated snapshot; no repository/build dependencies. */
export function createMetadataService(metadata) {
  const components = metadata.components ?? [];
  const tokens = metadata.tokens ?? [];
  const icons = metadata.icons ?? [];
  const examples = metadata.examples ?? [];
  const migrations = metadata.migrations ?? [];
  const componentNames = new Map();
  for (const component of components) {
    componentNames.set(key(component.tagName), component);
    componentNames.set(key(component.className), component);
  }
  const migrationNames = new Map();
  for (const migration of migrations) {
    for (const name of [
      migration.component,
      migration.spTag,
      migration.swcTag,
    ]) {
      if (name) {
        migrationNames.set(key(name), migration);
      }
    }
  }
  const exampleIds = new Map(examples.map((example) => [example.id, example]));
  const componentIndex = createSearchIndex(components);
  const tokenIndex = createSearchIndex(tokens);
  const iconIndex = createSearchIndex(icons);
  const exampleIndex = createSearchIndex(examples);
  return {
    listComponents: (filter) => filtered(components, filter),
    getComponent: (tagOrName) => componentNames.get(key(tagOrName)),
    searchComponents: (query, limit) => componentIndex.search(query, limit),
    listTokens: (filter) => filtered(tokens, filter),
    searchTokens: (query, limit) => tokenIndex.search(query, limit),
    listIcons: (filter) => filtered(icons, filter),
    searchIcons: (query, limit) => iconIndex.search(query, limit),
    listExamples: (filter) => filtered(examples, filter),
    getExample: (id) => exampleIds.get(id),
    searchExamples: (query, limit) => exampleIndex.search(query, limit),
    getMigration: (tagOrName) => migrationNames.get(key(tagOrName)),
    listMigrations: () => [...migrations],
    generateVscodeCustomData: () => generateVscodeCustomData(metadata),
  };
}
