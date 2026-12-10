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
 * Forbidden stale claims: statements that contradict the code or a recorded decision. Each
 * claim in `.ai/stale-claims.json` is a case-insensitive pattern. A claim with `unless` is
 * allowed while its condition holds; a `count` claim must state the real number.
 *
 * Rule ID: `claims/<claim id>`.
 *
 * Usage:
 *   node .ai/scripts/validate-claims.js
 */

import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { matchesGlob, ROOT, trackedFiles } from './ai-files.js';

export const CLAIMS_FILE = path.join(ROOT, '.ai/stale-claims.json');

/** Conditions and counts that claims refer to, computed from tracked files. */
export function repoFacts(files = trackedFiles(), read = readRepoFile) {
  const manifests = (glob) => files.filter((f) => matchesGlob(f, glob));
  return {
    conditions: {
      'first-gen-depends-on-core': manifests('1st-gen/**/package.json').some(
        (f) => (read(f) ?? '').includes('"@adobe/spectrum-wc-core"')
      ),
    },
    counts: {
      'first-gen-component-packages': manifests(
        '1st-gen/packages/*/package.json'
      ).length,
      'first-gen-tool-packages': manifests('1st-gen/tools/*/package.json')
        .length,
    },
  };
}

const readRepoFile = (rel) => {
  const abs = path.join(ROOT, rel);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : null;
};

/** Check one file's text against every claim. Returns `[{ id, line, message }]`. */
export function checkClaims({ rel, source, claims, facts }) {
  const findings = [];
  const lines = source.split('\n');
  for (const claim of claims) {
    if (claim.files && !claim.files.includes(rel)) {
      continue;
    }
    if (claim.unless && facts.conditions[claim.unless]) {
      continue;
    }
    const pattern = new RegExp(claim.pattern, 'gi');
    lines.forEach((text, index) => {
      for (const m of text.matchAll(pattern)) {
        if (claim.count) {
          const expected = facts.counts[claim.count];
          if (Number(m[1]) === expected) {
            continue;
          }
          findings.push({
            id: claim.id,
            line: index + 1,
            message: `'${m[0]}': ${claim.message} (the repository has ${expected})`,
          });
        } else {
          findings.push({
            id: claim.id,
            line: index + 1,
            message: `'${m[0]}': ${claim.message}`,
          });
        }
      }
    });
  }
  return findings;
}

/** Returns { errors, fileCount }. */
export function validateClaims({ configFile = CLAIMS_FILE } = {}) {
  const config = JSON.parse(readFileSync(configFile, 'utf8'));
  const files = trackedFiles();
  const facts = repoFacts(files);
  const temporary = new Map(
    (config.temporary ?? []).map((t) => [
      `${t.file}\0${t.claim}`,
      { ...t, used: false },
    ])
  );
  const scope = files.filter(
    (f) =>
      config.paths.some((glob) => matchesGlob(f, glob)) &&
      existsSync(path.join(ROOT, f))
  );
  const errors = [];
  for (const rel of scope) {
    const source = readFileSync(path.join(ROOT, rel), 'utf8');
    for (const f of checkClaims({
      rel,
      source,
      claims: config.claims,
      facts,
    })) {
      const entry = temporary.get(`${rel}\0${f.id}`);
      if (entry) {
        entry.used = true;
        continue;
      }
      errors.push(`${rel}:${f.line}: claims/${f.id}: ${f.message}`);
    }
  }
  for (const entry of temporary.values()) {
    if (!entry.used) {
      errors.push(
        `${path.relative(ROOT, configFile)}: claims/temporary: '${entry.claim}' no longer appears in ${entry.file}; remove the entry`
      );
    }
  }
  return { errors, fileCount: scope.length };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { errors, fileCount } = validateClaims();
  errors.forEach((error) => console.error(error));
  console.log(`${fileCount} file(s), ${errors.length} error(s)`);
  process.exit(errors.length ? 1 : 0);
}
