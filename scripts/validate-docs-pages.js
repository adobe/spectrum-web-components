#!/usr/bin/env node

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
 * Validate per-unit MDX docs pages for gen2 components, internal
 * components, patterns, and controllers.
 *
 * Each in-scope MDX file is checked for:
 *
 * 1. **Exactly one `<Meta of={...} />`** declaration linking the docs page to
 *    its stories module.
 * 2. **Canonical `##` section order** — top-level section headings must
 *    appear as a subsequence of the canonical order for the unit's genre;
 *    unknown section names are flagged.
 * 3. **Every section-tagged story is surfaced** — for each export in the
 *    referenced stories module tagged `anatomy`, `options`, `states`,
 *    `behaviors`, or `a11y`, the MDX must include at least one
 *    `<Canvas of={Stories.ExportName} />` reference.
 * 4. **No broken story references** — every `<Canvas of={...} />` in MDX
 *    points to an export that exists in the stories module.
 * 5. **Sentence-case `###`/`####` headings** (component and internal genres
 *    only; patterns and controllers have not been audited for this yet).
 *    Only the first word, acronyms, and known proper-noun phrases may start
 *    with a capital letter.
 * 6. **Sentence-case stories meta `title`** (component and internal genres
 *    only) — the `title` in the stories module is the docs-page and sidebar
 *    label; each `/`-separated segment must be sentence case. Not rendered as
 *    a markdown heading, so Check 5 does not cover it.
 *
 * Usage (standalone):
 *   yarn lint:docs-pages
 *
 * Or as part of the umbrella lint suite (runs in CI and the pre-commit hook):
 *   yarn lint:ai
 *
 * See `.ai/rules/stories-documentation.md` (constraints) and
 * `.ai/skills/stories-documentation/SKILL.md` (full procedure) for the per-unit
 * MDX authoring standards this check enforces.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

// ────────────────────────────────────────────────────────────────────────────
//   Genre rules
// ────────────────────────────────────────────────────────────────────────────

/**
 * Allowed `##` section headings per genre, in canonical order. A docs page
 * may include any subset of these in this relative order; unknown `##`
 * headings are flagged as errors.
 *
 * The component / pattern / internal sets share the same middle and footer.
 * The controller set replaces `Anatomy` with `What it does` and `Basic
 * usage` because controllers have no DOM and document their conceptual
 * model instead.
 *
 * `Upcoming features` is positioned immediately before the API/Appendix/
 * Feedback footer block so it reads as a forward-looking note after the
 * current API/behavior, not as a preamble before Options.
 */
const SHARED_SECTIONS = [
  'Usage',
  'Options',
  'States',
  'Behaviors',
  'Accessibility',
];

const SHARED_FOOTER = ['Upcoming features', 'API', 'Appendix', 'Feedback'];

const COMPONENT_LIKE_SECTIONS = [
  'Anatomy',
  ...SHARED_SECTIONS,
  'Full pattern',
  ...SHARED_FOOTER,
];

const CONTROLLER_SECTIONS = [
  'What it does',
  'Basic usage',
  ...SHARED_SECTIONS,
  ...SHARED_FOOTER,
];

const SECTION_TAGS = ['anatomy', 'options', 'states', 'behaviors', 'a11y'];

/**
 * Resolve the genre and applicable rules for an MDX file based on its path.
 *
 * @param {string} relPath - Path relative to the repo root.
 * @returns {{
 *   genre: 'component' | 'internal' | 'pattern' | 'controller' | null,
 *   requireMeta: boolean,
 *   requireCanvasForTaggedStories: boolean,
 *   storiesGlob: string | null,
 * }} The resolved genre and validation rules for the file.
 */
function classify(relPath) {
  // Internal components (exclude migration guides that happen to use the
  // .internal.mdx suffix)
  if (
    /^gen2\/packages\/swc\/components\/[^/]+\/[^/]+\.internal\.mdx$/.test(
      relPath
    ) &&
    !relPath.includes('migration-guide')
  ) {
    return {
      genre: 'internal',
      requireMeta: true,
      requireCanvasForTaggedStories: true,
      requireDocsFooter: false,
      canonicalSections: COMPONENT_LIKE_SECTIONS,
    };
  }

  // Component (regular)
  if (
    /^gen2\/packages\/swc\/components\/[^/]+\/[^/]+\.mdx$/.test(relPath) &&
    !relPath.includes('migration-guide')
  ) {
    return {
      genre: 'component',
      requireMeta: true,
      requireCanvasForTaggedStories: true,
      requireDocsFooter: true,
      canonicalSections: COMPONENT_LIKE_SECTIONS,
    };
  }

  // Pattern
  if (
    /^gen2\/packages\/swc\/patterns\/[^/]+\/[^/]+\/[^/]+\.mdx$/.test(relPath) &&
    !relPath.includes('pattern-overview') &&
    !relPath.includes('migration-guide')
  ) {
    return {
      genre: 'pattern',
      requireMeta: true,
      requireCanvasForTaggedStories: true,
      requireDocsFooter: true,
      canonicalSections: COMPONENT_LIKE_SECTIONS,
    };
  }

  // Controller
  if (/^gen2\/packages\/core\/controllers\/[^/]+\/[^/]+\.mdx$/.test(relPath)) {
    return {
      genre: 'controller',
      requireMeta: true,
      requireCanvasForTaggedStories: true,
      requireDocsFooter: true,
      canonicalSections: CONTROLLER_SECTIONS,
    };
  }

  return {
    genre: null,
    requireMeta: false,
    requireCanvasForTaggedStories: false,
    requireDocsFooter: false,
    canonicalSections: null,
  };
}

// ────────────────────────────────────────────────────────────────────────────
//   File walking
// ────────────────────────────────────────────────────────────────────────────

const ROOTS = [
  'gen2/packages/swc/components',
  'gen2/packages/swc/patterns',
  'gen2/packages/core/controllers',
];

/**
 * Recursively find files under a directory that match a predicate.
 */
function walk(dir, predicate, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Skip noisy directories
      if (
        entry.name === 'node_modules' ||
        entry.name === 'dist' ||
        entry.name === 'test'
      ) {
        continue;
      }
      walk(full, predicate, out);
    } else if (entry.isFile() && predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

function findMdxFiles() {
  const files = [];
  for (const root of ROOTS) {
    const abs = path.join(repoRoot, root);
    walk(abs, (p) => p.endsWith('.mdx'), files);
  }
  return files;
}

// ────────────────────────────────────────────────────────────────────────────
//   MDX inspection
// ────────────────────────────────────────────────────────────────────────────

/**
 * Extract the imported Stories module identifier and its source path from
 * an `import * as Stories from './stories/<unit>.stories'` line.
 *
 * Returns `null` when no such import is found.
 */
function parseStoriesImport(content) {
  const match = content.match(
    /import\s+\*\s+as\s+(\w+)\s+from\s+['"]([^'"]+)['"]/
  );
  if (!match) {
    return null;
  }
  return { binding: match[1], source: match[2] };
}

/**
 * Count `<Meta of={Stories} />` declarations.
 */
function countMetaOf(content) {
  const matches = content.match(/<Meta\s+of=\{[^}]+\}/g);
  return matches ? matches.length : 0;
}

/**
 * Extract all top-level `##` headings (not `###` or deeper) in document order.
 */
function extractH2Headings(content) {
  const headings = [];
  for (const line of content.split('\n')) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m && !line.startsWith('###')) {
      headings.push(m[1].trim());
    }
  }
  return headings;
}

/**
 * Extract all `<Canvas of={Stories.ExportName} ... />` references and return
 * the referenced story export names.
 *
 * The regex tolerates additional attributes (e.g. `sourceState="shown"`)
 * and multi-line `<Canvas ...>` forms — it only requires `<Canvas` followed
 * eventually by `of={<binding>.<ExportName>}`, then any other content, then
 * a self-closing or closing tag.
 */
function extractCanvasReferences(content, binding) {
  if (!binding) {
    return [];
  }
  const refs = [];
  const re = new RegExp(
    `<Canvas\\b[^>]*?\\bof=\\{${binding}\\.([A-Za-z_][A-Za-z0-9_]*)\\}[^>]*?/?>`,
    'gs'
  );
  let match;
  while ((match = re.exec(content)) !== null) {
    refs.push(match[1]);
  }
  return refs;
}

/**
 * Multi-word proper-noun phrases allowed to keep title case inside an
 * otherwise sentence-case heading (component/pattern names referenced by
 * name, e.g. "In Action Button"). Extend this list as new components are
 * referenced from headings.
 */
const PROPER_NOUN_PHRASES = ['Action button', 'Avatar group'];

/**
 * Extract all `###`/`####` heading texts (heading level 3 or deeper) in
 * document order, along with their 1-based line number.
 */
function extractSubHeadings(content) {
  const headings = [];
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{3,4})\s+(.+?)\s*$/);
    if (m) {
      headings.push({ level: m[1].length, text: m[2].trim(), line: i + 1 });
    }
  }
  return headings;
}

/**
 * Check whether a heading follows sentence case: only the first word may
 * start with a capital letter, unless a later word is a recognized acronym
 * (fully uppercase) or part of a known proper-noun phrase.
 *
 * Tolerates:
 * - Inline code spans (`` `foo` ``), stripped before word-splitting.
 * - Fully uppercase words (acronyms: ARIA, CSS, SVG, WCAG, RTL, API, ...).
 * - Multi-word proper-noun phrases in `PROPER_NOUN_PHRASES`.
 */
function isSentenceCase(heading) {
  let text = heading.replace(/`[^`]*`/g, '');
  for (const phrase of PROPER_NOUN_PHRASES) {
    text = text.split(phrase).join('');
  }
  const words = text.split(/\s+/).filter(Boolean);
  for (let i = 1; i < words.length; i++) {
    const word = words[i].replace(/[^A-Za-z]/g, '');
    if (!word) {
      continue;
    }
    const isAllCaps = word === word.toUpperCase() && /[A-Z]/.test(word);
    const startsUpper = /^[A-Z]/.test(word);
    if (startsUpper && !isAllCaps) {
      return false;
    }
  }
  return true;
}

// ────────────────────────────────────────────────────────────────────────────
//   Stories file inspection
// ────────────────────────────────────────────────────────────────────────────

/**
 * Resolve the absolute path of a stories module referenced from an MDX file.
 *
 * The MDX import is relative to the MDX file and typically omits the `.ts`
 * extension; we accept either `<source>.ts` or `<source>.stories.ts` on disk.
 */
function resolveStoriesPath(mdxAbsPath, importSource) {
  const mdxDir = path.dirname(mdxAbsPath);
  const candidates = [
    path.resolve(mdxDir, `${importSource}.ts`),
    path.resolve(mdxDir, importSource),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

/**
 * Parse a stories.ts file and return a map of exported story names to their
 * tag arrays. Only `export const X: Story = ...` and `export const X = ...`
 * exports with a `tags: [...]` field are considered.
 *
 * The parser is regex-based and intentionally tolerant — it does not try to
 * cover every TypeScript edge case, just the conventions documented in
 * `.ai/skills/stories-format/SKILL.md`.
 */
function parseStoryTags(storiesPath) {
  const content = fs.readFileSync(storiesPath, 'utf8');
  const stories = {};

  // Match `export const Foo: Story = { ... };` blocks. We accept any object
  // body, then look for a `tags: [ ... ]` inside it.
  const exportRe =
    /export\s+const\s+([A-Z][A-Za-z0-9_]*)\s*(?::\s*[A-Za-z<>]+)?\s*=\s*\{/g;
  let match;
  while ((match = exportRe.exec(content)) !== null) {
    const name = match[1];

    // Find the matching closing brace by counting depth from match.index.
    const openIdx = content.indexOf('{', match.index);
    if (openIdx === -1) {
      continue;
    }
    let depth = 0;
    let closeIdx = -1;
    for (let i = openIdx; i < content.length; i++) {
      const ch = content[i];
      if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          closeIdx = i;
          break;
        }
      }
    }
    if (closeIdx === -1) {
      continue;
    }

    const body = content.slice(openIdx, closeIdx + 1);
    const tagsMatch = body.match(/tags\s*:\s*\[([^\]]*)\]/);
    const tags = tagsMatch
      ? tagsMatch[1]
          .split(',')
          .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
          .filter(Boolean)
      : [];

    stories[name] = tags;
  }

  return stories;
}

/**
 * Extract the `title` string from a stories module's `const meta` object.
 *
 * The `title` becomes the Storybook sidebar node and the docs-page heading
 * (component MDX uses `<Meta of={Stories} />`, so the page title is derived
 * from this field, not from any markdown heading). Returns `null` when no
 * meta `title` is found.
 */
function extractStoriesTitle(storiesPath) {
  const content = fs.readFileSync(storiesPath, 'utf8');

  // Locate the `const meta ... = {` object and brace-match its body so we
  // only read the meta-level `title`, not a `title` nested elsewhere.
  const metaMatch = content.match(/const\s+meta\b[^=]*=\s*\{/);
  if (!metaMatch) {
    return null;
  }
  const openIdx = content.indexOf('{', metaMatch.index);
  if (openIdx === -1) {
    return null;
  }
  let depth = 0;
  let closeIdx = -1;
  for (let i = openIdx; i < content.length; i++) {
    const ch = content[i];
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        closeIdx = i;
        break;
      }
    }
  }
  if (closeIdx === -1) {
    return null;
  }

  const body = content.slice(openIdx, closeIdx + 1);
  const titleMatch = body.match(/\btitle:\s*(['"])(.+?)\1/);
  return titleMatch ? titleMatch[2] : null;
}

// ────────────────────────────────────────────────────────────────────────────
//   Per-file check
// ────────────────────────────────────────────────────────────────────────────

function checkMdx(absPath) {
  const errors = [];
  const relPath = path.relative(repoRoot, absPath);
  const rules = classify(relPath);

  if (rules.genre === null) {
    // Out of scope (migration-guide, pattern-overview, etc.)
    return { relPath, skipped: true, errors };
  }

  const content = fs.readFileSync(absPath, 'utf8');

  // Check 1: Exactly one <Meta of={...} />
  const metaCount = countMetaOf(content);
  if (rules.requireMeta && metaCount === 0) {
    errors.push(
      `${relPath}: missing <Meta of={Stories} /> declaration (per-unit MDX must link to its stories module)`
    );
  } else if (metaCount > 1) {
    errors.push(
      `${relPath}: found ${metaCount} <Meta of={...} /> declarations (expected exactly one)`
    );
  }

  // Check 2: Canonical section order (genre-aware)
  const headings = extractH2Headings(content);
  const canonical = rules.canonicalSections;
  const allowedSet = new Set(canonical);
  const indexInCanonical = (h) => canonical.indexOf(h);
  let lastIndex = -1;
  for (const h of headings) {
    if (!allowedSet.has(h)) {
      errors.push(
        `${relPath}: unknown ## section "${h}" for ${rules.genre} (expected one of: ${canonical.join(', ')})`
      );
      continue;
    }
    const idx = indexInCanonical(h);
    if (idx < lastIndex) {
      const prev = headings[headings.indexOf(h) - 1];
      errors.push(
        `${relPath}: ## section "${h}" appears after "${prev}", which violates canonical order (expected order: ${canonical.filter((s) => headings.includes(s)).join(' → ')})`
      );
    }
    lastIndex = Math.max(lastIndex, idx);
  }

  // Check 5: Sentence-case ###/#### headings (component and internal genres
  // only; patterns and controllers have not been audited for this yet)
  if (rules.genre === 'component' || rules.genre === 'internal') {
    for (const h of extractSubHeadings(content)) {
      if (!isSentenceCase(h.text)) {
        errors.push(
          `${relPath}:${h.line}: heading "${h.text}" is not sentence case (capitalize only the first word, acronyms, and known proper nouns)`
        );
      }
    }
  }

  // Check 2a: <DocsFooter /> presence
  //
  // <DocsFooter /> is the shared block that renders the API table (for
  // components/patterns), Primary, Controls, and the Feedback link. A docs
  // page that omits it loses those surfaces. The check is a proxy for the
  // ticket's "<ApiTable /> and <Controls /> expected" requirement.
  if (rules.requireDocsFooter && !/<DocsFooter\s*\/?>/.test(content)) {
    errors.push(
      `${relPath}: missing <DocsFooter /> reference (renders ApiTable, Primary, Controls, and the Feedback link)`
    );
  }

  // Checks 3 & 4 require resolving the stories module
  const importInfo = parseStoriesImport(content);
  if (!importInfo) {
    if (rules.requireCanvasForTaggedStories && metaCount > 0) {
      errors.push(
        `${relPath}: <Meta of={...} /> is present but no \`import * as Stories from './stories/<unit>.stories'\` was found; cannot verify Canvas references`
      );
    }
    return { relPath, skipped: false, errors };
  }

  const storiesPath = resolveStoriesPath(absPath, importInfo.source);
  if (!storiesPath) {
    errors.push(
      `${relPath}: cannot resolve stories module \`${importInfo.source}\` referenced by the MDX import`
    );
    return { relPath, skipped: false, errors };
  }

  const stories = parseStoryTags(storiesPath);
  const canvasRefs = extractCanvasReferences(content, importInfo.binding);

  // Check 4: No broken story references
  for (const ref of canvasRefs) {
    if (!(ref in stories)) {
      errors.push(
        `${relPath}: <Canvas of={${importInfo.binding}.${ref}} /> references a story that does not exist in ${path.relative(repoRoot, storiesPath)}`
      );
    }
  }

  // Check 3: Every section-tagged story is surfaced via <Canvas>
  if (rules.requireCanvasForTaggedStories && rules.genre !== 'internal') {
    const canvasSet = new Set(canvasRefs);
    for (const [name, tags] of Object.entries(stories)) {
      const hasSectionTag = tags.some((t) => SECTION_TAGS.includes(t));
      if (!hasSectionTag) {
        continue;
      }
      if (!canvasSet.has(name)) {
        const sectionTag = tags.find((t) => SECTION_TAGS.includes(t));
        errors.push(
          `${relPath}: story \`${name}\` is tagged \`${sectionTag}\` in ${path.relative(repoRoot, storiesPath)} but has no <Canvas of={${importInfo.binding}.${name}} /> reference in the MDX`
        );
      }
    }
  }

  // Check 6: Sentence-case stories meta `title` (component and internal
  // genres only, matching Check 5's scope). The title is the sidebar node and
  // docs-page label; it is not a markdown heading, so Check 5 misses it. Each
  // `/`-separated segment is its own label and must be sentence case.
  if (rules.genre === 'component' || rules.genre === 'internal') {
    const title = extractStoriesTitle(storiesPath);
    if (title) {
      for (const segment of title.split('/')) {
        const label = segment.trim();
        if (label && !isSentenceCase(label)) {
          errors.push(
            `${path.relative(repoRoot, storiesPath)}: meta title segment "${label}" is not sentence case (capitalize only the first word, acronyms, and known proper nouns; component names are sentence case, e.g. 'Action button')`
          );
          break;
        }
      }
    }
  }

  return { relPath, skipped: false, errors };
}

// ────────────────────────────────────────────────────────────────────────────
//   Public API
// ────────────────────────────────────────────────────────────────────────────

// ────────────────────────────────────────────────────────────────────────────
//   Guide pages (warn-only)
// ────────────────────────────────────────────────────────────────────────────

const GUIDE_ROOTS = [
  'gen2/packages/swc/.storybook/learn-about-swc',
  'gen2/packages/swc/.storybook/guides',
  'gen2/packages/swc/.storybook/resources',
];

const GUIDE_PAGE_TYPES = ['tutorial', 'how-to', 'reference', 'explanation'];

/**
 * Warn when a guide page omits its page-type declaration or its closing
 * "Next step" link. Reference pages may omit the link per the guides standard.
 */
function checkGuidePage(absPath) {
  const warnings = [];
  const relPath = path.relative(repoRoot, absPath);
  const content = fs.readFileSync(absPath, 'utf8');

  const typeMatch = content.match(/\{\/\*\s*page-type:\s*([a-z-]+)\s*\*\/\}/);
  const pageType = typeMatch ? typeMatch[1] : null;
  if (!pageType) {
    warnings.push(
      `${relPath}: missing {/* page-type: ... */} declaration (expected one of: ${GUIDE_PAGE_TYPES.join(', ')})`
    );
  } else if (!GUIDE_PAGE_TYPES.includes(pageType)) {
    warnings.push(
      `${relPath}: unknown page-type "${pageType}" (expected one of: ${GUIDE_PAGE_TYPES.join(', ')})`
    );
  }

  const hasNextStep = /^## (Next step|Choose your path)$/m.test(content);
  if (pageType !== 'reference' && !hasNextStep) {
    warnings.push(
      `${relPath}: missing "## Next step" section with one link (reference pages may omit it)`
    );
  }

  return warnings;
}

export function validateDocsPages() {
  const errors = [];
  const warnings = [];
  const files = findMdxFiles();
  let checkedCount = 0;
  for (const file of files) {
    const result = checkMdx(file);
    if (result.skipped) {
      continue;
    }
    checkedCount++;
    errors.push(...result.errors);
  }

  const guideFiles = [];
  for (const root of GUIDE_ROOTS) {
    walk(path.join(repoRoot, root), (p) => p.endsWith('.mdx'), guideFiles);
  }
  for (const file of guideFiles.sort()) {
    warnings.push(...checkGuidePage(file));
  }

  return {
    errors,
    fileCount: checkedCount,
    warnings,
    guideFileCount: guideFiles.length,
  };
}

// ────────────────────────────────────────────────────────────────────────────
//   CLI entry point
// ────────────────────────────────────────────────────────────────────────────

const invokedDirectly =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  const { errors, fileCount, warnings, guideFileCount } = validateDocsPages();
  const RED = '\x1b[31m';
  const YELLOW = '\x1b[33m';
  const GREEN = '\x1b[32m';
  const RESET = '\x1b[0m';
  const BOLD = '\x1b[1m';

  console.log(`Checked ${fileCount} per-unit MDX file(s).`);
  console.log(`Checked ${guideFileCount} guide MDX file(s).`);
  if (warnings.length > 0) {
    for (const w of warnings) {
      console.log(`${YELLOW}⚠${RESET} ${w}`);
    }
    console.log('');
    console.log(
      `${YELLOW}${BOLD}${warnings.length} guide-page warning(s). Warnings do not fail the check.${RESET}`
    );
    console.log('');
  }
  if (errors.length > 0) {
    for (const e of errors) {
      console.log(`${RED}✖${RESET} ${e}`);
    }
    console.log('');
    console.log(
      `${RED}${BOLD}${errors.length} error(s) in per-unit MDX docs pages.${RESET}`
    );
    process.exit(1);
  } else {
    console.log(`${GREEN}${BOLD}All per-unit MDX docs pages pass.${RESET}`);
  }
}
