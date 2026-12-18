---
'@adobe/spectrum-wc-core': patch
'@adobe/spectrum-wc': patch
---

**fix(popover):** Closing a modal `<swc-popover>` by pressing its backdrop now returns focus to the trigger. Before, the press moved focus to `<body>` right after the dialog had restored it.
