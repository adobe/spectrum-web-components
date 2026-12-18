---
'@adobe/spectrum-wc': minor
'@adobe/spectrum-wc-core': minor
---

Add the gen2 `<swc-menu-item-radio>`, the Spectrum 2 single-selection menu row.

- **API**: `checked` (reflected boolean, default `false`), `disabled` (reflected boolean, default `false`), `size` (propagated from `<swc-menu>`), fixed `role="menuitemradio"`, direct-sibling mutual exclusion, and a non-cancelable `change` event on user selection.
- **Accessibility**: `aria-checked="true" | "false"`, `aria-disabled="true"` keeping disabled rows arrow-reachable, `Space` keeps the menu open with focus retained, `Enter` and pointer click close the menu, and opening focuses the checked row when one exists.
- **Menu integration**: `<swc-menu>` collects, sizes, and navigates `<swc-menu-item-radio>` rows, and emits a dev-mode warning when mixing item selection types as direct children without `<swc-menu-section>`.
