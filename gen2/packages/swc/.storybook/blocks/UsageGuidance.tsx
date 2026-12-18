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
  DocsContext,
  HeaderMdx,
  Markdown,
  useOf,
} from '@storybook/addon-docs/blocks';
import React, { useContext } from 'react';

import type {
  UsageGuidanceItem,
  UsageGuidanceParameter,
  UsageGuidanceRelated,
} from '../helpers/usage-guidance.types.js';

export type * from '../helpers/usage-guidance.types.js';

type IndexEntries = Record<string, { title?: string; type?: string }>;

/**
 * `DocsContext.store` is protected, so read the story index defensively. When
 * it isn't reachable, links fall back to the naming convention unchecked.
 */
const useIndexEntries = (): IndexEntries | undefined => {
  const context = useContext(DocsContext) as unknown as {
    store?: { storyIndex?: { entries?: IndexEntries } };
  };
  return context?.store?.storyIndex?.entries;
};

const docsIdForTag = (tag: string): string =>
  `components-${tag.replace(/^swc-/, '')}--docs`;

const GuidanceList = ({ items }: { items: UsageGuidanceItem[] }) => (
  <dl className="swc-usage-guidance-list">
    {items.map((item) => (
      <div key={item.title} style={{ marginBlockEnd: 16 }}>
        <dt style={{ fontWeight: 700 }}>{item.title}</dt>
        <dd style={{ marginInlineStart: 0 }}>
          <Markdown>{item.body}</Markdown>
        </dd>
      </div>
    ))}
  </dl>
);

const RelatedLink = ({
  related,
  entries,
}: {
  related: UsageGuidanceRelated;
  entries?: IndexEntries;
}) => {
  const id = docsIdForTag(related.tag);
  const entry = entries?.[id];
  const label = entry?.title?.split('/').pop() ?? related.tag;

  if (entries && !entry) {
    console.warn(`UsageGuidance: no docs page found for ${related.tag}`);
    return <code>{related.tag}</code>;
  }

  return <AnchorMdx href={`/docs/${id}`}>{label}</AnchorMdx>;
};

/**
 * Renders the usage guidelines, content standards, and related components
 * declared in `parameters.docs.guidance` on the stories meta. Renders nothing
 * when the parameter is absent, so pages without guidance are unchanged.
 *
 * `DocsHeader` renders this after the description; MDX pages don't need to
 * add it.
 */
export const UsageGuidance = () => {
  const resolvedOf = useOf('meta', ['meta']);
  const entries = useIndexEntries();
  const guidance = resolvedOf.preparedMeta.parameters?.docs?.guidance as
    | UsageGuidanceParameter
    | undefined;

  if (!guidance) {
    return null;
  }

  const { source, usage, contentStandards, related } = guidance;

  return (
    <section className="swc-usage-guidance">
      <HeaderMdx as="h2" id="usage-guidelines">
        Usage guidelines
      </HeaderMdx>
      {source && (
        <Markdown>{`From the [Spectrum design guidelines](${source}).`}</Markdown>
      )}
      {usage?.length ? <GuidanceList items={usage} /> : null}
      {contentStandards?.length ? (
        <>
          <HeaderMdx as="h3" id="content-standards">
            Content standards
          </HeaderMdx>
          <GuidanceList items={contentStandards} />
        </>
      ) : null}
      {related?.length ? (
        <>
          <HeaderMdx as="h3" id="related-components">
            Related components
          </HeaderMdx>
          <ul>
            {related.map((item) => (
              <li key={item.tag}>
                <RelatedLink related={item} entries={entries} />: {item.reason}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
};
