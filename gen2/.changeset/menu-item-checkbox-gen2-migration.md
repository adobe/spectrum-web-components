---
'@adobe/spectrum-wc': minor
'@adobe/spectrum-wc-core': minor
---

Add the gen2 `<swc-menu-item-checkbox>`, the Spectrum 2 multi-select menu row.

- **API**: `checked` (reflected boolean, default `false`), `disabled` (reflected), and `size` (`s`–`xl`, default `m`, propagated from `<swc-menu>`). Dispatches a non-cancelable `change` event (`bubbles: true, composed: true`) on user toggle. Supports the same named slots as `<swc-menu-item>` (`label`, `visual`, `description`, `secondary`).
- **Accessibility**: fixed `role="menuitemcheckbox"` and `aria-checked="true" | "false"` on the host; decorative checkbox indicator marked `aria-hidden="true"` with no nested interactive controls; non-form-associated. `<kbd>`Space</kbd>`and pointer clicks toggle`checked`while keeping the menu open;`<kbd>`Enter</kbd>` toggles `checked`, closes the menu, and restores trigger focus.
- **Menu integration**: `MenuBase` and `MENU_ITEM_TAGS` now discover, size, and navigate `<swc-menu-item-checkbox>` rows, focus and scroll the first enabled checked row into view on open, and warn in dev mode when different item selection types are mixed as direct children of `<swc-menu>`.
- **Styling**: Spectrum 2 checkbox indicator layered on `menu-item.css` across all four sizes, light/dark themes, and forced-colors mode, exposing state-scoped `--swc-menu-item-checkbox-*` custom properties.
- **Docs and tests**: added dedicated `components/menu-item-checkbox/` folder, `menu-item-checkbox.mdx`, stories, unit/interaction tests, Playwright ARIA/trusted-input specs, and VRT coverage.
