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
 * Jumps every running CSS transition on `element` to its end, so its
 * `transitionend` fires on the next frame instead of after the transition's
 * duration. Use it to test code that waits for a transition (for example
 * `swc-after-open`) without depending on how fast a loaded machine renders
 * frames.
 *
 * Reading `getAnimations()` flushes styles, so a transition that a property
 * change just started is included.
 *
 * @param element - The element whose own transitions to finish.
 * @returns How many transitions were finished.
 */
export function finishTransitions(element: Element): number {
  const transitions = element
    .getAnimations()
    .filter((animation) => animation instanceof CSSTransition);
  for (const transition of transitions) {
    transition.finish();
  }
  return transitions.length;
}
