---
'@adobe/spectrum-wc-core': patch
---

Add a `Clock` seam for timer-driven code. `HoverController`, `PendingController`, `DragAndDropController`, `PlacementController`, and `runAfterTransition` accept an optional `clock`, and the Tooltip and Menu base classes read their timers from it, so tests can drive delays with a manual clock instead of real waits. Production behavior is unchanged.

`LinearProgressMixin` math moved to `utils/progress-range.ts`.
