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

import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Default repository root (`gen2/packages/ai/design/src` -> repo root). */
export const DEFAULT_ROOT_DIR = resolve(__dirname, '../../../../..');

/** Default package directory (`gen2/packages/ai/design`). */
export const DEFAULT_PACKAGE_DIR = resolve(__dirname, '..');

const FONT_WEIGHT_MAP = {
  light: 300,
  regular: 400,
  medium: 500,
  bold: 700,
  'extra-bold': 800,
  black: 900,
};

/**
 * Split a comma-separated CSS function argument list at the top parenthesis level.
 *
 * @param {string} input - Inner function arguments.
 * @returns {string[]} Top-level comma-separated segments.
 */
function splitTopLevelArgs(input) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < input.length; index += 1) {
    const ch = input[index];
    if (ch === '(') {
      depth += 1;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
    } else if (ch === ',' && depth === 0) {
      parts.push(input.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(input.slice(start).trim());
  return parts;
}

/**
 * Parse `--swc-*` declarations from a stylesheet into a normalized map.
 *
 * @param {string} css - Raw stylesheet content.
 * @returns {Map<string, { name: string, cssVar: string, value: string, light?: string, dark?: string, desktop?: string, mobile?: string }>} Parsed CSS token entries keyed by bare token name (`background-base-color`).
 */
export function parseCssCustomProperties(css) {
  const result = new Map();
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of stripped.matchAll(/(--swc-([\w-]+))\s*:\s*([^;{}]+);/g)) {
    const [, cssVar, bareName, rawValue] = match;
    if (result.has(bareName)) {
      continue;
    }
    const value = rawValue.trim().replace(/\s+/g, ' ');
    const entry = { name: bareName, cssVar, value };

    if (value.startsWith('light-dark(') && value.endsWith(')')) {
      const schemes = splitTopLevelArgs(value.slice(11, -1));
      if (schemes.length === 2) {
        entry.light = schemes[0];
        entry.dark = schemes[1];
      }
    }

    const scaleMatch = value.match(
      /^var\(--swc-theme--sizeM,\s*([^)]+)\)\s+var\(--swc-theme--sizeL,\s*([^)]+)\)$/
    );
    if (scaleMatch) {
      entry.desktop = scaleMatch[1].trim();
      entry.mobile = scaleMatch[2].trim();
    }

    result.set(bareName, entry);
  }
  return result;
}

/**
 * Normalize a token key by removing optional `--swc-` or `swc-` prefixes.
 *
 * @param {string} key - Token key in `--swc-foo`, `swc-foo`, or `foo` form.
 * @returns {string} Bare Spectrum token key (`foo`).
 */
export function toBareTokenKey(key) {
  return key.replace(/^--swc-/, '').replace(/^swc-/, '');
}

/**
 * Format a bare token key into its `DESIGN.md` YAML front-matter key (`swc-*`).
 *
 * @param {string} key - Token key.
 * @returns {string} Canonical `swc-*` token identifier.
 */
export function toFrontMatterKey(key) {
  return `swc-${toBareTokenKey(key)}`;
}

/**
 * Format a bare token key into its CSS custom property (`--swc-*`).
 *
 * @param {string} key - Token key.
 * @returns {string} CSS custom property name.
 */
export function toCssVarName(key) {
  return `--swc-${toBareTokenKey(key)}`;
}

/**
 * Convert Spectrum token values to valid CSS syntax where needed.
 *
 * @param {string} bareKey - Bare token name.
 * @param {string | number} rawValue - Raw primitive value.
 * @returns {string} CSS-formatted value.
 */
export function formatCssPrimitive(bareKey, rawValue) {
  const str = String(rawValue).trim().replace(/\s+/g, ' ');
  if (
    (bareKey.includes('corner-radius') || bareKey.includes('gradient-stop')) &&
    /^\d+\.\d+$/.test(str)
  ) {
    return `${Math.floor(Number.parseFloat(str) * 100)}%`;
  }
  if (bareKey.includes('font-weight') && str in FONT_WEIGHT_MAP) {
    return String(FONT_WEIGHT_MAP[str]);
  }
  return str;
}

/**
 * Resolve a token value for a target scheme (`light` or `dark`) or scale (`desktop` or `mobile`).
 *
 * @param {Record<string, unknown>} tokens - Raw token dictionary from `allTokenData('swc')`.
 * @param {string} keyOrValue - Token key or raw token value.
 * @param {{ scheme?: 'light' | 'dark', scale?: 'desktop' | 'mobile' }} [context] - Resolution context.
 * @param {Set<string>} [seen] - Visited token keys for cycle protection.
 * @returns {string | undefined} Resolved CSS primitive string.
 */
export function resolveTokenPrimitive(
  tokens,
  keyOrValue,
  context = {},
  seen = new Set()
) {
  const { scheme = 'light', scale = 'desktop' } = context;
  if (keyOrValue === undefined || keyOrValue === null) {
    return undefined;
  }

  if (typeof keyOrValue === 'object' && !Array.isArray(keyOrValue)) {
    if (scheme in keyOrValue) {
      return resolveTokenPrimitive(tokens, keyOrValue[scheme], context, seen);
    }
    if (scale in keyOrValue) {
      return resolveTokenPrimitive(tokens, keyOrValue[scale], context, seen);
    }
    return undefined;
  }

  if (Array.isArray(keyOrValue)) {
    const isShadow = keyOrValue.every(
      (layer) =>
        layer &&
        typeof layer === 'object' &&
        ['x', 'y', 'blur', 'spread', 'color'].every((prop) => prop in layer)
    );
    if (isShadow) {
      return keyOrValue
        .map(({ x, y, blur, spread, color }) => {
          const resolvedColor =
            resolveTokenPrimitive(tokens, color, context, seen) ??
            String(color);
          return `${x} ${y} ${blur} ${spread} ${resolvedColor}`;
        })
        .join(', ');
    }
    return undefined;
  }

  const text = String(keyOrValue).trim();
  const varMatch = text.match(/^var\(--swc-([\w-]+)\)$/);
  if (varMatch) {
    const refKey = varMatch[1];
    if (seen.has(refKey) || !(refKey in tokens)) {
      return undefined;
    }
    const nextSeen = new Set(seen);
    nextSeen.add(refKey);
    const resolved = resolveTokenPrimitive(
      tokens,
      tokens[refKey],
      context,
      nextSeen
    );
    return resolved === undefined
      ? undefined
      : formatCssPrimitive(refKey, resolved);
  }

  return text;
}

/**
 * Resolve both `light` and `dark` color values for a live Spectrum 2 token.
 *
 * @param {Record<string, unknown>} tokens - Live token dictionary.
 * @param {string} key - Token key.
 * @param {Record<string, string>} [renamed] - Optional renamed-token lookup for actionable errors.
 * @returns {{ bareKey: string, frontMatterKey: string, cssVar: string, light: string, dark: string }} Resolved light and dark color values.
 */
export function resolveColorPair(tokens, key, renamed = {}) {
  const bareKey = toBareTokenKey(key);
  if (!(bareKey in tokens)) {
    const hint = renamed[bareKey] ? ` (renamed to '${renamed[bareKey]}')` : '';
    throw new Error(`Missing Spectrum 2 color token '${bareKey}'${hint}.`);
  }

  const light = resolveTokenPrimitive(tokens, tokens[bareKey], {
    scheme: 'light',
  });
  const dark = resolveTokenPrimitive(tokens, tokens[bareKey], {
    scheme: 'dark',
  });

  if (!light || !dark) {
    throw new Error(
      `Failed to resolve light/dark values for token '${bareKey}'.`
    );
  }

  return {
    bareKey,
    frontMatterKey: toFrontMatterKey(bareKey),
    cssVar: toCssVarName(bareKey),
    light: formatCssPrimitive(bareKey, light),
    dark: formatCssPrimitive(bareKey, dark),
  };
}

/**
 * Resolve desktop (`sizeM`) and mobile (`sizeL`) dimension values for a token.
 *
 * @param {Record<string, unknown>} tokens - Live token dictionary.
 * @param {string} key - Token key.
 * @param {Record<string, string>} [renamed] - Optional renamed-token lookup.
 * @returns {{ bareKey: string, frontMatterKey: string, cssVar: string, desktop: string, mobile: string, scales: boolean }} Resolved dimension metadata.
 */
export function resolveDimensionToken(tokens, key, renamed = {}) {
  const bareKey = toBareTokenKey(key);
  if (!(bareKey in tokens)) {
    const hint = renamed[bareKey] ? ` (renamed to '${renamed[bareKey]}')` : '';
    throw new Error(`Missing Spectrum 2 dimension token '${bareKey}'${hint}.`);
  }

  const raw = tokens[bareKey];
  const desktopRaw = resolveTokenPrimitive(tokens, raw, { scale: 'desktop' });
  const mobileRaw = resolveTokenPrimitive(tokens, raw, { scale: 'mobile' });

  if (!desktopRaw || !mobileRaw) {
    throw new Error(`Failed to resolve dimension token '${bareKey}'.`);
  }

  const desktop = formatCssPrimitive(bareKey, desktopRaw);
  const mobile = formatCssPrimitive(bareKey, mobileRaw);

  return {
    bareKey,
    frontMatterKey: toFrontMatterKey(bareKey),
    cssVar: toCssVarName(bareKey),
    desktop,
    mobile,
    scales: desktop !== mobile,
  };
}

/**
 * Resolve a Spectrum 2 typography scale token (`heading-size-m`, `body-size-m`, etc.)
 * into its concrete font stack, desktop/mobile font sizes, weight, and line height.
 *
 * @param {Record<string, unknown>} tokens - Live token dictionary.
 * @param {{ sizeToken: string, familyToken: string, weightToken: string, fallbackLineHeightToken: string }} config - Scale token descriptors.
 * @returns {{ bareKey: string, frontMatterKey: string, cssVar: string, fontFamily: string, fontSize: string, mobileFontSize: string, fontWeight: number, lineHeight: string, mobileLineHeight: string }} Resolved typography token record.
 */
export function resolveTypographyScale(tokens, config) {
  const { sizeToken, familyToken, weightToken, fallbackLineHeightToken } =
    config;
  const bareKey = toBareTokenKey(sizeToken);
  if (!(bareKey in tokens)) {
    throw new Error(`Missing Spectrum 2 typography token '${bareKey}'.`);
  }

  const rawFamily = resolveTokenPrimitive(tokens, tokens[familyToken]);
  const rawWeight = resolveTokenPrimitive(tokens, tokens[weightToken]);
  const sizeDim = resolveDimensionToken(tokens, bareKey);

  // Match typography.css: each `*-size-*` points at `var(--swc-font-size-<step>)`,
  // paired with `line-height-font-size-<step>` when that step token exists.
  const rawSizeTarget = String(tokens[bareKey] ?? '');
  const stepMatch = rawSizeTarget.match(/^var\(--swc-font-size-([\w-]+)\)$/);
  const pairedLineHeightKey = stepMatch
    ? `line-height-font-size-${stepMatch[1]}`
    : null;

  let lineHeight = '';
  let mobileLineHeight = '';
  if (pairedLineHeightKey && pairedLineHeightKey in tokens) {
    const lhDim = resolveDimensionToken(tokens, pairedLineHeightKey);
    lineHeight = lhDim.desktop;
    mobileLineHeight = lhDim.mobile;
  } else {
    const fallbackLh = resolveTokenPrimitive(
      tokens,
      tokens[fallbackLineHeightToken]
    );
    lineHeight = fallbackLh ?? '1.30';
    mobileLineHeight = lineHeight;
  }

  const normalizedWeight =
    FONT_WEIGHT_MAP[rawWeight] ?? Number.parseInt(String(rawWeight), 10) ?? 400;

  return {
    bareKey,
    frontMatterKey: toFrontMatterKey(bareKey),
    cssVar: toCssVarName(bareKey),
    fontFamily: String(rawFamily ?? '')
      .replace(/\s+/g, ' ')
      .trim(),
    fontSize: sizeDim.desktop,
    mobileFontSize: sizeDim.mobile,
    fontWeight: normalizedWeight,
    lineHeight,
    mobileLineHeight,
  };
}

/**
 * Format a clean GFM Markdown table aligned for Prettier compatibility.
 *
 * @param {string[]} headers - Table column headers.
 * @param {string[][]} rows - Table data rows.
 * @returns {string} Rendered Markdown table.
 */
export function renderMarkdownTable(headers, rows) {
  const escapeCell = (cell) =>
    String(cell ?? '')
      .replace(/\|/g, '\\|')
      .replace(/\r?\n/g, ' ')
      .trim();

  const escapedHeaders = headers.map(escapeCell);
  const escapedRows = rows.map((row) => row.map(escapeCell));
  const widths = escapedHeaders.map((header, colIndex) =>
    Math.max(
      3,
      header.length,
      ...escapedRows.map((row) => (row[colIndex] ?? '').length)
    )
  );

  const formatRow = (cells) =>
    `| ${cells.map((cell, idx) => (cell ?? '').padEnd(widths[idx])).join(' | ')} |`;

  return [
    formatRow(escapedHeaders),
    `| ${widths.map((width) => '-'.repeat(width)).join(' | ')} |`,
    ...escapedRows.map(formatRow),
  ].join('\n');
}

/**
 * Load all live Spectrum 2 repository sources needed by `@adobe/swc-design`.
 *
 * @param {{ rootDir?: string }} [options] - Loader options.
 * @returns {Promise<{
 *   rootDir: string,
 *   swcVersion: string,
 *   iconsVersion: string,
 *   tokens: Record<string, unknown>,
 *   renamedTokens: Record<string, string>,
 *   cssTokens: Map<string, { name: string, cssVar: string, value: string, light?: string, dark?: string, desktop?: string, mobile?: string }>,
 *   typographyCss: string,
 *   swcCss: string,
 *   elements: Array<{ tagName: string, className: string, category: 'component' | 'pattern', modulePath: string, registerImport: string, classImport: string, summary: string, attributes: string[], slots: string[], events: string[], cssProperties: string[] }>,
 *   workflowIcons: Array<{ name: string, tagName: string, elementImport: string, fnName: string, fnImport: string }>,
 *   workflowIconSetMeta: { version: string, set: string },
 *   uiIcons: Array<{ name: string, tagName: string, importPath: string }>,
 *   uiIconSetMeta: { version: string, set: string },
 *   uiSizeSteps: Array<{ size: string, step: number }>
 * }>} Loaded repository metadata and token maps.
 */
export async function loadDesignSources({ rootDir = DEFAULT_ROOT_DIR } = {}) {
  const swcDir = join(rootDir, 'gen2/packages/swc');
  const iconsDir = join(rootDir, 'gen2/packages/icons');
  const swcTokensPath = join(
    rootDir,
    'gen2/packages/tools/swc-tokens/src/tokens.js'
  );

  const [
    swcPkgRaw,
    iconsPkgRaw,
    tokensCss,
    typographyCss,
    swcCss,
    cemRaw,
    workflowManifestRaw,
    workflowMetaRaw,
    uiIconsIndexRaw,
    uiIconsTypesRaw,
    uiMetaRaw,
  ] = await Promise.all([
    readFile(join(swcDir, 'package.json'), 'utf8'),
    readFile(join(iconsDir, 'package.json'), 'utf8'),
    readFile(join(swcDir, 'stylesheets/tokens.css'), 'utf8'),
    readFile(join(swcDir, 'stylesheets/typography.css'), 'utf8'),
    readFile(join(swcDir, 'stylesheets/swc.css'), 'utf8'),
    readFile(join(swcDir, 'dist/custom-elements.json'), 'utf8'),
    readFile(join(iconsDir, 'src/manifest.ts'), 'utf8'),
    readFile(join(iconsDir, 'icon-source/icon-source.json'), 'utf8'),
    readFile(join(swcDir, 'components/ui-icons/icon-set.ts'), 'utf8').catch(
      () =>
        readFile(join(swcDir, 'components/ui-icons/icon-set/index.ts'), 'utf8')
    ),
    readFile(join(swcDir, 'components/ui-icons/ui-icons.types.ts'), 'utf8'),
    readFile(
      join(swcDir, 'components/ui-icons/icon-source/icon-source.json'),
      'utf8'
    ),
  ]);

  const swcPkg = JSON.parse(swcPkgRaw);
  const iconsPkg = JSON.parse(iconsPkgRaw);
  const cssTokens = parseCssCustomProperties(tokensCss);

  let tokens = {};
  let renamedTokens = {};
  if (existsSync(swcTokensPath)) {
    const tokensModule = await import(pathToFileURL(swcTokensPath).href);
    const tokenData = await tokensModule.allTokenData('swc');
    tokens = tokenData.tokens;
    renamedTokens = tokenData.renamed ?? {};
  } else {
    for (const [bareName, entry] of cssTokens.entries()) {
      if (entry.light && entry.dark) {
        tokens[bareName] = { light: entry.light, dark: entry.dark };
      } else if (entry.desktop && entry.mobile) {
        tokens[bareName] = { desktop: entry.desktop, mobile: entry.mobile };
      } else {
        tokens[bareName] = entry.value;
      }
    }
  }

  // Extract concrete Gen 2 custom elements from CEM (`components/*` and `patterns/*`).
  const cem = JSON.parse(cemRaw);
  const elementMap = new Map();
  for (const mod of cem.modules ?? []) {
    const modulePath = String(mod.path ?? '').replace(/^\.\//, '');
    if (!/^(?:components|patterns)\//.test(modulePath)) {
      continue;
    }
    for (const decl of mod.declarations ?? []) {
      if (!decl.tagName) {
        continue;
      }
      const dirPath = posix.dirname(modulePath);
      const registerRelPath = `${dirPath}/${decl.tagName}.js`;
      const summary = String(decl.description ?? '')
        .split('\n')
        .map((line) => line.trim())
        .find((line) => line.length > 0 && !line.startsWith('#'))
        ?.replace(/\*\*/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      elementMap.set(decl.tagName, {
        tagName: decl.tagName,
        className: decl.name,
        category: modulePath.startsWith('patterns/') ? 'pattern' : 'component',
        modulePath,
        registerImport: `@adobe/spectrum-wc/${registerRelPath}`,
        classImport: `@adobe/spectrum-wc/${dirPath}`,
        summary: summary ?? '',
        attributes: (decl.attributes ?? []).map((attr) => attr.name),
        slots: (decl.slots ?? []).map((slot) => slot.name || 'default'),
        events: (decl.events ?? []).map((event) => event.name),
        cssProperties: (decl.cssProperties ?? []).map((prop) => prop.name),
      });
    }
  }
  const elements = [...elementMap.values()].sort((left, right) =>
    left.tagName.localeCompare(right.tagName)
  );

  // Extract workflow icons from `gen2/packages/icons/src/manifest.ts`.
  const workflowIcons = [];
  for (const match of workflowManifestRaw.matchAll(
    /\{\s*name:\s*['"]([^'"]+)['"],\s*tag:\s*['"]([^'"]+)['"]\s*\}/g
  )) {
    const [, name, tagName] = match;
    workflowIcons.push({
      name,
      tagName,
      elementImport: `@adobe/spectrum-wc-icons/${tagName}.js`,
      fnName: `Icon_${name}`,
      fnImport: `@adobe/spectrum-wc-icons/${name}.js`,
    });
  }
  workflowIcons.sort((left, right) => left.name.localeCompare(right.name));

  // Extract UI icons and optical size step mapping.
  const uiBlock =
    uiIconsIndexRaw.match(
      /export\s+const\s+UI_ICONS\s*=\s*\{([\s\S]*?)\}/
    )?.[1] ?? '';
  const uiIcons = [];
  for (const match of uiBlock.matchAll(
    /^\s*(?:['"]([^'"]+)['"]|([\w-]+))\s*:/gm
  )) {
    const iconName = match[1] ?? match[2];
    uiIcons.push({
      name: iconName,
      tagName: 'swc-ui-icon',
      importPath: '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js',
    });
  }
  uiIcons.sort((left, right) => left.name.localeCompare(right.name));

  const sizeStepBlock =
    uiIconsTypesRaw.match(
      /export\s+const\s+SIZE_TO_STEP\s*=\s*\{([\s\S]*?)\}/
    )?.[1] ?? '';
  const uiSizeSteps = [];
  for (const match of sizeStepBlock.matchAll(/(\w+)\s*:\s*(\d+)/g)) {
    uiSizeSteps.push({ size: match[1], step: Number(match[2]) });
  }

  const workflowMeta = JSON.parse(workflowMetaRaw);
  const uiMeta = JSON.parse(uiMetaRaw);

  return {
    rootDir,
    swcVersion: swcPkg.version,
    iconsVersion: iconsPkg.version,
    tokens,
    renamedTokens,
    cssTokens,
    typographyCss,
    swcCss,
    elements,
    workflowIcons,
    workflowIconSetMeta: {
      version: workflowMeta.version ?? '',
      set: workflowMeta.set ?? 'S2 Icon Global Set Open Source',
    },
    uiIcons,
    uiIconSetMeta: {
      version: uiMeta.version ?? '',
      set: uiMeta.set ?? 'S2 UI Icon Global Set',
    },
    uiSizeSteps,
  };
}
