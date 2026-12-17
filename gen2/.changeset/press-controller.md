---
'@adobe/spectrum-wc-core': minor
'@adobe/spectrum-wc': minor
---

**feat(core):** Added `PressController`, a Lit reactive controller that tracks keyboard pressed state on host-focused custom elements and reflects it to `ElementInternals.states` as `:state(pressed)`.

Browsers only match CSS `:active` during keyboard activation (<kbd>Space</kbd> / <kbd>Enter</kbd>) for native interactive elements (`<button>`, `<input>`, `<a>`), not for host-focused custom elements using `tabindex` and `keydown` handlers. `<swc-radio>` and `<swc-menu-item>` now adopt `PressController` so their down-state styling responds to keyboard presses via `:host(:state(pressed))` alongside native pointer `:host(:active)`. `<swc-radio>` also now ignores modified <kbd>Space</kbd> shortcuts (such as <kbd>Shift</kbd> + <kbd>Space</kbd> or <kbd>Ctrl</kbd> + <kbd>Space</kbd>) on activation so keyboard behavior matches the pressed state and `<swc-menu-item>`.
