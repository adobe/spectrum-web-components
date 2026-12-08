---
'@adobe/spectrum-wc-core': patch
'@adobe/spectrum-wc': patch
---

**fix(core):** `SlotTextController` now reads a forwarded `<slot>` child the same way before and after the first render. Before, an empty forwarded slot counted as content until the first `slotchange`, so a component such as `swc-button` could render its labelled layout first and then switch to icon-only. Text forwarded into a named slot now counts as content too.
