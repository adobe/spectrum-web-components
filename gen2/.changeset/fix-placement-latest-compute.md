---
'@adobe/spectrum-wc-core': patch
'@adobe/spectrum-wc': patch
---

**fix(core):** `PlacementController` now applies only its latest position compute. Before, an older compute that settled after a newer one could overwrite the newer position with a stale one.
