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
 * Checks the AI-facing outputs of scripts/generate-llms-txt.js and
 * scripts/generate-agent-skills.mjs (llms.txt, reference/*.md,
 * reference/guides/*.md, and .well-known/agent-skills/) against the gen2
 * Custom Elements Manifest and source tree.
 *
 * Both generators run once before the tests, so this needs the gen2 manifest
 * from `yarn build` (gen2/packages/swc/dist/custom-elements.json).
 *
 * Run: node --test scripts/test/generate-ai-outputs.test.mjs
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  renderStoryExamples,
  storyExampleKey,
  stripMdx,
} from '../generate-agent-skills.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SWC = join(ROOT, 'gen2/packages/swc');
const PUBLIC = join(SWC, 'public');
const CEM_PATH = join(SWC, 'dist/custom-elements.json');
const REFERENCE = join(PUBLIC, 'reference');
const SKILLS = join(PUBLIC, '.well-known/agent-skills');
const SKILL_REFS = join(SKILLS, 'spectrum-wc/references');
const SITE = 'https://spectrum-web-components.adobe.com';

const read = (path) => readFileSync(path, 'utf8');

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listFiles(join(dir, entry.name))
      : [join(dir, entry.name)]
  );
}

const markdownFiles = (dir) => listFiles(dir).filter((f) => f.endsWith('.md'));

/** Markdown with fenced code blocks removed, for prose-only assertions. */
const withoutFences = (markdown) => markdown.replace(/```[\s\S]*?```/g, '');

const htmlBlocks = (markdown) =>
  [...markdown.matchAll(/```html\n([\s\S]*?)```/g)].map((m) => m[1]);

const toSource = (specifier) =>
  join(
    SWC,
    specifier.replace('@adobe/spectrum-wc/', '').replace(/\.js$/, '.ts')
  );

const hasCem = existsSync(CEM_PATH);
const skip = hasCem
  ? false
  : 'gen2 CEM missing; run `yarn build` to create gen2/packages/swc/dist/custom-elements.json';

let cem;
let llmsTxt;

before(() => {
  if (!hasCem) {
    return;
  }
  for (const script of ['generate-llms-txt.js', 'generate-agent-skills.mjs']) {
    execFileSync(process.execPath, [join(ROOT, 'scripts', script)], {
      cwd: ROOT,
      stdio: 'pipe',
    });
  }
  cem = JSON.parse(read(CEM_PATH));
  llmsTxt = read(join(PUBLIC, 'llms.txt'));
});

/** Element index lines of llms.txt as { tag, url, description }. */
function llmsComponentLines() {
  return [
    ...llmsTxt.matchAll(/^- \[(swc-[\w-]+)\]\((\S+?)\)(?::\s*(.*))?$/gm),
  ].map(([, tag, url, description = '']) => ({ tag, url, description }));
}

describe('Bug 1: gen2 import paths register the element', { skip }, () => {
  test('reference imports use the registering <tag>.js, never index.js', () => {
    const refs = readdirSync(REFERENCE).filter((f) => f.startsWith('swc-'));
    assert.ok(refs.length > 30, `expected gen2 references, got ${refs.length}`);
    for (const file of refs) {
      const tag = file.replace(/\.md$/, '');
      const imports = [
        ...read(join(REFERENCE, file)).matchAll(
          /^import '(@adobe\/spectrum-wc\/[^']+)';$/gm
        ),
      ];
      assert.equal(imports.length, 1, `${file}: expected one import line`);
      const specifier = imports[0][1];
      assert.ok(!specifier.endsWith('/index.js'), `${file}: ${specifier}`);
      assert.ok(specifier.endsWith(`/${tag}.js`), `${file}: ${specifier}`);
      const source = toSource(specifier);
      assert.ok(
        existsSync(source),
        `${file}: missing ${relative(ROOT, source)}`
      );
      const sourceContent = read(source);
      assert.ok(
        new RegExp(`defineElement\\(\\s*['"]${tag}['"]`).test(sourceContent) ||
          (new RegExp(`['"]${tag}['"]\\s*:\\s*\\w+`).test(sourceContent) &&
            /\b\w+\.define\s*\(/.test(sourceContent)),
        `${relative(ROOT, source)} does not register <${tag}>`
      );
    }
  });

  test('components, patterns, and nested elements resolve to their folders', () => {
    const importOf = (tag) =>
      read(join(REFERENCE, `${tag}.md`)).match(/^import '([^']+)';$/m)?.[1];
    assert.equal(
      importOf('swc-button'),
      '@adobe/spectrum-wc/components/button/swc-button.js'
    );
    assert.equal(
      importOf('swc-tab'),
      '@adobe/spectrum-wc/components/tabs/swc-tab.js'
    );
    assert.equal(
      importOf('swc-suggestion-group'),
      '@adobe/spectrum-wc/patterns/ai-toolkit/suggestion/swc-suggestion-group.js'
    );
    assert.equal(
      importOf('swc-response-status-step'),
      '@adobe/spectrum-wc/patterns/ai-toolkit/response-status/response-status-step/swc-response-status-step.js'
    );
  });

  test('agent skill "Getting started" imports point at real files', () => {
    let checked = 0;
    for (const file of markdownFiles(SKILL_REFS)) {
      for (const [, specifier] of read(file).matchAll(
        /^import '(@adobe\/spectrum-wc\/(?:components|patterns)\/[^']+\.js)';$/gm
      )) {
        assert.ok(
          existsSync(toSource(specifier)),
          `${relative(SKILLS, file)}: ${specifier}`
        );
        checked++;
      }
    }
    assert.ok(checked > 30, `expected many imports, checked ${checked}`);
    assert.match(
      read(join(SKILL_REFS, 'patterns/ai-toolkit/suggestion-group.md')),
      /import '@adobe\/spectrum-wc\/patterns\/ai-toolkit\/suggestion\/swc-suggestion-group\.js';/
    );
  });
});

describe('Bug 2: type aliases are expanded from parsedType', { skip }, () => {
  const BUTTON_VARIANTS =
    "`'primary' \\| 'secondary' \\| 'accent' \\| 'negative'`";

  test('swc-button reference shows literal unions, not alias names', () => {
    const md = read(join(REFERENCE, 'swc-button.md'));
    assert.ok(md.includes(BUTTON_VARIANTS));
    assert.ok(md.includes("`'s' \\| 'm' \\| 'l' \\| 'xl'`"));
    assert.doesNotMatch(md, /`ButtonVariant`|`ElementSize`/);
  });

  test('swc-button skill reference shows literal unions, not alias names', () => {
    const md = read(join(SKILL_REFS, 'components/button.md'));
    assert.ok(md.includes(BUTTON_VARIANTS));
    assert.doesNotMatch(md, /`ButtonVariant`|`ElementSize`/);
  });

  test('no API table type cell uses an alias the CEM expands', () => {
    const aliasCells = new Set();
    for (const mod of cem.modules) {
      for (const decl of mod.declarations ?? []) {
        for (const entry of [
          ...(decl.attributes ?? []),
          ...(decl.members ?? []),
        ]) {
          const alias = entry.type?.text;
          // Named aliases (e.g. `ButtonVariant`, `ElementSize | undefined`)
          // that the CEM expands to a literal union in parsedType.
          if (
            /^[A-Z]\w*(?: \| undefined)?$/.test(alias ?? '') &&
            entry.parsedType?.text?.includes("'")
          ) {
            aliasCells.add(`| \`${alias.replace(/\|/g, '\\|')}\` |`);
          }
        }
      }
    }
    assert.ok(aliasCells.size > 0, 'expected type aliases in the CEM');
    const files = [
      ...readdirSync(REFERENCE)
        .filter((f) => f.startsWith('swc-'))
        .map((f) => join(REFERENCE, f)),
      ...markdownFiles(SKILL_REFS),
    ];
    for (const file of files) {
      for (const line of read(file).split('\n')) {
        if (!line.startsWith('|')) {
          continue;
        }
        const normalized = line.replace(/ {2,}/g, ' ');
        for (const cell of aliasCells) {
          assert.ok(
            !normalized.includes(cell),
            `${relative(PUBLIC, file)} shows unexpanded type: ${line.trim()}`
          );
        }
      }
    }
  });
});

describe('Bug 3: llms.txt links resolve to static Markdown', { skip }, () => {
  test('llms.txt has no Storybook SPA links or relative links', () => {
    assert.doesNotMatch(llmsTxt, /\?path=\/docs\//);
    for (const [, href] of llmsTxt.matchAll(/\]\(([^)]+)\)/g)) {
      assert.match(href, /^https:\/\//, `relative link in llms.txt: ${href}`);
    }
  });

  test('every guide link has a generated, clean Markdown file', () => {
    const guideLinks = [
      ...llmsTxt.matchAll(
        new RegExp(`\\(${SITE}/reference/guides/([\\w-]+)\\.md\\)`, 'g')
      ),
    ];
    assert.ok(guideLinks.length >= 15, `got ${guideLinks.length} guide links`);
    for (const [, slug] of guideLinks) {
      const file = join(REFERENCE, 'guides', `${slug}.md`);
      assert.ok(existsSync(file), `missing ${relative(ROOT, file)}`);
      const md = read(file);
      const prose = withoutFences(md);
      assert.match(md, /^# \S/m, `${slug}.md has no H1`);
      assert.doesNotMatch(prose, /^import\s/m, `${slug}.md keeps MDX imports`);
      assert.doesNotMatch(prose, /<Meta\b|<Canvas\b|<DocsHeader\b/, slug);
      assert.doesNotMatch(
        prose,
        /\]\((?:\.{1,2}\/)?(?:\?path=)?\/docs\//,
        `${slug}.md keeps a relative Storybook link`
      );
      assert.ok(prose.trim().length > 100, `${slug}.md is nearly empty`);
    }
    for (const heading of [
      '## Learn about SWC',
      '## Guides',
      '## More resources',
    ]) {
      assert.ok(llmsTxt.includes(heading), `llms.txt lacks ${heading}`);
    }
  });

  test('guide content survives conversion (get started, changelog)', () => {
    const getStarted = read(join(REFERENCE, 'guides/get-started.md'));
    assert.ok(getStarted.includes('npm install @adobe/spectrum-wc'));
    const changelog = read(join(REFERENCE, 'guides/changelog.md'));
    assert.match(changelog, /^## \d+\.\d+\.\d+/m, 'changelog body not inlined');
  });

  test('component links are canonical absolute reference URLs', () => {
    const lines = llmsComponentLines();
    assert.ok(lines.length > 30);
    for (const { tag, url } of lines) {
      assert.equal(url, `${SITE}/reference/${tag}.md`);
      assert.ok(existsSync(join(REFERENCE, `${tag}.md`)), `missing ${tag}.md`);
    }
  });

  test('llms.txt advertises agent skills and DESIGN.md', () => {
    assert.ok(llmsTxt.includes(`npx skills add ${SITE}`));
    assert.ok(llmsTxt.includes(`(${SITE}/DESIGN.md)`));
    assert.ok(
      llmsTxt.includes(`(${SITE}/.well-known/agent-skills/index.json)`)
    );
  });
});

describe('Bug 4: Storybook canvases become HTML examples', { skip }, () => {
  test('no generated file still says the example was omitted', () => {
    for (const file of [
      ...markdownFiles(SKILLS),
      ...markdownFiles(REFERENCE),
    ]) {
      assert.doesNotMatch(read(file), /Storybook example omitted/, file);
    }
  });

  test('skill button reference inlines copyable swc-button markup', () => {
    const blocks = htmlBlocks(read(join(SKILL_REFS, 'components/button.md')));
    assert.ok(blocks.length >= 5, `only ${blocks.length} html blocks`);
    const all = blocks.join('\n');
    assert.match(
      all,
      /<swc-button\b(?=[^>]*\bvariant="primary")(?=[^>]*\bfill-style="fill")(?=[^>]*\bsize="s")[^>]*>/
    );
    assert.match(all, /<swc-icon-add slot="icon"><\/swc-icon-add>/);
    assert.match(all, /accessible-label="Add"/);
  });

  test('most skill canvases render, and rendered HTML is clean', () => {
    const blocks = markdownFiles(SKILL_REFS).flatMap((f) =>
      htmlBlocks(read(f))
    );
    assert.ok(blocks.length > 200, `only ${blocks.length} html blocks`);
    for (const block of blocks) {
      assert.doesNotMatch(
        block,
        /\[object |="undefined"|>undefined<|="NaN"|Symbol\(/,
        block
      );
    }
  });

  test('component references include an Example section with the tag', () => {
    assert.match(
      read(join(REFERENCE, 'swc-button.md')),
      /## Example\n\n```html\n<swc-button variant="primary" fill-style="fill" size="m">Save<\/swc-button>\n```/
    );
    const withExamples = llmsComponentLines().filter(({ tag }) =>
      read(join(REFERENCE, `${tag}.md`)).includes('## Example')
    );
    assert.ok(withExamples.length > 30, `only ${withExamples.length} examples`);
    for (const { tag } of withExamples) {
      const [example] = htmlBlocks(read(join(REFERENCE, `${tag}.md`)));
      assert.ok(example.includes(`<${tag}`), `${tag} example lacks <${tag}>`);
    }
  });

  test('renderStoryExamples renders args, booleans, and skips unknown stories', async () => {
    const storiesPath = join(
      SWC,
      'components/button/stories/button.stories.ts'
    );
    const examples = await renderStoryExamples(
      [
        { storiesPath, exportName: 'Overview' },
        { storiesPath, exportName: 'States' },
        { storiesPath, exportName: 'DoesNotExist' },
      ],
      cem
    );
    assert.equal(
      examples.get(storyExampleKey(storiesPath, 'Overview')),
      '<swc-button variant="primary" fill-style="fill" size="m">Save</swc-button>'
    );
    const states = examples.get(storyExampleKey(storiesPath, 'States'));
    assert.match(states, /<swc-button[^>]*\sdisabled[\s>]/);
    assert.match(states, /<swc-button[^>]*\spending[\s>]/);
    assert.ok(!examples.has(storyExampleKey(storiesPath, 'DoesNotExist')));
  });

  test('stripMdx swaps a resolvable <Canvas> for HTML and drops the rest', () => {
    const mdxPath = join(SWC, 'components/button/button.mdx');
    const storiesPath = join(
      SWC,
      'components/button/stories/button.stories.ts'
    );
    const examples = new Map([
      [
        storyExampleKey(storiesPath, 'Sizes'),
        '<swc-button size="s">S</swc-button>',
      ],
    ]);
    const mdx = [
      "import * as ButtonStories from './stories/button.stories';",
      '',
      '## Sizes',
      '',
      '<Canvas of={ButtonStories.Sizes} />',
      '## Unknown',
      '',
      '<Canvas of={ButtonStories.Missing} />',
      'Done.',
    ].join('\n');
    const markdown = stripMdx(mdx, { mdxPath, examples });
    assert.ok(
      markdown.includes(
        '## Sizes\n\n```html\n<swc-button size="s">S</swc-button>\n```\n\n## Unknown'
      ),
      markdown
    );
    assert.ok(markdown.includes('## Unknown\n\nDone.'), markdown);
    assert.doesNotMatch(markdown, /Canvas|omitted|import /);
  });
});

describe(
  'Bug 5: descriptions, internal elements, events, duplicates',
  { skip },
  () => {
    test('internal-only elements are not published', () => {
      for (const tag of ['swc-pixel-loader', 'swc-opacity-checkerboard']) {
        assert.ok(!llmsTxt.includes(`[${tag}]`), `${tag} listed in llms.txt`);
        assert.ok(
          !existsSync(join(REFERENCE, `${tag}.md`)),
          `${tag}.md written`
        );
      }
    });

    test('every listed element has a description, with fallbacks', () => {
      const lines = llmsComponentLines();
      for (const { tag, description } of lines) {
        assert.ok(description.trim().length > 10, `${tag} has no description`);
      }
      const describe = (tag) =>
        lines.find((line) => line.tag === tag).description;
      assert.match(describe('swc-card'), /flexible container/);
      assert.match(describe('swc-illustrated-message'), /illustration/i);
    });

    test('every CEM event is listed, including swc-button click', () => {
      assert.match(
        read(join(REFERENCE, 'swc-button.md')),
        /## Events[\s\S]*\| `click` +\|/
      );
      for (const mod of cem.modules) {
        if (mod.path.startsWith('../')) {
          continue;
        }
        for (const decl of mod.declarations ?? []) {
          const file = join(REFERENCE, `${decl.tagName}.md`);
          if (!decl.customElement || !existsSync(file)) {
            continue;
          }
          const reference = read(file);
          for (const event of decl.events ?? []) {
            if (event.name) {
              assert.ok(
                reference.includes(`| \`${event.name}\``),
                `${decl.tagName}.md lacks event ${event.name}`
              );
            }
          }
        }
      }
    });

    test('the concrete element wins over its core base class', () => {
      const concrete = cem.modules
        .find((m) => m.path === 'components/color-loupe/ColorLoupe.ts')
        .declarations.find((d) => d.tagName === 'swc-color-loupe');
      const lead = concrete.description
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 60);
      assert.ok(read(join(REFERENCE, 'swc-color-loupe.md')).includes(lead));
    });

    test('skill docs do not repeat the subtitle as a second lead sentence', () => {
      const button = read(join(SKILL_REFS, 'components/button.md'));
      assert.equal(
        button.split('Buttons trigger actions when activated.').length - 1,
        1
      );
      for (const file of markdownFiles(SKILL_REFS)) {
        const [, first, second] = read(file)
          .split(/\n\s*\n/)
          .map((p) => p.replace(/\s+/g, ' ').trim());
        if (first && second && !first.startsWith('#')) {
          assert.ok(
            !second.startsWith(first),
            `${relative(SKILL_REFS, file)} repeats "${first}"`
          );
        }
      }
    });
  }
);

describe(
  'Competitor-parity AI docs improvements (scoped bundles, npm skills, decision tree, top-level AI nav)',
  { skip },
  () => {
    test('llms.txt promotes AI and tooling section and links scoped bundles', () => {
      assert.match(llmsTxt, /## AI and tooling/);
      assert.ok(
        llmsTxt.includes(
          `[Overview](${SITE}/reference/guides/ai-and-tooling-overview.md)`
        )
      );
      assert.ok(llmsTxt.includes(`${SITE}/llms-migration.txt`));
      assert.ok(llmsTxt.includes(`${SITE}/llms-ai-toolkit.txt`));
      assert.ok(
        llmsTxt.includes(
          './node_modules/@adobe/spectrum-wc/dist/skills/spectrum-wc'
        )
      );
    });

    test('llms-migration.txt bundles coexistence and per-component migration guides', () => {
      const migrationPath = join(PUBLIC, 'llms-migration.txt');
      assert.ok(existsSync(migrationPath), 'llms-migration.txt missing');
      const migrationTxt = read(migrationPath);
      assert.match(migrationTxt, /Gen 1 to Gen 2 Migration Context/);
      assert.match(migrationTxt, /swc-button/);
      assert.match(migrationTxt, /--swc-/);
      assert.doesNotMatch(migrationTxt, /<Meta\s/);
    });

    test('llms-ai-toolkit.txt bundles AI Toolkit overview and pattern APIs', () => {
      const toolkitPath = join(PUBLIC, 'llms-ai-toolkit.txt');
      assert.ok(existsSync(toolkitPath), 'llms-ai-toolkit.txt missing');
      const toolkitTxt = read(toolkitPath);
      assert.match(toolkitTxt, /AI Toolkit Pattern Context/);
      assert.match(toolkitTxt, /## swc-prompt-field/);
      assert.match(toolkitTxt, /## swc-conversation-thread/);
      assert.match(toolkitTxt, /## swc-response-status/);
      assert.match(toolkitTxt, /## swc-message-sources/);
    });

    test('choosing-components.md is bundled in spectrum-wc skill with Gen 2 boundaries', () => {
      const choosingPath = join(SKILL_REFS, 'choosing-components.md');
      assert.ok(existsSync(choosingPath), 'choosing-components.md missing');
      const content = read(choosingPath);
      assert.match(content, /Not yet in Gen 2/);
      assert.match(content, /<swc-button>/);
      assert.match(content, /<sp-dialog>/);
    });

    test('Gen 2 and migration skills are bundled inside @adobe/spectrum-wc/dist/skills/', () => {
      const npmSkillsDir = join(SWC, 'dist/skills');
      assert.ok(
        existsSync(join(npmSkillsDir, 'spectrum-wc/SKILL.md')),
        'dist/skills/spectrum-wc/SKILL.md missing'
      );
      assert.ok(
        existsSync(
          join(npmSkillsDir, 'spectrum-wc/references/choosing-components.md')
        ),
        'dist/skills/spectrum-wc/references/choosing-components.md missing'
      );
      assert.ok(
        existsSync(join(npmSkillsDir, 'migrate-swc-gen1-to-gen2/SKILL.md')),
        'dist/skills/migrate-swc-gen1-to-gen2/SKILL.md missing'
      );
    });
  }
);
