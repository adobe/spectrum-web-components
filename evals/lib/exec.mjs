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
 * Process helpers: run a command with a timeout and capture its output, and find
 * an executable on the PATH.
 */

import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Runs a command and resolves with its exit code and output. Never rejects for a
 * non-zero exit; it rejects only when the command can't start.
 *
 * @param {string} command - The executable.
 * @param {string[]} args - Its arguments.
 * @param {{ cwd?: string, env?: NodeJS.ProcessEnv, input?: string, timeoutMs?: number, onStdout?: (chunk: string) => void }} [options] - Run options.
 * @returns {Promise<{ code: number | null, stdout: string, stderr: string, timedOut: boolean, durationMs: number }>} The result.
 */
export function run(command, args, options = {}) {
  const { cwd, env, input, timeoutMs = 10 * 60_000, onStdout } = options;
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: env ?? process.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 5000).unref();
    }, timeoutMs);
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      onStdout?.(chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        code,
        stdout,
        stderr,
        timedOut,
        durationMs: Date.now() - started,
      });
    });
    if (input !== undefined) {
      child.stdin.write(input);
    }
    child.stdin.end();
  });
}

/**
 * Runs a command synchronously and returns its trimmed stdout. Throws with the
 * command's output on a non-zero exit.
 *
 * @param {string} command - The executable.
 * @param {string[]} args - Its arguments.
 * @param {{ cwd?: string, input?: string, env?: NodeJS.ProcessEnv, trim?: boolean }} [options] - Run options; `trim: false` keeps leading whitespace.
 * @returns {string} Stdout, trimmed unless `trim` is false.
 */
export function runSync(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    input: options.input,
    env: options.env ?? process.env,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} failed (${result.status}): ${result.stderr || result.stdout}`
    );
  }
  return options.trim === false ? result.stdout : result.stdout.trim();
}

/**
 * Finds an executable on the PATH, then in `~/.local/bin`, where the Copilot CLI,
 * Claude Code, and Cursor installers put their binaries.
 *
 * @param {string} name - Executable name.
 * @returns {string | null} The absolute path, or `null` when it isn't installed.
 */
export function which(name) {
  const dirs = [
    ...(process.env.PATH ?? '').split(path.delimiter),
    path.join(os.homedir(), '.local', 'bin'),
  ];
  for (const dir of dirs) {
    if (!dir) {
      continue;
    }
    const candidate = path.join(dir, name);
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}
