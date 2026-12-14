---
'@adobe/spectrum-wc': patch
---

- **Fixed**: `<swc-illustrated-message>` places its actions 24px below the description, per the design spec, and no longer adds an empty gap when there's no description.
- **Added**: `--swc-illustrated-message-content-to-actions` on `<swc-illustrated-message>` sets the gap above the actions. `<swc-dropzone>` overrides it for a reduced value.
- **Fixed**: `<swc-badge>` now applies the CJK line height to Chinese, Japanese, and Korean text. Previously the CJK rule had no effect.
- **Fixed**: `<swc-status-light>` respects a `--swc-status-light-line-height` override for CJK text.
- **Fixed**: `<swc-suggestion-group>` keeps its heading styles when the page styles headings globally. Add a class to the slotted heading to style it yourself.
- **Fixed**: `<swc-close-button>`, `<swc-color-handle>`, `<swc-color-loupe>`, `<swc-infield-button>`, `<swc-radio>`, `<swc-tabs>`, and `<swc-message-sources>` turn off their motion when the user prefers reduced motion.
