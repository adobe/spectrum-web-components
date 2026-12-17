/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { compareNames, defaultRootDir, readOptional } from '../paths.js';
import { splitTopLevel } from '../source.js';

function categoryFor(name, value) {
  if (
    /color|(?:gray|blue|red|green|yellow|orange|purple|pink|cyan|magenta|indigo|fuchsia|chartreuse|celery|seafoam)-\d/.test(
      name
    ) ||
    /^(?:#|(?:rgb|hsl|lab|lch|oklab|oklch|color|light-dark)\()/.test(value)
  ) {
    return 'color';
  }
  if (
    /font|line-height|letter-spacing|typography|heading|body|detail|title|code/.test(
      name
    )
  ) {
    return 'typography';
  }
  if (/shadow/.test(name)) {
    return 'shadow';
  }
  if (/duration|animation|easing|ease-|delay/.test(name)) {
    return 'animation';
  }
  if (/radius/.test(name)) {
    return 'radius';
  }
  if (/opacity/.test(name)) {
    return 'opacity';
  }
  if (/icon/.test(name)) {
    return 'icon';
  }
  if (/spacing|padding|margin|gap|gutter/.test(name)) {
    return 'spacing';
  }
  return 'dimension';
}

export function parseCssTokens(css) {
  const tokens = new Map();
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, name, raw] of source.matchAll(
    /(--swc-[\w-]+)\s*:\s*([^;{}]+);/g
  )) {
    if (tokens.has(name)) {
      continue;
    }
    const value = raw.trim().replace(/\s+/g, ' ');
    const schemes =
      value.startsWith('light-dark(') && value.endsWith(')')
        ? splitTopLevel(value.slice(11, -1)).map((item) => item.trim())
        : [];
    tokens.set(name, {
      name,
      category: categoryFor(name, value),
      value,
      ...(schemes.length === 2
        ? { lightValue: schemes[0], darkValue: schemes[1] }
        : {}),
    });
  }
  return [...tokens.values()];
}

export async function extractTokens({ rootDir = defaultRootDir } = {}) {
  const stylesheetDir = join(rootDir, 'gen2/packages/swc/stylesheets');
  const css = (await readOptional(join(stylesheetDir, 'tokens.css'))) ?? '';
  let data;
  let canonical;
  try {
    const module = await import(
      pathToFileURL(
        join(rootDir, 'gen2/packages/tools/swc-tokens/src/tokens.js')
      ).href
    );
    data = await module.allTokenData('swc');
    // Reuse the producer's serialization for shadows, scaling, font weights,
    // and noncolor theme pairs, rather than inventing CSS values or names.
    canonical = new Map(
      parseCssTokens(await module.generateCSS('swc')).map((token) => [
        token.name,
        token,
      ])
    );
  } catch (error) {
    // Built CSS keeps this package usable without the token build dependencies.
    // Syntax errors and other programming failures must not silently disappear.
    if (
      !['ENOENT', 'MODULE_NOT_FOUND', 'ERR_MODULE_NOT_FOUND'].includes(
        error.code
      ) &&
      !['ENOENT', 'MODULE_NOT_FOUND', 'ERR_MODULE_NOT_FOUND'].includes(
        error.cause?.code
      )
    ) {
      throw error;
    }
  }
  if (!data || !canonical) {
    const typography =
      (await readOptional(join(stylesheetDir, 'typography.css'))) ?? '';
    const tokens = parseCssTokens(`${css}\n${typography}`);
    if (!tokens.length) {
      throw new Error(
        'No token data found. Build swc-tokens or provide tokens.css.'
      );
    }
    return tokens.sort(compareNames('name'));
  }
  const tokens = new Map();
  for (const key of Object.keys(data.tokens)) {
    const name = key.startsWith('--swc-') ? key : `--swc-${key}`;
    for (const exportedName of [name, `${name}-light`, `${name}-dark`]) {
      const token = canonical.get(exportedName);
      if (token) {
        tokens.set(exportedName, token);
      }
    }
  }
  return [...tokens.values()].sort(compareNames('name'));
}
