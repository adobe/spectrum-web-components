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

import { allTokens, generateCSS } from '@adobe/swc-tokens/src/tokens.js';
import fc from 'fast-check';
import postcss from 'postcss';
import { beforeAll, describe, expect, it } from 'vitest';

import plugin from './index.js';

const prefix = 'swc';
// Tokens whose `token()` replacement is a `var()` that neither tokens.css nor
// any other generated stylesheet defines (typography composites and a few
// opacity tokens). No component uses them today. This list can only shrink:
// the test fails when a new token joins it and when one is fixed.
const KNOWN_UNDEFINED = [
  'component-l-bold',
  'component-l-medium',
  'component-l-regular',
  'component-m-bold',
  'component-m-medium',
  'component-m-regular',
  'component-s-bold',
  'component-s-medium',
  'component-s-regular',
  'component-xl-bold',
  'component-xl-medium',
  'component-xl-regular',
  'component-xs-bold',
  'component-xs-medium',
  'component-xs-regular',
  'opacity-checkerboard-square-dark',
  'overlay-opacity',
  'popover-border-opacity',
];

let names = [];
let defined = new Set();

const transform = async (css) =>
  (await postcss([plugin({ prefix })]).process(css, { from: undefined })).css;

beforeAll(async () => {
  names = Object.keys(await allTokens(prefix));
  const css = await generateCSS(prefix);
  defined = new Set(
    [...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map(([, property]) => property)
  );
});

describe('postcss-token over every token', () => {
  it('replaces every token with a value or a defined custom property', async () => {
    const undefinedVars = [];
    for (const name of names) {
      const output = await transform(`a { b: token('${name}'); }`);
      expect(output, name).not.toContain('token(');
      const property = /^a \{ b: var\((--[\w-]+)\); \}$/.exec(output)?.[1];
      if (property && !defined.has(property)) {
        undefinedVars.push(name);
      }
    }
    expect(undefinedVars.sort()).toEqual(KNOWN_UNDEFINED);
  });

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
