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

import { allTokens } from '@adobe/swc-tokens/src/tokens.js';
import fc from 'fast-check';
import postcss from 'postcss';
import { beforeAll, describe, expect, it } from 'vitest';

import plugin from './index.js';

const prefix = 'swc';
let names = [];

const transform = async (css) =>
  (await postcss([plugin({ prefix })]).process(css, { from: undefined })).css;

beforeAll(async () => {
  // `token.test.js` pins the tokens that have no single CSS value; `token()`
  // throws for them, so they can't take part in the property.
  const resolvable = await Promise.all(
    Object.keys(await allTokens(prefix)).map(async (name) => {
      try {
        await transform(`a { b: token('${name}'); }`);
        return name;
      } catch (error) {
        expect(error.message).toMatch(/^token\(\) cannot resolve '/);
        return null;
      }
    })
  );
  names = resolvable.filter((name) => name !== null);
});

describe('postcss-token over every resolvable token', () => {
  it('replaces one token per declaration, wherever it is, and is idempotent', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...names),
        fc.constantFrom("'", '"'),
        fc.constantFrom('', ' ', '  '),
        fc.constantFrom('', '1px solid ', '0 0 '),
        async (name, quote, space, before) => {
          const declaration = `${before}token(${space}${quote}${name}${quote}${space})`;
          const once = await transform(`a { b: ${declaration}; }`);
          expect(once).not.toContain('token(');
          expect(await transform(once)).toBe(once);
          expect(once).toBe(
            await transform(`a { b: ${before}token('${name}'); }`)
          );
        }
      )
    );
  });
});
