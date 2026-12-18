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

import {
  HeaderMdx,
  Markdown,
  type Of,
  useOf,
} from '@storybook/addon-docs/blocks';
import type {
  CustomElementDeclaration,
  Package,
} from 'custom-elements-manifest/schema';
import React from 'react';

import customElements from '../../dist/custom-elements.json' with { type: 'json' };

/** One entry that `guidancePlugin` in `cem.config.js` writes to the CEM. */
interface GuidanceEntry {
  title?: string;
  description: string;
}

/**
 * CEM declaration keys that `guidancePlugin` writes, mapped to the JSDoc tag
 * that fills each one and the heading the block renders above it. Keep in
 * sync with `GUIDANCE_TAGS` in `cem.config.js`.
 */
const GUIDANCE_TAG_NAMES = {
  usageGuidelines: { tag: 'usageGuideline', heading: 'Usage guidelines' },
  contentStandards: { tag: 'contentStandard', heading: 'Content standards' },
} as const;

type GuidanceKey = keyof typeof GUIDANCE_TAG_NAMES;

type GuidanceDeclaration = CustomElementDeclaration &
  Partial<Record<GuidanceKey, GuidanceEntry[]>>;

interface GuidanceBlockProps {
  of?: Of;
  /** Render only this section. Renders every section with entries if unset. */
  section?: GuidanceKey;
}

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const findDeclaration = (tagName: string): GuidanceDeclaration | undefined => {
  for (const mod of (customElements as unknown as Package).modules ?? []) {
    const declaration = (mod.declarations ?? []).find(
      (d) => 'tagName' in d && d.tagName === tagName
    );
    if (declaration) {
      return declaration as GuidanceDeclaration;
    }
  }
  return undefined;
};

/**
 * Renders usage guidance from the component's class JSDoc, read from the
 * Custom Elements Manifest. Each section renders as a `##` heading with one
 * `###` heading per entry, so MDX pages don't declare these headings
 * themselves.
 *
 * The component class declares guidance with repeatable tags:
 *
 * ```ts
 * /**
 *  * @usageGuideline Use icons only when necessary - Icons can be used …
 *  * @contentStandard Be concise - Button text should be concise …
 *  *\/
 * ```
 *
 * @example All sections
 * <GuidanceBlock />
 *
 * @example One section
 * <GuidanceBlock section="contentStandards" />
 */
export const GuidanceBlock = ({ of, section }: GuidanceBlockProps) => {
  const resolvedOf = useOf(of || 'meta', ['meta']);
  const componentTag = resolvedOf.preparedMeta?.component;
  if (typeof componentTag !== 'string') {
    return null;
  }

  const declaration = findDeclaration(componentTag);
  if (!declaration) {
    console.warn(`[GuidanceBlock] ${componentTag} is not in the CEM.`);
    return null;
  }

  const keys = section
    ? [section]
    : (Object.keys(GUIDANCE_TAG_NAMES) as GuidanceKey[]);
  const sections = keys
    .map((key) => ({ key, entries: declaration[key] ?? [] }))
    .filter(({ entries }) => entries.length > 0);

  if (sections.length === 0) {
    return null;
  }

  return (
    <>
      {sections.map(({ key, entries }) => {
        const { heading } = GUIDANCE_TAG_NAMES[key];
        return (
          <section key={key} className="guidance-block" data-guidance={key}>
            <HeaderMdx as="h2" id={slugify(heading)}>
              {heading}
            </HeaderMdx>
            {entries.map(({ title, description }, index) => (
              <div key={index}>
                {title && (
                  <HeaderMdx as="h3" id={slugify(`${heading}-${title}`)}>
                    {title}
                  </HeaderMdx>
                )}
                <Markdown>{description}</Markdown>
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
};
