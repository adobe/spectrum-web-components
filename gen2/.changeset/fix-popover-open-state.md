---
'@adobe/spectrum-wc-core': patch
'@adobe/spectrum-wc': patch
---

**fix(popover):** Fixed two cases where the `open` property of `<swc-popover>` didn't match what was on screen. No consumer action required.

- A modal popover that you closed and opened again right away stayed visible, but `open` changed to `false`. Now `open` stays `true`. When you set `open` to `false` on a modal popover, `swc-close` now fires as soon as the dialog closes, the same as for a non-modal popover.
- In Safari, a non-modal popover that the browser hid because a modal dialog opened kept `open` set to `true`. Now `open` changes to `false` and `swc-close` fires, the same as in other browsers.
