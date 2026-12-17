---
'@adobe/spectrum-wc-core': minor
'@adobe/spectrum-wc': patch
---

**feat(core):** Added `PressController`, a Lit reactive controller that tracks keyboard pressed state on host-focused custom elements and reflects it to `ElementInternals.states` as `:state(pressed)`.

Browsers only match CSS `:active` during keyboard activation (`Space` / `Enter`) for native interactive elements (`<button>`, `<input>`, `<a>`), not for host-focused custom elements using `tabindex` and `keydown` handlers. `<swc-radio>` and `<swc-menu-item>` now adopt `PressController` so their down-state styling responds to keyboard presses via `:host(:state(pressed))` alongside native pointer `:host(:active)`. `<swc-radio>` also now ignores modified `Space` shortcuts (such as `Shift+Space` or `Ctrl+Space`) on activation so keyboard behavior matches the pressed state and `<swc-menu-item>`.
