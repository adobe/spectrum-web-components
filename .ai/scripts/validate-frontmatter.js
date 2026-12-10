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
 * Validates `.ai/` instruction and skill frontmatter against the canonical schema, so
 * every generated Copilot, Claude, and Cursor file loads the way the source intends.
 *
 * Instructions (`.ai/rules/*.md` and `.ai/memory/*.md`):
 *   - `description` (required, a plain one-line YAML value so Cursor parses it) and `paths`
 *     (required, quoted YAML list); optional `excludeAgent`
 *   - no `globs`, `alwaysApply`, `applyTo`, or `name`
 *   - every `paths` glob matches at least one tracked file (GitHub `applyTo` semantics)
 *   - warns above 12 KB, which dilutes always-loaded context
 *
 * Skills (`.ai/skills/<name>/SKILL.md`):
 *   - one level deep, `name` equals the directory, lowercase with single hyphens, 64 max
 *   - `description` of 1 to 1,024 decoded characters that says when to use the skill
 *   - no rule-style keys; `allowed-tools` never pre-approves `shell`, `bash`, or `*`
 *
 * Also: unique names, no hand-authored files in generated folders, and a warning for
 * tool-specific wording (Claude, Cursor, .mdc) in tool-agnostic sources.
 *
 * Lessons and rules:
 *   - a list item marked `<!-- enforcedBy: <check> -->` names a check that exists: a tracked
 *     path (optionally `path#text` that the file contains), `yarn <script>`,
 *     `eslint:<rule>`, or `stylelint:<rule>` (error). `sync.js` drops these items from the
 *     generated copies.
 *   - a rule that points to `.ai/skills/<name>/SKILL.md` names a skill that exists (error)
 *   - a rule whose body excludes a file name (for example "excluding any
 *     `migration-guide.mdx`") while its `paths` match that file is reported (warning)
 *   - gen2 MDX and stories files that no rule covers are reported (warning)
 *
 * Only git-tracked files are checked (staged new files count), so untracked or ignored
 * local files, such as tool caches and handoff notes, never fail the run.
 *
 * Returns { errors, warnings, fileCount } for integration with validate.js.
 */

import { readFileSync } from 'fs';
import path from 'path';
import { parse as parseYaml } from 'yaml';

import {
  AI_DIR,
  assertGlobSemantics,
  codePointLength,
  EXCLUDE_AGENT_VALUES,
  GENERATED_MARKER,
  INSTRUCTION_KEYS,
  isTracked,
  listInstructionSources,
  listSkills,
  matchesGlob,
  readMarkdown,
  REJECTED_INSTRUCTION_KEYS,
  REJECTED_SKILL_KEYS,
  rel,
  ROOT,
  SKILL_KEYS,
  trackedFiles,
  trackedFilesOnDisk,
} from './ai-files.js';

/**
 * Skill layout problems (nesting, a name that differs from its directory, rule-style keys)
 * are errors now that every skill is normalized.
 */
const STRICT_SKILL_LAYOUT = true;

const INSTRUCTION_SIZE_WARNING = 12 * 1024;
const SKILL_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const WHEN_TO_USE = /\b(use|when|whenever|before|after|trigger)\b/i;
const TOOL_WORDING = /\bClaude\b|\bCursor\b|\.mdc\b/;
const TOOL_WORDING_ALLOWLIST = [
  // Adapter documentation has to name the tools it adapts to.
  /^\.ai\/README\.md$/,
  // Model-comparison evals record which model produced each result.
  /^\.ai\/skills\/session-handoff\/evals\//,
];
const FORBIDDEN_ALLOWED_TOOLS = /^(shell|bash|\*)(\(|$)/i;

/**
 * Cursor's frontmatter is written unquoted (see sync.js), so the collapsed description
 * must parse back to itself as a plain YAML scalar.
 */
function isPlainYamlScalar(description) {
  const value = description.replace(/\s+/g, ' ').trim();
  try {
    return parseYaml(`description: ${value}`)?.description === value;
  } catch {
    return false;
  }
}

function validateInstruction(source, errors, warnings) {
  const where = source.rel;
  if (source.error) {
    errors.push(`${where}: ${source.error}`);
    return;
  }
  if (!source.data) {
    errors.push(`${where}: missing frontmatter (description, paths)`);
    return;
  }
  const data = source.data;

  for (const key of Object.keys(data)) {
    if (REJECTED_INSTRUCTION_KEYS[key]) {
      errors.push(
        `${where}: \`${key}\` isn't allowed; ${REJECTED_INSTRUCTION_KEYS[key]}`
      );
    } else if (!INSTRUCTION_KEYS.has(key)) {
      errors.push(`${where}: unknown frontmatter key \`${key}\``);
    }
  }

  if (typeof data.description !== 'string' || !data.description.trim()) {
    errors.push(`${where}: \`description\` must be a non-empty string`);
  } else if (!isPlainYamlScalar(data.description)) {
    errors.push(
      `${where}: \`description\` must stay a plain YAML value on one line for Cursor; avoid \`: \`, \` #\`, and leading quotes or YAML symbols`
    );
  }

  if (
    !Array.isArray(data.paths) ||
    data.paths.length === 0 ||
    !data.paths.every((p) => typeof p === 'string' && p.trim())
  ) {
    errors.push(
      `${where}: \`paths\` must be a non-empty list of quoted glob strings`
    );
  } else {
    const files = trackedFiles();
    for (const pattern of data.paths) {
      if (pattern.includes(',')) {
        errors.push(
          `${where}: glob '${pattern}' contains a comma; list each glob separately`
        );
        continue;
      }
      if (!files.some((f) => matchesGlob(f, pattern))) {
        errors.push(
          `${where}: glob '${pattern}' matches no tracked file (\`*\` stays in one directory; use \`**/\` to recurse)`
        );
      }
    }
  }

  if (
    data.excludeAgent !== undefined &&
    !EXCLUDE_AGENT_VALUES.has(data.excludeAgent)
  ) {
    errors.push(
      `${where}: \`excludeAgent\` must be one of ${[...EXCLUDE_AGENT_VALUES].join(', ')}`
    );
  }

  const bytes = Buffer.byteLength(source.source);
  if (bytes > INSTRUCTION_SIZE_WARNING) {
    warnings.push(
      `${where}: ${Math.round(bytes / 1024)} KB loads with every matching file; move long procedures into a skill`
    );
  }
}

function validateSkill(skill, errors, warnings) {
  const where = skill.rel;
  const layout = STRICT_SKILL_LAYOUT ? errors : warnings;

  if (skill.error || !skill.data) {
    errors.push(`${where}: ${skill.error ?? 'missing frontmatter'}`);
    return;
  }
  const { name, description } = skill.data;

  if (skill.depth !== 1) {
    layout.push(
      `${where}: skills must be one level deep (.ai/skills/<name>/SKILL.md)`
    );
  }

  if (typeof name !== 'string' || !name) {
    errors.push(`${where}: \`name\` is required`);
  } else {
    if (!SKILL_NAME.test(name) || name.length > 64) {
      errors.push(
        `${where}: \`name\` '${name}' must be lowercase letters, digits, and single hyphens, 64 characters max`
      );
    }
    if (name !== skill.dirName) {
      layout.push(
        `${where}: \`name\` '${name}' must match its directory '${skill.dirName}' (VS Code skips mismatched skills)`
      );
    }
  }

  if (typeof description !== 'string' || !description.trim()) {
    errors.push(`${where}: \`description\` is required`);
  } else {
    const length = codePointLength(description);
    if (length > 1024) {
      errors.push(
        `${where}: \`description\` is ${length} characters; Copilot rejects more than 1,024`
      );
    }
    if (!WHEN_TO_USE.test(description)) {
      warnings.push(
        `${where}: \`description\` should say when to use the skill`
      );
    }
  }

  for (const key of Object.keys(skill.data)) {
    if (REJECTED_SKILL_KEYS[key]) {
      layout.push(
        `${where}: \`${key}\` isn't a skill key; ${REJECTED_SKILL_KEYS[key]}`
      );
    } else if (!SKILL_KEYS.has(key)) {
      warnings.push(`${where}: unknown skill frontmatter key \`${key}\``);
    }
  }

  const tools = skill.data['allowed-tools'];
  const toolList = Array.isArray(tools)
    ? tools
    : typeof tools === 'string'
      ? tools.split(/[\s,]+/)
      : [];
  for (const tool of toolList.filter(Boolean)) {
    if (FORBIDDEN_ALLOWED_TOOLS.test(tool.trim())) {
      errors.push(
        `${where}: \`allowed-tools\` must not pre-approve '${tool.trim()}'`
      );
    }
  }
}

function validateUniqueness(sources, skills, errors) {
  const skillNames = new Map();
  for (const skill of skills) {
    const name = skill.data?.name;
    if (!name) {
      continue;
    }
    if (skillNames.has(name)) {
      errors.push(
        `${skill.rel}: skill name '${name}' is already used by ${skillNames.get(name)}`
      );
    } else {
      skillNames.set(name, skill.rel);
    }
  }

  const targets = new Map();
  for (const source of sources) {
    if (targets.has(source.target)) {
      errors.push(
        `${source.rel}: generates '${source.target}', which ${targets.get(source.target)} also generates`
      );
    }
    targets.set(source.target, source.rel);
    // A rule may share a skill's name only when it points to that skill.
    if (
      skillNames.has(source.name) &&
      !source.body.includes(`skills/${source.name}/SKILL.md`)
    ) {
      errors.push(
        `${source.rel}: shares the name '${source.name}' with a skill but doesn't link to .ai/skills/${source.name}/SKILL.md`
      );
    }
  }

  // Generated folders hold only generated files. Untracked local files, such as tool
  // caches, are skipped because they never reach the repository.
  for (const dir of [
    '.github/instructions',
    '.cursor/rules',
    '.claude/rules',
  ]) {
    const inDir = (f) => path.posix.dirname(f) === dir;
    for (const file of trackedFilesOnDisk(inDir)) {
      let text = '';
      try {
        text = readFileSync(file, 'utf8');
      } catch {
        continue;
      }
      if (!text.includes(GENERATED_MARKER)) {
        errors.push(
          `${rel(file)}: hand-authored file in a generated folder; add it to .ai/ instead`
        );
      }
    }
  }
}

function validateToolWording(files, warnings) {
  for (const file of files) {
    if (TOOL_WORDING_ALLOWLIST.some((re) => re.test(file.rel))) {
      continue;
    }
    let inFence = false;
    const lines = [];
    file.body.split('\n').forEach((line, i) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return;
      }
      if (!inFence && TOOL_WORDING.test(line)) {
        lines.push(i + 1);
      }
    });
    if (lines.length) {
      warnings.push(
        `${file.rel}: tool-specific wording (Claude, Cursor, .mdc) in a tool-agnostic source, body line(s) ${lines.join(', ')}`
      );
    }
  }
}

const ENFORCED_BY = /<!--\s*enforcedBy:\s*(.+?)\s*-->/;

/**
 * Check one `enforcedBy` reference. `repo` has `files` (Set of tracked paths), `scripts`
 * (Set of script names), and `read(rel)`. Returns an error message or `null`.
 */
export function checkEnforcedByRef(ref, repo) {
  const yarn = ref.match(/^yarn\s+(\S+)$/);
  if (yarn) {
    return repo.scripts.has(yarn[1])
      ? null
      : `script '${yarn[1]}' doesn't exist`;
  }
  const lint = ref.match(/^(eslint|stylelint):(\S+)$/);
  if (lint) {
    const config =
      lint[1] === 'eslint' ? 'eslint.config.js' : 'stylelint.config.js';
    const haystack = [...repo.files]
      .filter(
        (f) =>
          f === config || (f.startsWith('linters/') && /\.[cm]?js$/.test(f))
      )
      .map((f) => repo.read(f) ?? '')
      .join('\n');
    return haystack.includes(lint[2])
      ? null
      : `${lint[1]} rule '${lint[2]}' isn't configured in ${config} or linters/`;
  }
  const [file, needle] = ref.split('#');
  if (!repo.files.has(file)) {
    return `'${file}' isn't a tracked file`;
  }
  if (needle && !(repo.read(file) ?? '').includes(needle)) {
    return `'${file}' doesn't contain '${needle}'`;
  }
  return null;
}

/** Every `enforcedBy` marker in a body. Returns `[{ line, refs }]`. */
export function enforcedByMarkers(body) {
  const markers = [];
  body.split('\n').forEach((text, index) => {
    const m = text.match(ENFORCED_BY);
    if (m) {
      markers.push({
        line: index + 1,
        listItem: /^\s*[-*+]\s/.test(text),
        refs: m[1]
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean),
      });
    }
  });
  return markers;
}

function validateEnforcedBy(sources, errors) {
  const files = new Set(trackedFiles());
  const scripts = new Set();
  for (const manifest of trackedFiles().filter((f) =>
    f.endsWith('package.json')
  )) {
    try {
      const data = JSON.parse(readFileSync(path.join(ROOT, manifest), 'utf8'));
      Object.keys(data.scripts ?? {}).forEach((name) => scripts.add(name));
    } catch {
      // Unreadable manifests are reported by other tools.
    }
  }
  const read = (rel) => {
    try {
      return readFileSync(path.join(ROOT, rel), 'utf8');
    } catch {
      return null;
    }
  };
  const repo = { files, scripts, read };
  for (const source of sources) {
    const offset =
      source.source.split('\n').length - source.body.split('\n').length;
    for (const marker of enforcedByMarkers(source.body)) {
      const where = `${source.rel}:${marker.line + offset}`;
      if (!marker.listItem) {
        errors.push(
          `${where}: \`enforcedBy\` belongs at the end of a list item's first line`
        );
      }
      if (!marker.refs.length) {
        errors.push(`${where}: \`enforcedBy\` needs a check`);
      }
      for (const ref of marker.refs) {
        const problem = checkEnforcedByRef(ref, repo);
        if (problem) {
          errors.push(`${where}: \`enforcedBy: ${ref}\`: ${problem}`);
        }
      }
    }
  }
}

/** Skill pointers (`skills/<name>/SKILL.md`) in rule bodies must name an existing skill. */
function validateSkillPointers(sources, skills, errors) {
  const names = new Set(skills.map((s) => s.dirName));
  for (const source of sources.filter((s) => s.kind === 'rule')) {
    for (const m of source.body.matchAll(/skills\/([a-z0-9-]+)\/SKILL\.md/g)) {
      if (!names.has(m[1])) {
        errors.push(
          `${source.rel}: points to .ai/skills/${m[1]}/SKILL.md, which doesn't exist`
        );
      }
    }
  }
}

/**
 * Over-match: a rule that says it excludes `<file name>` while its `paths` match such a file.
 * Coverage: gen2 MDX and stories files that no genre-specific `paths` glob matches.
 */
export function globCoverage(sources, files) {
  const warnings = [];
  for (const source of sources) {
    const matched = files.filter((f) =>
      source.data.paths.some((glob) => matchesGlob(f, glob))
    );
    for (const m of source.body.matchAll(
      /\b(?:excluding|except|doesn't apply to|does not apply to)\s+(?:any\s+|the\s+)?`([\w.-]+\.[a-z]+)`/gi
    )) {
      const name = m[1];
      const hits = matched.filter(
        (f) => path.posix.basename(f) === name || matchesGlob(f, `**/${name}`)
      );
      if (hits.length) {
        warnings.push(
          `${source.rel}: \`paths\` match ${hits.length} \`${name}\` file(s), which the body excludes (for example ${hits[0]}); narrow the globs`
        );
      }
    }
  }
  const genre = files.filter(
    (f) =>
      f.startsWith('gen2/packages/') &&
      (f.endsWith('.mdx') || f.endsWith('.stories.ts'))
  );
  // Repository-wide globs (`**`, `**/*.mdx`) carry general guidance, not genre guidance.
  const uncovered = genre.filter(
    (f) =>
      !sources.some((s) =>
        s.data.paths.some(
          (glob) => !glob.startsWith('**') && matchesGlob(f, glob)
        )
      )
  );
  if (uncovered.length) {
    warnings.push(
      `${uncovered.length} gen2 MDX or stories file(s) match no rule, for example ${uncovered.slice(0, 3).join(', ')}`
    );
  }
  return warnings;
}

export function validateFrontmatter() {
  const errors = [...assertGlobSemantics()];
  const warnings = [];

  const sources = listInstructionSources().filter((s) => isTracked(s.file));
  const skills = listSkills().filter((s) => isTracked(s.file));

  sources.forEach((s) => validateInstruction(s, errors, warnings));
  skills.forEach((s) => validateSkill(s, errors, warnings));
  validateUniqueness(
    sources.filter((s) => s.data && !s.error),
    skills,
    errors
  );

  const valid = sources.filter(
    (s) => s.data && !s.error && Array.isArray(s.data.paths)
  );
  validateEnforcedBy(valid, errors);
  validateSkillPointers(valid, skills, errors);
  warnings.push(...globCoverage(valid, trackedFiles()));

  const agents = trackedFilesOnDisk(
    (f) => path.posix.basename(f) === 'AGENTS.md'
  ).map(readMarkdown);

  const skillDirs = skills.map((skill) => `${rel(path.dirname(skill.file))}/`);
  const skillSupport = trackedFilesOnDisk(
    (f) =>
      f.endsWith('.md') &&
      path.posix.basename(f) !== 'SKILL.md' &&
      skillDirs.some((dir) => f.startsWith(dir))
  ).map(readMarkdown);

  const aiDocs = trackedFilesOnDisk(
    (f) => path.posix.dirname(f) === rel(AI_DIR) && f.endsWith('.md')
  ).map(readMarkdown);

  validateToolWording(
    [...sources, ...skills, ...skillSupport, ...agents, ...aiDocs],
    warnings
  );

  return {
    errors,
    warnings,
    fileCount: sources.length + skills.length,
  };
}
