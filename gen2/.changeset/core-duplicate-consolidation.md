---
'@adobe/spectrum-wc-core': minor
'@adobe/spectrum-wc': patch
---

**refactor(core):** Consolidated duplicate implementations in core and fixed dev-mode warning links.

- Dev-mode warnings about `size` from `<swc-dropzone>`, `<swc-menu-item>`, `<swc-ui-icon>`, and `<swc-ai-button>` now link to their docs page. They linked to pages that don't exist.
- `<swc-prompt-field>` now uses the shared size handling. Removing its `size` attribute sets it back to `size="m"`, as on other sized components.
- Core: removed `DisabledMixin`, which no component used. Components set `aria-disabled` themselves, because the mixin's `tabindex` handling conflicts with `FocusgroupNavigationController`.
- Removed the `@adobe/spectrum-wc/utils/*` subpath. Its only module, `utils/id.js` (`uniqueId()`), moved to core.
- Core: added `uniqueId()` (moved from `@adobe/spectrum-wc`), `docsUrl()`, and `constructorOf()` to `@adobe/spectrum-wc-core/utils`. `componentDocsHref()` now takes the element instead of its tag name and reads an optional static `docsSlug`.
- Core: added `ActionButtonBase`, made `ButtonBase` generic over its size type, and added the shared form-field values `FIELD_LABEL_POSITIONS`, `FIELD_NECESSITY_INDICATORS`, and `DEFAULT_NECESSITY_INDICATOR_TEXT` to `@adobe/spectrum-wc-core/types`. The radio group and text field constants now alias them.
- Core: `BadgeBase`, `StatusLightBase`, and `ProgressCircleBase` now set their static value lists and declare `variant` and `staticColor` themselves, so subclasses no longer have to.
