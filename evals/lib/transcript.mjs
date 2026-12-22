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
 * Transcript normalization. Each agent CLI logs tool calls in its own format; the
 * graders read one shape:
 *
 *   { kind: 'read' | 'edit' | 'skill' | 'shell' | 'search' | 'message' | 'other',
 *     tool, path?, paths?, skill?, command?, text? }
 *
 * `read` events that open a `SKILL.md` also count as skill loads.
 */

const SKILL_PATH =
  /(?:^|\/)(?:\.ai|\.claude|\.cursor|\.github)\/skills\/([^/]+)\/SKILL\.md\b/;

/**
 * @typedef {{ kind: string, tool?: string, path?: string, paths?: string[], skill?: string, command?: string, writes?: boolean, text?: string }} TranscriptEvent
 * @typedef {{ events: TranscriptEvent[], finalText: string, usage: Record<string, any> }} Transcript
 */

/**
 * Turns an absolute path inside the worktree into a repository-relative one.
 *
 * @param {string | undefined} file - Path from a tool call.
 * @param {string} [root] - Worktree root.
 * @returns {string | undefined} The relative path.
 */
export function relativize(file, root) {
  if (!file || typeof file !== 'string') {
    return file;
  }
  if (root && file.startsWith(root + '/')) {
    return file.slice(root.length + 1);
  }
  return file.replace(/^\.\//, '');
}

/**
 * The skill a path or shell command reads, if any.
 *
 * @param {string | undefined} text - A path or a command line.
 * @returns {string | null} The skill name.
 */
export function skillFromPath(text) {
  const match = text ? SKILL_PATH.exec(text) : null;
  return match ? match[1] : null;
}

function readEvent(tool, file, root) {
  const rel = relativize(file, root);
  const skill = skillFromPath(rel);
  return skill
    ? { kind: 'skill', tool, path: rel, skill }
    : { kind: 'read', tool, path: rel };
}

/**
 * Whether a shell command writes files: a redirect, or a tool that edits in
 * place. Redirects to `/dev/` and `/tmp/` don't count. A script that writes
 * (`python`, `node`) isn't detected.
 *
 * @param {string} command - Command line.
 * @returns {boolean} The verdict.
 */
export function shellWrites(command) {
  // A `>` inside a heredoc body or quotes is text, not a redirect.
  const bare = command
    .replace(/<<-?\s*(['"]?)(\w+)\1(.*)\n[\s\S]*?^\s*\2$/gm, ' $3')
    .replace(/'[^']*'|"[^"]*"/g, 'q');
  return (
    /(?<![-=<>])>{1,2}(?!&)\s*(?!\/(?:dev|tmp)\/)[^\s>&=]/.test(bare) ||
    /\b(?:sed|perl)\s+(?:-\S+\s+)*-\w*i/.test(bare) ||
    /\b(?:tee|git\s+apply|patch)\s(?![^;&|\n]*--(?:check|stat|numstat|summary|dry-run)\b)/.test(
      bare
    )
  );
}

/**
 * The events in one shell command. A command that reads a skill can also write
 * files before or after the read, so the order stays visible.
 */
function shellEvents(tool, command) {
  const match = SKILL_PATH.exec(command);
  if (!match || !/\b(cat|sed|head|less|bat|nl|awk)\b/.test(command)) {
    return [{ kind: 'shell', tool, command, writes: shellWrites(command) }];
  }
  const write = (part) =>
    shellWrites(part) ? [{ kind: 'shell', tool, command, writes: true }] : [];
  const end = match.index + match[0].length;
  return [
    ...write(command.slice(0, match.index)),
    { kind: 'skill', tool, command, skill: match[1] },
    ...write(command.slice(end).replace(/^['"]/, '')),
  ];
}

/**
 * Paths that an `apply_patch` payload adds, updates, or deletes.
 *
 * @param {string} patch - Patch text.
 * @returns {string[]} File paths.
 */
export function patchPaths(patch) {
  return [
    ...String(patch).matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm),
  ].map((m) => m[1].trim());
}

function parseLines(text) {
  const out = [];
  for (const line of String(text).split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) {
      continue;
    }
    try {
      out.push(JSON.parse(trimmed));
    } catch {
      // A partial line from a killed process: skip it.
    }
  }
  return out;
}

/**
 * Parses Copilot CLI `--output-format json` output (JSONL).
 *
 * @param {string} text - JSONL output.
 * @param {string} [root] - Worktree root.
 * @returns {Transcript} The transcript.
 */
export function parseCopilot(text, root) {
  const events = [];
  let finalText = '';
  const usage = {};
  for (const line of parseLines(text)) {
    if (line.type === 'assistant.message') {
      const data = line.data ?? {};
      if (data.content) {
        events.push({ kind: 'message', text: data.content });
        finalText = data.content;
      }
      for (const request of data.toolRequests ?? []) {
        events.push(
          ...[copilotTool(request.name, request.arguments, root)].flat()
        );
      }
    } else if (line.type === 'result') {
      Object.assign(usage, line.usage ?? {}, { exitCode: line.exitCode });
    }
  }
  return { events, finalText, usage };
}

function copilotTool(name, args, root) {
  const a = typeof args === 'string' ? { input: args } : (args ?? {});
  switch (name) {
    case 'view':
    case 'read':
    case 'read_file':
      return readEvent(name, a.path ?? a.file_path, root);
    case 'apply_patch': {
      const paths = patchPaths(a.input ?? a.patch ?? '').map((p) =>
        relativize(p, root)
      );
      return { kind: 'edit', tool: name, path: paths[0], paths };
    }
    case 'edit':
    case 'create':
    case 'write':
    case 'str_replace_editor':
      return { kind: 'edit', tool: name, path: relativize(a.path, root) };
    case 'bash':
    case 'shell':
      return shellEvents(name, a.command ?? '');
    case 'skill':
      return { kind: 'skill', tool: name, skill: a.skill ?? a.name };
    case 'grep':
    case 'glob':
    case 'rg':
      return { kind: 'search', tool: name };
    default:
      return { kind: 'other', tool: name };
  }
}

/**
 * Parses Claude Code `--output-format stream-json` output.
 *
 * @param {string} text - JSONL output.
 * @param {string} [root] - Worktree root.
 * @returns {Transcript} The transcript.
 */
export function parseClaude(text, root) {
  const events = [];
  let finalText = '';
  const usage = {};
  for (const line of parseLines(text)) {
    if (line.type === 'assistant') {
      for (const block of line.message?.content ?? []) {
        if (block.type === 'text' && block.text) {
          events.push({ kind: 'message', text: block.text });
          finalText = block.text;
        } else if (block.type === 'tool_use') {
          events.push(
            ...[claudeTool(block.name, block.input ?? {}, root)].flat()
          );
        }
      }
    } else if (line.type === 'result') {
      if (line.result) {
        finalText = line.result;
      }
      Object.assign(usage, {
        costUsd: line.total_cost_usd,
        durationMs: line.duration_ms,
        turns: line.num_turns,
        tokens: line.usage,
      });
    }
  }
  return { events, finalText, usage };
}

function claudeTool(name, input, root) {
  switch (name) {
    case 'Read':
      return readEvent(name, input.file_path, root);
    case 'Edit':
    case 'MultiEdit':
    case 'Write':
    case 'NotebookEdit':
      return {
        kind: 'edit',
        tool: name,
        path: relativize(input.file_path ?? input.notebook_path, root),
      };
    case 'Bash':
      return shellEvents(name, input.command ?? '');
    case 'Skill':
      return { kind: 'skill', tool: name, skill: input.skill ?? input.command };
    case 'Grep':
    case 'Glob':
      return { kind: 'search', tool: name };
    default:
      return { kind: 'other', tool: name };
  }
}

/**
 * Parses Cursor CLI (`cursor-agent -p --output-format stream-json`) output.
 *
 * @param {string} text - JSONL output.
 * @param {string} [root] - Worktree root.
 * @returns {Transcript} The transcript.
 */
export function parseCursor(text, root) {
  const events = [];
  let finalText = '';
  const usage = {};
  for (const line of parseLines(text)) {
    if (line.type === 'assistant') {
      for (const block of line.message?.content ?? []) {
        if (block.type === 'text' && block.text) {
          events.push({ kind: 'message', text: block.text });
          finalText = block.text;
        }
      }
    } else if (line.type === 'tool_call' && line.subtype === 'started') {
      const call = line.tool_call ?? {};
      const [key] = Object.keys(call);
      const args = call[key]?.args ?? {};
      if (/^read/.test(key)) {
        events.push(readEvent(key, args.path, root));
      } else if (/^(edit|write|delete)/.test(key)) {
        events.push({
          kind: 'edit',
          tool: key,
          path: relativize(args.path, root),
        });
      } else if (/^shell/.test(key)) {
        events.push(...shellEvents(key, args.command ?? ''));
      } else {
        events.push({ kind: 'other', tool: key });
      }
    } else if (line.type === 'result') {
      if (line.result) {
        finalText = line.result;
      }
      Object.assign(usage, { durationMs: line.duration_ms });
    }
  }
  return { events, finalText, usage };
}

/**
 * Whether an event changes files, with an edit tool or in the shell.
 *
 * @param {TranscriptEvent} entry - Transcript event.
 * @returns {boolean} The verdict.
 */
export function isEdit(entry) {
  return entry.kind === 'edit' || entry.writes === true;
}

/**
 * The index of the first edit event, or `-1`.
 *
 * @param {TranscriptEvent[]} events - Transcript events.
 * @returns {number} Index.
 */
export function firstEditIndex(events) {
  return events.findIndex(isEdit);
}

/**
 * Skills loaded in the transcript, in order, without duplicates.
 *
 * @param {TranscriptEvent[]} events - Transcript events.
 * @returns {string[]} Skill names.
 */
export function skillsLoaded(events) {
  return [
    ...new Set(
      events
        .filter((entry) => entry.kind === 'skill')
        .map((entry) => entry.skill)
    ),
  ];
}

/**
 * Whether the agent loaded `skill` before its first edit. A run without edits
 * passes when it loaded the skill at all.
 *
 * @param {TranscriptEvent[]} events - Transcript events.
 * @param {string} skill - Skill name.
 * @returns {boolean} The verdict.
 */
export function skillReadBeforeEdit(events, skill) {
  const load = events.findIndex(
    (entry) => entry.kind === 'skill' && entry.skill === skill
  );
  if (load === -1) {
    return false;
  }
  const edit = firstEditIndex(events);
  return edit === -1 || load < edit;
}

/**
 * All assistant text in the transcript, for canary and keyword checks.
 *
 * @param {Transcript} transcript - Transcript.
 * @returns {string} Joined text.
 */
export function assistantText(transcript) {
  return [
    ...transcript.events
      .filter((entry) => entry.kind === 'message')
      .map((entry) => entry.text),
    transcript.finalText,
  ].join('\n');
}
