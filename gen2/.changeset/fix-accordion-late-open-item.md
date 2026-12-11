---
'@adobe/spectrum-wc-core': patch
'@adobe/spectrum-wc': patch
---

**fix(accordion):** In `<swc-accordion>` without `allow-multiple`, an item added as `open` after the first render no longer leaves two items open. The first open item stays open, as on the first render.
