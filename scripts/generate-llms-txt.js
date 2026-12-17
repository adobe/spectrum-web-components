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

/**
 * Generates llms.txt, llms-full.txt, sitemap.xml, and per-component reference/*.md files
 * for Spectrum Web Components, following the llmstxt.org convention and
 * aligning with https://react-spectrum.adobe.com/llms.txt.
 *
 * Data sources:
 *   - 1st-gen/projects/documentation/custom-elements.json  (gen1 APIs)
 *   - gen2/packages/swc/dist/custom-elements.json  (gen2 APIs)
 *   - 1st-gen/packages/[name]/README.md  (gen1 descriptions)
 *   - 1st-gen/projects/documentation/content/*.md  (gen1 guide pages, Eleventy frontmatter)
 *   - gen2/packages/swc/.storybook/{learn-about-swc,guides,resources}/**\/*.mdx  (gen2 guides)
 *   - gen2/packages/swc/{components,patterns}/**\/stories/*.stories.ts  (gen2 examples)
 *
 * Output per generation:
 *   - llms.txt          Link index (guides + components -> reference/[tag].md)
 *   - llms-full.txt     All components inlined in one file (single-context dump)
 *   - sitemap.xml       All documentation URLs for search and AI crawlers
 *   - reference/[tag].md  Per-component API reference (mirroring React Spectrum)
 *   - reference/guides/[slug].md  gen2 only: each guide as static Markdown, since
 *                       the Storybook guide pages are an empty SPA shell to
 *                       agents that fetch them without running JavaScript
 *
 * Run: node scripts/generate-llms-txt.js
 */

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'fs';
import { dirname, join, relative } from 'path';
import { fileURLToPath } from 'url';

import {
  collectCanvasRefs,
  readStoriesMetaFile,
  renderStoryExamples,
  storybookDocSlug,
  storyExampleKey,
  stripMdx,
} from './generate-agent-skills.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Render a markdown table from headers and rows.
 *
 * @param {string[]} headers - Column header labels.
 * @param {string[][]} rows - Table rows, one array of cell values per row.
 * @returns {string} The rendered markdown table.
 */
function mdTable(headers, rows) {
  // Escape pipes so union types like `'card' | 'media'` don't break the table.
  const esc = (str) => (str ?? '').replace(/\|/g, '\\|');
  headers = headers.map(esc);
  rows = rows.map((r) => r.map(esc));

  const cols = headers.length;
  const widths = Array.from({ length: cols }, (_, i) =>
    Math.max(headers[i].length, ...rows.map((r) => (r[i] ?? '').length))
  );

  const pad = (str, w) => (str ?? '').padEnd(w);
  const sep = widths.map((w) => '-'.repeat(w)).join(' | ');
  const headerLine = headers.map((h, i) => pad(h, widths[i])).join(' | ');
  const bodyLines = rows.map((row) =>
    row.map((cell, i) => pad(cell, widths[i])).join(' | ')
  );

  return [
    '| ' + headerLine + ' |',
    '| ' + sep + ' |',
    ...bodyLines.map((l) => '| ' + l + ' |'),
  ].join('\n');
}
const ROOT = join(__dirname, '..');

/**
 * Where each generation's files land so they're served at the right URL.
 *
 * gen1: content/ is Eleventy's input dir; files are passthrough-copied to
 *          _site/ then Rollup copies them into dist/, which GitHub Pages serves
 *          at https://opensource.adobe.com/spectrum-web-components/
 *
 * gen2: public/ is Storybook's staticDirs root (see .storybook/main.ts),
 *          copied verbatim into storybook-static/ at build time.
 */
const GEN1_OUT = join(ROOT, '1st-gen/projects/documentation/content');
const GEN2_OUT = join(ROOT, 'gen2/packages/swc/public');
const GEN2_SWC = join(ROOT, 'gen2/packages/swc');
const GEN2_CEM = join(GEN2_SWC, 'dist/custom-elements.json');
const GEN2_STORYBOOK = join(GEN2_SWC, '.storybook');

const GEN1_URL = 'https://opensource.adobe.com/spectrum-web-components';
const GEN2_URL = 'https://spectrum-web-components.adobe.com';

/**
 * Elements defined in helper/internal packages that should not appear in the
 * public-facing component reference.
 */
const EXCLUDED_TAGS = new Set([
  'sp-css-table',
  'sp-story-decorator',
  'sp-grid',
  'sp-truncated',
  'sp-tooltip-openable',
]);

// ---------------------------------------------------------------------------
// Data extraction
// ---------------------------------------------------------------------------

/**
 * Read and parse a Custom Elements Manifest JSON file.
 * Distinguishes between a missing file (likely means docs:analyze hasn't run)
 * and a parse error (corrupt output) so callers can give a useful error message.
 */
function readCem(cemPath) {
  if (!existsSync(cemPath)) {
    return { modules: [], missing: true };
  }
  try {
    return JSON.parse(readFileSync(cemPath, 'utf8'));
  } catch (err) {
    console.error(`Error: could not parse CEM at ${cemPath}: ${err.message}`);
    process.exit(1);
  }
}

/**
 * Parses the first meaningful sentence from a gen1 README's ## Overview
 * section to use as the component description.
 */
function readmeDescription(packageName) {
  const readmePath = join(ROOT, '1st-gen/packages', packageName, 'README.md');
  if (!existsSync(readmePath)) {
    return '';
  }
  try {
    const content = readFileSync(readmePath, 'utf8');
    const match = content.match(/## Overview\s*\r?\n\r?\n([^#]+)/);
    if (!match) {
      return '';
    }
    // Process in the right order to avoid losing element-name context:
    // 1. Remove fenced code blocks
    // 2. Replace inline code (`<sp-foo>`) with its text content - before HTML handling
    // 3. Keep custom element names as plain text (drop only angle brackets)
    // 4. Strip markdown links, keeping link text
    // 5. Collapse whitespace
    const raw = match[1]
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/<\/[^>]+>/g, '')
      .replace(/<([a-z][a-z0-9-]*)(?:\s[^>]*)?\s*\/?>/gi, '$1 ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
    // Take up to the first sentence boundary, but don't split on abbreviations
    // like "e.g.", "i.e.", "etc." or version strings like "2.0".
    const sentence =
      raw.match(/^.*?[.!?](?:\s|$)(?!(?:g|e|i)\.)(?!\d)/)?.[0]?.trim() ??
      raw.slice(0, 160);
    return sentence.trim();
  } catch {
    return '';
  }
}

/**
 * Derive the npm package directory name from a gen1 CEM module path.
 * Pattern: packages/[name]/src/ComponentName.js
 */
function packageNameFromPath(modulePath) {
  const match = modulePath?.match(/^packages\/([^/]+)\//);
  return match ? match[1] : null;
}

/**
 * The registering entrypoint for a gen2 element, relative to the package root,
 * derived from its CEM module path: `components/button/Button.ts` +
 * `swc-button` -> `components/button/swc-button.js`. Each gen2 element ships a
 * side-effect `<tag>.ts` beside its class that calls `customElements.define`;
 * the folder's `index.js` only re-exports the class, so importing it alone
 * leaves the tag unregistered. Returns null when that file doesn't exist.
 */
function gen2RegistrationPath(modulePath, tagName) {
  if (!modulePath || modulePath.startsWith('../')) {
    return null;
  }
  const dir = dirname(modulePath);
  return existsSync(join(GEN2_SWC, dir, `${tagName}.ts`))
    ? `${dir}/${tagName}.js`
    : null;
}

/** Public doc page (`<name>.mdx`) files in a gen2 element folder. */
function publicMdxFiles(absDir) {
  return readdirSync(absDir).filter(
    (file) =>
      file.endsWith('.mdx') &&
      !file.endsWith('.internal.mdx') &&
      file !== 'migration-guide.mdx'
  );
}

/**
 * Internal-only gen2 elements (e.g. swc-pixel-loader, swc-opacity-checkerboard)
 * are documented with `*.internal.mdx` / `*.internal.stories.ts` and have no
 * public doc page. They are implementation details of other elements.
 */
function isInternalGen2Dir(moduleDir) {
  const absDir = join(GEN2_SWC, moduleDir);
  if (!existsSync(absDir)) {
    return false;
  }
  const storiesDir = join(absDir, 'stories');
  const hasInternalDocs =
    readdirSync(absDir).some((file) => file.endsWith('.internal.mdx')) ||
    (existsSync(storiesDir) &&
      readdirSync(storiesDir).some((file) =>
        file.endsWith('.internal.stories.ts')
      ));
  return hasInternalDocs && publicMdxFiles(absDir).length === 0;
}

/**
 * Find the stories.ts that demonstrates a gen2 element: one in the element's
 * own `stories/` folder whose meta `component` is the tag, else the folder's
 * (or, for nested child elements, the parent folder's) first stories file.
 */
function findGen2Stories(moduleDir, tagName) {
  let candidates = [];
  for (const dir of [moduleDir, dirname(moduleDir)]) {
    const storiesDir = join(GEN2_SWC, dir, 'stories');
    if (existsSync(storiesDir)) {
      candidates = readdirSync(storiesDir)
        .filter(
          (file) =>
            file.endsWith('.stories.ts') &&
            !file.endsWith('.internal.stories.ts')
        )
        .sort()
        .map((file) => join(storiesDir, file));
    }
    if (candidates.length > 0) {
      break;
    }
  }
  const own = candidates.find(
    (path) => readStoriesMetaFile(path)?.component === tagName
  );
  return own
    ? { path: own, meta: readStoriesMetaFile(own), own: true }
    : { path: candidates[0] ?? null, meta: null, own: false };
}

/** First prose paragraph of Markdown, with links reduced to their text. */
function firstParagraph(markdown) {
  const paragraph = (markdown ?? '')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block && !/^(#|[-*>|]|```|<|\d+\.)/.test(block));
  return (paragraph ?? '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}

/**
 * Description fallback for gen2 elements whose class has no CEM description
 * (e.g. swc-card, swc-illustrated-message): the lead paragraph Storybook shows
 * at the top of the docs page (the stories meta JSDoc), then the docs subtitle,
 * then the first paragraph of the element's `.mdx` page.
 */
function gen2FallbackDescription(moduleDir, stories) {
  const fromMeta =
    normalizeDesc(firstParagraph(stories.meta?.description)) ||
    normalizeDesc(stories.meta?.subtitle);
  if (fromMeta) {
    return fromMeta;
  }
  const absDir = join(GEN2_SWC, moduleDir);
  const mdx = existsSync(absDir) ? publicMdxFiles(absDir)[0] : null;
  return mdx
    ? normalizeDesc(
        firstParagraph(stripMdx(readFileSync(join(absDir, mdx), 'utf8')))
      )
    : '';
}

/**
 * Normalize a description string: flatten newlines, collapse whitespace,
 * truncate at a sentence boundary (<=200 chars).
 */
function normalizeDesc(text) {
  if (!text) {
    return '';
  }
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= 200) {
    return flat;
  }
  const truncated = flat.slice(0, 200);
  const sentenceEnd = truncated.search(/[.!?][^.!?]*$/);
  if (sentenceEnd > 40) {
    return truncated.slice(0, sentenceEnd + 1).trim();
  }
  const wordEnd = truncated.lastIndexOf(' ');
  return (wordEnd > 40 ? truncated.slice(0, wordEnd) : truncated) + '...';
}

function buildComponent(decl, modulePath, gen) {
  const packageDir =
    gen === 1 ? packageNameFromPath(modulePath) : dirname(modulePath);

  const npmPackage =
    gen === 1
      ? packageDir
        ? `@spectrum-web-components/${packageDir}`
        : null
      : '@adobe/spectrum-wc';

  const registrationPath =
    gen === 2 ? gen2RegistrationPath(modulePath, decl.tagName) : null;
  const importPath =
    gen === 1
      ? npmPackage
        ? `${npmPackage}/${decl.tagName}.js`
        : null
      : registrationPath
        ? `@adobe/spectrum-wc/${registrationPath}`
        : null;

  const stories = gen === 2 ? findGen2Stories(packageDir, decl.tagName) : null;

  const description =
    normalizeDesc(decl.description) ||
    (gen === 1 && packageDir ? readmeDescription(packageDir) : '') ||
    (gen === 2 ? gen2FallbackDescription(packageDir, stories) : '');

  const attributes = (decl.attributes ?? [])
    .filter((a) => !a.name.startsWith('_'))
    .map((a) => ({
      name: a.name,
      // parsedType carries the expanded union (e.g. `'s' | 'm' | 'l'`) that
      // the CEM config resolves from type aliases such as `ElementSize`.
      type: a.parsedType?.text ?? a.type?.text ?? '',
      description: normalizeDesc(a.description),
      default: a.default ?? '',
    }));

  const slots = (decl.slots ?? []).map((s) => ({
    name: s.name || '(default)',
    description: normalizeDesc(s.description),
  }));

  const eventsByName = new Map();
  for (const eventItem of decl.events ?? []) {
    const name = eventItem.name?.trim();
    if (name && !eventsByName.get(name)?.description) {
      eventsByName.set(name, {
        name,
        description: normalizeDesc(eventItem.description),
      });
    }
  }

  const cssProperties = (decl.cssProperties ?? []).map((p) => ({
    name: p.name,
    description: normalizeDesc(p.description),
  }));

  const storySource = stories?.path ? readFileSync(stories.path, 'utf8') : '';
  const exampleExport = ['Overview', 'Playground'].find((name) =>
    new RegExp(`export const ${name}\\b`).test(storySource)
  );

  return {
    tagName: decl.tagName,
    packageDir,
    npmPackage,
    importPath,
    description,
    attributes,
    slots,
    events: [...eventsByName.values()],
    cssProperties,
    isPattern: gen === 2 && packageDir.startsWith('patterns/'),
    docsTitle: stories?.own ? stories.meta?.title : null,
    exampleRef:
      exampleExport && stories.path
        ? {
            storiesPath: stories.path,
            exportName: exampleExport,
            own: stories.own,
          }
        : null,
    example: null,
  };
}

function extractComponents(cem, gen) {
  const prefix = gen === 1 ? 'sp-' : 'swc-';
  const seen = new Set();
  const components = [];

  // Core base classes (`../core/...` module paths) share their tag with the
  // concrete gen2 element; visit them last so the concrete one wins.
  const modules = [...(cem.modules ?? [])].sort(
    (a, b) =>
      Number(a.path?.startsWith('../') ?? false) -
      Number(b.path?.startsWith('../') ?? false)
  );

  for (const mod of modules) {
    for (const decl of mod.declarations ?? []) {
      if (
        decl.customElement &&
        decl.tagName?.startsWith(prefix) &&
        !EXCLUDED_TAGS.has(decl.tagName) &&
        !seen.has(decl.tagName)
      ) {
        seen.add(decl.tagName);
        if (gen === 2 && isInternalGen2Dir(dirname(mod.path))) {
          continue;
        }
        components.push(buildComponent(decl, mod.path, gen));
      }
    }
  }

  return components.sort((a, b) => a.tagName.localeCompare(b.tagName));
}

/**
 * Attach a rendered HTML example (from the element's Overview or Playground
 * story) to each gen2 component. A story borrowed from a parent element only
 * counts when its markup actually contains the tag.
 */
async function attachExamples(components, cem) {
  const refs = components.map((c) => c.exampleRef).filter(Boolean);
  const examples = await renderStoryExamples(refs, cem);
  for (const comp of components) {
    const ref = comp.exampleRef;
    const html = ref
      ? examples.get(storyExampleKey(ref.storiesPath, ref.exportName))
      : null;
    if (html && (ref.own || html.includes(`<${comp.tagName}`))) {
      comp.example = html;
    }
  }
}

/**
 * Read Eleventy frontmatter from a markdown file and return { title, slug } or null.
 */
function parseEleventyFrontmatter(filePath) {
  try {
    const content = readFileSync(filePath, 'utf8');
    const slug = content.match(/^slug:\s*(.+)$/m)?.[1]?.trim();
    const displayName = content.match(/^displayName:\s*(.+)$/m)?.[1]?.trim();
    if (slug && displayName) {
      return { slug, title: displayName };
    }
  } catch {
    // ignore unreadable files
  }
  return null;
}

/**
 * Returns guide entries for gen1 from Eleventy content directory.
 * Each entry: { title, url, section }
 *   section 'guides'          top-level pages (getting-started, etc.)
 *   section 'developer-guides'  content/guides/ subdirectory
 */
function readGen1Guides() {
  const contentDir = GEN1_OUT;
  const guides = [];

  // Top-level .md pages (skip index.md — that's the homepage)
  for (const file of readdirSync(contentDir)) {
    if (!file.endsWith('.md') || file === 'index.md') {
      continue;
    }
    const meta = parseEleventyFrontmatter(join(contentDir, file));
    if (meta) {
      guides.push({
        title: meta.title,
        url: `${GEN1_URL}/${meta.slug}/`,
        section: 'guides',
      });
    }
  }

  // guides/ subdirectory
  const guidesDir = join(contentDir, 'guides');
  if (existsSync(guidesDir)) {
    for (const file of readdirSync(guidesDir)) {
      if (!file.endsWith('.md')) {
        continue;
      }
      const meta = parseEleventyFrontmatter(join(guidesDir, file));
      if (meta) {
        guides.push({
          title: meta.title,
          url: `${GEN1_URL}/guides/${meta.slug}/`,
          section: 'developer-guides',
        });
      }
    }
  }

  // Sort each section alphabetically by title
  return guides.sort((a, b) =>
    a.section !== b.section
      ? a.section.localeCompare(b.section)
      : a.title.localeCompare(b.title)
  );
}

/**
 * Recursively collect .mdx file paths under a directory.
 */
function collectMdxFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      results.push(...collectMdxFiles(join(dir, entry.name)));
    } else if (entry.name.endsWith('.mdx')) {
      results.push(join(dir, entry.name));
    }
  }
  return results.sort();
}

/** gen2 Storybook guide directories and their `titlePrefix` (see .storybook/main.ts). */
const GEN2_GUIDE_SECTIONS = [
  { dir: 'learn-about-swc', titlePrefix: 'Learn about SWC', section: 'learn' },
  {
    dir: 'ai-and-tooling',
    titlePrefix: 'AI and tooling',
    section: 'ai',
    slugPrefix: 'ai-and-tooling-',
  },
  { dir: 'guides', titlePrefix: 'Guides', section: 'guides' },
  { dir: 'resources', titlePrefix: 'Resources', section: 'resources' },
];

/**
 * Returns guide entries for gen2 from Storybook MDX files.
 * Each entry: { title, slug, storybookId, url, section, sourcePath }
 *   section 'learn'      learn-about-swc/ directory
 *   section 'ai'         ai-and-tooling/ directory
 *   section 'guides'     guides/ directory
 *   section 'resources'  resources/ directory
 *
 * `url` is the static Markdown copy written to reference/guides/[slug].md:
 * the Storybook page itself is a client-rendered SPA that is empty to agents.
 */
function readGen2Guides() {
  const guides = [];
  const sourcesBySlug = new Map();

  for (const {
    dir,
    titlePrefix,
    section,
    slugPrefix = '',
  } of GEN2_GUIDE_SECTIONS) {
    const absDir = join(GEN2_STORYBOOK, dir);
    if (!existsSync(absDir)) {
      continue;
    }
    for (const sourcePath of collectMdxFiles(absDir)) {
      const content = readFileSync(sourcePath, 'utf8');
      const metaTitle = content.match(/<Meta\s+title="([^"]+)"/)?.[1];
      if (!metaTitle) {
        continue;
      }
      const slug =
        slugPrefix + storybookDocSlug(metaTitle).replace(/--docs$/, '');
      if (sourcesBySlug.has(slug)) {
        throw new Error(
          `Duplicate gen2 guide slug "${slug}": ${relative(ROOT, sourcesBySlug.get(slug))} and ${relative(ROOT, sourcePath)}`
        );
      }
      sourcesBySlug.set(slug, sourcePath);
      guides.push({
        title: metaTitle.replace(/\//g, ': '),
        slug,
        storybookId: storybookDocSlug(`${titlePrefix}/${metaTitle}`),
        url: `${GEN2_URL}/reference/guides/${slug}.md`,
        section,
        sourcePath,
      });
    }
  }

  const order = GEN2_GUIDE_SECTIONS.map((s) => s.section);
  return guides.sort((a, b) =>
    a.section !== b.section
      ? order.indexOf(a.section) - order.indexOf(b.section)
      : a.title.localeCompare(b.title)
  );
}

/**
 * Rewrite Storybook doc links (`/docs/<id>`, `?path=/docs/<id>`,
 * `../?path=/docs/<id>`) so they work outside Storybook: targets with a static
 * Markdown copy (guides and component references) link to it, the rest link
 * to the absolute Storybook URL.
 */
function rewriteStorybookLinks(markdown, urlsByStorybookId) {
  return markdown.replace(/\]\(([^)\s]+)\)/g, (whole, href) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('#')) {
      return whole;
    }
    const match = href.match(/\/docs\/([a-z0-9-]+)(#[^)]*)?$/i);
    if (!match) {
      return whole;
    }
    const [, id, anchor = ''] = match;
    return `](${urlsByStorybookId.get(id) ?? `${GEN2_URL}/?path=/docs/${id}${anchor}`})`;
  });
}

/**
 * Render a gen2 guide MDX page as plain Markdown: Storybook-only JSX and
 * imports are stripped, `<Canvas>` stories become HTML code blocks, and
 * Storybook links are made absolute.
 */
function gen2GuideMarkdown(guide, { examples, urlsByStorybookId }) {
  let markdown = stripMdx(readFileSync(guide.sourcePath, 'utf8'), {
    mdxPath: guide.sourcePath,
    examples,
  });
  markdown = rewriteStorybookLinks(markdown, urlsByStorybookId);
  if (!/^# /m.test(markdown)) {
    markdown = `# ${guide.title}\n\n${markdown}`;
  }
  return markdown;
}

// ---------------------------------------------------------------------------
// Formatters
// ---------------------------------------------------------------------------

/**
 * One index line for llms.txt, with an absolute URL so the link still resolves
 * when the index is read out of context:
 *   - [sp-badge](https://.../reference/sp-badge.md): Description.
 */
function indexLine(comp, docsUrl) {
  const desc = comp.description ? `: ${comp.description}` : '';
  return `- [${comp.tagName}](${docsUrl}/reference/${comp.tagName}.md)${desc}`;
}

/**
 * Full per-component markdown file, mirroring React Spectrum's Badge.md style.
 */
function componentMd(comp) {
  const lines = [`# ${comp.tagName}`, ''];

  if (comp.description) {
    lines.push(comp.description, '');
  }

  if (comp.importPath) {
    lines.push('```js');
    if (comp.npmPackage) {
      lines.push(`import '${comp.importPath}';`);
    }
    lines.push(`// <${comp.tagName}></${comp.tagName}>`, '```', '');
  }

  if (comp.example) {
    lines.push('## Example', '', '```html', comp.example, '```', '');
  }

  if (comp.attributes.length > 0) {
    lines.push('## Attributes', '');
    lines.push(
      mdTable(
        ['Name', 'Type', 'Default', 'Description'],
        comp.attributes.map((a) => [
          `\`${a.name}\``,
          a.type ? `\`${a.type}\`` : '',
          a.default ? `\`${a.default}\`` : '-',
          a.description || '',
        ])
      ),
      ''
    );
  }

  if (comp.slots.length > 0) {
    lines.push('## Slots', '');
    lines.push(
      mdTable(
        ['Name', 'Description'],
        comp.slots.map((s) => [`\`${s.name}\``, s.description || ''])
      ),
      ''
    );
  }

  if (comp.events.length > 0) {
    lines.push('## Events', '');
    lines.push(
      mdTable(
        ['Name', 'Description'],
        comp.events.map((eventItem) => [
          `\`${eventItem.name}\``,
          eventItem.description || '',
        ])
      ),
      ''
    );
  }

  if (comp.cssProperties.length > 0) {
    lines.push('## CSS Custom Properties', '');
    lines.push(
      mdTable(
        ['Name', 'Description'],
        comp.cssProperties.map((p) => [`\`${p.name}\``, p.description || ''])
      ),
      ''
    );
  }

  return lines.join('\n');
}

/**
 * Full inlined reference (all components in one file) for tools that want
 * a single large context dump rather than following per-component links.
 */
function fullEntry(comp) {
  // Reuse componentMd but wrap in an H2 section for the combined file
  return componentMd(comp).replace(/^# /, '## ');
}

// ---------------------------------------------------------------------------
// Document generators
// ---------------------------------------------------------------------------

/**
 * Append a guide section to a lines array if any guides match the given section key.
 */
function appendGuideSection(lines, guides, sectionKey, heading) {
  const filtered = guides.filter((g) => g.section === sectionKey);
  if (filtered.length > 0) {
    lines.push(
      '',
      `## ${heading}`,
      '',
      ...filtered.map((g) => `- [${g.title}](${g.url})`)
    );
  }
}

function generateLlmsTxt({ components, guides, gen, docsUrl, crossLink }) {
  const is1st = gen === 1;
  const prefix = is1st ? 'sp-' : 'swc-';
  const spectrumVersion = is1st ? 'Spectrum 1' : 'Spectrum 2';

  const lines = [
    '# Spectrum Web Components',
    '',
    is1st
      ? `> Adobe's Spectrum 1 web component library. \`${prefix}*\` elements (${spectrumVersion}).`
      : `> Adobe's Spectrum 2 web component library (in active development). \`${prefix}*\` elements (${spectrumVersion}).`,
    '',
    '## Resources',
    '',
    `- [Documentation](${docsUrl}): Full docs with live examples`,
    '- [GitHub](https://github.com/adobe/spectrum-web-components): Source code and issues',
    is1st
      ? '- [npm](https://www.npmjs.com/search?q=%40spectrum-web-components): All gen1 packages'
      : '- [npm (@adobe/spectrum-wc)](https://www.npmjs.com/package/@adobe/spectrum-wc): Package',
    `- [llms-full.txt](${docsUrl}/llms-full.txt): All ${spectrumVersion} component APIs in one file`,
  ];

  if (crossLink) {
    lines.push(`- [${crossLink.label}](${crossLink.url}): ${crossLink.desc}`);
  }

  if (is1st) {
    appendGuideSection(lines, guides, 'guides', 'Guides');
    appendGuideSection(lines, guides, 'developer-guides', 'Developer guides');
    lines.push(
      '',
      '## Components',
      '',
      ...components.map((c) => indexLine(c, docsUrl))
    );
  } else {
    lines.push(
      '',
      '## Agent skills and design context',
      '',
      `- Install the Spectrum Web Components agent skills from the site: \`npx skills add ${docsUrl}\``,
      '- Or install version-locked skills from npm: `npx skills add ./node_modules/@adobe/spectrum-wc/dist/skills/spectrum-wc`',
      `- [Agent skills index](${docsUrl}/.well-known/agent-skills/index.json): Skills for building with \`swc-*\`, building with \`sp-*\`, and migrating from \`sp-*\` to \`swc-*\``,
      `- [DESIGN.md](${docsUrl}/DESIGN.md): Spectrum 2 design principles, tokens, and usage guidance for generating on-brand UI`,
      `- [llms-migration.txt](${docsUrl}/llms-migration.txt): Scoped Gen 1 to Gen 2 coexistence and per-component migration bundle`,
      `- [llms-ai-toolkit.txt](${docsUrl}/llms-ai-toolkit.txt): Scoped AI Toolkit conversational and agentic pattern API bundle`
    );
    appendGuideSection(lines, guides, 'learn', 'Learn about SWC');
    appendGuideSection(lines, guides, 'ai', 'AI and tooling');
    appendGuideSection(lines, guides, 'guides', 'Guides');
    appendGuideSection(lines, guides, 'resources', 'More resources');
    const patterns = components.filter((c) => c.isPattern);
    lines.push(
      '',
      '## Components',
      '',
      ...components
        .filter((c) => !c.isPattern)
        .map((c) => indexLine(c, docsUrl))
    );
    if (patterns.length > 0) {
      lines.push(
        '',
        '## Patterns',
        '',
        ...patterns.map((c) => indexLine(c, docsUrl))
      );
    }
  }

  return lines.join('\n') + '\n';
}

function generateLlmsFullTxt({ components, gen, docsUrl, now }) {
  const is1st = gen === 1;
  const spectrumVersion = is1st ? 'Spectrum 1' : 'Spectrum 2';
  const prefix = is1st ? 'sp-' : 'swc-';

  const lines = [
    `# Spectrum Web Components - ${spectrumVersion} Full API Reference`,
    '',
    `> Generated ${now}. For the link index see [llms.txt](${docsUrl}/llms.txt).`,
    '',
    `All public \`${prefix}*\` components with their full attribute, slot, event, and CSS`,
    'custom property tables. Useful when you want the entire API in one context window.',
    '',
    is1st
      ? 'Each component is a separate package: `yarn add @spectrum-web-components/[name]`'
      : 'All components ship together: `yarn add @adobe/spectrum-wc`',
    '',
    '---',
    '',
    ...components.map((c) => fullEntry(c) + '\n---'),
  ];

  return lines.join('\n') + '\n';
}

/**
 * Scoped single-file context bundle for Gen 1 -> Gen 2 migrations, combining
 * the core coexistence/theme/styling guides with every per-component
 * migration-guide.mdx.
 */
function generateLlmsMigrationTxt({ guides, docsUrl, now, urlsByStorybookId }) {
  const migrationGuideSlugs = new Set([
    'migrate-from-gen1',
    'gen1-vs-gen2',
    'customization-theme-and-scales',
    'customization-component-styles',
    'customization-fonts',
  ]);
  const selectedGuides = guides.filter((g) => migrationGuideSlugs.has(g.slug));

  const componentsDir = join(GEN2_SWC, 'components');
  const componentGuides = existsSync(componentsDir)
    ? readdirSync(componentsDir)
        .sort()
        .map((dir) => ({
          dir,
          path: join(componentsDir, dir, 'migration-guide.mdx'),
        }))
        .filter((entry) => existsSync(entry.path))
    : [];

  const lines = [
    '# Spectrum Web Components - Gen 1 to Gen 2 Migration Context',
    '',
    `> Generated ${now}. Scoped migration bundle for upgrading \`sp-*\` (\`@spectrum-web-components/*\`) to \`swc-*\` (\`@adobe/spectrum-wc\`). For the full index see [llms.txt](${docsUrl}/llms.txt).`,
    '',
    `Includes ${selectedGuides.length} coexistence guides and ${componentGuides.length} per-component migration guides.`,
    '',
    '---',
  ];

  for (const guide of selectedGuides) {
    const md = gen2GuideMarkdown(guide, {
      examples: new Map(),
      urlsByStorybookId,
    }).replace(/^# /m, '## ');
    lines.push('', md.trim(), '', '---');
  }

  for (const { dir, path } of componentGuides) {
    let md = stripMdx(readFileSync(path, 'utf8'), { mdxPath: path });
    md = rewriteStorybookLinks(md, urlsByStorybookId);
    if (!/^# /m.test(md)) {
      md = `## sp-${dir} to swc-${dir}\n\n${md}`;
    } else {
      md = md.replace(/^# /m, '## ');
    }
    lines.push('', md.trim(), '', '---');
  }

  return lines.join('\n') + '\n';
}

/**
 * Scoped single-file context bundle for AI Toolkit conversational and agentic
 * UI patterns, combining pattern-overview.mdx with every AI Toolkit element API.
 */
function generateLlmsAiToolkitTxt({
  components,
  docsUrl,
  now,
  urlsByStorybookId,
}) {
  const aiPatterns = components.filter(
    (c) => c.isPattern && c.packageDir?.startsWith('patterns/ai-toolkit')
  );
  const overviewPath = join(
    GEN2_SWC,
    'patterns/ai-toolkit/pattern-overview.mdx'
  );

  const lines = [
    '# Spectrum Web Components - AI Toolkit Pattern Context',
    '',
    `> Generated ${now}. Scoped bundle for building conversational and agentic AI UI with \`@adobe/spectrum-wc\` (${aiPatterns.length} elements). For the full index see [llms.txt](${docsUrl}/llms.txt).`,
    '',
    '---',
  ];

  if (existsSync(overviewPath)) {
    let md = stripMdx(readFileSync(overviewPath, 'utf8'), {
      mdxPath: overviewPath,
    });
    md = rewriteStorybookLinks(md, urlsByStorybookId).replace(/^# /m, '## ');
    lines.push('', md.trim(), '', '---');
  }

  for (const comp of aiPatterns) {
    lines.push('', fullEntry(comp).trim(), '', '---');
  }

  return lines.join('\n') + '\n';
}

/**
 * XML sitemap listing all doc URLs for this generation.
 * gen1 links to HTML pages; gen2 links to Storybook SPA routes.
 */
function generateSitemap({ components, guides, gen, docsUrl, now }) {
  const entry = (loc, priority, changefreq) =>
    `  <url>\n    <loc>${loc}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;

  const entries = [
    // Root
    entry(`${docsUrl}/`, '1.0', 'weekly'),
  ];

  // Guide pages
  for (const guide of guides) {
    entries.push(entry(guide.url, '0.8', 'monthly'));
  }

  // Component pages
  for (const comp of components) {
    if (gen === 1 && comp.packageDir) {
      // gen1 component docs are HTML pages at /components/[dir]/
      entries.push(
        entry(`${docsUrl}/components/${comp.packageDir}/`, '0.7', 'monthly')
      );
    } else if (gen === 2) {
      // gen2: reference markdown files served from Storybook's staticDirs
      entries.push(
        entry(`${docsUrl}/reference/${comp.tagName}.md`, '0.7', 'monthly')
      );
    }
  }

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<!-- Generated ${now} -->\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    entries.join('\n') +
    `\n</urlset>\n`
  );
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

/**
 * Write each gen2 guide as static Markdown under reference/guides/, rendering
 * any `<Canvas>` stories it embeds to HTML first.
 */
async function writeGen2Guides({ guides, components, refDir, cem }) {
  const guidesDir = join(refDir, 'guides');
  mkdirSync(guidesDir, { recursive: true });

  const urlsByStorybookId = new Map(
    guides.map((guide) => [guide.storybookId, guide.url])
  );
  for (const comp of components) {
    if (comp.docsTitle) {
      urlsByStorybookId.set(
        storybookDocSlug(
          `${comp.isPattern ? 'Patterns' : 'Components'}/${comp.docsTitle}`
        ),
        `${GEN2_URL}/reference/${comp.tagName}.md`
      );
    }
  }

  const examples = await renderStoryExamples(
    guides.flatMap((guide) => collectCanvasRefs(guide.sourcePath)),
    cem
  );
  for (const guide of guides) {
    writeFileSync(
      join(guidesDir, `${guide.slug}.md`),
      gen2GuideMarkdown(guide, { examples, urlsByStorybookId }),
      'utf8'
    );
  }

  return urlsByStorybookId;
}

async function writeGen({
  components,
  guides,
  gen,
  outDir,
  docsUrl,
  crossLink,
  cem,
}) {
  const genLabel = gen === 1 ? 'gen1' : 'gen2';
  const now = new Date().toISOString().slice(0, 10);
  const refDir = join(outDir, 'reference');
  if (gen === 2) {
    // reference/ is fully generated (and gitignored) for gen2; clear it so
    // elements that became internal or were removed don't linger.
    rmSync(refDir, { recursive: true, force: true });
  }
  mkdirSync(refDir, { recursive: true });

  let urlsByStorybookId = new Map();
  if (gen === 2) {
    urlsByStorybookId = await writeGen2Guides({
      guides,
      components,
      refDir,
      cem,
    });
  }

  writeFileSync(
    join(outDir, 'llms.txt'),
    generateLlmsTxt({ components, guides, gen, docsUrl, crossLink }),
    'utf8'
  );

  writeFileSync(
    join(outDir, 'llms-full.txt'),
    generateLlmsFullTxt({ components, gen, docsUrl, now }),
    'utf8'
  );

  if (gen === 2) {
    writeFileSync(
      join(outDir, 'llms-migration.txt'),
      generateLlmsMigrationTxt({ guides, docsUrl, now, urlsByStorybookId }),
      'utf8'
    );
    writeFileSync(
      join(outDir, 'llms-ai-toolkit.txt'),
      generateLlmsAiToolkitTxt({ components, docsUrl, now, urlsByStorybookId }),
      'utf8'
    );
  }

  writeFileSync(
    join(outDir, 'sitemap.xml'),
    generateSitemap({ components, guides, gen, docsUrl, now }),
    'utf8'
  );

  for (const comp of components) {
    writeFileSync(
      join(refDir, `${comp.tagName}.md`),
      componentMd(comp),
      'utf8'
    );
  }

  console.log(
    `${genLabel}: llms.txt + llms-full.txt` +
      (gen === 2 ? ' + llms-migration.txt + llms-ai-toolkit.txt' : '') +
      ` + sitemap.xml + ${components.length} reference/*.md` +
      (gen === 2 ? ` + ${guides.length} reference/guides/*.md` : '') +
      ` -> ${outDir}`
  );
}

async function main() {
  console.log('Reading Custom Elements Manifests...');

  const gen1Cem = readCem(
    join(ROOT, '1st-gen/projects/documentation/custom-elements.json')
  );
  const gen2Cem = readCem(GEN2_CEM);

  const gen1 = extractComponents(gen1Cem, 1);
  const gen2 = extractComponents(gen2Cem, 2);

  console.log(`  gen1: ${gen1.length} components`);
  console.log(`  gen2: ${gen2.length} components`);

  if (gen1Cem.missing) {
    console.warn(
      'Warning: gen1 CEM not found; skipping gen1 output. Run `yarn docs:analyze` first.'
    );
  } else if (gen1.length === 0) {
    console.error(
      'Error: gen1 CEM found but yielded 0 components. The manifest may be malformed.'
    );
    process.exit(1);
  }

  if (gen2Cem.missing) {
    console.warn(
      'Warning: gen2 CEM not found; skipping gen2 output. Run `yarn analyze` first.'
    );
  } else if (gen2.length === 0) {
    console.error(
      'Error: gen2 CEM found but yielded 0 components. The manifest may be malformed.'
    );
    process.exit(1);
  }

  console.log('Reading guide metadata...');
  const gen1Guides = readGen1Guides();
  const gen2Guides = readGen2Guides();
  console.log(`  gen1: ${gen1Guides.length} guides`);
  console.log(`  gen2: ${gen2Guides.length} guides`);

  if (!gen2Cem.missing) {
    await attachExamples(gen2, gen2Cem);
    console.log(
      `  gen2: ${gen2.filter((c) => c.example).length} components with HTML examples`
    );
  }

  if (!gen1Cem.missing) {
    await writeGen({
      components: gen1,
      guides: gen1Guides,
      gen: 1,
      outDir: GEN1_OUT,
      docsUrl: GEN1_URL,
      crossLink: {
        label: 'gen2 llms.txt',
        url: `${GEN2_URL}/llms.txt`,
        desc: 'Spectrum gen2 (swc-*) component index',
      },
    });
  }

  if (!gen2Cem.missing) {
    await writeGen({
      cem: gen2Cem,
      components: gen2,
      guides: gen2Guides,
      gen: 2,
      outDir: GEN2_OUT,
      docsUrl: GEN2_URL,
      crossLink: {
        label: 'gen1 llms.txt',
        url: `${GEN1_URL}/llms.txt`,
        desc: 'Spectrum gen1 (sp-*) component index',
      },
    });
  }
}

await main();
