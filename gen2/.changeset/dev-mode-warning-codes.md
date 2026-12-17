---
'@adobe/spectrum-wc': minor
'@adobe/spectrum-wc-core': minor
---

**feat(core):** Dev mode warnings now have stable codes, an app hook, and an opt-in page check.

- Every gen2 dev mode warning starts with a stable code, such as `[SWC-ENUM-INVALID]`, and links to the section for that code in the "Dev mode warnings" guide. Repeated warnings are deduplicated by code, so a change to the message text doesn't change which warnings show.
- `window.__swc.onWarning(handler)` calls `handler` with each warning (code, message, elements) in development builds, so apps can fail their own tests on warnings or send them to their logging.
- `window.__swc.monitor = true` checks page invariants after components update, such as ID references that resolve and one tab stop per roving group, and reports each broken rule as an `SWC-INVARIANT-VIOLATION` warning.
- A page that loads more than one version of `@adobe/spectrum-wc-core` gets an `SWC-MULTIPLE-CORE-VERSIONS` warning in development.
- New dev warnings: `SWC-SHOW-FAILED` when Popover or Menu can't show its surface, `SWC-LANGUAGE-INVALID` for an invalid `lang`, and `SWC-VALUE-NOT-FINITE` for a non-finite placement.
- `@adobe/spectrum-wc` now ships a development build (`*.dev.js`, picked by the `development` export condition) next to the production build. The production build no longer contains warning messages or codes.
- `swc-divider`, `swc-action-button`, and `swc-close-button` no longer warn when `static-color` is removed.
- ColorController no longer accepts color strings with extra text before or after an `rgb()`, `hsl()`, or `hsv()` value, such as `xrgb(1, 2, 3)`.
