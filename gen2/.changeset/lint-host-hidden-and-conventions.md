---
'@adobe/spectrum-wc': patch
'@adobe/spectrum-wc-core': patch
'@adobe/spectrum-wc-icons': patch
---

Fix the `hidden` attribute and align component CSS with the gen2 conventions that new lint rules now enforce.

- **Hidden**: every component whose `:host` sets `display` now also has `:host([hidden]) { display: none; }`, so the `hidden` attribute hides the element. Before, the component's own `display` value won and the element stayed visible.
- **Progress bar**: the indeterminate keyframes are now `swc-progress-bar-indeterminate-loop-ltr` and `swc-progress-bar-indeterminate-loop-rtl`.
- **Tabs and prompt field**: internal shadow DOM classes follow the `swc-` pattern (`.swc-Tabs-tablist`, `.swc-Tabs-selectionIndicator`, and `.is-dragged`).
- **Prompt field**: dev-mode warnings use the shared `isDebug()` and `warnIf()` helpers, so production builds drop them.
- **Docs**: `@example` blocks for every concrete element, and JSDoc examples use `swc-*` icons instead of gen1 `sp-icon-*` elements.
