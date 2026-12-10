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

import { reduceMotionForScan } from './scan-motion.js';

// Upper bound on the wait, so a long finite animation can't stall a story.
const SETTLE_TIMEOUT_MS = 2000;
// Frames with nothing pending before the page counts as settled.
const QUIET_FRAMES = 2;
// Popovers and menus reveal (and start their fade) only after their first
// async position compute sets `actual-placement`, which can take longer than
// the quiet frames under load. Tooltip sets it synchronously before it shows,
// so it never waits here.
const UNPLACED_OVERLAYS =
  ':is(swc-popover, swc-menu)[open]:not([actual-placement])';

type Overlay = HTMLElement & { triggerElement?: unknown };

// Whether an overlay has a trigger to place against: a `triggerElement`, or a
// `for` id in its own tree root, as `resolveTrigger()` resolves them. One
// without never gets `actual-placement`, so waiting would only run out the
// timeout.
const hasTrigger = (overlay: Overlay): boolean => {
  if (overlay.triggerElement) {
    return true;
  }
  const id = overlay.getAttribute('for');
  const root = overlay.getRootNode() as Document | ShadowRoot;
  return Boolean(id && root.getElementById?.(id));
};

const awaitingPlacement = (): boolean =>
  [...document.querySelectorAll<Overlay>(UNPLACED_OVERLAYS)].some(hasTrigger);

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => requestAnimationFrame(() => resolve()));

// `document.getAnimations()` leaves out animations inside shadow roots in
// Chromium, so each shadow root is asked separately.
const allAnimations = (): Animation[] => {
  const animations = [...document.getAnimations()];
  const visit = (root: Document | ShadowRoot): void => {
    for (const element of root.querySelectorAll('*')) {
      if (element.shadowRoot) {
        animations.push(...element.shadowRoot.getAnimations());
        visit(element.shadowRoot);
      }
    }
  };
  visit(document);
  return animations;
};

const runningFiniteAnimations = (): Animation[] =>
  allAnimations().filter(
    (animation) =>
      animation.playState === 'running' &&
      animation.effect?.getComputedTiming().endTime !== Infinity
  );

/**
 * Prepares the page for addon-a11y's axe scan. Under Vitest it first switches
 * to reduced motion (see `scan-motion.ts`). Then it resolves once web fonts
 * have loaded and the page has been still for `QUIET_FRAMES` frames: no open
 * overlay with a trigger waiting for its first placement, and no finite CSS
 * animation or transition running in the document or any shadow root. Gives
 * up after `SETTLE_TIMEOUT_MS`. Infinite animations (loaders, shimmers) are
 * ignored.
 *
 * Used as a preview `afterEach`, which Storybook runs after the play function
 * and before the axe scan, so axe never measures a mid-fade frame or
 * fallback-font glyphs.
 */
export const settleAnimations = async (): Promise<void> => {
  // Under Vitest, axe scans with reduced motion; a frame lets the
  // reduced-motion styles apply before the waits below.
  await reduceMotionForScan();
  await nextFrame();
  const deadline = performance.now() + SETTLE_TIMEOUT_MS;
  const timeLeft = (): Promise<void> =>
    new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, deadline - performance.now()))
    );
  // `document.fonts.ready` resolves even when the font CDN fails.
  await Promise.race([document.fonts.ready, timeLeft()]);
  let quietFrames = 0;
  while (quietFrames < QUIET_FRAMES && performance.now() < deadline) {
    const running = runningFiniteAnimations();
    if (running.length > 0) {
      quietFrames = 0;
      await Promise.race([
        Promise.all(
          running.map((animation) => animation.finished.catch(() => undefined))
        ),
        timeLeft(),
      ]);
    } else if (awaitingPlacement()) {
      quietFrames = 0;
    } else {
      quietFrames++;
    }
    await nextFrame();
  }
};
