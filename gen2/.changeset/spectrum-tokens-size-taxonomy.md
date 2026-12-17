---
'@adobe/spectrum-wc-core': minor
'@adobe/spectrum-wc': minor
---

Update to `@adobe/spectrum-tokens` 15.9.1 and the Spectrum 2 size token taxonomy.

- **Removed**: `<swc-avatar>` sizes `600`, `800`, `1100`, `1300` and `1500`, and `<swc-thumbnail>` sizes `600` and `800`, which aren't steps on the Spectrum 2 size scale. Use the nearest supported size; each component's migration guide lists them.
- **Removed**: Component-specific token custom properties that Spectrum replaced with shared size tokens, such as `--swc-component-height-*` (now `--swc-base-height-*`) and `--swc-avatar-size-*` and `--swc-thumbnail-size-*` (now `--swc-visual-size-*`). Update any direct references in your own CSS.
- **Changed**: `<swc-status-light>` dot sizes follow the UI icon scale; the extra-large dot is `16px`, up from `14px`.
- **Changed**: `<swc-radio>` controls are `2px` larger at every size (`14px`, `16px`, `18px` and `20px` for sizes `s` through `xl`), following the shared `control-size-*` scale.
- **Changed**: `<swc-accordion>` has a `192px` minimum width, down from `200px`.
- **Changed**: `<swc-illustrated-message>` maximum widths are `352px` vertical and `512px` horizontal, down from `380px` and `535px`.
- **Changed**: `<swc-text-field>` default widths follow the shared `field-width-*` scale (`144px`, `192px`, `240px` and `288px` for sizes `s` through `xl`).
- **Changed**: `<swc-tooltip>` has a `144px` maximum width, down from `160px`, and its tip height is `4px`, down from `5px`.
- **Changed**: A horizontal `<swc-divider>` has a `16px` minimum width, down from `200px`. Set `--swc-divider-minimum-inline-size` to keep a larger minimum.
