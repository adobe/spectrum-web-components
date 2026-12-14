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

import { beforeEach } from 'vitest';
import { commands } from 'vitest/browser';

import { registerReduceMotionForScan } from './utils/scan-motion.js';

declare module 'vitest/browser' {
  interface BrowserCommands {
    emulateReducedMotion: (reduce: boolean) => Promise<void>;
  }
}

// Play functions run with normal motion, since some assert animated
// behavior; `settleAnimations()` switches to reduced motion just before axe
// scans, so the scan checks the reduced-motion styles.
beforeEach(async () => {
  await commands.emulateReducedMotion(false);
});

registerReduceMotionForScan(() => commands.emulateReducedMotion(true));
