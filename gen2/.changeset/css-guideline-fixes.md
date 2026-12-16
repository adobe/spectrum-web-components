---
'@adobe/spectrum-wc': patch
---

- **Fixed**: `<swc-illustrated-message>` places its actions 24px below the description, per the design spec, and no longer adds an empty gap when there's no description.
- **Added**: `--swc-illustrated-message-content-to-actions` on `<swc-illustrated-message>` sets the gap above the actions. `<swc-dropzone>` overrides it for a reduced value.
- **Fixed**: `<swc-badge>` now applies the CJK line height to Chinese, Japanese, and Korean text. Previously the CJK rule had no effect.
- **Fixed**: `<swc-status-light>` respects a `--swc-status-light-line-height` override for CJK text.
- **Fixed**: `<swc-suggestion-group>` keeps its heading styles when the page styles headings globally. Add a class to the slotted heading to style it yourself.
- **Fixed**: `<swc-close-button>`, `<swc-color-handle>`, `<swc-color-loupe>`, `<swc-infield-button>`, `<swc-radio>`, `<swc-tabs>`, `<swc-message-sources>`, and the chevrons in `<swc-accordion-item>` and `<swc-response-status>` turn off their motion when the user prefers reduced motion.
- **Added**: `--swc-tabs-gap` on `<swc-tabs>` sets the space between tabs.
- **Fixed**: `<swc-tabs>` sets compact density from the host, so consumer overrides of `--swc-tabs-gap`, `--swc-tab-height`, `--swc-tab-padding-block`, and `--swc-tab-padding-block-end` now apply. A disabled tab list always shows the disabled indicator color, even when `--swc-tabs-indicator-color` is overridden.
- **Fixed**: An open `<swc-accordion-item>` in a right-to-left layout now correctly points its chevron down.
