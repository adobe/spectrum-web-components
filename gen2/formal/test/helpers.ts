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

/** Shared helpers for the gen2 formal tests. */

import type fc from 'fast-check';

/**
 * fast-check settings. The seed is fixed so a CI failure reproduces locally;
 * set `FC_SEED` to explore other inputs and `FC_RUNS` to search longer.
 */
export const FC_PARAMS: fc.Parameters<unknown> = {
  seed: Number(process.env.FC_SEED ?? 20261208),
  numRuns: Number(process.env.FC_RUNS ?? 500),
};

/**
 * A copy of the gen1 `NumberField.validateInput` and `valueWithLimits`
 * algorithm (`1st-gen/packages/number-field/src/NumberField.ts`), kept here
 * as a model so the property and Z3 tests can show they find known bug F1.
 * It is not imported from gen1 and must not be "fixed": it documents the
 * shipped behavior at the time of the agent-reliability audit.
 */
export function legacyValidateInput(
  input: number,
  { min, max, step }: { min: number; max: number; step: number }
): number {
  const fractionDigits =
    step !== Math.floor(step) ? String(step).split('.')[1].length : 0;
  const format = new Intl.NumberFormat('en', {
    useGrouping: false,
    maximumFractionDigits: fractionDigits,
  });
  let value = Math.min(max, Math.max(min, input));
  const signMultiplier = value < 0 ? -1 : 1;
  value *= signMultiplier;
  if (step) {
    const moduloStep = parseFloat(format.format((value - min) % step));
    if (moduloStep !== 0) {
      const overUnder = Math.round(moduloStep / step);
      if (overUnder === 1) {
        value += step - moduloStep;
      } else {
        value -= moduloStep;
      }
    }
    while (value > max) {
      value -= step;
    }
    value = parseFloat(format.format(value));
  }
  return value * signMultiplier;
}
