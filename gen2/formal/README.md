# gen2 formal checks

Formal models, proofs, and property tests for the gen2 logic where example tests miss bugs: numeric kernels and the overlay protocols. Nothing here ships. The code under test lives in `gen2/packages/core`.

## What's here

| Path                                        | What it checks                                                                                                                              | Tool                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `test/snap-to-step.property.test.ts`        | `snapToStep()`: range, grid, idempotence, monotonicity, nearest point with ties up                                                          | fast-check             |
| `test/range-normalization.property.test.ts` | `toNormalized()`, `fromNormalized()`, `percentOfRange()`, and the branded number constructors                                               | fast-check             |
| `test/kernels.z3.test.ts`                   | Proves the step-snapping and normalization algebra for every integer and real input, and finds the gen1 F1 counterexample                   | Z3 (`z3-solver`, WASM) |
| `test/state-machines.test.ts`               | The pure reducers behind `TriggerPressController`, the menu keyboard guards, and the Popover show plan match the boolean code they replaced | fast-check             |
| `specs/hover.qnt`                           | `HoverController` warm-up and cooldown with the Tooltip singleton                                                                           | Quint                  |
| `specs/top-layer.qnt`                       | The top-layer dismissal protocol: Popover, Tooltip, dismissible stack, page scroll lock, trigger press guard, and focus return              | Quint                  |
| `test/models.test.ts`                       | Type-checks the specs, runs their `quint test` runs, simulates them with fixed seeds, and checks that each trace set generates              | Quint                  |
| `replay/*.test.ts`                          | Writes the traces to `traces/` (gitignored), then replays them against the real `<swc-tooltip>` and `<swc-popover>` in a browser            | Vitest browser mode    |

## Commands

| Command                   | What it runs                                                           | Time             |
| ------------------------- | ---------------------------------------------------------------------- | ---------------- |
| `yarn test:formal`        | Property tests, Z3 proofs, and the Quint checks (Node only)            | About 1 minute   |
| `yarn test:formal:replay` | The ITF replay in Chromium (set `VITEST_BROWSER_INSTANCES` for others) | About 30 seconds |
| `yarn formal:traces`      | Writes `traces/` without the replay, to read or debug a trace          | About 5 seconds  |

`FC_SEED` and `FC_RUNS` change the fast-check seed and run count, for example `FC_RUNS=20000 yarn test:formal`.

## The specs are the contract

The specs describe what the overlay code must do. When you change `Popover.base.ts`, `Tooltip.base.ts`, `dismissible-stack.ts`, `page-scroll-lock.ts`, `trigger-press-controller.ts`, or `hover-controller.ts`:

1. Change the matching spec in the same diff if the behavior changes on purpose.
2. Run `yarn test:formal` and `yarn test:formal:replay`. Both must pass.

The traces aren't committed. The replay's global setup generates them from the specs with the fixed seeds in `tools/quint.mjs`, so they always match the specs. The replay fails when `traces/` is empty.

The replay maps each model action to a DOM operation (a property change, a trusted press or Escape from Playwright, or a captured timer) and compares the components with the model state after every step. A failing replay means the code and the spec disagree: fix whichever one is wrong.

## Known bugs the models keep finding

The agent-reliability audit excluded six defects from this work. Three of them are protocol bugs, and the models must keep finding them, so each one is a check that expects a violation:

| Bug                                                                                              | Model and invariant                                                        | Where it's marked                                |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------ |
| F2: the shared hover cooldown slot can leave a tooltip open                                      | `hoverShipped`, `QuiescentImpliesClosed`                                   | `tools/quint.mjs`, `replay/hover.test.ts`        |
| F3: each copy of core has its own scroll lock refcount, dismissible stack, and tooltip singleton | `topLayerShipped`, `LockIffModal`, `OneAutoTooltip`, `EscapeClosesOnlyTop` | `tools/quint.mjs`                                |
| F6: a failed `showPopover()` or `showModal()` leaves `open` true                                 | `topLayerShipped`, `OpenMatchesNative`                                     | `tools/quint.mjs`, `test/state-machines.test.ts` |

`hoverPerInstance` and `topLayerOneCopy` model the fixed behavior and satisfy every invariant. When a bug is fixed, move its invariant to the holding checks in `tools/quint.mjs`.

F1 (gen1 `NumberField` step snapping) is shown by a property test and a Z3 counterexample on a copy of the gen1 algorithm in `test/helpers.ts`. gen2 code uses `snapToStep()` instead.

## Limits

- Quint runs on its TypeScript backend with random simulation and fixed seeds. The Rust backend downloads a binary at run time, and `quint verify` needs Apalache and Java, so there's no exhaustive model checking yet. Raise `maxSamples` in `tools/quint.mjs` locally to search longer.
- Timers in `hover.qnt` fire in any order, which over-approximates real timing.
- The top-layer replay uses one copy of core, so the F3 traces aren't replayed. Disconnect, reconnect, and nested popovers aren't modeled.
- The Z3 proofs cover the algorithm over exact integers and reals. The fast-check tests cover the shipped floating-point code.
