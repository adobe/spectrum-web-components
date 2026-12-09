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
 * Returns the problems the story checks found so far (undeclared dev
 * warnings and dev-mode invariant violations) and clears them, so the story
 * doesn't fail on them afterwards. Use it to test the checks themselves; to
 * allow a warning in a story, declare it with `parameters.expectedWarnings`.
 */
export async function takeStoryProblems(): Promise<string[]> {
  const checks = (
    window as unknown as {
      __swcStoryChecks?: { take(): Promise<string[]> };
    }
  ).__swcStoryChecks;
  return checks ? checks.take() : [];
}
