---
'@adobe/spectrum-wc': patch
'@adobe/spectrum-wc-core': minor
---

**feat(dev-validation):** `validateEnum` now takes `property` (the property name) instead of `prop` and `value`. TypeScript checks that `property` is a public property of the element and that every value in `valid` has that property's type. The warning names the attribute that Lit derives from the property declaration. Pass `value` only when the value to check is not `element[property]`.

These elements now warn in dev mode when an enum-like attribute has an invalid value: `swc-conversation-turn` (`type`), `swc-message-feedback` (`status`), `swc-prompt-field` (`variant`, `loader`), `swc-thread-alert` (`variant`), `swc-upload-attachment` (`type`, `size`), `swc-user-message` (`type`), and `swc-ui-icon` (`icon`). `swc-ui-icon` reported an unknown `icon` with `console.warn` in every build; it now uses the dev-mode warning system, so production builds no longer log it.
