---
'@adobe/spectrum-wc-core': patch
'@adobe/spectrum-wc': patch
---

**fix(meter, progress-bar):** `<swc-meter>` and `<swc-progress-bar>` now fill and announce the right percentage when the range between `min-value` and `max-value` is wider than `Number.MAX_VALUE`. Before, the fill and the percent value text were `NaN`.
