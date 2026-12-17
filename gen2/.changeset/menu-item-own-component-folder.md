---
'@adobe/spectrum-wc': patch
'@adobe/spectrum-wc-core': patch
---

Move `swc-menu-item` into its own component folder, matching `swc-menu-separator` and every other gen2 component.

`MenuItem` and `MenuItemBase` previously lived inside the `menu` folder, so the row had no docs page, no stories, and no element folder of its own. They now sit in `components/menu-item` in both packages, with their own Storybook docs page, stories, tests, and accessibility spec.

Import paths change for anyone reaching past the package entry points:

- `@adobe/spectrum-wc/components/menu.js` no longer re-exports `MenuItem`; import it from `@adobe/spectrum-wc/components/menu-item.js`.
- `@adobe/spectrum-wc/components/menu/swc-menu-item.js` moves to `@adobe/spectrum-wc/components/menu-item/swc-menu-item.js`.
- `MenuItemBase` moves from `@adobe/spectrum-wc-core/components/menu/MenuItem.base.js` to `@adobe/spectrum-wc-core/components/menu-item/MenuItem.base.js`.
- `MENU_ITEM_VALID_SIZES` and the `MenuItemSize` type move from `@adobe/spectrum-wc-core/components/menu/MenuItem.types.js` to `@adobe/spectrum-wc-core/components/menu-item/MenuItem.types.js`.

The element's tag name, API, styling, and behavior are unchanged, and `swc-menu` still registers `swc-menu-item` as a dependency, so markup that only uses `<swc-menu>` and `<swc-menu-item>` needs no change.
