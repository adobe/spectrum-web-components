---
description: The gen2 overlay protocol files have formal specs in gen2/formal. The spec is the contract; change it with the code, and keep yarn test:formal and yarn test:formal:replay green.
paths:
  - 'gen2/packages/core/components/popover/Popover.base.ts'
  - 'gen2/packages/core/components/popover/popover-lifecycle.ts'
  - 'gen2/packages/core/components/tooltip/Tooltip.base.ts'
  - 'gen2/packages/core/utils/dismissible-stack.ts'
  - 'gen2/packages/core/controllers/page-scroll-lock-controller/src/page-scroll-lock.ts'
  - 'gen2/packages/core/controllers/trigger-press-controller/src/*.ts'
  - 'gen2/packages/core/controllers/hover-controller/src/hover-controller.ts'
  - 'gen2/packages/core/components/menu/menu-keyboard.machine.ts'
  - 'gen2/formal/**'
---

# Formal models of the overlay protocols

The files this rule applies to implement two protocols that span several components: the top-layer dismissal protocol (Popover, Tooltip, the dismissible stack, the page scroll lock, the trigger press guard, and focus return) and the hover warm-up and cooldown protocol. Each has a Quint spec in `gen2/formal/specs/`: `top-layer.qnt` and `hover.qnt`. The spec is the contract. See [`gen2/formal/README.md`](../../gen2/formal/README.md).

## When you change one of these files

1. Read the matching spec before you change behavior. Each action names the code path it models, for example `popoverClosed` for `_onBeforeToggle` and `_closeTeardown`.
2. If the behavior changes on purpose, change the spec in the same diff. The replay generates its traces from the specs, so there are no traces to commit.
3. Run `yarn test:formal` and `yarn test:formal:replay`. Both must pass before you open a pull request.

A failing replay step prints the action and every difference between the DOM and the model state, for example `page overflow is "hidden", model ""`. Fix the code or the spec, whichever is wrong. Don't loosen the replay's comparisons or delete a trace to make it pass.

## Known bugs

`gen2/formal/tools/quint.mjs` lists invariants that must stay violated, because they record known bugs from the agent-reliability audit: F2 (`QuiescentImpliesClosed`), F3 (`LockIffModal`, `OneAutoTooltip`, `EscapeClosesOnlyTop`), and F6 (`OpenMatchesNative`). If your change fixes one, the check fails: move the invariant to the holding checks, and update the replay's known-bug test. Don't fix these bugs as a side effect of another change.

## Pure state machines

`trigger-press.machine.ts`, `menu-keyboard.machine.ts`, and `popover-lifecycle.ts` hold the decisions as pure functions over discriminated unions, with `assertNever()` in every `switch`. Add a state or an event to the union and its reducer rather than a boolean field on the controller, and extend `gen2/formal/test/state-machines.test.ts`.
