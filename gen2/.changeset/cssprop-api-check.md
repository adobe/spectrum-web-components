---
'@adobe/spectrum-wc': patch
---

**fix(close-button, progress-circle, color-handle, color-loupe):** Align the public custom properties with what the CSS uses.

- `swc-close-button` documents `--swc-close-button-border-radius`, `--swc-close-button-focus-indicator-thickness`, and `--swc-close-button-focus-indicator-gap`, which it already read.
- The animation properties of `swc-progress-circle` and the pending spinner in `swc-button` and `swc-action-button` are private now (`--_swc-progress-circle-*`, `--_swc-pending-spinner-*`). They were never documented.
- `swc-color-handle` and `swc-color-loupe` set their picked color as the private `--_swc-color-handle-picked-color` and `--_swc-color-loupe-picked-color`. The component sets them from `color`, so a consumer value had no effect.
