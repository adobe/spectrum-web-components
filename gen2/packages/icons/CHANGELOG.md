# @adobe/spectrum-wc-icons

## 2.0.0-beta.9

### Minor Changes

- **gen2**:
  - [#6812](https://github.com/adobe/spectrum-web-components/pull/6812) [`fe68124`](https://github.com/adobe/spectrum-web-components/commit/fe68124c836f9cefacb9381605b2cbecae19a19b) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(gen2):** Package import paths now always end in `.js`, and every subpath export points at a file that exists in the published package. Several import paths change (breaking).
    - Barrels are sibling files instead of `index.js` files inside a folder. Import `@adobe/spectrum-wc/components/badge.js` (previously `@adobe/spectrum-wc/badge` or `@adobe/spectrum-wc/components/badge`) and `@adobe/spectrum-wc/patterns/ai-toolkit/response-status.js`.
    - Core components have no barrel. Import each component file directly, for example `@adobe/spectrum-wc-core/components/badge/Badge.base.js` and `@adobe/spectrum-wc-core/components/badge/Badge.types.js` (previously `@adobe/spectrum-wc-core/components/badge`).
    - Core folders use the same form: `@adobe/spectrum-wc-core/element.js`, `mixins.js`, `utils.js`, `controllers.js`, `directives.js`, and one file for each controller or directive, such as `controllers/placement-controller.js` and `directives/pending-spinner.js`.
    - The focus group navigation controller is exported as `@adobe/spectrum-wc-core/controllers/focusgroup-navigation-controller.js`. The previous `controllers/focus-group-navigation-controller.js` export pointed at a file that did not exist.
    - Class files and registration modules keep their paths, for example `@adobe/spectrum-wc/components/badge/Badge.js` and `@adobe/spectrum-wc/components/badge/swc-badge.js`.
    - Extensionless subpaths (such as `@adobe/spectrum-wc/badge` and `@adobe/spectrum-wc-core/element`) and `/index.js` subpaths no longer work. Use the `.js` forms above.
    - Core no longer exports individual files inside its other folders (such as `element/define-element.js` or `utils/capitalize.js`); import them from the folder barrel. The internal warning helpers in `element/spectrum-element.js` are no longer public.
    - `@adobe/spectrum-wc` no longer exports `utils/*` or component CSS modules (`*.css.js`), and `@adobe/spectrum-wc-icons` no longer exports `stylesheets/*`.
    - `@adobe/spectrum-wc` and `@adobe/spectrum-wc-core` have no package root export, `main`, or `module` field. Core no longer ships `typesVersions`, so TypeScript consumers need `moduleResolution` set to `node16`, `nodenext`, or `bundler`.

### Patch Changes

- **icons**:
  - [#6918](https://github.com/adobe/spectrum-web-components/pull/6918) [`96f209a`](https://github.com/adobe/spectrum-web-components/commit/96f209ad26084ff566206f0f9839027a34aed6bb) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **refactor(icons):** Workflow icon elements import `IconBase` from `@adobe/spectrum-wc-core/components/icon/Icon.base.js` and `defineElement` from `@adobe/spectrum-wc-core/element.js`. `@adobe/spectrum-wc-core` adds exports for these paths and for `components/icon/Icon.types.js`.

## 2.0.0-beta.8

### Minor Changes

- **icons**:
  - [#6921](https://github.com/adobe/spectrum-web-components/pull/6921) [`cc19eb9`](https://github.com/adobe/spectrum-web-components/commit/cc19eb990c9e76a642d3c002ac26f673c1e84ded) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **feat(icons):** Update workflow icons to S2 Icon Global Set Open Source 7.6.0.

    Add `AIChatConversation`, `AIExpand`, `AIFill`, `AIImageGenerate`, `AIImage`, `AILayer`, and `AISearch` as custom elements and SVG-string functions. All seven icons are included in the workflow icon gallery.

### Patch Changes

- **icons**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - **fix(icons):** Stopped rewriting an invalid `size` on workflow icons, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the icon renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- [#6953](https://github.com/adobe/spectrum-web-components/pull/6953) [`9f0a26c`](https://github.com/adobe/spectrum-web-components/commit/9f0a26ca8314ae07f3c8611d0f8749dee7cbf9ce) Thanks [@5t3ph](https://github.com/5t3ph)! - - **Updated**: Component hosts now match their rendered box in flex and grid parents. Centering no longer collapses a divider, progress bar, or drop zone, and a taller sibling no longer stretches buttons, badges, status lights, or other inline components. Avatar, badge, status light, tab, and progress circle no longer set `place-self`, so they follow the parent's alignment; set `place-self: center` on a progress circle to keep it centered in a flex or grid parent. AI toolkit patterns are unchanged.
  - **Updated**: Outside flex and grid parents, `<swc-action-group>`, `<swc-progress-bar>`, `<swc-meter>`, `<swc-avatar>`, and `<swc-progress-circle>` are now block-level instead of inline, so avatars and progress circles stack in block flow instead of sitting side by side. Button, action button, close button, and status light now align to the text baseline instead of `vertical-align: top` or `middle`. Set `vertical-align` on the host to restore the previous alignment.
  - **Updated**: `<swc-icon>` and the workflow icons are now `display: inline-block` and no longer shrink in a flex row.
  - **Added**: `--swc-divider-minimum-inline-size` and `--swc-divider-minimum-block-size` on `<swc-divider>`.
  - **Removed**: `--swc-accordion-min-inline-size`. Set `min-inline-size` on `<swc-accordion>` instead.

## 2.0.0-beta.7

### Minor Changes

- **icons**:
  - [#6917](https://github.com/adobe/spectrum-web-components/pull/6917) [`f8f755c`](https://github.com/adobe/spectrum-web-components/commit/f8f755c7d46a88d8423704be555645b0d13c27da) Thanks [@miwha-adobe](https://github.com/miwha-adobe)! - **feat(icons):** Updated workflow icons to S2 Icon Global Set Open Source 7.5.0.
    - Added `<swc-icon-arrow-ui-left>`, `<swc-icon-arrow-ui-right>`, `<swc-icon-panel-collapse>`, `<swc-icon-panel-expand>`, `<swc-icon-panel-right-collapse>`, and `<swc-icon-panel-right-expand>`, with corresponding SVG-string functions.
    - Updated the `AIMark` and `StarFilled` artwork.
    - Fixed introduction-version metadata so existing icons retained their original `@since` values during regeneration, while new icons received the current package version.

## 2.0.0-beta.6

## 2.0.0-beta.5

### Minor Changes

- [#6733](https://github.com/adobe/spectrum-web-components/pull/6733) [`a452024`](https://github.com/adobe/spectrum-web-components/commit/a452024db3b745563105463b91384f1fad2fe1c8) Thanks [@caseyisonit](https://github.com/caseyisonit)! - Publish consumer documentation for the Spectrum 2 icon families and make UI icons deliverable.
  - **UI icons are now deliverable.** `<swc-ui-icon>` (chevrons, checkmarks, arrows, and other control internals) ships from `@adobe/spectrum-wc` with its own consumer docs page next to workflow icons, rather than being internal-only.
  - **Custom SVG contract documented.** The `<swc-icon>` frame now has a public docs page describing the contract for a slotted SVG: a single `<svg>` with a `viewBox`, no `width`/`height`, and `fill="currentColor"` so it follows text color and `--swc-icon-color`.
  - **Per-family usage docs** for UI icons and the `<swc-icon>` frame, plus the 1st-gen icon migration guide, are now part of the published Storybook build (previously excluded as internal-only pages).
  - **Removed the `elements/*` shared-template catalog.** `@adobe/spectrum-wc/icon` no longer re-exports the `elements/*` `TemplateResult` helpers. Slot a workflow icon (as its custom element) or your own SVG into `<swc-icon>` instead.
  - **Removed `--swc-close-button-icon-size` (breaking).** This documented `@cssprop` is gone from `<swc-close-button>`. The cross icon now sizes from the button's `size` attribute (forwarded to `<swc-ui-icon>`), keeping the box and the optical step in sync. Remove any `--swc-close-button-icon-size` override; use `size` to change the icon, and `--swc-close-button-size` to size the button box.
  - **Icon hosts now render `display: block` (breaking).** `<swc-icon>`, `<swc-ui-icon>`, and every workflow icon element previously rendered `inline-flex`. If you relied on an icon flowing inline with text, place it inside an inline or flex container.
  - **New workflow icons.** `AIMark` (`<swc-icon-ai-mark>`, `Icon_AIMark`) and `MoreVertical` (`<swc-icon-more-vertical>`, `Icon_MoreVertical`) ship from `@adobe/spectrum-wc-icons`, pulled from S2 Icon Global Set Open Source 7.2.0. The `Tag` icon artwork updates to match that set.

  The `@adobe/spectrum-wc-icons` change also moves the ambient `*.css` module declaration into `src/` so the package's generated type declarations resolve icon stylesheet imports cleanly.

### Patch Changes

- [#6821](https://github.com/adobe/spectrum-web-components/pull/6821) [`71cd416`](https://github.com/adobe/spectrum-web-components/commit/71cd4165c055d9c282a2d128d16a684c33cd4954) Thanks [@caseyisonit](https://github.com/caseyisonit)! - **fix(icons):** The element stylesheet (`stylesheets/icon-base.css`) is now a generated, verbatim copy of the shared `<swc-icon>` stylesheet in `@adobe/spectrum-wc`, so workflow icons can no longer drift from `<swc-icon>` and `<swc-ui-icon>`. The copy adds `box-sizing: border-box` to the inner `svg`, which has no visual effect. Contributors edit `gen2/packages/swc/stylesheets/_lit-styles/icon-base.css` and run `yarn generate:icon-styles`; the package build fails if the copy is out of date.

## 2.0.0-beta.4

## 2.0.0-beta.3

### Minor Changes

- [#6562](https://github.com/adobe/spectrum-web-components/pull/6562) [`f927ec3`](https://github.com/adobe/spectrum-web-components/commit/f927ec347b6a46f9857759b6830679d4cfdc5c14) Add `@adobe/spectrum-wc-icons`, a new public package delivering the Spectrum 2 **workflow icons** (the icons consumers pick: star, folder, arrows, and the like).
  - **Two outputs per icon, neither coupling a consumer to Lit**: a per-icon custom element (`<swc-icon-star>`) that renders in any framework with zero ceremony, and a per-icon SVG-string function (`Icon_Star()`) as the framework-agnostic, tree-shakeable substrate (usable via `innerHTML`, React `dangerouslySetInnerHTML`, Vue `v-html`, or Lit `unsafeSVG`).
  - **API**: every element extends `IconBase`, so it carries `size` (`xs`–`xl`) and host-owned accessibility (`accessible-label` sets `role="img"` + `aria-label`; empty is decorative `aria-hidden`). Color follows CSS `color` with a `--swc-icon-color` override.
  - **Tree-shaking**: per-icon subpath exports (`@adobe/spectrum-wc-icons/swc-icon-star.js`, `@adobe/spectrum-wc-icons/Star.js`) mean an app ships only the icons it imports; a register-all `elements.js` and a `manifest.js` (name + tag list) are provided for galleries and pickers.
  - **Naming**: for an A4U logical name `<Name>`, the function is `Icon_`<Name>`()`, the element class `Icon`<Name>`, and the tag `swc-icon-`<kebab>` (`AddCircle` → `<swc-icon-add-circle>`, `3DAsset` → `<swc-icon-3d-asset>`).
  - **Generation, docs, and tests**: art is generated from the Adobe A4U S2 Icon Global Set (Open Source) by a workflow generator that reuses the shared `icon-source/utils/` cleanup; a custom-elements manifest is produced, a Storybook gallery previews the full set, and the package ships unit, accessibility, VRT, and tree-shaking coverage.
