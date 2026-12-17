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
 * Vitest browser commands for the formal ITF replay tests
 * (`gen2/formal/replay`). They drive Playwright's mouse, so the browser sees
 * trusted pointer events: native light-dismiss and `<dialog>` backdrop
 * presses ignore synthetic ones. Registered on the `formal-replay` project in
 * `gen2/packages/swc/vitest.config.js`.
 */

/** Moves the mouse to the center of the element that `selector` matches. */
async function moveTo(context, selector) {
  const frame = await context.frame();
  const box = await frame.locator(selector).first().boundingBox();
  if (!box) {
    throw new Error(`replay: ${selector} has no layout box`);
  }
  await context.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}

export const replayCommands = {
  /** Presses the primary button over `selector`, and keeps it down. */
  async replayPointerDown(context, selector) {
    await moveTo(context, selector);
    await context.page.mouse.down();
  },
  /** Releases the primary button over `selector`. */
  async replayPointerUp(context, selector) {
    await moveTo(context, selector);
    await context.page.mouse.up();
  },
};
