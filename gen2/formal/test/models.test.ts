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
 * Checks the Quint models in `gen2/formal/specs`: they type-check, their
 * `quint test` runs pass, the contract invariants hold in bounded random
 * simulation with fixed seeds, the known bugs (F2, F3, F6) are still found,
 * and the replay trace sets can be generated.
 */

import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
  FORMAL_ROOT,
  generateTraces,
  quintTest,
  simulate,
  SIMULATIONS,
  SPECS,
  TEST_MODULES,
  TRACE_SETS,
  typecheck,
} from '../tools/quint.mjs';

const options = { concurrency: 4, timeout: 300_000 };

describe('quint typecheck', options, () => {
  for (const spec of Object.values(SPECS)) {
    it(spec, async () => {
      const { code, output } = await typecheck(spec);
      assert.equal(code, 0, output);
    });
  }
});

describe('quint test', options, () => {
  for (const module of TEST_MODULES) {
    it(`${module.main} (${module.spec})`, async () => {
      const { code, output } = await quintTest(module);
      assert.equal(code, 0, output);
    });
  }
});

describe('quint run', options, () => {
  for (const check of SIMULATIONS) {
    const label = check.known
      ? `${check.main}: ${check.invariant} is violated (known bug ${check.known}, see the agent-reliability audit)`
      : `${check.main}: ${check.invariant} holds`;
    it(label, async () => {
      const { violated, output } = await simulate(check);
      if (check.expect === 'hold') {
        assert.equal(violated, false, output);
      } else {
        // The model must keep finding the known bug. When the bug is fixed,
        // move this invariant to the holding checks.
        assert.equal(violated, true, `expected a violation:\n${output}`);
      }
    });
  }
});

describe('replay traces', options, () => {
  for (const set of TRACE_SETS) {
    it(`${set.name}: generates ${set.nTraces} trace(s)`, async () => {
      const scratch = path.join(
        FORMAL_ROOT,
        '../../node_modules/.cache/formal-traces-check',
        set.name
      );
      const traces = Object.values(await generateTraces(set, scratch));
      assert.equal(traces.length, set.nTraces);
      for (const trace of traces) {
        assert.ok(trace.states.length > 1, `${set.name} has an empty trace`);
      }
    });
  }
});
