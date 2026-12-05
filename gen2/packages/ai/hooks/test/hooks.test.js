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

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const HOOKS_DIR = join(HERE, '..');
const FIXTURES = join(HERE, 'fixtures');
const SCRIPT = join(HOOKS_DIR, 'src', 'post-edit-validate.js');
const SKILLS_DIR = join(HOOKS_DIR, '..', 'skills');

const FAKE_LINT = join(FIXTURES, 'fake-swc-lint.js');
const FAKE_TEMPLATE_LINT = join(FIXTURES, 'fake-swc-lint-template.js');
const fixture = (name) => join(FIXTURES, name);

function runHook({ args = [], payload, lintModule = FAKE_LINT } = {}) {
  const env = { ...process.env };
  delete env.SWC_HOOK_LINT_MODULE;
  if (lintModule) {
    env.SWC_HOOK_LINT_MODULE = lintModule;
  }
  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: FIXTURES,
    env,
    encoding: 'utf8',
    input: payload === undefined ? '' : JSON.stringify(payload),
  });
  return {
    code: result.status,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  };
}

const claudePayload = (file, toolName = 'Edit') => ({
  session_id: 'test',
  hook_event_name: 'PostToolUse',
  cwd: FIXTURES,
  tool_name: toolName,
  tool_input: { file_path: file, old_string: 'a', new_string: 'b' },
  tool_response: { success: true },
});

const copilotPayload = (toolName, toolArgs) => ({
  sessionId: 'test',
  timestamp: Date.now(),
  cwd: FIXTURES,
  toolName,
  toolArgs,
  toolResult: { resultType: 'success', textResultForLlm: 'ok' },
});

describe('post-edit-validate hook', () => {
  it('ignores file types that it does not validate', () => {
    const { code, stdout } = runHook({ args: [fixture('notes.txt')] });
    assert.equal(code, 0);
    assert.equal(stdout, 'No Spectrum Web Components markup to validate.');
  });

  it('ignores supported files without swc-* or sp-* markup', () => {
    const { code, stdout } = runHook({
      payload: claudePayload(fixture('plain.html')),
    });
    assert.equal(code, 0);
    assert.equal(stdout, '');
  });

  it('ignores read-only tool calls', () => {
    const { code, stdout } = runHook({
      payload: claudePayload(fixture('invalid.html'), 'Read'),
    });
    assert.equal(code, 0);
    assert.equal(stdout, '');
  });

  it('blocks Claude Code with diagnostics for invalid markup', () => {
    const { code, stdout } = runHook({
      payload: claudePayload('invalid.html'),
    });
    assert.equal(code, 0);
    const output = JSON.parse(stdout);
    assert.equal(output.decision, 'block');
    assert.match(output.reason, /1 error\(s\)/);
    assert.match(output.reason, /invalid\.html:2:4 error swc\/no-unknown-tags/);
    assert.match(output.reason, /Fix: Did you mean <swc-button>\?/);
    assert.equal(output.hookSpecificOutput.hookEventName, 'PostToolUse');
    assert.equal(output.hookSpecificOutput.additionalContext, output.reason);
  });

  it('adds context without blocking when Claude Code gets only warnings', () => {
    const { code, stdout } = runHook({
      payload: claudePayload(fixture('warning.css'), 'Write'),
    });
    assert.equal(code, 0);
    const output = JSON.parse(stdout);
    assert.equal(output.decision, undefined);
    assert.match(
      output.hookSpecificOutput.additionalContext,
      /warning swc\/no-mod-css-var-on-gen2/
    );
  });

  it('returns additionalContext to GitHub Copilot CLI (toolArgs as JSON string)', () => {
    const { code, stdout } = runHook({
      payload: copilotPayload(
        'edit',
        JSON.stringify({ path: fixture('invalid.html'), old_str: 'a' })
      ),
    });
    assert.equal(code, 0);
    const output = JSON.parse(stdout);
    assert.deepEqual(Object.keys(output), ['additionalContext']);
    assert.match(output.additionalContext, /swc\/no-unknown-tags/);
  });

  it('finds the edited files in a GitHub Copilot CLI apply_patch call', () => {
    const patch = [
      '*** Begin Patch',
      '*** Update File: invalid.html',
      '@@',
      '-  <swc-button>',
      '+  <swc-buton>',
      '*** End Patch',
    ].join('\n');
    const { code, stdout } = runHook({
      payload: copilotPayload('apply_patch', patch),
    });
    assert.equal(code, 0);
    assert.match(JSON.parse(stdout).additionalContext, /swc\/no-unknown-tags/);
  });

  it('stays silent in hook mode when the markup is valid', () => {
    for (const payload of [
      claudePayload(fixture('valid.html'), 'Write'),
      copilotPayload('create', { path: fixture('valid.html') }),
    ]) {
      const { code, stdout, stderr } = runHook({ payload });
      assert.equal(code, 0);
      assert.equal(stdout, '');
      assert.equal(stderr, '');
    }
  });

  it('exits 1 with a text report in CLI mode when errors remain', () => {
    const { code, stdout } = runHook({
      args: [fixture('invalid.html'), fixture('valid.html')],
    });
    assert.equal(code, 1);
    assert.match(stdout, /^Spectrum Web Components validation/);
    assert.match(
      stdout,
      /error swc\/no-unknown-tags: Unknown element <swc-buton>\./
    );
    assert.match(stdout, /swc api\.validate/);
  });

  it('exits 0 in CLI mode when the markup is valid', () => {
    const { code, stdout } = runHook({ args: [fixture('valid.html')] });
    assert.equal(code, 0);
    assert.equal(stdout, 'No Spectrum Web Components issues in 1 file(s).');
  });

  it('falls back to validateTemplate and ESLint-style results', () => {
    const { code, stdout } = runHook({
      args: [fixture('invalid.html')],
      lintModule: FAKE_TEMPLATE_LINT,
    });
    assert.equal(code, 1);
    assert.match(stdout, /invalid\.html:2:4 error swc\/no-unknown-tags/);
  });

  it('does not block the agent when @adobe/swc-lint is not installed', () => {
    const missing = './does-not-exist/swc-lint.js';
    const hook = runHook({
      payload: claudePayload(fixture('invalid.html')),
      lintModule: missing,
    });
    assert.equal(hook.code, 0);
    assert.equal(hook.stdout, '');
    assert.match(hook.stderr, /@adobe\/swc-lint is not installed/);

    const cli = runHook({
      args: [fixture('invalid.html')],
      lintModule: missing,
    });
    assert.equal(cli.code, 2);
  });
});

describe('hook configurations', () => {
  it('Claude Code config runs the hook after Write, Edit, and MultiEdit', () => {
    const config = JSON.parse(
      readFileSync(
        join(HOOKS_DIR, 'configs', 'claude-code-settings.json'),
        'utf8'
      )
    );
    const [entry] = config.hooks.PostToolUse;
    assert.equal(entry.matcher, 'Write|Edit|MultiEdit');
    assert.match(
      entry.hooks[0].command,
      /post-edit-validate\.js" --format claude$/
    );
  });

  it('GitHub Copilot CLI config runs the hook after edit tools', () => {
    const config = JSON.parse(
      readFileSync(join(HOOKS_DIR, 'configs', 'copilot-hooks.json'), 'utf8')
    );
    assert.equal(config.version, 1);
    const [entry] = config.hooks.postToolUse;
    assert.equal(entry.type, 'command');
    assert.match('apply_patch', new RegExp(`^(?:${entry.matcher})$`));
    assert.match(entry.bash, /post-edit-validate\.js --format copilot$/);
    assert.match(entry.powershell, /post-edit-validate\.js --format copilot$/);
  });

  it('Cursor rule has front matter and runs the validator', () => {
    const rule = readFileSync(
      join(HOOKS_DIR, 'configs', 'cursor-rule.mdc'),
      'utf8'
    );
    const data = parseFrontMatter(rule);
    assert.ok(data.description);
    assert.match(data.globs, /\*\*\/\*\.html/);
    assert.equal(data.alwaysApply, 'false');
    assert.match(rule, /post-edit-validate\.js <file>/);
  });
});

// ---------------------------------------------------------------------------
// Consumer skills: scripts/generate-agent-skills.mjs resolves these {{TOKEN}}
// placeholders. A missing or misspelled token breaks the generated skill.
// ---------------------------------------------------------------------------

const SKILLS = {
  'spectrum-wc-skill': {
    name: 'spectrum-wc',
    tokens: [
      'GEN2_COMPONENT_NAMES',
      'GEN2_COMPONENT_LIST',
      'GEN2_PATTERN_NAMES',
      'GEN2_PATTERN_LIST',
    ],
  },
  'swc-skill': {
    name: 'spectrum-web-components',
    tokens: ['GUIDE_LIST', 'COMPONENT_NAMES', 'COMPONENT_LIST'],
  },
  'gen2-migration': {
    name: 'migrate-swc-gen1-to-gen2',
    tokens: [
      'MIGRATION_GUIDE_LIST',
      'MIGRATION_COMPONENT_NAMES',
      'MIGRATION_COMPONENT_LIST',
    ],
  },
};

const PLAYBOOKS = [
  'artifact.md',
  'integration.md',
  'doctor.md',
  'migration.md',
];

function parseScalar(raw, line) {
  if (raw.startsWith("'")) {
    assert.ok(
      raw.endsWith("'") && raw.length > 1,
      `unterminated quote: ${line}`
    );
    const inner = raw.slice(1, -1);
    assert.ok(
      !inner.replaceAll("''", '').includes("'"),
      `unescaped quote: ${line}`
    );
    return inner.replaceAll("''", "'");
  }
  if (raw.startsWith('"')) {
    assert.ok(
      raw.endsWith('"') && raw.length > 1,
      `unterminated quote: ${line}`
    );
    const inner = raw.slice(1, -1);
    assert.ok(!/(^|[^\\])"/.test(inner), `unescaped quote: ${line}`);
    return inner;
  }
  assert.ok(!/: |\s#/.test(raw), `ambiguous plain scalar: ${line}`);
  return raw;
}

/** Parses the flat YAML subset (with one level of nesting) that skills use. */
function parseFrontMatter(md) {
  const match = md.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, 'missing front matter delimited by ---');
  const data = {};
  let parent = null;
  for (const line of match[1].split('\n')) {
    if (!line.trim()) {
      continue;
    }
    const kv = line.match(/^( {2})?([A-Za-z][\w-]*):(?: (.+))?$/);
    assert.ok(kv, `invalid front matter line: ${line}`);
    const [, indent, key, raw] = kv;
    if (indent) {
      assert.ok(parent, `indented key without a parent map: ${line}`);
      assert.ok(raw !== undefined, `nested map is too deep: ${line}`);
      parent[key] = parseScalar(raw, line);
      continue;
    }
    assert.ok(!(key in data), `duplicate key: ${key}`);
    data[key] = raw === undefined ? {} : parseScalar(raw, line);
    parent = raw === undefined ? data[key] : null;
  }
  return data;
}

describe('consumer skills', () => {
  for (const [dir, { name, tokens }] of Object.entries(SKILLS)) {
    const skillPath = join(SKILLS_DIR, dir, 'SKILL.md');
    const md = readFileSync(skillPath, 'utf8');

    it(`${dir}/SKILL.md has valid front matter`, () => {
      const data = parseFrontMatter(md);
      assert.equal(data.name, name);
      assert.ok(data.description.length > 20, 'description is too short');
      assert.equal(data.license, 'Apache-2.0');
      assert.equal(data.metadata.author, 'Adobe');
    });

    it(`${dir}/SKILL.md keeps every generator placeholder`, () => {
      for (const token of tokens) {
        assert.ok(md.includes(`{{${token}}}`), `missing {{${token}}}`);
      }
      const used = [...md.matchAll(/\{\{([A-Z0-9_]+)\}\}/g)].map((m) => m[1]);
      assert.deepEqual(
        used.filter((token) => !tokens.includes(token)),
        [],
        'unknown placeholders are left unresolved by the generator'
      );
      assert.equal(
        md.replace(/\{\{[A-Z0-9_]+\}\}/g, '').match(/\{\{|\}\}/g),
        null,
        'malformed placeholder'
      );
    });
  }

  it('spectrum-wc SKILL.md has the operating rule, workflow, and gotchas', () => {
    const md = readFileSync(
      join(SKILLS_DIR, 'spectrum-wc-skill', 'SKILL.md'),
      'utf8'
    );
    assert.match(
      md,
      /Spectrum 2 owns the visual system\. The agent owns composition\./
    );
    for (const tool of [
      'examples.list',
      'api.get',
      'api.imports.get',
      'api.validate',
    ]) {
      assert.ok(
        md.includes(`swc ${tool}`),
        `workflow step is missing swc ${tool}`
      );
    }
    for (const gotcha of [
      '--mod-*',
      'accessible-label',
      'static-color',
      'onclick',
      'index.js',
    ]) {
      assert.ok(md.includes(gotcha), `gotcha is missing: ${gotcha}`);
    }
  });

  it('spectrum-wc SKILL.md links each task playbook, and each playbook exists', () => {
    const md = readFileSync(
      join(SKILLS_DIR, 'spectrum-wc-skill', 'SKILL.md'),
      'utf8'
    );
    for (const playbook of PLAYBOOKS) {
      assert.ok(
        md.includes(`](references/${playbook})`),
        `missing link to ${playbook}`
      );
      assert.ok(
        existsSync(
          join(SKILLS_DIR, 'spectrum-wc-skill', 'references', playbook)
        ),
        `missing references/${playbook}`
      );
    }
  });

  for (const playbook of PLAYBOOKS) {
    it(`references/${playbook} has no placeholders or broken relative links`, () => {
      const refsDir = join(SKILLS_DIR, 'spectrum-wc-skill', 'references');
      const md = readFileSync(join(refsDir, playbook), 'utf8');
      assert.match(md, /^# /);
      assert.equal(md.match(/\{\{|\}\}/g), null);
      for (const [, href] of md.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^(https?:|mailto:|#)/i.test(href)) {
          continue;
        }
        assert.ok(!/\/docs\//.test(href), `relative Storybook link: ${href}`);
        assert.ok(
          existsSync(join(refsDir, href.split('#')[0])),
          `broken link: ${href}`
        );
      }
    });
  }
});
