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
// @vitest-environment happy-dom

import type { computePosition } from '@floating-ui/dom';
import { createHost, FakeReactiveHost } from '@swc-test-helpers/unit';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import type { Clock } from '../../../../utils/clock.js';
import { type Placement, PlacementController } from '../../index.js';

// PlacementController's compute is an async chain: `fonts.ready`, a frame on
// WebKit, then Floating UI's `computePosition`. Several computes can be in
// flight at once (autoUpdate, recompute(), a new start()). fc.scheduler
// resolves those promises in every order, and checks that nothing writes
// after stop(). That the latest compute wins is known bug, fixed in #6982:
// see the it.fails case below.

type Op =
  | { kind: 'start'; placement: Placement }
  | { kind: 'recompute' }
  | { kind: 'stop' };

const op = fc.oneof(
  {
    weight: 2,
    arbitrary: fc
      .constantFrom<Placement>('top', 'bottom', 'left', 'right-top', 'start')
      .map((placement): Op => ({ kind: 'start', placement })),
  },
  { weight: 4, arbitrary: fc.constant<Op>({ kind: 'recompute' }) },
  { weight: 1, arbitrary: fc.constant<Op>({ kind: 'stop' }) }
);

const rect = (width: number, height: number): DOMRect =>
  ({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  }) as DOMRect;

describe('PlacementController async computes', () => {
  it('writes nothing after stop()', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.scheduler(),
        fc.array(fc.tuple(op, fc.nat(4)), { minLength: 1, maxLength: 10 }),
        async (s, steps) => {
          document.body.replaceChildren();
          const host = createHost(FakeReactiveHost);
          const trigger = document.createElement('button');
          const floating = document.createElement('div');
          floating.getBoundingClientRect = () => rect(80, 30);
          document.body.append(host, trigger, floating);

          // Each operation moves the trigger (its width is the operation's
          // number), and the fake computePosition reads the trigger when it
          // is called, like Floating UI. A compute that settles late with an
          // old reading would leave a stale position.
          let triggerWidth = 0;
          trigger.getBoundingClientRect = () => rect(triggerWidth, 20);
          const compute = s.scheduleFunction(
            async (id: number, options: { placement: string }) => ({
              x: id,
              y: 0,
              placement: options.placement,
              middlewareData: {},
              strategy: 'absolute',
            })
          );
          const clock: Clock = {
            setTimeout: (callback) => setTimeout(callback),
            clearTimeout: (id) => clearTimeout(id ?? undefined),
            requestAnimationFrame: (callback) => {
              void s.schedule(Promise.resolve()).then(() => callback(0));
              return 1;
            },
            cancelAnimationFrame: () => {},
            now: () => 0,
          };
          const controller = new PlacementController(host, {
            clock,
            fontsReady: () => s.schedule(Promise.resolve()),
            // Floating UI computes once when it starts watching; the
            // observers it adds after that are out of scope here.
            autoUpdate: (_reference, _floating, update) => {
              update();
              return () => {};
            },
            computePosition: ((
              ...[reference, , options]: Parameters<typeof computePosition>
            ) =>
              compute(
                (reference as Element).getBoundingClientRect().width,
                options as { placement: string }
              )) as unknown as typeof computePosition,
          });

          let stopped = true;
          let translateAtStop = '';
          let expectedWidth = 0;
          for (const [index, [step, waits]] of steps.entries()) {
            triggerWidth = index + 1;
            // start() always computes; recompute() only while started.
            if (
              step.kind === 'start' ||
              (step.kind === 'recompute' && !stopped)
            ) {
              expectedWidth = triggerWidth;
            }
            if (step.kind === 'start') {
              stopped = false;
              controller.start(trigger, floating, {
                placement: step.placement,
              });
            } else if (step.kind === 'recompute') {
              controller.recompute();
            } else {
              controller.stop();
              stopped = true;
              translateAtStop = floating.style.translate;
            }
            for (let i = 0; i < waits && s.count() > 0; i += 1) {
              await s.waitOne();
            }
          }
          // Let every chain run to its end, including the continuations
          // that a resolved task schedules.
          do {
            await s.waitAll();
            for (let i = 0; i < 10; i += 1) {
              await Promise.resolve();
            }
          } while (s.count() > 0);
          controller.stop();

          if (stopped) {
            expect(floating.style.translate, 'no write after stop()').toBe(
              translateAtStop
            );
            return;
          }
          // Known bug, fixed in #6982: an older compute that settles last
          // overwrites the newer position. Once #6982 lands, assert here that
          // the translate is `${expectedWidth}px 0px`.
          void expectedWidth;
        }
      ),
      // Interleavings that expose a stale write are rare; try more of them.
      { numRuns: 500 }
    );
  });

  // Known bug, fixed in #6982: computes in one session aren't ordered, so an
  // older compute that settles after a newer one overwrites its position.
  // Remove `.fails` once #6982 lands.
  it.fails(
    'applies the latest compute when an older one settles last',
    async () => {
      document.body.replaceChildren();
      const host = createHost(FakeReactiveHost);
      const trigger = document.createElement('button');
      const floating = document.createElement('div');
      floating.getBoundingClientRect = () => rect(80, 30);
      document.body.append(host, trigger, floating);
      let triggerWidth = 1;
      trigger.getBoundingClientRect = () => rect(triggerWidth, 20);

      const settle: (() => void)[] = [];
      const flush = async (): Promise<void> => {
        for (let i = 0; i < 20; i += 1) {
          await Promise.resolve();
        }
      };
      const controller = new PlacementController(host, {
        clock: {
          setTimeout: (callback) => setTimeout(callback),
          clearTimeout: (id) => clearTimeout(id ?? undefined),
          requestAnimationFrame: (callback) => {
            queueMicrotask(() => callback(0));
            return 1;
          },
          cancelAnimationFrame: () => {},
          now: () => 0,
        },
        fontsReady: () => Promise.resolve(),
        // Floating UI computes once when it starts watching.
        autoUpdate: (_reference, _floating, update) => {
          update();
          return () => {};
        },
        computePosition: ((
          ...[reference, , options]: Parameters<typeof computePosition>
        ) =>
          new Promise((resolve) => {
            const x = (reference as Element).getBoundingClientRect().width;
            settle.push(() =>
              resolve({
                x,
                y: 0,
                placement: (options as { placement: string }).placement,
                middlewareData: {},
                strategy: 'absolute',
              })
            );
          })) as unknown as typeof computePosition,
      });

      controller.start(trigger, floating, { placement: 'bottom' });
      await flush();
      triggerWidth = 2;
      controller.recompute();
      await flush();
      expect(settle).toHaveLength(2);
      settle[1]();
      await flush();
      settle[0]();
      await flush();
      controller.stop();

      expect(floating.style.translate).toBe('2px 0px');
    }
  );
});
