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
 * Runs Quint for the gen2 formal checks. The checks, the replay traces, and
 * their fixed seeds are declared here, so `yarn test:formal` and
 * `yarn formal:traces` agree on them. The traces aren't committed: the
 * `formal-replay` Vitest project writes them to `traces/` (gitignored) before
 * it runs, through `setup()` below.
 *
 * Quint runs on its TypeScript backend: the default Rust backend downloads a
 * binary from GitHub at run time, and Apalache (`quint verify`) needs Java.
 */

import { spawn } from 'node:child_process';
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const FORMAL_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);
const REPO_ROOT = path.resolve(FORMAL_ROOT, '../..');
const QUINT = path.join(REPO_ROOT, 'node_modules/.bin/quint');
const TRACES_DIR = path.join(FORMAL_ROOT, 'traces');

export const SPECS = {
  hover: 'specs/hover.qnt',
  topLayer: 'specs/top-layer.qnt',
};

/** Modules whose `quint test` runs must pass. */
export const TEST_MODULES = [
  { spec: SPECS.hover, main: 'hoverShipped' },
  { spec: SPECS.hover, main: 'hoverPerInstance' },
  { spec: SPECS.topLayer, main: 'topLayerOneCopy' },
  { spec: SPECS.topLayer, main: 'topLayerShipped' },
];

const SIMULATION = { seed: '20261208', maxSamples: 600, maxSteps: 15 };

/**
 * Random simulations with a fixed seed. `expect: 'hold'` must find no
 * violation; `expect: 'violated'` is a known bug the model must keep finding.
 */
export const SIMULATIONS = [
  // The shipped hover protocol: what holds, and known bug F2.
  {
    spec: SPECS.hover,
    main: 'hoverShipped',
    invariant: 'ShippedInvariants',
    expect: 'hold',
  },
  {
    spec: SPECS.hover,
    main: 'hoverShipped',
    invariant: 'QuiescentImpliesClosed',
    expect: 'violated',
    known: 'F2',
  },
  // The audit's fix for F2 satisfies the whole hover contract.
  {
    spec: SPECS.hover,
    main: 'hoverPerInstance',
    invariant: 'AllInvariants',
    expect: 'hold',
  },
  // One copy of core with working shows satisfies the whole top-layer contract.
  {
    spec: SPECS.topLayer,
    main: 'topLayerOneCopy',
    invariant: 'AllInvariants',
    expect: 'hold',
  },
  // The shipped top layer: what holds, and known bugs F3 and F6.
  {
    spec: SPECS.topLayer,
    main: 'topLayerShipped',
    invariant: 'ShippedInvariants',
    expect: 'hold',
  },
  {
    spec: SPECS.topLayer,
    main: 'topLayerShipped',
    invariant: 'LockIffModal',
    expect: 'violated',
    known: 'F3',
  },
  {
    spec: SPECS.topLayer,
    main: 'topLayerShipped',
    invariant: 'OneAutoTooltip',
    expect: 'violated',
    known: 'F3',
  },
  {
    spec: SPECS.topLayer,
    main: 'topLayerShipped',
    invariant: 'EscapeClosesOnlyTop',
    expect: 'violated',
    known: 'F3',
  },
  {
    spec: SPECS.topLayer,
    main: 'topLayerShipped',
    invariant: 'OpenMatchesNative',
    expect: 'violated',
    known: 'F6',
  },
].map((check) => ({ ...SIMULATION, ...check }));

/**
 * Traces replayed against the real components by
 * `gen2/formal/replay/*.test.ts`. A `known` trace ends in a known bug.
 */
export const TRACE_SETS = [
  {
    name: 'hover',
    spec: SPECS.hover,
    main: 'hoverShipped',
    invariant: 'ShippedInvariants',
    seed: '7',
    maxSamples: 12,
    maxSteps: 12,
    nTraces: 12,
  },
  {
    name: 'hover-f2',
    spec: SPECS.hover,
    main: 'hoverShipped',
    invariant: 'QuiescentImpliesClosed',
    seed: '20261208',
    maxSamples: 2000,
    maxSteps: 12,
    nTraces: 1,
    known: 'F2',
  },
  {
    name: 'top-layer',
    spec: SPECS.topLayer,
    main: 'topLayerOneCopy',
    invariant: 'AllInvariants',
    seed: '11',
    maxSamples: 16,
    maxSteps: 10,
    nTraces: 16,
  },
];

/** Runs a command and resolves with its exit code and output. */
function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: FORMAL_ROOT });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, output }));
  });
}

export function quint(args) {
  return run(QUINT, args);
}

export function typecheck(spec) {
  return quint(['typecheck', spec]);
}

export function quintTest({ spec, main }) {
  return quint(['test', '--backend', 'typescript', '--main', main, spec]);
}

/** Runs one simulation; `violated` is true when Quint reported a violation. */
export async function simulate(
  { spec, main, invariant, seed, maxSamples, maxSteps },
  extra = []
) {
  const { code, output } = await quint([
    'run',
    '--backend',
    'typescript',
    '--main',
    main,
    '--invariant',
    invariant,
    '--seed',
    seed,
    '--max-samples',
    String(maxSamples),
    '--max-steps',
    String(maxSteps),
    ...extra,
    spec,
  ]);
  const violated = output.includes('[violation]');
  if (!violated && code !== 0) {
    throw new Error(`quint run ${main} ${invariant} failed:\n${output}`);
  }
  return { violated, output };
}

/** Strips the variable prefix and the timestamped metadata from an ITF trace. */
function normalizeTrace(itf, main) {
  const strip = (key) => key.replace(new RegExp(`^${main}::\\w+::`), '');
  return {
    vars: itf.vars.map(strip).sort(),
    states: itf.states.map((state) =>
      Object.fromEntries(
        Object.entries(state)
          .filter(([key]) => key !== '#meta')
          .map(([key, value]) => [strip(key), value])
      )
    ),
  };
}

/**
 * Generates a trace set.
 *
 * @returns {Promise<Record<string, { known: string | null, vars: string[], states: object[] }>>}
 *   The normalized traces by file name.
 */
export async function generateTraces(set, scratchDir) {
  rmSync(scratchDir, { recursive: true, force: true });
  mkdirSync(scratchDir, { recursive: true });
  await simulate(set, [
    '--n-traces',
    String(set.nTraces),
    '--out-itf',
    path.join(scratchDir, `${set.name}-{seq}.itf.json`),
  ]);
  /** @type {Record<string, { known: string | null, vars: string[], states: object[] }>} */
  const traces = {};
  for (const file of readdirSync(scratchDir).sort()) {
    const itf = JSON.parse(readFileSync(path.join(scratchDir, file), 'utf8'));
    traces[file.replace(/-(\d)\.itf\.json$/, '-0$1.itf.json')] = {
      known: set.known ?? null,
      ...normalizeTrace(itf, set.main),
    };
  }
  rmSync(scratchDir, { recursive: true, force: true });
  return traces;
}

function serialize(trace) {
  return `${JSON.stringify(trace, null, 1)}\n`;
}

/** Writes every trace set into `traces/<name>/`. */
export async function writeTraces() {
  const scratchRoot = path.join(REPO_ROOT, 'node_modules/.cache/formal-traces');
  for (const set of TRACE_SETS) {
    const traces = await generateTraces(set, path.join(scratchRoot, set.name));
    const dir = path.join(TRACES_DIR, set.name);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    for (const [file, trace] of Object.entries(traces)) {
      writeFileSync(path.join(dir, file), serialize(trace));
    }
    console.log(`${set.name}: ${Object.keys(traces).length} traces`);
  }
}

/** Vitest global setup of the `formal-replay` project. */
export async function setup() {
  await writeTraces();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await writeTraces();
}
