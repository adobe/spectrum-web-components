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
  AnchorMdx,
  CodeOrSourceMdx,
  HeaderMdx,
  Markdown,
  type Of,
  useOf,
} from '@storybook/addon-docs/blocks';
import React, { type AnchorHTMLAttributes, type CSSProperties } from 'react';

import { formatTitle } from '../helpers/index.js';

interface GuidanceItem {
  title?: string;
  body: string;
}

interface GuidanceSection {
  id: string;
  title: string;
  sourceUrl: string;
  intro?: string;
  items: GuidanceItem[];
}

interface ComponentGuidance {
  slug: string;
  sourceUrl: string;
  sections: GuidanceSection[];
}

interface GuidanceSnapshot {
  origin: string;
  pulledAt: string;
  components: Record<string, ComponentGuidance>;
}

// Written by `.storybook/scripts/pull-spectrum-guidance.mjs` and gitignored.
// A glob (rather than a static import) keeps Storybook building when the
// guidance hasn't been pulled yet.
const snapshots = import.meta.glob<GuidanceSnapshot>(
  './generated/spectrum-guidance.json',
  { eager: true, import: 'default' }
);

const snapshot = Object.values(snapshots)[0];

/**
 * Docs links (`/docs/…`) navigate inside Storybook; everything else is an
 * external Spectrum page and opens in a new tab.
 */
const GuidanceLink = ({
  href = '',
  children,
}: AnchorHTMLAttributes<HTMLAnchorElement>) =>
  href.startsWith('/docs/') ? (
    <AnchorMdx href={href} target="_self">
      {children}
    </AnchorMdx>
  ) : (
    <AnchorMdx href={href} target="_blank">
      {children}
      <span style={styles.visuallyHidden}> (opens in a new tab)</span>
    </AnchorMdx>
  );

const MARKDOWN_OPTIONS = {
  overrides: { a: GuidanceLink, code: CodeOrSourceMdx },
};

const styles: Record<string, CSSProperties> = {
  credit: { marginBlockStart: 0 },
  list: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))',
    gap: '1rem 2rem',
    margin: 0,
    padding: 0,
  },
  title: { fontStyle: 'normal', fontWeight: 700, padding: 0 },
  body: { margin: 0, padding: 0 },
  visuallyHidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
  },
};

/**
 * Renders a component's usage guidelines, content standards, and
 * internationalization notes, pulled from its page on spectrum.adobe.com.
 *
 * Renders nothing for pages outside `Components/`, for components without a
 * Spectrum page, and when the guidance snapshot hasn't been pulled.
 *
 * @param props - The block's props.
 * @param props.of - The Storybook meta or story to resolve the component from
 */
export const SpectrumGuidance = ({ of }: { of?: Of }) => {
  const resolvedOf = useOf(of || 'meta', ['meta']);
  const title: string = resolvedOf.preparedMeta?.title ?? '';

  if (!title.startsWith('Components/')) {
    return null;
  }

  const guidance = snapshot?.components[formatTitle(title) ?? ''];

  if (!guidance?.sections.length) {
    return null;
  }

  return (
    <>
      <HeaderMdx as="h2" id="design-guidelines">
        Design guidelines
      </HeaderMdx>
      <p style={styles.credit}>
        <a href={guidance.sourceUrl} target="_blank" rel="noopener noreferrer">
          From Spectrum design guidelines
          <span style={styles.visuallyHidden}> (opens in a new tab)</span>
        </a>
      </p>
      {guidance.sections.map((section) => (
        <React.Fragment key={section.id}>
          <HeaderMdx as="h3" id={section.id}>
            {section.title}
          </HeaderMdx>
          {section.intro && (
            <Markdown options={MARKDOWN_OPTIONS}>{section.intro}</Markdown>
          )}
          <dl style={styles.list}>
            {section.items.map((item, index) => (
              <div key={item.title ?? index}>
                <dt style={styles.title}>{item.title ?? section.title}</dt>
                <dd style={styles.body}>
                  <Markdown options={MARKDOWN_OPTIONS}>{item.body}</Markdown>
                </dd>
              </div>
            ))}
          </dl>
        </React.Fragment>
      ))}
    </>
  );
};
