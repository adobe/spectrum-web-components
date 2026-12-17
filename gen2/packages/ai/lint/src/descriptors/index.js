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

import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { expandIcons, normalizeCem, readCem, readTokens } from './from-cem.js';
import {
  ATTRIBUTE_RENAMES,
  EXTRA_MIGRATED_PACKAGES,
  GEN1_PACKAGE_BY_GEN2_DIR,
  GEN1_TAG_OVERRIDES,
  gen1Overlay,
  GEN2_PACKAGE,
  gen2Overlay,
  MISPREFIXES,
  NATIVE_INTERACTIVE,
  TAG_SYNONYMS,
} from './overlay.js';

export {
  compactIcons,
  expandIcons,
  normalizeCem,
  parseUnionValues,
  readCem,
  readTokens,
} from './from-cem.js';
export * from './overlay.js';

/**
 * @typedef {import('./from-cem.js').NormalizedCem} NormalizedCem
 * @typedef {import('./overlay.js').OverlayEntry} OverlayEntry
 *
 * @typedef {object} AttributeDescriptor
 * @property {string} name
 * @property {string[] | null} values
 * @property {boolean} boolean
 * @property {string} [deprecated]
 *
 * @typedef {object} ComponentDescriptor
 * @property {string} tagName
 * @property {1 | 2} generation
 * @property {boolean} fromCem True when the tag comes from the manifest.
 * @property {boolean} [icon] True for `swc-icon-*` workflow icon elements.
 * @property {string} [deprecated]
 * @property {Map<string, AttributeDescriptor>} attributes Known attributes (CEM attributes plus kebab-case field names).
 * @property {Record<string, string[]>} validAttributeValues
 * @property {import('./overlay.js').OverlaySlot[] | undefined} slots
 * @property {string[]} cssProperties
 * @property {OverlayEntry['accessibility']} [accessibility]
 * @property {string[]} [requiredAttributes]
 * @property {OverlayEntry['deprecations']} [deprecations]
 * @property {string[]} [allowedParents]
 * @property {string} [autoSlot]
 * @property {boolean} [interactive]
 * @property {string[]} [interactiveSlots]
 * @property {string[]} [ownsItems]
 * @property {string} [gen1Tag] 1st-gen tag this element replaces.
 * @property {string} [gen1Package]
 * @property {string} [migrationGuide]
 *
 * @typedef {object} DescriptorSet
 * @property {Record<string, ComponentDescriptor>} components
 * @property {Set<string>} tokens Global `--swc-*` tokens.
 * @property {Set<string>} cssProperties Every known `--swc-*` property (tokens and component properties).
 * @property {Map<string, string>} gen1ToGen2 `sp-button` -> `swc-button`.
 * @property {Map<string, { replacement: string, tags: string[], message?: string }>} migratedPackages
 * @property {Record<string, string>} tagSynonyms
 * @property {Record<string, string>} attributeRenames
 * @property {string[]} misprefixes
 * @property {Set<string>} nativeInteractive
 * @property {{ cem: string, icons?: string, tokens: string }} source Where the data came from.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = path.join(here, 'snapshot.json');
const MONOREPO_CEM = path.resolve(
  here,
  '../../../../swc/dist/custom-elements.json'
);
const MONOREPO_STYLESHEETS = path.resolve(here, '../../../../swc/stylesheets');
const MONOREPO_ICONS_CEM = path.resolve(
  here,
  '../../../../icons/dist/custom-elements.json'
);
const ICONS_PACKAGE = '@adobe/spectrum-wc-icons';

/** @type {Map<string, DescriptorSet>} */
const cache = new Map();

/**
 * Loads the descriptor set, cached per resolved source.
 *
 * Lookup order for the manifest:
 * 1. `options.cemPath`
 * 2. `SWC_LINT_CEM_PATH` environment variable
 * 3. `@adobe/spectrum-wc/customElements` resolved from `options.rootDir` (consumer apps)
 * 4. The sibling `gen2/packages/swc/dist/custom-elements.json` (this monorepo)
 * 5. The bundled `snapshot.json`
 *
 * Tokens come from `options.tokensDir`, or the `.css` files next to the
 * manifest, or the monorepo `stylesheets/` folder, or the snapshot.
 * Workflow icon elements (`swc-icon-*`) come from the
 * `@adobe/spectrum-wc-icons` manifest found the same way, or the snapshot.
 *
 * @param {{ cemPath?: string, iconsCemPath?: string, tokensDir?: string, rootDir?: string }} [options] Manifest, icon manifest, and token locations, and the project root to resolve packages from.
 * @returns {DescriptorSet} Descriptor set with the resolved sources.
 */
export function loadDescriptors(options = {}) {
  const cemPath = resolveCemPath(options);
  const iconsCemPath = resolveManifest(
    options.iconsCemPath,
    process.env.SWC_LINT_ICONS_CEM_PATH,
    options.rootDir,
    ICONS_PACKAGE,
    MONOREPO_ICONS_CEM
  );
  const tokenDirs = resolveTokenDirs(options, cemPath);
  const key = `${cemPath ?? 'snapshot'}|${iconsCemPath ?? 'snapshot'}|${tokenDirs.join(',')}`;
  const cached = cache.get(key);
  if (cached) {
    return cached;
  }

  let snapshot;
  const getSnapshot = () => {
    snapshot ??= JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
    return snapshot;
  };

  const cem = cemPath ? readCem(cemPath) : getSnapshot().cem;
  const icons = iconsCemPath
    ? readCem(iconsCemPath)
    : expandIcons(getSnapshot().icons);
  let tokens = tokenDirs.length ? readTokens(tokenDirs) : new Set();
  let tokensSource = tokenDirs.join(', ');
  if (!tokens.size) {
    tokens = new Set(getSnapshot().tokens);
    tokensSource = 'snapshot';
  }

  const set = buildDescriptors({ cem, icons, tokens });
  set.source = {
    cem: cemPath ?? 'snapshot',
    icons: iconsCemPath ?? 'snapshot',
    tokens: tokensSource,
  };
  cache.set(key, set);
  return set;
}

/**
 * Clears the descriptor cache (for watch mode and tests).
 */
export function clearDescriptorCache() {
  cache.clear();
}

function resolveCemPath({ cemPath, rootDir }) {
  return resolveManifest(
    cemPath,
    process.env.SWC_LINT_CEM_PATH,
    rootDir,
    GEN2_PACKAGE,
    MONOREPO_CEM
  );
}

/**
 * @returns {string | undefined} The first manifest path that exists.
 */
function resolveManifest(
  explicit,
  fromEnv,
  rootDir,
  packageName,
  monorepoPath
) {
  const candidates = [explicit, fromEnv];
  if (rootDir) {
    try {
      candidates.push(
        createRequire(path.join(path.resolve(rootDir), 'noop.js')).resolve(
          `${packageName}/customElements`
        )
      );
    } catch {
      // The project does not depend on the package.
    }
  }
  candidates.push(monorepoPath);
  return candidates.find((candidate) => candidate && fs.existsSync(candidate));
}

function resolveTokenDirs({ tokensDir }, cemPath) {
  if (tokensDir) {
    return [tokensDir];
  }
  const dirs = [];
  if (cemPath) {
    dirs.push(path.dirname(cemPath));
  }
  if (fs.existsSync(MONOREPO_STYLESHEETS)) {
    dirs.push(MONOREPO_STYLESHEETS);
  }
  return dirs;
}

/**
 * Builds the descriptor set from a normalized manifest, the global tokens,
 * and the semantic overlay.
 *
 * @param {{ cem: NormalizedCem | any, icons?: NormalizedCem | any, tokens: Iterable<string>, overlay?: { gen1?: Record<string, OverlayEntry>, gen2?: Record<string, OverlayEntry> } }} input Component manifest, icon manifest, global tokens, and overlay overrides.
 * @returns {DescriptorSet} Components, tokens, and migration metadata.
 */
export function buildDescriptors({ cem, icons, tokens, overlay = {} }) {
  const toNormalized = (value) =>
    value?.modules ? normalizeCem(value) : (value ?? { components: {} });
  const iconComponents = toNormalized(icons).components;
  const normalized = {
    components: { ...iconComponents, ...toNormalized(cem).components },
  };
  const gen2 = { ...gen2Overlay, ...overlay.gen2 };
  const gen1 = { ...gen1Overlay, ...overlay.gen1 };

  /** @type {Record<string, ComponentDescriptor>} */
  const components = {};
  const cssProperties = new Set(tokens);
  /** @type {Map<string, string>} */
  const gen1ToGen2 = new Map();
  /** @type {DescriptorSet['migratedPackages']} */
  const migratedPackages = new Map();

  for (const component of Object.values(normalized.components)) {
    /** @type {Map<string, AttributeDescriptor>} */
    const attributes = new Map();
    /** @type {Record<string, string[]>} */
    const validAttributeValues = {};
    for (const attribute of component.attributes) {
      const descriptor = {
        name: attribute.name,
        values: attribute.values,
        boolean: Boolean(attribute.boolean),
        ...(attribute.deprecated ? { deprecated: attribute.deprecated } : {}),
      };
      attributes.set(attribute.name, descriptor);
      if (attribute.fieldName) {
        const kebab = attribute.fieldName
          .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
          .toLowerCase();
        if (!attributes.has(kebab)) {
          attributes.set(kebab, { ...descriptor, name: kebab });
        }
      }
      if (attribute.values) {
        validAttributeValues[attribute.name] = attribute.values;
      }
    }
    component.cssProperties.forEach((p) => cssProperties.add(p));

    const extra = gen2[component.tagName] ?? {};
    const directory = /^components\/([^/]+)\//.exec(component.modulePath)?.[1];
    const gen1Package = directory
      ? GEN1_PACKAGE_BY_GEN2_DIR[directory]
      : undefined;
    const gen1Tag = gen1Package
      ? (GEN1_TAG_OVERRIDES[component.tagName] ??
        component.tagName.replace(/^swc-/, 'sp-'))
      : undefined;

    components[component.tagName] = {
      tagName: component.tagName,
      generation: 2,
      fromCem: true,
      ...(iconComponents[component.tagName] ? { icon: true } : {}),
      ...(component.deprecated ? { deprecated: component.deprecated } : {}),
      attributes,
      validAttributeValues: {
        ...validAttributeValues,
        ...extra.validAttributeValues,
      },
      slots: mergeSlots(component.slots, extra.slots),
      cssProperties: component.cssProperties,
      ...pickOverlay(extra),
      ...(gen1Tag
        ? {
            gen1Tag,
            gen1Package: `@spectrum-web-components/${gen1Package}`,
            migrationGuide: `gen2/packages/swc/components/${directory}/migration-guide.mdx`,
          }
        : {}),
    };

    if (gen1Tag) {
      gen1ToGen2.set(gen1Tag, component.tagName);
      const packageName = `@spectrum-web-components/${gen1Package}`;
      const entry = migratedPackages.get(packageName) ?? {
        replacement: GEN2_PACKAGE,
        tags: [],
      };
      entry.tags.push(component.tagName);
      migratedPackages.set(packageName, entry);
    }
  }

  for (const [packageName, message] of Object.entries(
    EXTRA_MIGRATED_PACKAGES
  )) {
    migratedPackages.set(packageName, {
      replacement: GEN2_PACKAGE,
      tags: [],
      message,
    });
  }

  for (const [tagName, extra] of Object.entries(gen2)) {
    // Overlay-only Gen 2 entries describe elements missing from the manifest.
    components[tagName] ??= {
      tagName,
      generation: 2,
      fromCem: false,
      attributes: new Map(),
      validAttributeValues: { ...extra.validAttributeValues },
      slots: extra.slots,
      cssProperties: [],
      ...pickOverlay(extra),
    };
  }

  for (const [tagName, extra] of Object.entries(gen1)) {
    components[tagName] = {
      tagName,
      generation: 1,
      fromCem: false,
      attributes: new Map(),
      validAttributeValues: { ...extra.validAttributeValues },
      slots: extra.slots,
      cssProperties: [],
      ...pickOverlay(extra),
    };
  }

  return {
    components,
    tokens: new Set(tokens),
    cssProperties,
    gen1ToGen2,
    migratedPackages,
    tagSynonyms: TAG_SYNONYMS,
    attributeRenames: ATTRIBUTE_RENAMES,
    misprefixes: MISPREFIXES,
    nativeInteractive: NATIVE_INTERACTIVE,
    source: { cem: 'inline', tokens: 'inline' },
  };
}

/**
 * @param {OverlayEntry} extra Overlay entry for one tag.
 */
function pickOverlay(extra) {
  const picked = {};
  for (const key of [
    'accessibility',
    'requiredAttributes',
    'deprecations',
    'allowedParents',
    'autoSlot',
    'interactive',
    'interactiveSlots',
    'ownsItems',
  ]) {
    if (extra[key] !== undefined) {
      picked[key] = extra[key];
    }
  }
  return picked;
}

/**
 * Merges CEM slot names with overlay slot contracts. Returns `undefined`
 * when neither source declares slots.
 *
 * @param {Array<{ name: string }>} cemSlots Slots from the manifest.
 * @param {import('./overlay.js').OverlaySlot[] | undefined} overlaySlots Slot contracts from the overlay.
 */
function mergeSlots(cemSlots, overlaySlots) {
  if (!cemSlots.length && !overlaySlots?.length) {
    return undefined;
  }
  /** @type {Map<string, import('./overlay.js').OverlaySlot>} */
  const merged = new Map(
    cemSlots.map((slot) => [slot.name, { name: slot.name }])
  );
  for (const slot of overlaySlots ?? []) {
    merged.set(slot.name, { ...merged.get(slot.name), ...slot });
  }
  return [...merged.values()];
}
