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
/// <reference types="vite/client" />

import { AnchorMdx as StorybookAnchorMdx } from '@storybook/addon-docs/blocks';
import type {
  CustomElementDeclaration,
  Package,
} from 'custom-elements-manifest/schema';
import React, { type ComponentType, type PropsWithChildren } from 'react';
import { toId } from 'storybook/internal/csf';

import customElements from '../../dist/custom-elements.json' with { type: 'json' };

// `AnchorMdx` treats `target` as optional, but its props type requires one.
const AnchorMdx = StorybookAnchorMdx as ComponentType<
  PropsWithChildren<{ href: string; target?: string }>
>;

// Raw sources are parsed at build time so the page doesn't have to load
// every component's stories module just to read its meta.
const storySources = import.meta.glob<string>(
  [
    '../../components/*/stories/*.stories.ts',
    '!../../components/*/stories/*.internal.stories.ts',
  ],
  { query: '?raw', import: 'default', eager: true }
);

const docSources = import.meta.glob<string>('../../components/*/*.mdx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** A CEM element declaration, plus the tags that `statusPlugin` adds. */
type StatusDeclaration = CustomElementDeclaration & {
  status?: string;
  since?: string;
};

interface StatusRow {
  name: string;
  docsHref: string;
  tagName?: string;
  status?: string;
  statusFromTag: boolean;
  since?: string;
  migrationGuideHref?: string;
  accessibilityHref?: string;
  figmaUrl?: string;
}

const docsHref = (title: string) => `/docs/${toId(title, 'Docs')}`;

const visuallyHidden: React.CSSProperties = {
  border: 0,
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  height: 1,
  margin: -1,
  overflow: 'hidden',
  padding: 0,
  position: 'absolute',
  whiteSpace: 'nowrap',
  width: 1,
};

// Storybook's docs reset sets a fixed font size on every `span`.
const mutedStyle: React.CSSProperties = {
  color: 'var(--swc-neutral-subdued-content-color-default)',
  fontSize: 'inherit',
};

// ────────────────────────────
//   Parsing
// ────────────────────────────

/**
 * Returns the source text of the object literal that holds the stories
 * file's first `title:` key, which is the CSF meta in every gen2 stories file.
 * Brace matching skips quoted strings and comments; template literal braces
 * stay balanced, so they're counted as-is.
 */
function extractMetaObject(source: string): string | undefined {
  const titleMatch = /^\s*title:\s*['"]/m.exec(source);
  if (!titleMatch) {
    return undefined;
  }

  let start = -1;
  let depth = 0;
  for (let i = titleMatch.index; i >= 0; i--) {
    if (source[i] === '}') {
      depth++;
    } else if (source[i] === '{') {
      if (depth === 0) {
        start = i;
        break;
      }
      depth--;
    }
  }
  if (start < 0) {
    return undefined;
  }

  depth = 0;
  for (let i = start; i < source.length; i++) {
    const char = source[i];
    if (char === "'" || char === '"') {
      const end = source.indexOf(char, i + 1);
      i = end < 0 ? source.length : end;
    } else if (char === '/' && source[i + 1] === '/') {
      const end = source.indexOf('\n', i);
      i = end < 0 ? source.length : end;
    } else if (char === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      i = end < 0 ? source.length : end + 1;
    } else if (char === '{') {
      depth++;
    } else if (char === '}') {
      depth--;
      if (depth === 0) {
        return source.slice(start, i + 1);
      }
    }
  }
  return undefined;
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function parseMeta(source: string) {
  const meta = stripComments(extractMetaObject(source) ?? '');
  const tagList = /\btags:\s*\[([^\]]*)\]/.exec(meta)?.[1] ?? '';
  return {
    title: /\btitle:\s*['"]([^'"]+)['"]/.exec(meta)?.[1],
    component: /\bcomponent:\s*['"]([^'"]+)['"]/.exec(meta)?.[1],
    tags: [...tagList.matchAll(/['"]([^'"]+)['"]/g)].map((match) => match[1]),
    figmaUrl: /\bdesign:\s*\{[^}]*?\burl:\s*['"]([^'"]+)['"]/.exec(meta)?.[1],
  };
}

function findDeclaration(tagName?: string) {
  if (!tagName) {
    return {};
  }
  let status: string | undefined;
  let since: string | undefined;
  // A tag can appear twice (core base class and swc subclass); take the
  // first non-empty value of each field.
  for (const mod of (customElements as unknown as Package).modules ?? []) {
    for (const decl of (mod.declarations ?? []) as StatusDeclaration[]) {
      if ('tagName' in decl && decl.tagName === tagName) {
        status ??= decl.status;
        since ??= decl.since;
      }
    }
  }
  return { status, since };
}

function buildRows(): StatusRow[] {
  return Object.entries(storySources)
    .map(([path, source]) => {
      const directory = path.split('/').at(-3) ?? '';
      const meta = parseMeta(source);
      const name = meta.title ?? directory;
      const { status, since } = findDeclaration(meta.component);

      const docsSource =
        docSources[`../../components/${directory}/${directory}.mdx`];
      const guideSource =
        docSources[`../../components/${directory}/migration-guide.mdx`];
      const guideTitle = guideSource
        ? /<Meta\s+title=["']([^"']+)["']/.exec(guideSource)?.[1]
        : undefined;

      const rowDocsHref = docsHref(`Components/${name}`);

      return {
        name,
        docsHref: rowDocsHref,
        tagName: meta.component,
        status,
        statusFromTag: !status && meta.tags.includes('migrated'),
        since,
        migrationGuideHref: guideTitle
          ? docsHref(`Components/${guideTitle}`)
          : undefined,
        accessibilityHref:
          docsSource && /^## Accessibility\b/m.test(docsSource)
            ? `${rowDocsHref}#accessibility`
            : undefined,
        figmaUrl: meta.figmaUrl,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ────────────────────────────
//   Rendering
// ────────────────────────────

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

const NotSet = ({ children = 'Not set' }: { children?: string }) => (
  <span style={mutedStyle}>{children}</span>
);

const StatusCell = ({ row }: { row: StatusRow }) => {
  if (row.status) {
    return <>{capitalize(row.status)}</>;
  }
  if (row.statusFromTag) {
    return (
      <>
        Migrated <span style={mutedStyle}>(fallback)</span>
      </>
    );
  }
  return <NotSet />;
};

/**
 * Renders a table of every gen2 component with its status, version, and
 * links to its docs, migration guide, accessibility docs, and Figma design.
 *
 * Status comes from the `@status` JSDoc tag in the Custom Elements Manifest.
 * Until components set `@status`, a component with the `migrated` story tag
 * shows "Migrated (fallback)".
 */
export const StatusMatrix = () => {
  const rows = buildRows();
  const fallbackCount = rows.filter((row) => row.statusFromTag).length;

  return (
    <>
      <p>
        {`The table lists ${rows.length} components. ${fallbackCount} show a fallback status because their class doesn't set `}
        <code>@status</code> yet.
      </p>
      <div style={{ overflowX: 'auto', width: '100%' }}>
        <table style={{ width: '100%' }}>
          <caption style={{ textAlign: 'start', paddingBlockEnd: 8 }}>
            Gen2 component status, documentation, and design links
          </caption>
          <thead>
            <tr>
              <th scope="col">Component</th>
              <th scope="col">Status</th>
              <th scope="col">Since</th>
              <th scope="col">Migration guide</th>
              <th scope="col">Accessibility docs</th>
              <th scope="col">Figma</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.docsHref}>
                <th scope="row" style={{ textAlign: 'start' }}>
                  <AnchorMdx href={row.docsHref}>{row.name}</AnchorMdx>
                  {row.tagName && (
                    <>
                      <br />
                      <code
                        className="swc-Code swc-Code--sizeS"
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        {`<${row.tagName}>`}
                      </code>
                    </>
                  )}
                </th>
                <td>
                  <StatusCell row={row} />
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {row.since ?? <NotSet />}
                </td>
                <td>
                  {row.migrationGuideHref ? (
                    <AnchorMdx href={row.migrationGuideHref}>
                      Migration guide
                      <span style={visuallyHidden}> for {row.name}</span>
                    </AnchorMdx>
                  ) : (
                    <NotSet>None</NotSet>
                  )}
                </td>
                <td>
                  {row.accessibilityHref ? (
                    <AnchorMdx href={row.accessibilityHref}>
                      Accessibility
                      <span style={visuallyHidden}> docs for {row.name}</span>
                    </AnchorMdx>
                  ) : (
                    <NotSet>None</NotSet>
                  )}
                </td>
                <td>
                  {row.figmaUrl ? (
                    <a
                      href={row.figmaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Figma
                      <span style={visuallyHidden}>
                        {` design for ${row.name} (opens in a new tab)`}
                      </span>
                    </a>
                  ) : (
                    <NotSet />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};
