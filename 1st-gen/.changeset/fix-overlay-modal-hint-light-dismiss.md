---
'@spectrum-web-components/overlay': patch
---

**fix(overlay):** Close a `modal` overlay with a single outside click when a `hint` overlay (such as a tooltip) is open on top of it.

Previously, the outside click only closed the hint, because the overlay stack treated the hint as its topmost overlay and left the modal beneath it open until a second click. Hint overlays are now ignored when deciding which modal is on top, so one outside click closes the hint and the modal. With stacked modals, only the top modal (and any hints above it) closes.
