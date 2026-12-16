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

import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';

const require = createRequire(import.meta.url);

/* -----------------------------------------------------------------------------
 *  Constants / Config
 * -------------------------------------------------------------------------- */

const ALLOWED_SETS = new Set(['desktop', 'mobile', 'light', 'dark']);
const RENAMED_TOKEN = Symbol('renamedToken');

// Matches the Spectrum team's standard wording for zero-pixel removals in deprecated_comment.
// Exported so diff-versions.js can reuse the same pattern when seeding custom/deleted.json.
export const ZERO_VALUE_COMMENT_PATTERN = /zero.{0,30}pixel|should be zero/i;

// Global (non per-component) token files from @adobe/spectrum-tokens/src.
// As of spectrum-tokens 15.x, per-component tokens live in their own files
// (card.json, avatar.json, …) and are auto-discovered by getComponentTokenFiles().
const SPECTRUM_GLOBAL_TOKENS = [
  {
    file: 'color-aliases',
    resolveAliases: false,
  },
  {
    file: 'color-palette',
    resolveAliases: true,
  },
  {
    file: 'icons',
    resolveAliases: false,
  },
  {
    file: 'layout-component',
    resolveAliases: true,
  },
  {
    file: 'layout',
    resolveAliases: true,
  },
  {
    file: 'semantic-color-palette',
    resolveAliases: false,
  },
  {
    file: 'typography',
    resolveAliases: false,
  },
];

const GLOBAL_TOKEN_FILES = new Set(SPECTRUM_GLOBAL_TOKENS.map((t) => t.file));

// Custom token additions and overrides in /custom
const CUSTOM_TOKENS = [
  {
    file: 'animation',
    resolveAliases: false,
  },
  {
    file: 'typography',
    resolveAliases: true,
  },
];

/* -----------------------------------------------------------------------------
 *  String / Alias helpers
 * -------------------------------------------------------------------------- */

// Tests a string to determine if it is a singular alias, ex. {gray-500}
const isAlias = (v) => typeof v === 'string' && /^\{.+\}$/.test(v);
// Tests a string to determine if it is already a custom property `var()`
const isVar = (v) => typeof v === 'string' && v.startsWith('var(');
// Remove braces from alias values, ex. "{blue-800}"
const unwrapAlias = (v) => v.replace(/[{}]/g, '');

// Return the composed custom property name with optional prefix
const createPropertyName = (name, prefix) =>
  prefix ? `--${prefix}-${name}` : `--${name}`;

// Return full custom property value inclusive of `var()` for aliases, else precomputed value
const convertToProperty = (value, prefix) =>
  isAlias(value)
    ? `var(${createPropertyName(unwrapAlias(value), prefix)})`
    : value;

/* -----------------------------------------------------------------------------
 *  CSS formatting rules
 * -------------------------------------------------------------------------- */

// Original design data uses an old rgb format, convert to modern syntax
function convertRGB(input) {
  if (typeof input !== 'string') {
    return input;
  }

  const match = input.match(/rgba?\(([^)]+)\)/i);
  if (!match) {
    return input;
  }

  const raw = match[1].trim();

  let r, g, b, a;

  // Comma-separated
  if (raw.includes(',')) {
    const parts = raw.split(',').map((v) => v.trim());
    [r, g, b, a] = parts;
  } else {
    // Space-separated, optionally with slash
    const parts = raw.split(/\s+/);
    const slashIndex = parts.indexOf('/');

    if (slashIndex !== -1) {
      [r, g, b] = parts.slice(0, slashIndex);
      a = parts[slashIndex + 1];
    } else {
      [r, g, b] = parts;
    }
  }

  // ---- Convert alpha to percent ----
  if (a !== undefined) {
    a = a.trim();

    if (!a.endsWith('%')) {
      const num = parseFloat(a);
      if (!isNaN(num)) {
        a = `${Math.round(num * 100)}%`; // round for readability
      }
    }
  }

  return a !== undefined ? `rgb(${r} ${g} ${b} / ${a})` : `rgb(${r} ${g} ${b})`;
}

// Transfrom non-CSS compatible values into correct CSS syntax
function cssSyntaxConversions(name, value) {
  const VALUE_MAPS = {
    'font-weight': {
      light: '300',
      regular: '400',
      medium: '500',
      bold: '700',
      'extra-bold': '800',
      black: '900',
    },
  };

  if (isVar(value)) {
    return value;
  }

  if (
    (name.includes('gradient-stop') || name.includes('corner-radius')) &&
    value.includes('.')
  ) {
    return `${Math.floor(parseFloat(value) * 100)}%`;
  }

  for (const key in VALUE_MAPS) {
    if (name.includes(key)) {
      const table = VALUE_MAPS[key];
      return table[value] ?? value;
    }
  }

  return value;
}

/* -----------------------------------------------------------------------------
 *  Raw lookup builder
 * -------------------------------------------------------------------------- */

/**
 * Build a raw lookup map from the original JSON.
 * Keeps values exactly as in the source (including aliases with braces).
 */
function buildRawLookup(json) {
  const out = {};

  for (const [name, token] of Object.entries(json)) {
    if (token?.deprecated && typeof token?.renamed === 'string') {
      out[name] = { [RENAMED_TOKEN]: token.renamed };
      continue;
    }

    if ('value' in token && token.value !== undefined) {
      out[name] = token.value;
      continue;
    }

    if (token?.sets) {
      out[name] = Object.fromEntries(
        Object.entries(token.sets)
          .filter(([k]) => ALLOWED_SETS.has(k))
          .map(([k, v]) => [k, v.value])
      );
      continue;
    }

    out[name] = token;
  }

  return out;
}

/* -----------------------------------------------------------------------------
 *  Alias Resolution
 * -------------------------------------------------------------------------- */

/**
 * Resolve an alias or value using the raw lookup map.
 * - tokensMap: the raw lookup returned by buildRawLookup(json)
 * - value: a string like "{foo}" OR a primitive OR an object (possibly with nested aliases)
 *
 * Returns: resolved primitive / object (with aliases resolved), or a custom property for multi-set targets (ex. scales), or undefined if missing/circular.
 */
function resolveAlias(lookup, value, prefix, seen, debug) {
  const log = typeof debug === 'function' ? debug : () => {};

  if (!isAlias(value)) {
    return value;
  }

  const name = unwrapAlias(value);
  if (seen.has(name)) {
    log('[⚠️ ISSUE] circular alias detected: ', [...seen, name].join(' -> '));
    return undefined;
  }

  const target = lookup[name];
  if (target === undefined) {
    log('[❌ ERROR] missing alias target: ', name);
    return undefined;
  }

  const nextSeen = new Set(seen);
  nextSeen.add(name);

  if (target[RENAMED_TOKEN]) {
    return resolveAlias(
      lookup,
      `{${target[RENAMED_TOKEN]}}`,
      prefix,
      nextSeen,
      debug
    );
  }

  // --- shallow resolution for multi-set targets (ex. scales) ---
  if (isAlias(target)) {
    // Uncomment as needed
    // log(
    //     `[SHALLOW ALIAS] set target has alias, returning alias as property: {${value}}`
    // );
    return convertToProperty(value, prefix);
  }

  // --- resolve primitives or nested objects ---
  if (typeof target === 'string') {
    return resolveAlias(lookup, target, prefix, seen, debug);
  }

  if (typeof target === 'object') {
    return Object.fromEntries(
      Object.entries(target).map(([k, v]) => [
        k,
        resolveAlias(lookup, v, prefix, nextSeen, debug),
      ])
    );
  }

  return target;
}

// Find and replace aliases embedded in a string, ex. `value1 {token} value2`
function resolveAliasesInString(str, lookup, prefix, debug) {
  return str.replace(/\{([^{}]+)\}/g, (m) => {
    const r = resolveAlias(lookup, m, prefix, new Set(), debug);
    return r ?? m;
  });
}

function normalizeCompositeValue(value, options) {
  if (Array.isArray(value)) {
    return value.map((entry) => normalizeCompositeValue(entry, options));
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        normalizeCompositeValue(entry, options),
      ])
    );
  }

  return normalizePrimitive(value, options);
}

/* -----------------------------------------------------------------------------
 *  Token normalization
 * -------------------------------------------------------------------------- */

function normalizePrimitive(
  value,
  { resolveAliases, lookup, prefix, debug, inSet = false }
) {
  // const log = typeof debug === 'function' ? debug : () => {};

  if (Array.isArray(value)) {
    return value.map((entry) =>
      normalizeCompositeValue(entry, {
        resolveAliases,
        lookup,
        prefix,
        debug,
      })
    );
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        normalizeCompositeValue(entry, {
          resolveAliases,
          lookup,
          prefix,
          debug,
        }),
      ])
    );
  }

  if (typeof value === 'number') {
    return value.toFixed(2);
  }

  if (typeof value !== 'string') {
    return value;
  }

  const withRGB = convertRGB(value);

  if (!resolveAliases) {
    const aliasTarget = isAlias(withRGB)
      ? lookup[unwrapAlias(withRGB)]
      : undefined;
    const renamedTarget = aliasTarget?.[RENAMED_TOKEN];
    return convertToProperty(
      renamedTarget ? `{${renamedTarget}}` : withRGB,
      prefix
    );
  }

  if (isAlias(withRGB)) {
    const resolved = resolveAlias(
      lookup,
      withRGB,
      prefix,
      new Set(),
      debug,
      inSet
    );

    if (inSet && typeof resolved === 'object' && resolved !== null) {
      // log('[SET] alias resolves to set, preserving alias:', withRGB);
      return convertToProperty(withRGB, prefix);
    }

    return normalizePrimitive(resolved, {
      resolveAliases: false,
      lookup,
      prefix,
      debug,
    });
  }

  if (withRGB.includes('{')) {
    return resolveAliasesInString(withRGB, lookup, prefix, debug);
  }

  return withRGB;
}

function isColorSchemeSet(value) {
  return (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'light' in value &&
    'dark' in value
  );
}

// Name heuristic for light/dark sets that generateCSS() emits as one
// light-dark() custom property, because light-dark() accepts only colors.
// Other light/dark sets are split into `-light` and `-dark` properties.
const usesLightDark = (name) => name.includes('color') || /\d$/.test(name);

const COLOR_VALUE =
  /^(#|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|light-dark)\()/i;

const TYPOGRAPHY_KEYS = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
];

function isTypographyToken(value) {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    TYPOGRAPHY_KEYS.every((part) => typeof value[part] === 'string')
  );
}

// Follows var() references to other tokens to find out if a value is a color.
function isColorValue(value, tokens, prefix, seen = new Set()) {
  if (isColorSchemeSet(value)) {
    return [value.light, value.dark].every((v) =>
      isColorValue(v, tokens, prefix, seen)
    );
  }

  if (typeof value !== 'string') {
    return false;
  }

  if (COLOR_VALUE.test(value)) {
    return true;
  }

  const propertyPrefix = createPropertyName('', prefix);
  const name = value.match(/^var\((--[\w-]+)\)$/)?.[1];
  if (!name?.startsWith(propertyPrefix)) {
    return false;
  }

  const key = name.slice(propertyPrefix.length);
  if (seen.has(key) || !(key in tokens)) {
    return false;
  }

  return isColorValue(tokens[key], tokens, prefix, new Set(seen).add(key));
}

function isScaleSet(value) {
  return (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'desktop' in value &&
    'mobile' in value
  );
}

function isDropShadowLayer(value) {
  return (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    ['x', 'y', 'blur', 'spread', 'color'].every((key) => key in value)
  );
}

function formatDropShadowLayerColor(color) {
  // This path is reached when a composite shadow token comes from a source
  // file with resolveAliases enabled and its color alias resolves to a
  // light/dark set object instead of remaining a var(...) reference.
  if (isColorSchemeSet(color)) {
    return `light-dark(${color.light}, ${color.dark})`;
  }

  return color;
}

function formatDropShadowValue(value) {
  if (!Array.isArray(value) || !value.every(isDropShadowLayer)) {
    return null;
  }

  return value
    .map(
      ({ x, y, blur, spread, color }) =>
        `${x} ${y} ${blur} ${spread} ${formatDropShadowLayerColor(color)}`
    )
    .join(', ');
}

function serializeTokenValue(value) {
  const shadow = formatDropShadowValue(value);
  if (shadow != null) {
    return shadow;
  }

  return null;
}

function buildScaleSetValue(value, prefix) {
  return `var(--${prefix}-theme--sizeM, ${value.desktop})
                var(--${prefix}-theme--sizeL, ${value.mobile})`;
}

function normalizeSetGroup(sets, lookup, prefix, debug) {
  const out = {};

  for (const [name, set] of Object.entries(sets)) {
    if (!ALLOWED_SETS.has(name) || set?.deprecated) {
      continue;
    }
    out[name] = normalizePrimitive(set.value, {
      resolveAliases: true,
      lookup,
      prefix,
      debug,
      inSet: true,
    });
  }

  return out;
}

function extractTokenValues(
  json,
  resolveAliases,
  prefix,
  { debug = false, rawLookupOverride = null } = {}
) {
  const lookup = rawLookupOverride ?? buildRawLookup(json);
  const out = {};

  const log = typeof debug === 'function' ? debug : () => {};

  for (const [name, token] of Object.entries(json)) {
    if (token?.deprecated) {
      if (token?.renamed) {
        log(
          `[RENAMED] deprecated token '${name}' renamed to '${token.renamed}'`
        );
      } else {
        log(`[DEPRECATED] token '${name}'`);
      }
      continue;
    }

    if (token?.skipResolution) {
      out[name] =
        'value' in token
          ? convertToProperty(token.value, prefix)
          : normalizeSetGroup(token.sets, lookup, prefix, debug);
      continue;
    }

    if ('value' in token) {
      out[name] = normalizePrimitive(token.value, {
        resolveAliases,
        lookup,
        prefix,
        debug,
      });
      continue;
    }

    if (token?.sets) {
      out[name] = normalizeSetGroup(token.sets, lookup, prefix, debug);
    }
  }

  return out;
}

function extractRenamedTokenValues(json, debug = false) {
  const out = {};
  const log = typeof debug === 'function' ? debug : () => {};

  for (const [name, token] of Object.entries(json)) {
    if (token?.deprecated && typeof token?.renamed === 'string') {
      out[name] = token.renamed;
      log(`[RENAMED-MAP] '${name}' -> '${token.renamed}'`);
    }
  }

  return out;
}

// Collect deprecated_comment for tokens that are deprecated without a rename.
// These are the tokens that end up in deleted.json; their comments provide
// removal guidance (e.g. "Zero values are removed; hardcode 0px").
function extractDeprecatedComments(json, debug = false) {
  const out = {};
  const log = typeof debug === 'function' ? debug : () => {};

  for (const [name, token] of Object.entries(json)) {
    if (
      token?.deprecated &&
      !token?.renamed &&
      typeof token?.deprecated_comment === 'string'
    ) {
      out[name] = token.deprecated_comment;
      log(`[DEPRECATED-COMMENT] '${name}': ${token.deprecated_comment}`);
    }
  }

  return out;
}

/* -----------------------------------------------------------------------------
 *  CSS Generation
 * -------------------------------------------------------------------------- */

// Generate final unified CSS stylesheet with tokens as custom properties
export async function generateCSS(prefix, debug = false) {
  const tokens = await allTokens(prefix, debug);
  const nonScaling = [];
  const scaling = [];

  const write = (k, v, arr) =>
    arr.push(
      `  ${createPropertyName(k, prefix)}: ${cssSyntaxConversions(k, v)};`
    );

  for (const [name, value] of Object.entries(tokens)) {
    if (value == null) {
      continue;
    }

    const serialized = serializeTokenValue(value);
    if (serialized != null) {
      write(name, serialized, nonScaling);
      continue;
    }

    if (typeof value === 'string' || typeof value === 'number') {
      write(
        name,
        !isVar(value) &&
          name.includes('font-family') &&
          !name.includes('stack') &&
          !String(value).includes(',')
          ? `'${value}'`
          : value,
        nonScaling
      );
      continue;
    }

    // Handle multi-value sets
    if (typeof value === 'object' && !Array.isArray(value)) {
      if (isColorSchemeSet(value)) {
        if (!usesLightDark(name)) {
          write(`${name}-light`, value.light, nonScaling);
          write(`${name}-dark`, value.dark, nonScaling);
        } else {
          write(name, `light-dark(${value.light}, ${value.dark})`, nonScaling);
        }
      }

      if (isScaleSet(value)) {
        write(name, buildScaleSetValue(value, prefix), scaling);
      }
    }
  }

  return `/**
 * Copyright ${new Date().getFullYear()} Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

/* ⚠️ NOTE: This file is dynamically generated via swc-tokens */

/* stylelint-disable value-keyword-case */

/* \`:host\` sets the tokens on the shadow host when an app loads this file in its shadow root. It matches nothing in the document. */

:root,
:host {
${nonScaling.join('\n')}
}

:root,
:host,
.swc-theme {
${scaling.join('\n')}
}`.trim();
}

/* -----------------------------------------------------------------------------
 *  Token loading
 * -------------------------------------------------------------------------- */

// Load custom/deleted.json if present; returns a flat { tokenName: replacement | null } map.
async function loadCustomDeleted() {
  try {
    const filePath = new URL('../custom/deleted.json', import.meta.url);
    return JSON.parse(await readFile(filePath, 'utf8'));
  } catch {
    return {};
  }
}

// Load individual token JSON files
async function loadTokenJson(file, src) {
  const base = src === 'spectrum' ? '@adobe/spectrum-tokens/src' : '../custom';
  const filePath = `${base}/${file}.json`;

  try {
    return JSON.parse(await readFile(require.resolve(`${filePath}`), 'utf8'));
  } catch (error) {
    throw new Error(`Failed to load token file: ${filePath}`, {
      cause: error,
    });
  }
}

// Discover per-component token files (everything in src/ that is not a global).
// These reference global tokens via aliases, so aliases are kept as var()
// references (resolveAliases: false), matching how component color/typography
// tokens were emitted before the 15.x per-component file split.
async function getComponentTokenFiles() {
  // package.json is not exported, so resolve a known src file to locate src/.
  const srcDir = dirname(
    require.resolve('@adobe/spectrum-tokens/src/color-palette.json')
  );
  const entries = await readdir(srcDir);

  return entries
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5))
    .filter((f) => !GLOBAL_TOKEN_FILES.has(f))
    .sort();
}

async function loadTokenSources() {
  const componentFiles = await getComponentTokenFiles();
  const sources = [
    ...SPECTRUM_GLOBAL_TOKENS.map((t) => ({ ...t, src: 'spectrum' })),
    ...componentFiles.map((file) => ({
      file,
      resolveAliases: false,
      src: 'spectrum',
    })),
    ...CUSTOM_TOKENS.map((t) => ({ ...t, src: 'custom' })),
  ];

  return Promise.all(
    sources.map(async (s) => ({
      ...s,
      raw: await loadTokenJson(s.file, s.src),
    }))
  );
}

function buildGlobalLookup(rawFiles) {
  return Object.assign({}, ...rawFiles.map((f) => buildRawLookup(f.raw)));
}

function extractAllTokenValues(rawFiles, prefix, debug, globalLookup) {
  return Object.assign(
    {},
    ...rawFiles.map((f) =>
      extractTokenValues(f.raw, f.resolveAliases, prefix, {
        debug,
        rawLookupOverride: globalLookup,
      })
    )
  );
}

// Load, concat, and resolve all token JSON sources
async function loadAllTokens(prefix, debug = false) {
  const rawFiles = await loadTokenSources();
  const globalLookup = buildGlobalLookup(rawFiles);

  return extractAllTokenValues(rawFiles, prefix, debug, globalLookup);
}

// Derive "0" sentinel entries from deprecated_comment for tokens not already in customDeleted.
// This keeps zero-value tokens out of custom/deleted.json so they never need manual curation.
export function deriveZeroValueEntries(deprecatedComments, customDeleted) {
  const derived = {};
  for (const [name, comment] of Object.entries(deprecatedComments)) {
    if (!(name in customDeleted) && ZERO_VALUE_COMMENT_PATTERN.test(comment)) {
      derived[name] = '0';
    }
  }
  return derived;
}

export function removeActiveTokensFromDeleted(deleted, activeTokenNames) {
  return Object.fromEntries(
    Object.entries(deleted).filter(([name]) => !activeTokenNames.has(name))
  );
}

// An official rename from Spectrum supersedes any locally curated deleted-token entry.
export function removeRenamedTokensFromDeleted(deleted, renamedTokenNames) {
  return Object.fromEntries(
    Object.entries(deleted).filter(([name]) => !renamedTokenNames.has(name))
  );
}

async function loadAllTokenData(prefix, debug = false) {
  const [rawFiles, customDeleted] = await Promise.all([
    loadTokenSources(),
    loadCustomDeleted(),
  ]);
  const globalLookup = buildGlobalLookup(rawFiles);

  const deprecatedComments = Object.assign(
    {},
    ...rawFiles.map((f) => extractDeprecatedComments(f.raw, debug))
  );
  const tokens = extractAllTokenValues(rawFiles, prefix, debug, globalLookup);
  const renamed = Object.assign(
    {},
    ...rawFiles.map((f) => extractRenamedTokenValues(f.raw, debug))
  );

  return {
    tokens,
    renamed,
    deleted: removeRenamedTokensFromDeleted(
      removeActiveTokensFromDeleted(
        {
          ...customDeleted,
          ...deriveZeroValueEntries(deprecatedComments, customDeleted),
        },
        new Set(Object.keys(tokens))
      ),
      new Set(Object.keys(renamed))
    ),
    deprecatedComments,
  };
}

// Cache for loaded tokens (keyed by prefix)
const tokenCache = new Map();
const tokenDataCache = new Map();

// Returns combined total token JSON (cached)
export const allTokens = (prefix, debug = false) => {
  const cacheKey = `${prefix ?? ''}:${debug}`;
  if (!tokenCache.has(cacheKey)) {
    tokenCache.set(cacheKey, loadAllTokens(prefix, debug));
  }
  return tokenCache.get(cacheKey);
};

// Returns combined token + renamed metadata JSON (cached)
export const allTokenData = (prefix, debug = false) => {
  const cacheKey = `${prefix ?? ''}:${debug}`;
  if (!tokenDataCache.has(cacheKey)) {
    tokenDataCache.set(cacheKey, loadAllTokenData(prefix, debug));
  }
  return tokenDataCache.get(cacheKey);
};

// Lookup individual token values for use in component styles
export async function lookupToken(key, prefix) {
  const tokens = await allTokens(prefix);
  if (!(key in tokens) || tokens[key] == null) {
    throw new Error(`token() not found: '${key}'`);
  }

  const value = tokens[key];
  const property = createPropertyName(key, prefix);

  if (typeof value !== 'object') {
    return cssSyntaxConversions(key, value);
  }

  // Must match the custom properties that generateCSS() writes for objects.
  if (isColorSchemeSet(value) && !usesLightDark(key)) {
    if (!isColorValue(value, tokens, prefix)) {
      throw new Error(
        `token() cannot resolve '${key}': its light and dark values are not colors, so light-dark() cannot switch them. Use var(${property}-light) and var(${property}-dark) instead.`
      );
    }

    return `light-dark(var(${property}-light), var(${property}-dark))`;
  }

  if (
    !isColorSchemeSet(value) &&
    !isScaleSet(value) &&
    serializeTokenValue(value) == null
  ) {
    const parts = Object.entries(value)
      .map(([part, partValue]) => `${part}: ${partValue}`)
      .join(', ');
    const snippetHint = isTypographyToken(value)
      ? ` Or use the 'type-${key}' VS Code snippet.`
      : '';
    throw new Error(
      `token() cannot resolve '${key}': it is a composite token with no single CSS value. Use its parts instead (${parts}).${snippetHint}`
    );
  }

  return `var(${property})`;
}

// test exports (non-public API)
export const __test__ = {
  createPropertyName,
  convertToProperty,
  convertRGB,
  cssSyntaxConversions,
  buildRawLookup,
  resolveAlias,
  resolveAliasesInString,
  normalizePrimitive,
  normalizeCompositeValue,
  normalizeSetGroup,
  isColorSchemeSet,
  isScaleSet,
  isDropShadowLayer,
  formatDropShadowLayerColor,
  formatDropShadowValue,
  serializeTokenValue,
  buildScaleSetValue,
  loadTokenSources,
  buildGlobalLookup,
  extractAllTokenValues,
  extractTokenValues,
  extractRenamedTokenValues,
  extractDeprecatedComments,
  deriveZeroValueEntries,
  removeActiveTokensFromDeleted,
  removeRenamedTokensFromDeleted,
  lookupToken,
};
