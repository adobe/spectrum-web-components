---
'@adobe/spectrum-wc': patch
---

**fix(menu, popover, tooltip):** Changed the open and close animation of `<swc-menu>`, `<swc-popover>`, and `<swc-tooltip>` to match React Spectrum S2: all three now fade and slide over 200 ms, opening with `ease` and closing with ease-in, so a closing surface no longer drops out abruptly.
