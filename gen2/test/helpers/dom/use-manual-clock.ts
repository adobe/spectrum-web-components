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

import { ManualClock } from './manual-clock.js';

/**
 * Replaces an element's timer source with `clock`. Elements that schedule
 * timers (for example `swc-tooltip` and `swc-menu`) read their clock from a
 * protected `clock` field, so tests set it here instead of casting in every
 * file. Set it before the interaction that starts the timers. Throws for an
 * element without a `clock` field, which would never read the manual clock.
 */
export function useManualClock<T extends Element>(
  element: T,
  clock: ManualClock = new ManualClock()
): ManualClock {
  if (!('clock' in element)) {
    throw new Error(
      `<${element.localName}> has no clock field, so a manual clock would have no effect. Pass the clock to the controller that owns the timer instead.`
    );
  }
  (element as unknown as { clock: ManualClock }).clock = clock;
  return clock;
}
