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

import type { TestProject } from 'vitest/node';

// One seed per Vitest run, shared by every project, so a failing property
// replays with the same inputs: `FC_SEED=<seed> yarn workspace @adobe/spectrum-wc test:unit`.
const seed = process.env['FC_SEED']
  ? Number(process.env['FC_SEED'])
  : Math.floor(Math.random() * 2 ** 31);
const numRuns = Number(process.env['FC_NUM_RUNS']) || undefined;

declare module 'vitest' {
  export interface ProvidedContext {
    fastCheck: { seed: number; numRuns?: number | undefined };
  }
}

export default function setup(project: TestProject): void {
  project.provide('fastCheck', { seed, numRuns });
  console.log(
    `[fast-check] ${project.name}: seed ${seed}. Replay a failure with FC_SEED=${seed}.`
  );
}
