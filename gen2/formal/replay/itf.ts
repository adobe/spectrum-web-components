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
 * Helpers for replaying Quint ITF traces (`gen2/formal/traces`) against the
 * real components. A trace is the list of model states; each state names the
 * action that produced it, and the replay performs that action on the DOM and
 * compares the DOM with the state.
 */

/** A decoded ITF value. */
export type ItfValue =
  | boolean
  | number
  | string
  | ItfValue[]
  | Map<string, ItfValue>
  | Set<ItfValue>
  | { [key: string]: ItfValue };

/** A trace, as written by `gen2/formal/tools/quint.mjs`. */
export interface Trace {
  known: string | null;
  vars: string[];
  states: Record<string, unknown>[];
}

/** Decodes the ITF encodings of maps, sets, big integers, and tuples. */
export function decode(value: unknown): ItfValue {
  if (Array.isArray(value)) {
    return value.map(decode);
  }
  if (value === null || typeof value !== 'object') {
    return value as ItfValue;
  }
  const record = value as Record<string, unknown>;
  if ('#bigint' in record) {
    return Number(record['#bigint']);
  }
  if ('#map' in record) {
    return new Map(
      (record['#map'] as [string, unknown][]).map(([key, entry]) => [
        key,
        decode(entry),
      ])
    );
  }
  if ('#set' in record) {
    return new Set((record['#set'] as unknown[]).map(decode));
  }
  if ('#tup' in record) {
    return (record['#tup'] as unknown[]).map(decode);
  }
  return Object.fromEntries(
    Object.entries(record).map(([key, entry]) => [key, decode(entry)])
  );
}

/**
 * Loads the traces that `import.meta.glob` returned, sorted by file name.
 * Throws when there are none, because then nothing would be replayed.
 */
export function loadTraces(
  modules: Record<string, unknown>
): [string, Trace][] {
  if (Object.keys(modules).length === 0) {
    throw new Error(
      'No traces in gen2/formal/traces. The formal-replay global setup writes them; run `yarn test:formal:replay`, or `yarn formal:traces` first.'
    );
  }
  return Object.entries(modules)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([file, trace]) => [file.split('/').pop()!, trace as Trace]);
}

/** Polls `check` until it reports no differences, or throws the last ones. */
export async function settle(
  check: () => string[],
  timeoutMs = 2000
): Promise<void> {
  const deadline = performance.now() + timeoutMs;
  let differences = check();
  while (differences.length > 0 && performance.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    differences = check();
  }
  if (differences.length > 0) {
    throw new Error(
      `DOM differs from the model:\n- ${differences.join('\n- ')}`
    );
  }
}
