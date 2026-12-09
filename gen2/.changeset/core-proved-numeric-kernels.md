---
'@adobe/spectrum-wc-core': minor
---

**feat(core):** Added proved numeric kernels and branded number types to `@adobe/spectrum-wc-core/utils`.

- `snapToStep(value, { min, max, step })` snaps a value to the step grid anchored at `min` inside `[min, max]`, with a tie going up and never above `max`. Future number field, slider, color slider, and color area components share it.
- `toNormalized()`, `fromNormalized()`, and `percentOfRange()` map a value between a range and `[0, 1]` or a percent. They require `min < max` (except `percentOfRange()`, which reads an empty range as `0`) and throw a `RangeError` otherwise.
- `Percent`, `HueDegrees`, and `ClampedNumber` branded types with checked constructors (`toPercent()`, `clampPercent()`, `toHueDegrees()`, `clampNumber()`), plus `assertNever()` and `assertFinite()`.
- `LinearProgressMixin` types `clampedValue` as `ClampedNumber` and `fillPercent` as `Percent`. Both are still numbers at runtime.
- `TriggerPressController`, the menu's activation-key guard and typeahead buffer, and the Popover show path now run on pure state machines (`reduceTriggerPress()`, `reduceActivationGuard()`, `reduceTypeahead()`, `planPopoverShow()`), with no change in behavior.
