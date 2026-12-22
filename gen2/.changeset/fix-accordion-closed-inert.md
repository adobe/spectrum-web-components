---
'@adobe/spectrum-wc': patch
'@adobe/spectrum-wc-core': patch
---

`<swc-accordion-item>`: links and controls inside a closed item no longer stay in the tab order. The closed panel is now `inert`, so Tab moves from the header to the next focusable element outside the panel. If focus is inside the panel when the item closes, it moves to the item's header.
