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

/**
 * Returns a collision-resistant id with the provided prefix. Use it for every
 * new generated id that must be unique in the document, such as an IDREF
 * target in light DOM. An id that only needs to be unique inside one shadow
 * root can be a fixed string instead.
 *
 * Uses `getRandomValues()` to remain compatible in non-secure contexts.
 *
 * @param prefix - Prefix for the id, such as `swc-sources-panel`.
 */
export function uniqueId(prefix: string): string {
  const randomPart = Array.from(
    crypto.getRandomValues(new Uint8Array(4)),
    (b) => `0${(b & 0xff).toString(16)}`.slice(-2)
  ).join('');
  return `${prefix}-${randomPart}`;
}
