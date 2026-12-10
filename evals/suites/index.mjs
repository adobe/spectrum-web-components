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

/** The eval suites, by ID. Each folder holds `suite.mjs` and its case data. */

export const SUITE_IDS = [
  'E1',
  'E2',
  'E3',
  'E4',
  'E5',
  'E6',
  'E7',
  'E8',
  'E9',
  'E10',
];

/**
 * Loads suites by ID.
 *
 * @param {string[]} ids - Suite IDs.
 * @returns {Promise<import('../lib/runner.mjs').Suite[]>} The suites.
 */
export async function loadSuites(ids) {
  const unknown = ids.filter((id) => !SUITE_IDS.includes(id));
  if (unknown.length) {
    throw new Error(
      `Unknown suite(s): ${unknown.join(', ')}. Known: ${SUITE_IDS.join(', ')}`
    );
  }
  return Promise.all(
    ids.map(async (id) => (await import(`./${id}/suite.mjs`)).default)
  );
}
