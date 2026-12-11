---
'@adobe/spectrum-wc-core': patch
'@adobe/spectrum-wc': patch
---

**fix(action-group):** In `<swc-action-group>`, arrow keys, Home, and End now step over a `disabled` button. Before, focus stopped on the button before it, because a `disabled` button can't take focus.
