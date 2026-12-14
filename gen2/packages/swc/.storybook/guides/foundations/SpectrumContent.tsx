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

import { Markdown } from '@storybook/addon-docs/blocks';
import React from 'react';

import './spectrum-content.css';

interface ExampleImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  kind: 'do' | 'dont' | 'example';
}

type Section =
  | { type: 'break' }
  | { type: 'markdown'; markdown: string }
  | { type: 'columns'; options: string[]; rows: string[][] }
  | { type: 'usage'; markdown: string; examples: ExampleImage[] };

interface SpectrumPage {
  id: string;
  title: string;
  description: string;
  sourceUrl: string;
  lastModified?: string;
  pulledAt: string;
  sections: Section[];
}

// Written by `.storybook/scripts/pull-spectrum-content.mjs` and gitignored.
// A glob (rather than a static import) keeps Storybook building when the
// content hasn't been pulled yet.
const pages = import.meta.glob<SpectrumPage>('./generated/*.json', {
  eager: true,
  import: 'default',
});

const findPage = (id: string): SpectrumPage | undefined =>
  pages[`./generated/${id}.json`];

const EXAMPLE_LABELS = {
  do: { icon: '✓', text: 'Do' },
  dont: { icon: '✕', text: "Don't" },
} as const;

const formatDate = (value?: string): string | undefined =>
  value
    ? new Date(value).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : undefined;

const Example = ({ example }: { example: ExampleImage }) => {
  const label =
    example.kind === 'example' ? undefined : EXAMPLE_LABELS[example.kind];
  return (
    <figure
      className={`swc-SpectrumContent-example swc-SpectrumContent-example--${example.kind}`}
    >
      <img
        src={example.src}
        alt={example.alt}
        width={example.width}
        height={example.height}
        loading="lazy"
      />
      {label && (
        <figcaption>
          <span aria-hidden="true">{label.icon}</span>
          {label.text}
        </figcaption>
      )}
    </figure>
  );
};

const renderSection = (section: Section, index: number) => {
  switch (section.type) {
    case 'break':
      return <hr key={index} />;
    case 'markdown':
      return <Markdown key={index}>{section.markdown}</Markdown>;
    case 'columns':
      return section.rows.map((row, rowIndex) => (
        <div
          key={`${index}-${rowIndex}`}
          className={[
            'swc-SpectrumContent-columns',
            ...section.options.map(
              (option) => `swc-SpectrumContent-columns--${option}`
            ),
          ].join(' ')}
        >
          {row.map((cell, cellIndex) => (
            <div key={cellIndex}>
              <Markdown>{cell}</Markdown>
            </div>
          ))}
        </div>
      ));
    case 'usage':
      return (
        <div key={index} className="swc-SpectrumContent-usage">
          <div>
            <Markdown>{section.markdown}</Markdown>
          </div>
          <div className="swc-SpectrumContent-examples">
            {section.examples.map((example) => (
              <Example key={example.src} example={example} />
            ))}
          </div>
        </div>
      );
    default:
      return null;
  }
};

interface SpectrumContentProps {
  /** Page id from `PAGES` in `pull-spectrum-content.mjs`, such as `color`. */
  id: string;
  /** Live page to link to when the content hasn't been pulled. */
  fallbackUrl: string;
}

/**
 * Renders Spectrum design guidance mirrored from spectrum.adobe.com, with a
 * source notice. Falls back to a link to the live page when no content has
 * been pulled.
 */
export const SpectrumContent = ({ id, fallbackUrl }: SpectrumContentProps) => {
  const page = findPage(id);

  if (!page) {
    return (
      <div className="swc-SpectrumContent">
        <div className="swc-SpectrumContent-notice">
          <p>
            Read the full guidance on the{' '}
            <a href={fallbackUrl}>Spectrum design site</a>. To show it on this
            page, run{' '}
            <code>node .storybook/scripts/pull-spectrum-content.mjs</code> from{' '}
            <code>gen2/packages/swc</code> and restart Storybook.
          </p>
        </div>
      </div>
    );
  }

  const updated = formatDate(page.lastModified ?? page.pulledAt);

  return (
    <div className="swc-SpectrumContent">
      <div className="swc-SpectrumContent-notice">
        <p>
          This guidance is mirrored from{' '}
          <a href={page.sourceUrl}>{page.title} on spectrum.adobe.com</a>
          {updated ? `, last updated ${updated}` : ''}. The Spectrum design site
          is the source of truth.
        </p>
      </div>
      {page.sections.map(renderSection)}
    </div>
  );
};
