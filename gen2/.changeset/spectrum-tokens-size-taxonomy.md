---
'@adobe/spectrum-wc-core': minor
'@adobe/spectrum-wc': minor
---

Update to `@adobe/spectrum-tokens` 15.9.1 and the Spectrum 2 size token taxonomy.

- **Removed**: `<swc-avatar>` sizes `600`, `800`, `1100`, `1300` and `1500`, and `<swc-thumbnail>` sizes `600` and `800`, which aren't steps on the Spectrum 2 size scale. Use the nearest supported size; each component's migration guide lists them.
- **Removed**: Component-specific token custom properties that Spectrum replaced with shared size tokens, such as `--swc-component-height-*` (now `--swc-base-height-*`) and `--swc-avatar-size-*` and `--swc-thumbnail-size-*` (now `--swc-visual-size-*`). Update any direct references in your own CSS.
- **Changed**: `<swc-status-light>` dot sizes follow the UI icon scale, so the small dot is `8px` and the extra-large dot is `16px`.
- **Changed**: `<swc-text-field>` default widths follow the shared `field-width-*` scale (`144px`, `192px`, `240px` and `288px` for sizes `s` through `xl`).
- **Changed**: `<swc-tooltip>` tip is `8px` by `4px`, down from `10px` by `5px`.
- **Changed**: A horizontal `<swc-divider>` has a `16px` minimum width, down from `200px`. Set `--swc-divider-minimum-inline-size` to keep a larger minimum.
