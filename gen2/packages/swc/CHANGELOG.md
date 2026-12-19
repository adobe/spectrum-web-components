# @adobe/spectrum-wc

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

- [#7022](https://github.com/adobe/spectrum-web-components/pull/7022) [`5d9f994`](https://github.com/adobe/spectrum-web-components/commit/5d9f994299cf382888626d2470bdbd19de9cee76) Thanks [@5t3ph](https://github.com/5t3ph)! - Update to `@adobe/spectrum-tokens` 15.9.1 and the Spectrum 2 size token taxonomy.
  - **Removed**: `<swc-avatar>` sizes `600`, `800`, `1100`, `1300` and `1500`, and `<swc-thumbnail>` sizes `600` and `800`, which aren't steps on the Spectrum 2 size scale. Use the nearest supported size; each component's migration guide lists them.
  - **Removed**: Component-specific token custom properties that Spectrum replaced with shared size tokens, such as `--swc-component-height-*` (now `--swc-base-height-*`) and `--swc-avatar-size-*` and `--swc-thumbnail-size-*` (now `--swc-visual-size-*`). Update any direct references in your own CSS.
  - **Changed**: `<swc-status-light>` dot sizes follow the UI icon scale; the extra-large dot is `16px`, up from `14px`.
  - **Changed**: `<swc-radio>` controls are `2px` larger at every size (`14px`, `16px`, `18px` and `20px` for sizes `s` through `xl`), following the shared `control-size-*` scale.
  - **Changed**: `<swc-accordion>` has a `192px` minimum width, down from `200px`.
  - **Changed**: `<swc-illustrated-message>` maximum widths are `352px` vertical and `512px` horizontal, down from `380px` and `535px`.
  - **Changed**: `<swc-text-field>` default widths follow the shared `field-width-*` scale (`144px`, `192px`, `240px` and `288px` for sizes `s` through `xl`).
  - **Changed**: `<swc-tooltip>` has a `144px` maximum width, down from `160px`, and its tip height is `4px`, down from `5px`.
  - **Changed**: A horizontal `<swc-divider>` has a `16px` minimum width, down from `200px`. Set `--swc-divider-minimum-inline-size` to keep a larger minimum.

### Patch Changes

- **ai-button**:
  - [#6998](https://github.com/adobe/spectrum-web-components/pull/6998) [`ef51f0c`](https://github.com/adobe/spectrum-web-components/commit/ef51f0ca10025ddc3ec449e6c2f197ae971aff89) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(ai-button):** Updated `<swc-ai-button>` to use a regular (`400`) label weight and a stronger bottom glow color to align with the Spectrum 2 design, while preserving rendered contrast over dark and light backdrops.

- **menu, popover, tooltip**:
  - [#6922](https://github.com/adobe/spectrum-web-components/pull/6922) [`f4fed72`](https://github.com/adobe/spectrum-web-components/commit/f4fed72c2ae20cc97bd07cbddc4bf8aef41a65d7) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(menu, popover, tooltip):** Changed the open and close animation of `<swc-menu>`, `<swc-popover>`, and `<swc-tooltip>` to match React Spectrum S2: all three now fade and slide over 200 ms, opening with `ease` and closing with ease-in, so a closing surface no longer drops out abruptly.

- [#7017](https://github.com/adobe/spectrum-web-components/pull/7017) [`d52c1fa`](https://github.com/adobe/spectrum-web-components/commit/d52c1faaa4f4486af74c6256eb4f18d2b9639f76) Thanks [@5t3ph](https://github.com/5t3ph)! - - **Fixed**: `<swc-illustrated-message>` places its actions 24px below the description, per the design spec, and no longer adds an empty gap when there's no description.
  - **Added**: `--swc-illustrated-message-content-to-actions` on `<swc-illustrated-message>` sets the gap above the actions. `<swc-dropzone>` overrides it for a reduced value.
  - **Fixed**: `<swc-badge>` now applies the CJK line height to Chinese, Japanese, and Korean text. Previously the CJK rule had no effect.
  - **Fixed**: `<swc-status-light>` respects a `--swc-status-light-line-height` override for CJK text.
  - **Fixed**: `<swc-suggestion-group>` keeps its heading styles when the page styles headings globally. Add a class to the slotted heading to style it yourself.
  - **Fixed**: `<swc-close-button>`, `<swc-color-handle>`, `<swc-color-loupe>`, `<swc-infield-button>`, `<swc-radio>`, `<swc-tabs>`, `<swc-message-sources>`, and the chevrons in `<swc-accordion-item>` and `<swc-response-status>` turn off their motion when the user prefers reduced motion.
  - **Added**: `--swc-tabs-gap` on `<swc-tabs>` sets the space between tabs.
  - **Fixed**: `<swc-tabs>` sets compact density from the host, so consumer overrides of `--swc-tabs-gap`, `--swc-tab-height`, `--swc-tab-padding-block`, and `--swc-tab-padding-block-end` now apply. A disabled tab list always shows the disabled indicator color, even when `--swc-tabs-indicator-color` is overridden.
  - **Fixed**: An open `<swc-accordion-item>` in a right-to-left layout now correctly points its chevron down.

- [#6980](https://github.com/adobe/spectrum-web-components/pull/6980) [`79c94fa`](https://github.com/adobe/spectrum-web-components/commit/79c94fac11bc149dfc4d64d1ccd335d36e0644c1) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - Fix a tooltip staying open when the pointer briefly crosses another tooltip's trigger after leaving its own. Each tooltip now closes on its own timer without changing the shared hover warm-up behavior.

- [#6979](https://github.com/adobe/spectrum-web-components/pull/6979) [`aa3331b`](https://github.com/adobe/spectrum-web-components/commit/aa3331b14a7d9e6e2949b13957b79bbf048cb38c) Thanks [@Rajdeepc](https://github.com/Rajdeepc)! - Move `swc-menu-item` into its own component folder, matching `swc-menu-separator` and every other gen2 component.

  `MenuItem` and `MenuItemBase` previously lived inside the `menu` folder, so the row had no docs page, no stories, and no element folder of its own. They now sit in `components/menu-item` in both packages, with their own Storybook docs page, stories, tests, and accessibility spec.

  Import paths change for anyone reaching past the package entry points:
  - `@adobe/spectrum-wc/components/menu.js` no longer re-exports `MenuItem`; import it from `@adobe/spectrum-wc/components/menu-item.js`.
  - `@adobe/spectrum-wc/components/menu/swc-menu-item.js` moves to `@adobe/spectrum-wc/components/menu-item/swc-menu-item.js`.
  - `MenuItemBase` moves from `@adobe/spectrum-wc-core/components/menu/MenuItem.base.js` to `@adobe/spectrum-wc-core/components/menu-item/MenuItem.base.js`.
  - `MENU_ITEM_VALID_SIZES` and the `MenuItemSize` type move from `@adobe/spectrum-wc-core/components/menu/MenuItem.types.js` to `@adobe/spectrum-wc-core/components/menu-item/MenuItem.types.js`.

  The element's tag name, API, styling, and behavior are unchanged, and `swc-menu` still registers `swc-menu-item` as a dependency, so markup that only uses `<swc-menu>` and `<swc-menu-item>` needs no change.

- Updated dependencies [[`fe68124`](https://github.com/adobe/spectrum-web-components/commit/fe68124c836f9cefacb9381605b2cbecae19a19b), [`96f209a`](https://github.com/adobe/spectrum-web-components/commit/96f209ad26084ff566206f0f9839027a34aed6bb)]:
  - @adobe/spectrum-wc-icons@2.0.0-beta.9

## 2.0.0-beta.8

### Major Changes

- [#6894](https://github.com/adobe/spectrum-web-components/pull/6894) [`04d38e5`](https://github.com/adobe/spectrum-web-components/commit/04d38e59bb587b21f457558e1e5119d8f793c372) Thanks [@aramos-adobe](https://github.com/aramos-adobe)! - `User message`: BREAKING: Added grouped card and media attachment layouts with wrapping and native scrolling. Removed the message-level `title` and `subtitle` slots while preserving `type="copy"` as the default. Consumer action: move attachment titles and subtitles into nested `<swc-upload-attachment>` tiles, and render prompt text in a separate `<swc-user-message>` within the same `<swc-conversation-turn type="user">`.

### Minor Changes

- **ai-button**:
  - [#6875](https://github.com/adobe/spectrum-web-components/pull/6875) [`d31c855`](https://github.com/adobe/spectrum-web-components/commit/d31c855f6ce943fbe439f65fded6e10ca947dff6) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **feat(ai-button):** Add `<swc-ai-button>` to the AI toolkit: a pill-shaped button that starts an AI action, such as "Ask AI".
    - Shows an S2 workflow icon before an optional label: the AI mark by default, or one of 7 AI workflow icons set with `icon` (`ai-chat-conversation`, `ai-expand`, `ai-fill`, `ai-image`, `ai-image-generate`, `ai-layer`, or `ai-search`). Without a label, it renders as a circular icon-only button that takes its name from `accessible-label`.
    - An element in the `icon` slot replaces the built-in icon. Use it only when no AI icon fits.
    - Supports the `m` (default), `l`, and `xl` sizes and the disabled state, in light and dark themes. Given the intended use cases of the AI button, there's no small size. A gradient glow grows on hover.
    - Adds a translucent contrast layer to keep enabled labels and icons legible over black and white backgrounds without changing the disabled appearance.
    - Uses an opaque system-colored face in forced-colors mode and clips the decorative glow to the rounded face.
    - Lets button subclasses provide the documentation URL used by missing-label warnings, so AI button warnings link to its pattern documentation.
    - Its appearance is fixed by design, so it has no public CSS custom properties.

- **core**:
  - [#6843](https://github.com/adobe/spectrum-web-components/pull/6843) [`43dffef`](https://github.com/adobe/spectrum-web-components/commit/43dffef4f47159dbea0954cdbcfc70e5889633df) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **feat(core):** Add experimental support for scoped custom element registries, so independently built apps on one page can each use their own version of Spectrum Web Components with the same tag names.
    - **`Component.define(registry)`:** Every component class can define itself in any registry, together with the elements it renders internally and the child elements it needs. With no argument, it uses the global registry. Defining the same class again does nothing.
    - **`@adobe/spectrum-wc/registry`:** A new entry that exports `getRegistry()`, `supportsScopedRegistries()`, and `ScopedRenderMixin`. `getRegistry()` returns the scoped registry of the loaded copy of Spectrum Web Components and creates it on the first call, so apps that load the same copy share it. Another copy, even of the same version, gets its own registry. It throws in browsers without scoped registry support. Mount an app with a global root element whose `shadowRootOptions` name the registry, and apply `ScopedRenderMixin` to the app's Lit elements, so they render Spectrum Web Components from that registry.
    - **Per-instance registries:** Components render their templates with the registry they were created in, including in existing shadow roots and light-DOM render roots. Components created in the global registry render as before. With Lit versions that read `creationScope.customElementRegistry`, components use it instead of the deprecated `creationScope.importNode()`.
    - **Class imports no longer register globally (breaking):** Importing a class, for example `CloseButton` from `@adobe/spectrum-wc/close-button`, no longer defines the elements it renders, such as `<swc-ui-icon>`, in the global registry. If you define a class yourself with `customElements.define()`, call `CloseButton.define()` or import its `swc-*.js` registration file instead.
    - **Registration files define required children:** Importing `swc-tabs.js` also defines `<swc-tab>` and `<swc-tab-panel>`, `swc-accordion.js` also defines `<swc-accordion-item>`, `swc-menu.js` also defines `<swc-menu-item>`, and `swc-radio-group.js` also defines `<swc-radio>`. Importing their own registration files as well still works.
    - **Tokens in shadow roots:** `tokens.css` also targets `:host`, and so does the `swc.css` rule that some tokens need to resolve. An app that loads both files in its shadow root gets its own version's tokens, even when the page loads another version. In the document, `:host` matches nothing, so pages don't change. If you load these files in a component's shadow root, they now set the tokens on that component, so token overrides on its ancestors no longer reach inside it.
    - **Icons inside `<swc-icon>`:** Text Field's invalid icon, Radio Group's error icon, and Thread Alert's status icons render inside `<swc-icon>`. Their registration files define `<swc-icon>` instead of workflow icon elements such as `<swc-icon-alert-triangle>`.
    - **`defineElement(name, constructor, registry)`:** Takes an optional registry and does nothing when the same constructor is already defined under that name.

    See the "Scoped registries" guide for usage and browser support.

- **radio-group, text-field**:
  - [#6914](https://github.com/adobe/spectrum-web-components/pull/6914) [`78a0cdb`](https://github.com/adobe/spectrum-web-components/commit/78a0cdb1d79020dc21bb4eae367d07b1ca420268) Thanks [@5t3ph](https://github.com/5t3ph)! - **feat(radio-group, text-field):** Added `<swc-radio-group>` and `<swc-radio>`, and aligned `<swc-text-field>` with the shared form-field behavior.
    - **Radio group**: Added `<swc-radio-group>` and `<swc-radio>`, the Spectrum 2 successors to `<sp-radio-group>` and `<sp-radio>`, with keyboard navigation and native form participation. Consumer action: see the radio group migration guide.
    - **Text field**:
      - Stopped reflecting `disabled` and `readonly` attributes onto its host. Consumer action: style with `:state(disabled)` or `[field-status]` instead.
      - Removed native `required` and the necessity indicator while `field-status="readonly"`, because a read-only field is barred from validation.
      - Corrected label spacing to the Spectrum 2 tokens: the necessity indicator and side-label gaps are smaller, and a side label now spans the description row.

- **thread-alert**:
  - [#6929](https://github.com/adobe/spectrum-web-components/pull/6929) [`20c8a37`](https://github.com/adobe/spectrum-web-components/commit/20c8a37acb79378ece450ccacae90c8d177ec537) Thanks [@aramos-adobe](https://github.com/aramos-adobe)! - **feat(thread-alert):** Add `<swc-thread-alert>` to the AI toolkit for compact status messages in conversations.

    Supports informative, positive, notice, negative, and neutral variants with token-based styling. Consumers provide one named Close button and an optional single action button. Applications own announcements, actions, dismissal, and focus restoration; the message host remains non-interactive.

- **upload-attachment**:
  - [#6883](https://github.com/adobe/spectrum-web-components/pull/6883) [`9cecb7f`](https://github.com/adobe/spectrum-web-components/commit/9cecb7f48358dc8d9f9e1405e484a2df48f0d1ef) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **feat(upload-attachment):** Added `filesToAttachments()`, `revokeAttachment()`, and `revokeAttachments()` helpers that turn dropped or picked files into plain attachment data (id, file, name, localized size label, image thumbnail URL, and file-type badge label) for `swc-upload-attachment` and `swc-user-message`, and release the thumbnail object URLs. Import them from `@adobe/spectrum-wc/patterns/ai-toolkit/upload-attachment/files-to-attachments.js`.

- [#6953](https://github.com/adobe/spectrum-web-components/pull/6953) [`9f0a26c`](https://github.com/adobe/spectrum-web-components/commit/9f0a26ca8314ae07f3c8611d0f8749dee7cbf9ce) Thanks [@5t3ph](https://github.com/5t3ph)! - - **Updated**: Component hosts now match their rendered box in flex and grid parents. Centering no longer collapses a divider, progress bar, or drop zone, and a taller sibling no longer stretches buttons, badges, status lights, or other inline components. Avatar, badge, status light, tab, and progress circle no longer set `place-self`, so they follow the parent's alignment; set `place-self: center` on a progress circle to keep it centered in a flex or grid parent. AI toolkit patterns are unchanged.
  - **Updated**: Outside flex and grid parents, `<swc-action-group>`, `<swc-progress-bar>`, `<swc-meter>`, `<swc-avatar>`, and `<swc-progress-circle>` are now block-level instead of inline, so avatars and progress circles stack in block flow instead of sitting side by side. Button, action button, close button, and status light now align to the text baseline instead of `vertical-align: top` or `middle`. Set `vertical-align` on the host to restore the previous alignment.
  - **Updated**: `<swc-icon>` and the workflow icons are now `display: inline-block` and no longer shrink in a flex row.
  - **Added**: `--swc-divider-minimum-inline-size` and `--swc-divider-minimum-block-size` on `<swc-divider>`.
  - **Removed**: `--swc-accordion-min-inline-size`. Set `min-inline-size` on `<swc-accordion>` instead.

- [#6949](https://github.com/adobe/spectrum-web-components/pull/6949) [`824ef75`](https://github.com/adobe/spectrum-web-components/commit/824ef7532fde7c8e30065014b9c134486d6843c3) Thanks [@Rajdeepc](https://github.com/Rajdeepc)! - Add the gen2 `<swc-menu-item>`, the Spectrum 2 successor to `<sp-menu-item>`.
  - **API**: `disabled` (reflected) and `size` (`s`–`xl`, default `m`). Set `size` on the owning `<swc-menu>`, which propagates it to every row it slots. Content moves into four named slots: `label` (required, supplies the accessible name), `visual` (leading icon or `swc-thumbnail`), `description` (supporting text below the label), and `secondary` (trailing text such as a keyboard shortcut).
  - **Accessibility**: the host is always `role="menuitem"`. The row names itself from its `label` slot and describes itself from its `description` slot followed by its `secondary` slot, using element references on `ElementInternals` rather than `id` refs, so consumer markup needs no `id` attributes and the references survive slot forwarding. A row with no `label` warns in development. `disabled` maps to `aria-disabled="true"` rather than the native attribute, so disabled rows stay focusable and keep their place in arrow-key navigation per [APG: Focusability of disabled controls](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#focusabilityofdisabledcontrols). `Enter` and `Space` activate on keydown, matching the platform and React Spectrum.
  - **Styling**: full Spectrum 2 token-based CSS across the four sizes, with hover, focus, down, and disabled states plus a forced-colors pass. Hover fill and the keyboard focus ring are driven by input modality, so opening with a pointer does not paint a focus ring and moving the pointer does not leave one behind. Exposes 19 `--swc-menu-item-*` custom properties covering size and spacing, corner radius, per-state background, label and description text, the gap between them, trailing text, and the slotted visual's size.
  - **Core**: adds `MenuItemBase` and `MenuItem.types.ts` (`MENU_ITEM_VALID_SIZES`), composing the shared `SizedMixin` and `validateRequiredSlot()`. The rendering layer's `MenuItem` adds the shared `SlotPresenceController`.
  - **Docs and tests**: Storybook docs page, a consumer migration guide covering both `swc-menu` and `swc-menu-item`, unit coverage, and Playwright accessibility tests.

  Selection (`selected`, the item `value` property), link rows, submenus, and non-text trailing content are not part of this release.

- [#6896](https://github.com/adobe/spectrum-web-components/pull/6896) [`1df6145`](https://github.com/adobe/spectrum-web-components/commit/1df614568a522c86526dbe1eaccb79cb96716448) Thanks [@blunteshwar](https://github.com/blunteshwar)! - Add the gen2 `<swc-menu-separator>`, the Spectrum 2 successor to `<sp-menu-divider>`.
  - **API**: no attributes, properties, slots, or events. The `size` option and `--mod-*` custom properties are not carried over.
  - **Accessibility**: sets `role="separator"` on the host. It has no accessible name and is not focusable.
  - **Styling**: Spectrum 2 2px line centered in the 12px section-divider container, with forced-colors support. Thickness comes from an internal custom property. The inline inset follows `--swc-menu-item-padding-inline`, set by `swc-menu` per size.
  - **Core**: adds `MenuSeparatorBase`.
  - **Docs and tests**: Storybook docs page, consumer migration guide, unit coverage, and Playwright accessibility tests.
  - **Menu**: `<swc-menu>` accepts `<swc-menu-separator>` as a direct child, so slotting it no longer logs a placement warning.

### Patch Changes

- **accordion**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Accordion` — Stopped writing a clamped `level` back to the DOM. The value you set stays on the attribute and property, and a development warning names it. Item headings render the nearest valid level for any other number, rounded and then clamped (`1` renders `h2` and `7` renders `h6`, as before; `4.6` renders `h5`), and the default `h3` for anything else, which previously rendered a broken heading such as `<hNaN>`. A numeric string such as `"4"`, as set by frameworks, renders `h4` without a warning. Removing `level` or `density` resets it to its default without a warning. `swc-accordion-item` now warns on an invalid `size` and renders its chevron at the default size.

  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Accordion` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the accordion renders at the default size. Items receive the default size instead of the invalid value. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **action-button**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Action Button` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the button renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **action-group**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Action Group` — Fixed arrow-key navigation for an invalid `orientation`: it now uses the default horizontal direction. An invalid `static-color` is no longer passed to child buttons, so they render their default. Both now warn through the standard development warning.

  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Action Group` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the group renders at the default size. Child buttons receive the default size instead of the invalid value, so only the group warns. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **ai-button**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - **fix(ai-button):** Stopped rewriting an invalid `size` on `<swc-ai-button>`, including the unsupported `s` and a different letter case such as `"M"`, to `m`. The value you set stays on the attribute and property, a development warning names it, and the button renders at the default medium size.

- **ai-toolkit**:
  - [#6831](https://github.com/adobe/spectrum-web-components/pull/6831) [`5b9a9be`](https://github.com/adobe/spectrum-web-components/commit/5b9a9be577c8e2b85517fd7b1815581a9a1f920f) Thanks [@aramos-adobe](https://github.com/aramos-adobe)! - **fix(ai-toolkit):** Make the response-status width scale with its conversation thread, and fix several detail-panel issues surfaced while testing it.
    - `swc-response-status` no longer fills the full width of its parent; it now scales as a percentage of its parent conversation thread's width (90% in narrow containers down to 65% in wide ones, interpolating smoothly in between).
    - Settled status labels now default to 1 line (truncating with an ellipsis) instead of wrapping to 2; a status with no steps (no disclosure panel to open into) shows its label in full instead. Override with `--swc-response-status-label-max-lines`.
    - A `<pre>` slotted into a step's `description` (e.g. a pasted code sample) never wraps and scrolls horizontally instead, renders at a size closer to the surrounding prose, and no longer gets clipped before reaching the end of its scroll range in a narrow host.
    - The detail panel's scroll fade no longer dims its scrollbar; the fade and the scrollbar now render independently, and the fade stays pinned to the panel edges instead of scrolling away with horizontally-scrolling code content.
    - The detail panel's scroll region is now keyboard-focusable when a short-but-wide `<pre>` overflows horizontally, not just when it overflows vertically; the fade overlays only render while the panel overflows vertically (a horizontally-scrolling single line no longer gets a washed-out fade), and they stay in sync if the description grows while the panel is already open.
    - A slotted `<pre>` now stays left-to-right regardless of document direction, since code content is always LTR.
    - Long non-code content (e.g. a URL or path) in a narrow host no longer gets its trailing edge (and scrollbar) clipped by the detail panel's own box model.
    - `swc-conversation-turn`'s full-width stretch rule for system turns is now scoped to `swc-system-message` instead of any slotted content, so a `swc-response-status` slotted directly into a system turn keeps its own width clamp instead of being stretched to fill the column.

- **avatar**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Avatar` — Stopped rewriting an invalid `size` to `100`. The value you set stays on the attribute and property, a development warning names it, and the avatar renders at the default size. Invalid markup such as `size="banana"` is no longer rewritten to `size="NaN"`. A numeric string such as `"200"`, as set by frameworks, no longer warns; the property returns it as set.

- **badge**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Badge` — Added a development warning for an invalid `fixed` value. The badge renders unfixed.

  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Badge` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the badge renders at the default size. Because the badge defaults to small, `size="M"` renders small, not medium. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **button**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Button` — Added a development warning for an invalid `static-color` value. The button renders its default colors.

  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Button` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the button renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **button-group**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Button Group` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the group renders at the default size. Child buttons receive the default size instead of the invalid value, so only the group warns. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **card**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Card` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the card renders at the default size. Slotted actions are sized from the default. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **close-button**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Close Button` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the button renders at the default size. Its icon receives the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **dev-validation**:
  - [#6910](https://github.com/adobe/spectrum-web-components/pull/6910) [`755fdbc`](https://github.com/adobe/spectrum-web-components/commit/755fdbc05a01a342e7d7e6b178d3074808bf6816) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(dev-validation):** Fixed two problems with dev mode warnings. No consumer action required.
    - Setting `window.__swc = { ...window.__swc, DEBUG: false }` before the first component loads now turns dev mode off, as the [dev mode warnings guide](https://spectrum-web-components.adobe.com/?path=/docs/guides-dev-mode-warnings--docs) says. The "in dev mode" notice is not logged in that case either.
    - Warnings now link to a docs page that exists, for the element that warned. Warnings from `<swc-progress-bar>` linked to the meter docs; warnings from `<swc-action-button>`, `<swc-close-button>`, and `<swc-infield-button>` linked to the button docs; and warnings from `<swc-action-group>`, `<swc-dropzone>`, `<swc-status-light>`, and `<swc-prompt-field>`, the dev mode notice, and the duplicate element warning linked to pages that do not exist.

- **divider**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Divider` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the divider renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **dropzone**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Dropzone` — Stopped ignoring an invalid `drop-effect`. `dropEffect` now returns the value you set, a development warning names it, and the browser receives the default `copy`.

  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Dropzone` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the drop zone renders at the default size. A slotted illustrated message receives the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **icon**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Icon` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the icon renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **illustrated-message**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Illustrated Message` — Slotted actions now receive the default size when `size` is invalid, instead of the invalid value, so only the illustrated message warns.

- **infield-button**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Infield Button` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the button renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **menu**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Menu` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the menu renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **menu, popover**:
  - [#6912](https://github.com/adobe/spectrum-web-components/pull/6912) [`3d0c43d`](https://github.com/adobe/spectrum-web-components/commit/3d0c43da10723c68b7b112928005fbb606a8db2b) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(popover, menu):** Fixed `<swc-popover>` and `<swc-menu>` keeping their inline position styles after they closed, and dispatching `swc-after-close` before the exit fade finished when they were closed during their entrance animation. No consumer action required.

    The inline `top`, `left`, and `translate` and the `--swc-placement-available-*` custom properties (and the popover tip's inline `top`, `left`, and `translate`) stayed on the closed surface until the next open overwrote them. They're now removed once the close transition finishes, the same as `<swc-tooltip>`. Closing during the entrance cancelled the entrance transition, and that cancel was treated as the end of the close.

- **meter**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Meter` — Stopped rewriting an invalid `variant` to `informative`. The value you set stays on the attribute and property, a development warning names it, and the fill renders in the default informative color.

  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Meter` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the meter renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **progress-bar**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Progress Bar` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the progress bar renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **progress-circle**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Progress Circle` — Stopped writing a clamped `progress` back to the attribute and property. The value you set is kept, a development warning names an out-of-range value, and the circle and `aria-valuenow` render it clamped to 0–100. Non-numeric markup such as `progress="banana"` is kept instead of being rewritten to `progress="NaN"`, warns, and renders 0%. Fixed a numeric string such as `"50"`, as set by frameworks, rendering as 0%. Removing `static-color` no longer warns.

  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Progress Circle` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the progress circle renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

  - [#6911](https://github.com/adobe/spectrum-web-components/pull/6911) [`1612540`](https://github.com/adobe/spectrum-web-components/commit/1612540401dfbbbe25ecaf7438944a3df3b9fc6d) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(progress-circle):** Fixed the `<swc-progress-circle>` rings so their outer edge always meets the edge of the circle. The ring radius now comes from the same thickness that draws the stroke. Before, the radius came from a fixed value per size, so `size="m"` and `size="l"` rings sat up to 1px inside the edge, and a `--swc-progress-circle-thickness` override changed the stroke but not the radius, so thicker rings were clipped. Thicker rings now grow inward, so the circle keeps its size. Set `--swc-progress-circle-thickness` to a length, such as `4px`. A unitless number, which the stroke accepted before, now hides the rings.

- **prompt-field**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - **fix(prompt-field):** Added a development warning for an invalid `size` on `<swc-prompt-field>`, including a different letter case such as `"S"`. The value stays on the attribute and property, the field renders at the default size, and its action buttons receive the default size instead of the invalid value. An empty `size=""` warns too. Removing `size` resets it to `m` without a warning.

  - [#6932](https://github.com/adobe/spectrum-web-components/pull/6932) [`c5c840f`](https://github.com/adobe/spectrum-web-components/commit/c5c840f98496d15cb6c4da56d3c50f1adf85f1df) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(prompt-field):** `swc.css` no longer ships an incomplete `@property --swc-prompt-field-brand-color` rule without `syntax` and `inherits` inside `@media (color-gamut: p3)`, which strict CSS minifiers reject. The display-p3 override is now a complete registration.

- **prompt-field, text-field**:
  - [#6910](https://github.com/adobe/spectrum-web-components/pull/6910) [`755fdbc`](https://github.com/adobe/spectrum-web-components/commit/755fdbc05a01a342e7d7e6b178d3074808bf6816) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(text-field, prompt-field):** `@adobe/spectrum-wc` no longer bundles its own copy of workflow icons. `<swc-text-field>` and `<swc-prompt-field>` now import them from `@adobe/spectrum-wc-icons`, which is now a dependency of `@adobe/spectrum-wc`. Before, a page that also loaded `@adobe/spectrum-wc-icons/swc-icon-alert-triangle.js` threw an error, because `swc-icon-alert-triangle` was defined twice. No consumer action required.

- **radio-group**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Radio Group` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the group renders at the default size. Radios and the necessity icon receive the default size instead of the invalid value, so only the group warns. An empty `size=""` now stays on the attribute and warns too.

- **response-status**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Response Status` — Added development warnings for an invalid `loader` or `status` on `swc-response-status` and an invalid `status` on `swc-response-status-step`. The values stay as set, and the component renders the `mega` loader and `active` status. Removing `loader` or `status` resets it to its default without a warning.

- **status-light**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Status Light` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the status light renders at the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **tabs**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Tabs` — Stopped rewriting an invalid `direction`, `density`, or `keyboard-activation` to its default. The value you set stays on the attribute and property, a development warning names it, and the tabs render with the default. An invalid `direction` no longer hides the selection indicator.

- **text-field**:
  - [#6934](https://github.com/adobe/spectrum-web-components/pull/6934) [`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74) Thanks [@cdransf](https://github.com/cdransf)! - `Text Field` — Stopped rewriting an invalid `size`, including a different letter case such as `"M"`, to a valid size. The value you set stays on the attribute and property, a development warning names it, and the field renders at the default size. Its icons and prefix avatar receive the default size. An empty `size=""`, which was rewritten to the default, now stays on the attribute and warns too.

- **thumbnail**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Thumbnail` — Stopped rewriting an invalid `size` or `fit` to its default. The value you set stays on the attribute and property, a development warning names it, and the thumbnail renders at the default size and fit. Invalid markup such as `size="banana"` is no longer rewritten to `size="NaN"`. A numeric string such as `"200"`, as set by frameworks, no longer warns; the property returns it as set.

- **tooltip**:
  - [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Tooltip` — Fixed removing the `variant` or `placement` attribute emitting a development warning. Removing either now resets it to its default (`neutral` or `top`).

- [#6936](https://github.com/adobe/spectrum-web-components/pull/6936) [`4ccdcbb`](https://github.com/adobe/spectrum-web-components/commit/4ccdcbb98c76634448c93be0da9e4b2037040305) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **docs(\*):** Fix the Events tables in the gen2 API reference. The Custom Elements Manifest no longer lists events that the analyzer can't name, which showed as an empty row on `swc-tooltip` and `swc-accordion-item` and as a `type` event on `swc-response-status` and `swc-response-status-step`. `swc-button`, `swc-action-button`, `swc-close-button`, and `swc-infield-button` now document their `click` event. No component runtime changes.

- [#6926](https://github.com/adobe/spectrum-web-components/pull/6926) [`36bb30c`](https://github.com/adobe/spectrum-web-components/commit/36bb30ca52fc6f2d2ce7add3f0b52aca6fea5170) Thanks [@cdransf](https://github.com/cdransf)! - `Meter`, `Progress Bar` — Added a development warning when `min-value` is greater than `max-value`, when either bound is not a number, or when `value` is not a number. The values stay as set, and the bar renders the corrected range and value. Non-numeric markup such as `value="banana"` is no longer rewritten to `value="NaN"`. Fixed numeric strings such as `"50"`, as set by frameworks, rendering as 0. Removing `value`, `min-value`, `max-value`, `label-position`, or `static-color` now resets it to its default without a warning.

- [#6955](https://github.com/adobe/spectrum-web-components/pull/6955) [`770bbcd`](https://github.com/adobe/spectrum-web-components/commit/770bbcd8478cdffc170f1c786e91d4f27e9e2d9f) Thanks [@aramos-adobe](https://github.com/aramos-adobe)! - `Response status`: Fixed active step shimmer rendering as a rectangular highlight in Firefox. The shimmer stays clipped to text while preserving the existing animation in Chrome and Safari.

- [#6894](https://github.com/adobe/spectrum-web-components/pull/6894) [`04d38e5`](https://github.com/adobe/spectrum-web-components/commit/04d38e59bb587b21f457558e1e5119d8f793c372) Thanks [@aramos-adobe](https://github.com/aramos-adobe)! - `Upload attachment`: Fixed image previews to remain square and card thumbnails to fit their preview containers. Included media badge text in generated remove-button labels, kept those labels synchronized with title and badge changes, and preserved explicit `dismiss-label` overrides.

- Updated dependencies [[`3989392`](https://github.com/adobe/spectrum-web-components/commit/3989392725a4e858dad5d1f5e419509d1a670f74), [`9f0a26c`](https://github.com/adobe/spectrum-web-components/commit/9f0a26ca8314ae07f3c8611d0f8749dee7cbf9ce), [`cc19eb9`](https://github.com/adobe/spectrum-web-components/commit/cc19eb990c9e76a642d3c002ac26f673c1e84ded)]:
  - @adobe/spectrum-wc-icons@2.0.0-beta.8

## 2.0.0-beta.7

### Minor Changes

- **card**:
  - [#6767](https://github.com/adobe/spectrum-web-components/pull/6767) [`258169d`](https://github.com/adobe/spectrum-web-components/commit/258169d6267ef4ba804986ee757b43a383b7afe5) Thanks [@aramos-adobe](https://github.com/aramos-adobe)! - **feat(card):** `<swc-card>` now exposes `--swc-card-base-grid-template-rows` to override the row track sizes of its media, content, and footer grid areas. Defaults to `auto 1fr auto`.

- **upload-attachment**:
  - [#6767](https://github.com/adobe/spectrum-web-components/pull/6767) [`258169d`](https://github.com/adobe/spectrum-web-components/commit/258169d6267ef4ba804986ee757b43a383b7afe5) Thanks [@aramos-adobe](https://github.com/aramos-adobe)! - **feat(upload-attachment):** `type="media"` now composes [`swc-card`](../gen2/packages/swc/components/card) (`variant="quiet"`) internally instead of hand-rolled surface markup, reusing its `preview`/`media` slot and grid machinery. The public slot API (`thumbnail`, `badge`, `title`, `subtitle`, `actions`) is unchanged.

    Added:
    - `progress` (0-100): shows a `swc-progress-circle` overlay on the `type="media"` preview while an upload is in flight. Hidden when unset or at 100 (complete); the `thumbnail` slot is hidden while loading so the overlay reads against a plain background instead of stacking on the image. The overlay itself is delayed by 1 second after `progress` is first set, so a fast upload doesn't flash the loading state.
    - `size` (`m`/`l`, default `m`): 64px vs. 96px tile for `type="media"`. Has no effect on `type="card"`.

    Removed/renamed custom properties (`type="media"` sizing is now driven by `size` instead):
    - `--swc-upload-attachment-preview-size` removed; use `size="m"`/`size="l"`.
    - `--swc-upload-attachment-card-thumbnail-inline-size` and `--swc-upload-attachment-card-thumbnail-block-size` merged into `--swc-upload-attachment-card-thumbnail-size`.
    - `--swc-upload-attachment-dismiss-icon-inline-size` and `--swc-upload-attachment-dismiss-icon-block-size` merged into `--swc-upload-attachment-dismiss-icon-size`.

    Also composes [`swc-asset`](../gen2/packages/swc/components/asset) into the `thumbnail` slot in docs/examples for image loading, fit, and background handling, and documents that `badge` should only be used at `size="l"` and above (it crowds the default 64px `size="m"` tile).

    Added VRT coverage (`test/vrt/upload-attachment.vrt.ts`, `test/vrt/upload-attachment-custom-properties.vrt.ts`) for both types, both sizes, the badge and progress overlays, title truncation/subtitle overflow, forced `:focus-visible`, forced colors, and CJK text.

### Patch Changes

- **avatar**:
  - [#6905](https://github.com/adobe/spectrum-web-components/pull/6905) [`6d781e9`](https://github.com/adobe/spectrum-web-components/commit/6d781e92f452f6dc48d90297de444366db037cc1) Thanks [@cdransf](https://github.com/cdransf)! - **fix(avatar):** Changed the default `size` of `<swc-avatar>` from `500` (40 px) to `100` (24 px), the same size value as 1st-gen's default (`20px` there) and the React Spectrum S2 default. Use `size="75"` for `20px`. Invalid `size` values now fall back to `100`. To keep the previous default, set `size="500"`.

- **button, close-button**:
  - [#6846](https://github.com/adobe/spectrum-web-components/pull/6846) [`5126fec`](https://github.com/adobe/spectrum-web-components/commit/5126fecfe42dc90fec0f3438a2f5f3873fc6c67f) Thanks [@rise-erpelding](https://github.com/rise-erpelding)! - **fix(button, close-button):** Fixed static-white and static-black secondary and outline `swc-button` labels and `swc-close-button` icons to use opaque white or black in default, hover, pressed, and focus-visible states, improving contrast and keeping their colors consistent. Border, background, focus-indicator, and disabled-state colors are unchanged.

- **prompt-field**:
  - [#6769](https://github.com/adobe/spectrum-web-components/pull/6769) [`9aed44d`](https://github.com/adobe/spectrum-web-components/commit/9aed44dfd07eb0349e3f178a3a1c7a41a3f65898) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(prompt-field):** Attachment-strip fixes for `<swc-prompt-field>`.
    - Scroll chevrons now point in opposite directions, use a thinner chevron icon with a translucent (not opaque) background, and are vertically centered on the tile row.
    - Clicking empty space in the attachment strip no longer focuses the textarea, and the strip no longer shows a text cursor.
    - Single and multiple attachment layouts align horizontally.
    - Legal-slot links use the correct typography class.
    - The attachment strip no longer snaps to tile edges while scrolling, and no longer shows a scrollbar.
    - Where scroll-driven animations are supported, edge fades and chevrons follow the scroll position, as in React Spectrum, instead of updating after the scroll settles. The fades grow in as soon as the strip moves. Each chevron shows once the strip has scrolled past its fade, and is never shown partly transparent or as disabled.
    - Chevron paging no longer skips a tile: `>` moves the tile that is partly hidden at the trailing edge to the start, and `<` does the same in reverse. It also reaches both ends of the strip when a tile is wider than the space between the chevrons. After paging, Tab moves to the first tile that is shown, not to a tile in the middle of the strip. A tile whose edge only reaches into the lighter half of an edge fade counts as shown.
    - A tile that gets focus from the arrow keys or Tab scrolls fully into view, clear of the chevrons. Neither this scroll nor paging stops inside an edge fade, where a tile would be cut off with no chevron.
    - When a tile is added to a strip that already has tiles, the strip scrolls to show it, so a new upload is visible even when the strip overflows. Focus doesn't move, and the strip doesn't scroll while focus is in it.
    - The last tile's dismiss button focus ring is no longer clipped at the end of the strip.

    Also routes the `size="s"` variant's property overrides through private custom properties instead of re-declaring the properties in the variant selector (no visual change).

- **tabs**:
  - [#6811](https://github.com/adobe/spectrum-web-components/pull/6811) [`0e9d1e4`](https://github.com/adobe/spectrum-web-components/commit/0e9d1e45a95209f135e82cc33397ae1f86a9f108) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(tabs):** `<swc-tabs>` now links tabs that are added after the initial render to their panels.

    The tab panels were only linked when the `tab-panel` slot changed, and `<swc-tab>` only got its `id` after its first render. When the slotted tabs were swapped out and the panels stayed, the new tabs had no `aria-controls` and the panels kept an `aria-labelledby` that pointed to the removed tabs. `<swc-tab>` now sets its `role` and `id` when it connects, and `<swc-tabs>` relinks the panels when the tabs change. It clears a stale `aria-labelledby` when no matching tab remains and a stale `aria-controls` when no matching panel remains, but keeps values that you set yourself.

- [#6643](https://github.com/adobe/spectrum-web-components/pull/6643) [`5b6abf5`](https://github.com/adobe/spectrum-web-components/commit/5b6abf5212e9d834f35351361a1263ea1b0bbc83) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **docs(\*):** The published Custom Elements Manifest now expands referenced type aliases into their literal values via `@wc-toolkit/type-parser`. Properties typed as a union alias (e.g. `variant`, `fill-style`, `static-color`) now list their allowed values in the Storybook API table and generate a `select` control automatically, without inlining the union in source or hand-wiring `argTypes.options` per story. Aliases reaching a component through a mixin, and default values of accessor-backed properties, are resolved as well. Structural expansions are no longer written to the manifest, because they embedded compiler-internal symbol ids that made the published artifact non-reproducible.

- [#6880](https://github.com/adobe/spectrum-web-components/pull/6880) [`e9fd2c0`](https://github.com/adobe/spectrum-web-components/commit/e9fd2c0929f928adce0d65a8588ed355b7d251f4) Thanks [@miwha-adobe](https://github.com/miwha-adobe)! - Remove duplicate CSS custom property entries from the published Custom Elements Manifest for Button, Illustrated message, Tab, and Tabs so API reference tables show each property once. Component runtime behavior does not change.

## 2.0.0-beta.6

### Minor Changes

- **prompt-field**:
  - [#6842](https://github.com/adobe/spectrum-web-components/pull/6842) [`bb61c01`](https://github.com/adobe/spectrum-web-components/commit/bb61c012cd09e49daaa9ba647eaa5e0c1609af20) Thanks [@caseyisonit](https://github.com/caseyisonit)! - **feat(prompt-field):** Make `<swc-prompt-field>` name its textarea without visually hidden text, and keep focus on the send/stop button when `generating` changes.

    **Breaking changes** to the beta API. Every attribute that sets a non-visible name now ends in `-accessible-label`:
    - Removed `label`. The textarea is now named by `accessible-label` (default "AI prompt"), applied directly as its `aria-label`.
    - Renamed `send-label` to `send-accessible-label`. The default changed from "Send" to "Submit AI prompt".
    - Renamed `stop-label` to `stop-accessible-label`. The default stays "Stop generating".
    - Renamed `upload-label` to `upload-accessible-label`.
    - Renamed `attachment-scroll-prev-label` and `attachment-scroll-next-label` to `attachment-scroll-prev-accessible-label` and `attachment-scroll-next-accessible-label`.
    - Renamed `attachment-strip-label` to `attachment-strip-accessible-label`.

    **Accessibility fixes:**
    - Send and stop are now one persistent button, so focus stays on it when `generating` toggles and screen readers announce the new name on the focused control. Before, the button was replaced and focus dropped to the page.
    - With no prompt content, the button uses `aria-disabled="true"` instead of native `disabled`, so it stays focusable after the value is cleared.
    - Removed the visually hidden label element and its `aria-labelledby` reference, which overrode the textarea's `aria-label` so `accessible-label` never took effect.
    - Logs a dev-mode accessibility warning when `accessible-label` is empty, because the textarea then has no accessible name.

- [#6848](https://github.com/adobe/spectrum-web-components/pull/6848) [`5fc65af`](https://github.com/adobe/spectrum-web-components/commit/5fc65afb073485102ac33bf9b9e95aa8eb781511) Thanks [@5t3ph](https://github.com/5t3ph)! - **Updated**: Increase horizontal padding for large and extra-large Button and Action Button, and button-containing components, which increases their rendered width. `base-padding-horizontal-large` changes from `14px` to `16px`, and `base-padding-horizontal-extra-large` changes from `16px` to `18px`.

- [#6724](https://github.com/adobe/spectrum-web-components/pull/6724) [`3f8f64e`](https://github.com/adobe/spectrum-web-components/commit/3f8f64e6cab1d3a4379459bf63eb8d81cb7e82a3) Thanks [@miwha-adobe](https://github.com/miwha-adobe)! - Add Spectrum 2 `<swc-text-field>` with accessible labelling, validation, and native form participation.
  - **Appearance and interaction**: Support sizes `s`, `m`, `l`, and `xl`, `label-position="top|side"`, a non-interactive `prefix` slot, and customizable control widths. The field has one tab stop, supports click-to-focus, and exposes native text selection through `select()` and `setSelectionRange()`.
  - **Accessible labels and descriptions**: Provide a clickable slotted label, an `accessible-label`, or external labels through `accessible-labelledby`. Combine a slotted `description` with external `accessible-describedby` references.
  - **Field states**: Use `field-status` for disabled, read-only, invalid, or valid status. Keep `required` independent, and use `necessity-indicator="icon|label"` to show an icon or required/optional text.
  - **Descriptions and errors**: While invalid, supplied `error-text` replaces the description. Without an `error-text` slot, keep the description visible in the error color. Associate the visible message with the input for assistive technology.
  - **Validation**: Invalid status makes eligible fields fail validation, using the plain text of `error-text` as the message. Missing or empty text uses "Enter a valid value." for validation without adding fallback inline text. Clearing invalid status clears the application error; native constraints still apply.
  - **Forms and reset**: Support `FormData`, ancestor fieldset disabling, and Enter-key submission. Form reset restores the initial value and clears valid or invalid status without changing disabled or read-only status.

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

- [#6823](https://github.com/adobe/spectrum-web-components/pull/6823) [`47d8337`](https://github.com/adobe/spectrum-web-components/commit/47d8337520627732d7a758abd9c0d04275227444) Thanks [@Rajdeepc](https://github.com/Rajdeepc)! - Add the gen2 `<swc-menu>`, the Spectrum 2 successor to `<sp-menu>`.
  - **API**: `for` / `triggerElement` reference an externally-authored trigger (the menu renders none of its own), plus `placement` (12 values, default `bottom-start`), `should-flip` (default `true`), the reflected `open`, and `size` (`s`–`xl`, default `m`). Visibility changes dispatch `swc-open` / `swc-after-open` / `swc-close` / `swc-after-close`, the after-events deferred until the transition settles.
  - **Accessibility**: implements the menu-button pattern. `role="menu"` lives on the shadow-internal surface rather than the host, and `aria-haspopup="menu"` / `aria-expanded` are wired onto the resolved trigger's interactive element across shadow boundaries. The surface is a native `popover="auto"`, so Escape and outside clicks light-dismiss through the platform. Arrow keys, Home, and End move a roving tabindex with wrap-around, Tab stays trapped on the active row, Enter activates a row and closes, opening moves focus to the first row, and closing restores it to the trigger.
  - **Styling**: Spectrum 2 surface chrome with an entry and exit transition gated on the resolved placement, so the surface never fades in at its unpositioned origin. No public CSS custom properties are exposed this release.
  - **Core**: adds `MenuBase` and `Menu.types.ts` (`MENU_PLACEMENTS`, `MENU_VALID_SIZES`, `MENU_ALLOWED_CHILDREN`), composing the shared `PlacementController`, `FocusgroupNavigationController`, and `TriggerPressController`.
  - **Docs and tests**: Storybook docs page, consumer migration guide, unit coverage, and Playwright accessibility tests covering the ARIA tree and native light-dismiss.

  `<swc-menu-item>` has not shipped yet, so the default slot currently accepts it by name only. Menu groups, dividers as separators, submenus, selection, link rows, and the mobile drilldown tray are not part of this release.

- [#6836](https://github.com/adobe/spectrum-web-components/pull/6836) [`9d8151f`](https://github.com/adobe/spectrum-web-components/commit/9d8151f41f7cd363613aa4f3f1ae17739e69dd65) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **feat(prompt-field):** Increase the container contrast of `<swc-prompt-field>` against the background in the subtle idle state and in the focused state of every variant.
  - Adds a `0 8px 32px` transparent-static-black-75 drop shadow (`opacity-75`, 3%) to the container. This is a visual adjustment.
  - Raises the container border from 5% to transparent-neutral-125 (`opacity-125`, 6%). This is a design change. The border is black in light mode and white in dark mode.

- [#6726](https://github.com/adobe/spectrum-web-components/pull/6726) [`c310499`](https://github.com/adobe/spectrum-web-components/commit/c3104990927a7927a5579a16380cd80eb3e96b6c) Thanks [@cdransf](https://github.com/cdransf)! - Add the gen2 `<swc-thumbnail>`, migrated from the Spectrum 1 `<sp-thumbnail>`.
  - **API**: numeric `size` (`50`–`1000`, default `500`) and `fit` (`contain` or `cover`, default `contain`). Replaces the boolean `cover` with `fit="cover"`; drops `background`, `layer`, and the CSS-only `disabled`, `focused`, and `selected` attributes. Slotted elements other than `<img>` stay hidden, as in Spectrum 1.
  - **Accessibility**: new `decorative` attribute hides the thumbnail with `aria-hidden="true"` and gives the slotted `<img>` `alt=""` when it has none; unsetting it removes only what the component added. A dev-mode warning fires when a non-decorative image has no `alt`, `aria-label`, or `aria-labelledby`.
  - **Styling**: Spectrum 2 tokens with an opacity checkerboard frame, a forced-colors border, and one public custom property, `--swc-thumbnail-size`, set per `size`. Spectrum 1 `--mod-thumbnail-*` properties are not supported.
  - **Docs and tests**: includes Storybook docs, a consumer migration guide, unit and accessibility tests, and VRT coverage.

### Patch Changes

- [#6782](https://github.com/adobe/spectrum-web-components/pull/6782) [`85081e7`](https://github.com/adobe/spectrum-web-components/commit/85081e7788d063ed8ff09af43db6fc2058a388bd) Thanks [@aramos-adobe](https://github.com/aramos-adobe)! - **fix(pixel-loader):** `<swc-pixel-loader>`'s `prefers-reduced-motion: reduce` state now fades the whole grid in and out together instead of revealing it row by row, so the reduced-motion cadence reads as a single fade rather than a staggered build.

- [#6770](https://github.com/adobe/spectrum-web-components/pull/6770) [`efc2738`](https://github.com/adobe/spectrum-web-components/commit/efc27387caf47f884db6c36f53afa68468e81188) Thanks [@rubencarvalho](https://github.com/rubencarvalho)! - **fix(ai-toolkit):** Accessibility and layout fixes across the response-status and conversation patterns.
  - `<swc-response-status>` keeps its row and pixel loader mounted when the first step arrives. Without steps, active labels are status text rather than inert buttons; with steps, a native disclosure button spans the row's hit area. Completed labels wrap in full unless a line cap is set. The row spans the column, and toggle padding and focus rings are corrected.
  - `<swc-conversation-turn>` aligns turns and gives user messages a responsive reading-width cap: 75% of the column, at least 25ch where space permits, and at most 536px. The thread gap uses spacing-400.
  - `<swc-message-sources>` spaces the first source inside the list without leaving an empty gap when closed. `<swc-user-message>` spacing is also corrected.
  - Response-status steps have tighter icon spacing and an updated label shimmer animation.

## 2.0.0-beta.4

### Minor Changes

- [#6739](https://github.com/adobe/spectrum-web-components/pull/6739) [`d505036`](https://github.com/adobe/spectrum-web-components/commit/d505036c47c9e60fdebe5b8ce8b4501aa328e240) - **feat(asset):** Expanded `<swc-asset>` from a minimal file/folder-icon-or-slot component into a general image/media primitive, and promoted it from the internal genre to public.

  Adds sizing (`aspect-ratio`/`width`/`height`), `fit`, `background`, `decorative`, a generalized `accessible-label` fallback, and a `load-state` property with `swc-asset-load`/`swc-asset-error` events. The `variant` (`file`/`folder`) icon API is removed. See the Asset migration guide for full upgrade steps from `sp-asset`.

- [#6778](https://github.com/adobe/spectrum-web-components/pull/6778) [`c85d555`](https://github.com/adobe/spectrum-web-components/commit/c85d5559e5eb67b5efd8681f1c7b995706a292bd) - **feat(card):** `<swc-card>`'s `preview` and `collection` slots now support `<swc-asset>` alongside a plain `<img>`.

### Patch Changes

- [#6717](https://github.com/adobe/spectrum-web-components/pull/6717) [`6cddf81`](https://github.com/adobe/spectrum-web-components/commit/6cddf8193f818ab6de8f40368db47be3c0fa971e) - **fix(ai-toolkit):** Documented `@cssprop` JSDoc for every exposed custom property across the AI Toolkit patterns (`swc-pixel-loader`, `swc-user-message`, `swc-upload-attachment`, `swc-prompt-field`, `swc-response-status`, `swc-response-status-step`, `swc-message-sources`), and removed custom properties that existed for consumer convenience alone rather than to support the component's own variant, state, or size needs, per the [Custom properties style guide](../gen2/packages/swc/.storybook/contributor-docs/02_style-guide/01_css/02_custom-properties.mdx).

  Removed (now static values, no longer overridable): `--swc-suggestion-item-min-block-size`, `--swc-suggestion-item-icon-margin-inline-start`, `--swc-suggestion-item-icon-margin-inline-end`, `--swc-suggestion-item-label-padding-block`, `--swc-suggestion-item-label-padding-inline-end`, `--swc-message-feedback-gap`, `--swc-message-feedback-button-inline-size`, `--swc-message-feedback-button-block-size`, `--swc-message-feedback-button-border-radius`, `--swc-conversation-thread-gap`, `--swc-conversation-turn-group-gap`, `--swc-system-message-gap`, `--swc-system-message-body-gap`, `--swc-system-message-output-gap`, `--swc-system-message-content-gap`, `--swc-message-sources-gap`, `--swc-message-sources-icon-inline-size`, `--swc-message-sources-icon-block-size`, `--swc-message-sources-list-gap`, `--swc-sources-toggle-gap`, `--swc-sources-toggle-padding`, `--swc-user-message-padding-block`, `--swc-user-message-padding-inline`, `--swc-user-message-card-padding`, `--swc-user-message-media-padding`, `--swc-user-message-attachment-card-gap`, `--swc-user-message-attachment-media-gap`, `--swc-user-message-meta-gap`.

  Made private (internal implementation detail, not a consumer override surface): `--swc-prompt-field-textarea-min-rows` → `--_swc-prompt-field-textarea-min-rows` and `--swc-prompt-field-textarea-max-rows` → `--_swc-prompt-field-textarea-max-rows` (pure JS-to-CSS plumbing for the `min-rows`/`max-rows` attributes), `--swc-response-status-step-shimmer-spread` → `--_swc-response-status-step-shimmer-spread` (reused twice within one rule, so it stays a variable, but has no real product need for external override).

  Also replaced hardcoded pixel values with the matching design token wherever one exists at that exact value: `border: 1px solid transparent` → `token("border-width-100")`, assorted `2px`/`3px`/`6px`/`16px` gaps, margins, padding, and insets → their `spacing-*`/`base-padding-vertical-*` token, and several element dimensions that exactly match a platform-scale token → `component-height-*` / `thumbnail-size-*` / `workflow-icon-*` (message-feedback's button, upload-attachment's card thumbnail and file-type badge, response-status's loader and leading icon). These sizing tokens resolve through the same `--swc-theme--sizeM` variable every other shipped component already uses, so this isn't new behavior. Bespoke Figma-spec dimensions with no matching token (attachment tile sizes, badge geometry, box-shadow offsets, etc.) are left as literal values.

  No visual change; all removed/renamed/retokenized properties previously resolved to their existing fallback (or, for the token swaps, the exact same pixel value) in every shipped usage.

- [#6668](https://github.com/adobe/spectrum-web-components/pull/6668) [`196dfc4`](https://github.com/adobe/spectrum-web-components/commit/196dfc4387940fea19f1a90f0f3ace7bb04d3115) - Fix the global stylesheet generator collapsing reflected ARIA host attributes (`aria-disabled="true"`, `aria-hidden="true"`, etc.) into a shared, meaningless `--true`/`--false` BEM modifier class — `:host([aria-disabled="true"])` and `:host([aria-hidden="true"])` both produced `.swc-Foo--true`, so styling one affected the other. Reflected ARIA attributes are now emitted as native `[attr="value"]` attribute selectors on the block class instead (e.g. `.swc-ActionButton[aria-disabled="true"]`), matching the attributes the generated global element actually carries at runtime. A related collapse that missed attribute-selector suffixes (`.block[open]`) is also fixed so it folds onto the host selector instead of producing an unreachable descendant selector.

- [#6567](https://github.com/adobe/spectrum-web-components/pull/6567) [`acc0197`](https://github.com/adobe/spectrum-web-components/commit/acc0197d23b8bb7b0c4a167219b510b5f528af54) - Repoint `CloseButton`, `MessageSources`, `ResponseStatus`, and `PromptField` off the pre-RFC `icon/elements/` module onto the internal `<swc-ui-icon>` element, matching the Accordion POC. No public API changes.
  - Visual change: `swc-close-button`'s cross icon now uses `<swc-ui-icon icon="cross">` and aligns to the latest design update
  - Visual change: `MessageSources`, `ResponseStatus`, and `PromptField` chevrons now use `<swc-ui-icon icon="chevron" size="s">` instead of a custom `10px` inline size. The rendered size is unchanged at the default theme scale, but now follows the `ui-icon-small` token, so it scales under `--swc-theme--sizeL` instead of staying fixed at `10px`.

- [#6688](https://github.com/adobe/spectrum-web-components/pull/6688) [`6d3d018`](https://github.com/adobe/spectrum-web-components/commit/6d3d018a791127108a825c3deda2f56b5f54c139) - Fix several `swc-response-status` visual/behavior mismatches against the Figma spec:
  - The header label no longer stays in its lighter, unfocused color while the step timeline is expanded — it now darkens to match the hover treatment.
  - The completed-status default label reads "Response complete" instead of "Response generated".
  - The header toggle button no longer relies on the browser's native `<button>` text color, which some mobile browsers rendered as accent blue for the completed checkmark icon.
  - The `Status only` Storybook story no longer leaks into the sidebar/docs/prod build; it was incorrectly tagged `dev`, a tag reserved for the Playground story.
  - The header toggle's clickable area now spans the full row, while the visible label and chevron stay grouped together instead of stretching apart.
  - The chevron's open/close rotation is smooth again; a hover/expanded color rule was overwriting its rotation transition.

- [#6690](https://github.com/adobe/spectrum-web-components/pull/6690) [`9af7ed0`](https://github.com/adobe/spectrum-web-components/commit/9af7ed0b823d1da6087c77c9fd863c2be559a428) - **Migrate the `swc-suggestion-item` button to compose `<swc-button variant="secondary">` instead of a bespoke native `<button>`.**
  - The button now inherits `swc-button` secondary button's state colors, focus ring, and press animation
  - Public API is unchanged
  - Adds VRT coverage for `swc-suggestion-group` (heading composition, hidden-title case, multi-button wrapping, RTL).

- [#6754](https://github.com/adobe/spectrum-web-components/pull/6754) [`bea0b54`](https://github.com/adobe/spectrum-web-components/commit/bea0b540db6c2771faab7bc72ea8430da0d9c64d) - Suppress the "Since X" version badge on all Storybook component docs pages, by defaulting it off in `DocsHeader`/`StatusBadge`. The badge was hand-typed via `@since` and could drift from the actual release version; it will be re-enabled once release-stamping automation keeps it accurate.

  No component runtime changes; Storybook docs-page rendering only.

## 2.0.0-beta.3

### Minor Changes

- **AI Toolkit** — as of this release, the pattern (renamed from `conversational-ai` to `ai-toolkit` in [#6654](https://github.com/adobe/spectrum-web-components/pull/6654)) ships the following components: `swc-prompt-field`, `swc-upload-attachment`, `swc-conversation-thread`, `swc-conversation-turn`, `swc-user-message`, `swc-system-message`, `swc-response-status`, `swc-message-feedback`, `swc-message-sources`, `swc-suggestion-group`, `swc-suggestion-item`, and `swc-pixel-loader`. See the [pattern docs](https://spectrum-web-components.adobe.com/?path=/docs/patterns-ai-toolkit-pattern-overview--docs).

- [#6444](https://github.com/adobe/spectrum-web-components/pull/6444) [`2b26e0b`](https://github.com/adobe/spectrum-web-components/commit/2b26e0b3b6e25d4852e9984472737bd3caa2dfae) Add the gen2 `<swc-action-group>` file structure, API, accessibility semantics, and Spectrum 2 styling, migrated from the Spectrum 1 `<sp-action-group>`.
  - **API**: `accessible-label`, `disabled`, `orientation` (`horizontal` / `vertical`), `compact`, `quiet`, `justified`, `size`, `static-color`; children are collected via the default slot (`swc-action-button` / `swc-action-menu`).
  - **Accessibility**: host always `role="group"` (never `toolbar` or `radiogroup`); `accessible-label` reflects to `aria-label`; no `aria-orientation` on the host in either layout, matching `swc-button-group`; group `disabled` sets `aria-disabled="true"` on the host and propagates `aria-disabled` (not native `disabled`) to all children so they remain keyboard-reachable and discoverable per [APG: Focusability of disabled controls](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#focusabilityofdisabledcontrols); `FocusgroupNavigationController` wired with `skipDisabled: false` so `aria-disabled` children stay in the arrow-key sequence. A focused child's focus ring is no longer hidden behind an adjacent child's border in `compact` mode.
  - **Styling**: full Spectrum 2 token-based CSS — sizes `xs`–`xl`, `orientation`, `justified` (equal-width children), and `compact` (shared-border join with correct corner rounding at the strip's outer edges only, in both orientations); `compact` has no visual effect when `quiet` is also set. Exposes `--swc-action-group-gap` for overriding the spacing between children. `vertical` orientation groups shrink-to-fit the longest child's label by default and stretch to fill an ancestor-imposed width when present (for example, multiple `swc-action-group` elements sharing a toolbar wrapper), so all children and sibling groups end up the same width without an explicit `inline-size`.
  - **`ButtonBase` (core)**: click activation is now suppressed for any button whose host carries `aria-disabled="true"`, matching the existing suppression for `disabled` and `pending`. This is shared behavior for every `ButtonBase` subclass, not just `swc-action-button`.
  - **`swc-action-button`**: added disabled-appearance CSS for the externally-set `aria-disabled` case (e.g. when disabled via a parent `swc-action-group`), including forced-colors system-color overrides. Exposes four logical corner-radius custom properties (`--swc-action-button-border-start-start-radius`, `-start-end-radius`, `-end-start-radius`, `-end-end-radius`), each falling back to the existing `--swc-action-button-border-radius`, so a parent `swc-action-group` can override individual corners in `compact` mode without affecting standalone usage. The button's `inline-size: 100%` (needed so it fills a stretched vertical `swc-action-group` parent) is excluded from the generated global stylesheet, so consumers using global action-button classes outside a component context are not forced full-width.
  - **1st-gen `sp-action-group`**: added `@deprecated` JSDoc to `vertical`, `selects`, `selected`, and `emphasized`, plus a runtime `window.__swc.warn()` deprecation notice on the `selected` setter, ahead of removal in gen2.

- [#6644](https://github.com/adobe/spectrum-web-components/pull/6644) [`346746c`](https://github.com/adobe/spectrum-web-components/commit/346746cacd405fa1cd58b7fae3f164457968dec7) **feat(prompt-field):** Accept file drops anywhere over `swc-prompt-field` with a high-intensity solid-fill drop target and blue focus ring. The new `DragAndDropController` is exported for reuse by other components.

- [#6555](https://github.com/adobe/spectrum-web-components/pull/6555) [`3110850`](https://github.com/adobe/spectrum-web-components/commit/31108509505dcaf485e4d2582074ea5fa8189922) Add the gen2 `<swc-card>`, the Spectrum 2 successor to `<sp-card>`.
  - **API**: `variant` (`primary`/`secondary`/`tertiary`/`quiet`), `size` (`xs`–`xl`), `density`, and the `title-as-link` and `selectable` attributes. Content is slot-only (`preview`, `collection`, `media`, `title`, `actions`, `description`, default, `footer`); regular, collection, and gallery layouts are driven by slot presence. `selectable` dispatches `swc-card-click`.
  - **Accessibility**: whole-card linking uses a consumer `<a>` in the `title` slot (Card takes no `href`); `selectable` makes the card focusable without setting an ARIA role; nested controls keep their own activation.
  - **Styling**: shared CSS Grid layout with the `--swc-card-*` custom-property surface.
  - **Core**: `CardBase` and the shared `renderCardTemplate` gain the card behavior and the `collection`/`media`/glyph rendering hooks.

  `<swc-user-card>` and `<swc-product-card>` are not part of this release.

- [#6437](https://github.com/adobe/spectrum-web-components/pull/6437) [`afe0beb`](https://github.com/adobe/spectrum-web-components/commit/afe0beb9e487d3f2838bb1ec7e98f131f53606af) Add the gen2 `<swc-dropzone>`, migrated from the Spectrum 1 `<sp-dropzone>`.
  - **API**: `dropEffect`, `dragged`, `filled`, `size` (new), and localizable `dragged-message`/`filled-message`/`replace-message` status text. Renames `isDragged`/`isFilled` to `dragged`/`filled` and events to the `swc-dropzone-*` prefix; adds a dedicated `filled-content` slot instead of restyling the default slot in place.
  - **Accessibility**: fixed `role="group"` host requiring an accessible name, a visually-hidden `role="status"` region announcing drag and drop state changes, and no host `tabindex` (the slotted browse control owns the tab stop).
  - **Styling**: SVG stroke border matching Spectrum 2's dashed-corner treatment, three sizes, and a small `--swc-dropzone-*` custom-property surface.
  - **Docs and tests**: includes Storybook docs, a consumer migration guide, unit and accessibility tests, and dedicated VRT coverage.

  **fix(illustrated-message):** `<swc-illustrated-message>`'s default slot is now reactive to content added after first render. It previously only re-evaluated on `characterData` mutations, missing element insertions such as a dynamically added illustration.

  1st-gen `<sp-dropzone>` gains `@deprecated` JSDoc for `isDragged`/`isFilled`, `onDragOver`/`onDragLeave`/`onDrop`, and the removed `DropzoneEventDetail` type, plus matching development-mode console warnings for the upcoming `swc-dropzone-*` event rename and overriding the drag handler methods. `isDragged`/`isFilled` have no runtime warning: both attributes (`dragged`/`filled`) are unchanged and still valid, so Lit's attribute-to-property sync and (for `isDragged`) the component's own internal drag handling route through the same reactive properties a consumer's JS assignment would use, and a warning there would fire for ordinary, unmigrated attribute/template-binding usage the migration plan explicitly promises is unaffected.

- [#6563](https://github.com/adobe/spectrum-web-components/pull/6563) [`74a0c56`](https://github.com/adobe/spectrum-web-components/commit/74a0c56e25be120309a40c540ad750b7f1081f4b) Add the gen2 `<swc-infield-button>`, the Spectrum 2 net-new icon button for form fields.
  - **API**: `accessible-label` (required, maps to `aria-label` on the inner `<button>`), `size` (`s`/`m`/`l`/`xl`), `quiet`, and `disabled`. Does not inherit the 1st-gen link attributes (`href`, `target`, etc.) or position attributes (`block`, `inline`). Accepts icon content via the named `icon` slot.
  - **Accessibility**: button is set to `tabindex="-1"` (not in the tab order); the parent field owns keyboard behavior and the visible focus ring. Missing `accessible-label` fires a dev-mode console warning.
  - **Styling**: `--swc-infield-button-*` custom-property surface covering background-color and icon-color per interactive state. Quiet treatment removes the background.
  - **Docs and tests**: includes Storybook docs, a consumer migration guide, unit and Playwright accessibility tests.

- [#6639](https://github.com/adobe/spectrum-web-components/pull/6639) [`aadfa31`](https://github.com/adobe/spectrum-web-components/commit/aadfa3176862555d7d9f699e94aef39efecfe67a) **feat(prompt-field):** `<swc-prompt-field>` now renders `<swc-pixel-loader>` as its status indicator at the start of the input row, resting on a settled frame while idle and animating while `generating`.

  A single **`loader`** attribute sets the loader artwork:
  - An **icon name** (default `aiLogo`): a single static icon.
  - A **preset name** (`cc`, `dc`, `exp`, `analyze`, `mega`): a themed icon sequence cycled one per loop.

  The icon and preset name sets are disjoint, so one attribute covers both; it is routed to the loader's `icon` or `preset` internally. The indicator is decorative (`aria-hidden`); the generating state is conveyed to assistive technology by the stop button that replaces send.

- [#6523](https://github.com/adobe/spectrum-web-components/pull/6523) [`86f40a1`](https://github.com/adobe/spectrum-web-components/commit/86f40a1e0bc46d74c796e712f47d3428e0e4c7e5) **refactor(core):** Leaned out `SpectrumElement`.
  - Removed `hasVisibleFocusInTree()` from `SpectrumMixin` / `SpectrumInterface`. The same behavior is now the standalone `isFocusVisibleInTree(root)` utility exported from `@adobe/spectrum-wc-core/utils`. Call `isFocusVisibleInTree(this.getRootNode() as Document | ShadowRoot)` where a component previously used `this.hasVisibleFocusInTree()`.
  - Removed the `get dir()` override from `SpectrumElement`; `element.dir` now resolves to the standard DOM attribute instead of the computed direction. No gen2 component read this property (gen2 resolves direction via `getComputedStyle(...).direction` at each call site).
  - Removed the `SpectrumMixin` and `SpectrumInterface` exports. With `hasVisibleFocusInTree` gone, the mixin only re-typed `shadowRoot` as non-null, which nothing relied on (all reads use `?.`). `SpectrumElement` now extends `LitElement` directly, and `shadowRoot` is `ShadowRoot | null` again as in Lit.

- [#6552](https://github.com/adobe/spectrum-web-components/pull/6552) [`bd6c017`](https://github.com/adobe/spectrum-web-components/commit/bd6c017708de0b362c0504ad8b28a7f37a3b17da) Add the internal gen2 UI icon system: the `<swc-ui-icon>` element plus a build-time generator for the S2 UI icon set.
  - **`<swc-ui-icon>`** (internal): `icon` selects the icon-set, `size` selects the matching optical step, and `accessible-label` drives host-owned accessibility; renders generated Lit templates with no `unsafeSVG` in consuming components.
  - **Generator** (`yarn generate:ui-icons`): converts downloaded A4U source SVGs into per-logical-icon template bundles under `components/ui-icons/icon-set/`, rewriting fills to `var(--swc-icon-color, currentColor)`.
  - **`IconBase`**: refactored to a behavior-only base (`size` + `accessible-label` + host-owned accessibility, with no render or styles); the `<swc-icon>` frame and `<swc-ui-icon>` both extend it and share `stylesheets/_lit-styles/icon-base.css`. The frame uses `accessible-label` for host-owned accessibility (`role="img"` plus `aria-label` when labeled, `aria-hidden` when decorative).

- [#6653](https://github.com/adobe/spectrum-web-components/pull/6653) [`06a3cc2`](https://github.com/adobe/spectrum-web-components/commit/06a3cc20a4562d0a49568671ea415fff0bbdd0d6) **feat(tokens):** Update `@adobe/spectrum-tokens` to 15.2.0. This adds the new `opacity-*` scale as custom properties and refreshes component token values. The token loader now auto-discovers the per-component token files introduced in the 15.x file split (previously the single `color-component.json` / `layout-component.json` files).

  **feat(prompt-field):** Adopt the new `opacity-*` tokens for the surface transparencies that map exactly to the scale (`--_swc-prompt-field-inset-shadow-color` → `opacity-100`, outer recede stop → `opacity-50`). No visual change.

### Patch Changes

- [#6592](https://github.com/adobe/spectrum-web-components/pull/6592) [`885a79f`](https://github.com/adobe/spectrum-web-components/commit/885a79fbeec4329ea4955016678bb85615d68499) Fix `swc-divider[vertical]` rendering with zero height inside flex/grid containers with an indefinite parent height (e.g. an auto-height flex toolbar).

- [#6587](https://github.com/adobe/spectrum-web-components/pull/6587) [`4a30997`](https://github.com/adobe/spectrum-web-components/commit/4a309978f86b9d050cb54ed03db7418e40cb464a) **fix(action-button):** A `<swc-avatar>` slotted into `<swc-action-button>`'s `icon` slot now automatically scales to match the button's icon size.

  Previously, Avatar's own `size` attribute controlled its rendered size regardless of the action button's size, since Avatar's `:host([size])` sizing rule won the specificity contest with the icon slot's generic sizing rule for the avatar's _host box_ only — the visible image inside Avatar's shadow root ignored that squeeze entirely and rendered at its own `size`, causing it to overflow. Consumers previously had to manually pair an avatar `size` with the action-button `size` (e.g. `xl` action button with avatar `size="1000"`) to avoid a visual mismatch.

  The icon slot now also sets `--swc-avatar-size` directly (the same way it already sets its own internal icon-size custom properties), which wins over Avatar's own `:host([size])` rule for a slotted avatar specifically because of how shadow-tree custom property cascading resolves rules matching via `::slotted()` against rules from the slotted element's own shadow tree. Avatar's `size` attribute becomes a no-op when slotted into an action button's icon slot; standalone avatar sizing is unaffected.

- [#6586](https://github.com/adobe/spectrum-web-components/pull/6586) [`5bcaa04`](https://github.com/adobe/spectrum-web-components/commit/5bcaa040715cd9523091eacd1df67b49486a9175) **fix(action-button):** `<swc-action-button>` now tracks label content added or removed after the initial render.

  The default slot wasn't bound to `SlotTextController`'s `handleSlotChange`, so `hasLabel` only reflected content present at connect. Dynamically clearing or setting the label in a consumer app (e.g. a framework re-render) left the `swc-ActionButton--iconOnly` class and its spacing stale until an unrelated property change forced a re-render.

- [#6587](https://github.com/adobe/spectrum-web-components/pull/6587) [`4a30997`](https://github.com/adobe/spectrum-web-components/commit/4a309978f86b9d050cb54ed03db7418e40cb464a) **fix(slot-text-controller):** `SlotTextController` no longer counts comment nodes as label content. A `${cond ? nothing : label}` binding leaves a Lit child-part marker (a comment node with non-empty data) in the default slot; its data was previously misread as label text during the controller's initial `host.childNodes` scan.

  For a consumer whose default slot does not bind `@slotchange` (for example an icon-only `<swc-action-button>` with a conditional label), this made `hasContent` stay `true`, so the icon-only presentation was never applied. Only real text nodes now count.

- [#6626](https://github.com/adobe/spectrum-web-components/pull/6626) [`d33a47e`](https://github.com/adobe/spectrum-web-components/commit/d33a47e26509b0bc0cee67d18195e5619a990758) **fix(\*):** Added explicit `box-sizing: border-box` to `::slotted()` rules that constrain slotted content to a fixed `inline-size`, `block-size`, `aspect-ratio`, or `max-*` size across `<swc-card>`, `<swc-action-button>`, `<swc-button>`, `<swc-infield-button>`, `<swc-tab>`, `<swc-illustrated-message>`, `<swc-icon>`, `<swc-asset>`, and the ai `<swc-prompt-field>`, `<swc-upload-attachment>`, and `<swc-user-message>` patterns. This prevents slotted elements breaking an aspect ratio or overflowing their container.

- [#6594](https://github.com/adobe/spectrum-web-components/pull/6594) [`9b9695a`](https://github.com/adobe/spectrum-web-components/commit/9b9695a1e157ac300234d56882a4923d81dbf724) Fix `swc-popover` scrolling the page when closing a light-dismiss popover whose trigger has been scrolled out of view. On close, focus is restored to the trigger with `preventScroll` so the browser no longer scrolls the off-screen trigger back into view. This surfaced on touch devices (e.g. iPad), where tapping outside on non-interactive content does not blur the popover, so focus is still inside when it closes and restoration runs.

- [#6654](https://github.com/adobe/spectrum-web-components/pull/6654) [`33b5f68`](https://github.com/adobe/spectrum-web-components/commit/33b5f68f979775e2fa91d699129e8c8387d2e0e9) Rename the pattern namespace from `patterns/conversational-ai` to `patterns/ai-toolkit` across imports, documentation, Storybook, tests, and tooling.

- [#6522](https://github.com/adobe/spectrum-web-components/pull/6522) [`735a6df`](https://github.com/adobe/spectrum-web-components/commit/735a6dfbd16767af716c5b3fe9a89b09714874a4) **refactor(core):** Replace the `ObserveSlotPresence` and `ObserveSlotText` mixins with reactive controllers, following the mixin-composition guidance to prefer controllers over deep mixin chains.
  - **`@adobe/spectrum-wc-core`**: adds `SlotPresenceController` (`/controllers/slot-presence-controller`), which tracks whether slotted content matching one or more CSS selectors is present in the light DOM, and `SlotTextController` (`/controllers/slot-text-controller`), which tracks whether a slot has meaningful text or element content. Both are documented in the Controllers section of Storybook with stories and tests. The `ObserveSlotPresence` and `ObserveSlotText` mixins and their subpath exports (`/mixins/observe-slot-presence.js`, `/mixins/observe-slot-text.js`) are **removed**; consumers should construct the corresponding controller instead. `SlotTextController` requires binding `handleSlotChange` to the observed slot's `@slotchange` event.
  - **`@adobe/spectrum-wc`**: `swc-badge`, `swc-button` (and its subclasses), `swc-accordion-item`, and the linear-progress components (`swc-progress-bar`, `swc-meter`) now derive their icon/label/actions/slot state from these controllers. No public API or behavioral change — the controllers reproduce the mixins' behavior.

- [#6621](https://github.com/adobe/spectrum-web-components/pull/6621) [`95b2829`](https://github.com/adobe/spectrum-web-components/commit/95b28298571f690a3c3438f96475d2d796225ecb) Refine gen2 tabs styling: `swc-tab` labels now use `cjk-line-height-100` for Japanese, Chinese, and Korean text so CJK glyphs are not vertically clipped, and `swc-tab-panel` top padding uses the `spacing-200` token via a private `--_swc-tab-panel-padding-top` custom property instead of a hardcoded `12px` fallback.

- [#6595](https://github.com/adobe/spectrum-web-components/pull/6595) [`1f85e54`](https://github.com/adobe/spectrum-web-components/commit/1f85e545d6cf3cff80888995f3184fbaea7fd154) Tooltip now uses `popover="manual"` instead of `popover="auto"`. Opening a tooltip on hover no longer light-dismisses an open `<swc-popover>` (or menu, picker, or select); a hover tooltip and an open popover coexist in both directions. Escape and close-on-leave are handled internally, so no dismissal behavior is lost. Tooltip also joins the shared dismissible stack, so when a tooltip is open on top of a popover, Escape closes only the tooltip first and leaves the popover open; a second Escape closes the popover.

## 2.0.0-beta.2

### Minor Changes

- [#6410](https://github.com/adobe/spectrum-web-components/pull/6410) [`b0c6e37`](https://github.com/adobe/spectrum-web-components/commit/b0c6e375760ccc1ec6c1773ed1aa4015aa3b0f03) - Add the gen2 `<swc-close-button>`, migrated from the Spectrum 1 `<sp-close-button>`.
  - **API**: `size`, `disabled`, `accessible-label`, and `static-color`; omits the legacy `variant` surface in favor of `static-color`.
  - **Accessibility**: renders a real inner `<button type="button">` with delegated focus; requires `accessible-label` for its icon-only name; the cross icon remains decorative.
  - **Styling**: ships Spectrum 2 sizing and static-color treatments plus the `--swc-close-button-*` custom-property surface for token-aligned overrides.
  - **Docs and tests**: includes Storybook docs, consumer migration guidance, unit coverage, and Playwright accessibility and keyboard tests.

- [#6480](https://github.com/adobe/spectrum-web-components/pull/6480) [`f27f690`](https://github.com/adobe/spectrum-web-components/commit/f27f6906f142f824dcc28f588e205271a36ec04a) - **feat(color-handle):** Added `<swc-color-handle>`, the Spectrum 2 migration of `sp-color-handle`.

  A non-interactive color-picker primitive exposing `color`, `disabled`, `focused`, `open`, and the new `fill` property, with a built-in `<swc-color-loupe>` and an adaptive white-first dual border that meets WCAG 1.4.11 non-text contrast across the color spectrum. The `--mod-colorhandle-*` custom properties are removed; see the migration guide.

- [#6486](https://github.com/adobe/spectrum-web-components/pull/6486) [`bf02e76`](https://github.com/adobe/spectrum-web-components/commit/bf02e76631132eceab732095587cf3f761fe2e87) - **feat(live-selection-controller):** Added `LiveSelectionController`, a Lit reactive controller that enforces a selection constraint (single or multiple) on a group of items that each own their own selected state.

  Use it for patterns like accordions and disclosure groups where items manage their own `open` or `selected` property and can change that state on their own initiative. Unlike a cache-authoritative controller, it reads item state live from the DOM on each observed event rather than maintaining an internal list, so it stays correct even when items change themselves outside a controller-driven transition.

  The accordion (`swc-accordion`) now uses `LiveSelectionController` internally to enforce its exclusive-open constraint; its public API and behavior are unchanged.

- [#6476](https://github.com/adobe/spectrum-web-components/pull/6476) [`e2a7e4e`](https://github.com/adobe/spectrum-web-components/commit/e2a7e4ef200a88e991ac6f2fcf0098c65df91969) - **fix(tabs):** Changed the default `keyboard-activation` on `<swc-tabs>` from `manual` to `automatic`, aligning with React Spectrum/React Aria `Tabs`.

  `swc-tab-panel` content is always present in the light DOM (not lazily mounted), which is the condition the WAI-ARIA APG recommends for automatic activation. Consumers relying on the previous implicit `manual` default (inherited from 1st-gen `sp-tabs`' `auto = false`) should add `keyboard-activation="manual"` explicitly, particularly if their own panel content is expensive to render or lazy-loaded.

- [#6501](https://github.com/adobe/spectrum-web-components/pull/6501) [`9592f85`](https://github.com/adobe/spectrum-web-components/commit/9592f85192179d3f5c6f42e543ff9aa80f4988ac) - `Spectrum WC` — Added a published Custom Elements Manifest for editor, documentation, and integration tooling.

- [#6488](https://github.com/adobe/spectrum-web-components/pull/6488) [`6eccec9`](https://github.com/adobe/spectrum-web-components/commit/6eccec93116b74d9720bbc11ae7d811b868fddb7) - **feat(progress-bar):** Added `<swc-progress-bar>`, the Spectrum 2 migration of Progress Bar.

  Renames from `<sp-progress-bar>`: `progress` becomes `value`, `side-label` becomes `label-position="side"`, the `label` string attribute becomes a `label` named slot, and `--mod-progressbar-*` custom properties become `--swc-linear-progress-*`. The default `size` is now `'m'`.

  New in Spectrum 2: `min-value` / `max-value` for arbitrary numeric ranges, `static-color="black"`, `value-label`, a `formatOptions` property, `accessible-label`, and a `description` slot. `over-background` is removed in favor of `static-color="white"`, and `role="progressbar"` plus the `aria-value*` attributes now live on an internal element rather than the host. See the Progress Bar migration guide for full upgrade steps.

- [#6494](https://github.com/adobe/spectrum-web-components/pull/6494) [`9e7995a`](https://github.com/adobe/spectrum-web-components/commit/9e7995ad8189970d6788a7872007d611af247663) - **refactor(tabs):** Migrate `<swc-tabs>` keyboard navigation to `FocusgroupNavigationController`.

  Arrow-key, Home, and End navigation is now handled by the controller rather than by manually computed deltas in `handleKeyDown`. The `handleKeyDown` method retains only Enter/Space activation; all roving-tabindex management is delegated to the controller. In automatic activation mode, `focusgroupNavigationActiveChange` events with `source: 'keyboard'` drive selection-follows-focus; events with `source: 'refresh'` or `source: 'programmatic'` are intentionally ignored so that mounting or toggling `disabled` cannot trigger spurious `change` events.

### Patch Changes

- [#6518](https://github.com/adobe/spectrum-web-components/pull/6518) [`36052f3`](https://github.com/adobe/spectrum-web-components/commit/36052f305622ad8f46b44bf5d71e2b02ebd8229c) - Fix inaccurate API reference tables for several gen2 components by documenting CSS custom properties and JSDoc property descriptions that were missing from the generated Custom Elements Manifest.
  - Added missing `@cssprop` entries: `swc-tabs`/`swc-tab` (5 props), `swc-action-button` and `swc-button` (down-state transform, button also gets `max-inline-size`), `swc-illustrated-message` (10 props covering illustration sizing/color and heading/description typography).
  - Added missing `size`/`variant` property descriptions for `swc-button`, `swc-action-button`, `swc-close-button`, `swc-status-light`, and `swc-badge`.
  - Fixed the Tabs docs page rendering only `swc-tabs`'s API table; `swc-tab` and `swc-tab-panel` (the other two elements of the three-element component) now get their own API tables too, matching the pattern already used by Accordion.

  No component runtime changes; documentation and Storybook docs-page rendering only.

- [#6513](https://github.com/adobe/spectrum-web-components/pull/6513) [`41e0483`](https://github.com/adobe/spectrum-web-components/commit/41e0483f59d3956ce973bbe50b2d54a1d8c73e9f) - **fix(color-loupe):** Added an adaptive white-first inner border to `<swc-color-loupe>` so its chrome meets WCAG 1.4.11 non-text contrast (≥3:1) across the color spectrum.

  The inner border's opacity now escalates above its default floor only when the white outer halo can't itself carry 3:1 contrast against the loupe's color. The outer border, shape, and sizing are unchanged, and there is no public API change. This supersedes the prior practical-limits exception, matching the adaptive dual-border approach already shipped for `<swc-color-handle>`.

- [#6519](https://github.com/adobe/spectrum-web-components/pull/6519) [`c28d00c`](https://github.com/adobe/spectrum-web-components/commit/c28d00c474bd0480390984891d35ad50a11608be) - Fix the broken `@import` in the published `global-link.css`. The build flattens all stylesheets into `dist/` root, but `global-link.css` shipped with `@import url("../link.css")` (relative to its source subfolder), which pointed one directory above `dist/` and failed to resolve for consumers of `@adobe/spectrum-wc/global-link.css`. Local `@import` targets are now rewritten to sibling references (`./link.css`) during the flatten.

- [#6457](https://github.com/adobe/spectrum-web-components/pull/6457) [`8c4acae`](https://github.com/adobe/spectrum-web-components/commit/8c4acae801b1d8c43d9e41c79b0afe8bb6eff8f4) - **fix(illustrated-message):** Fixed the `actions` slot content alignment in `<swc-illustrated-message>`.

  The `.swc-IllustratedMessage-content` flex container was missing `align-items: center`, causing slotted actions (e.g. a `<swc-button>` or `<swc-button-group>`) to stretch to the container width instead of centering horizontally.

- [#6506](https://github.com/adobe/spectrum-web-components/pull/6506) [`6049706`](https://github.com/adobe/spectrum-web-components/commit/6049706e5d08bb92cd6531cbf7661c282b3ab409) - **fix(popover):** Fixed `swc-popover` staying dismissed on the next unrelated outside click after a trigger press was dragged off and released elsewhere.

  A `pointerdown` on the trigger followed by a drag off the trigger and a release elsewhere never dispatches a `click`, so the internal reopen-guard flag was left stuck `true`, misattributing the next unrelated outside light-dismiss to that stale press and swallowing the following legitimate trigger click.

- [#6490](https://github.com/adobe/spectrum-web-components/pull/6490) [`1e053fe`](https://github.com/adobe/spectrum-web-components/commit/1e053fe761c20b1df70c842cb3f9dcee94e02d8d) - **fix(slot-attribute-propagation-controller):** Fixed `SlotAttributePropagationController` permanently skipping re-propagation when a repeated value was recorded before its target slot had resolved, and added support for propagating attributes that are only sometimes present on the host.

  `getValue` may now return `null` to remove the propagated attribute from assigned elements instead of setting it to an empty string. The `hostUpdated()` no-op guard now only records a value as applied once the slot actually resolves, so a slot that resolves after an earlier unsuccessful attempt with the same value is no longer skipped forever.

  `SlotAttributePropagationController` is also now a public export of `@adobe/spectrum-wc-core` (`@spectrum-web-components/core/controllers/slot-attribute-propagation-controller.js`), alongside dedicated tests and a Storybook controller docs page. Existing consumers (`<swc-button-group>`, `<swc-illustrated-message>`) are unaffected aside from benefiting from the propagation-guard fix.

- [#6439](https://github.com/adobe/spectrum-web-components/pull/6439) [`7f0c3e9`](https://github.com/adobe/spectrum-web-components/commit/7f0c3e937e697e3e1d5d3973ce4f709542f1bbef) - Extract the pending (busy) state into reusable, decoupled gen2 core primitives so any pending-capable component can adopt it.
  - **`@adobe/spectrum-wc-core`**: adds `PendingController` (`/controllers/pending-controller`) for the pending state (delayed activation, inline-size freeze, derived busy accessible name), the render-only `renderPendingSpinner` directive (`/directives/pending-spinner`), and `PendingMixin` (`/mixins`) which wires the controller, the `pending` / `pending-label` properties, and click suppression. `ButtonBase` no longer owns pending state.
  - **`@adobe/spectrum-wc`**: `swc-button` and `swc-action-button` now consume these primitives via `PendingMixin`. No public API change — `pending` / `pending-label` and the busy behavior are unchanged.

- [#6533](https://github.com/adobe/spectrum-web-components/pull/6533) [`5da5474`](https://github.com/adobe/spectrum-web-components/commit/5da54741eadcf61d60fd37d700ff457419a4d2ca) - **fix(progress-circle):** Replaced the `animation: none` reduced-motion override on `<swc-progress-circle>`'s indeterminate state with a slowed, single-rotation animation driven by custom properties (`--swc-progress-circle-rotate-start`, `--swc-progress-circle-rotate-end`, `--swc-progress-circle-dashoffset-30`), so `prefers-reduced-motion: reduce` still conveys progress without the distracting spin.

- [#6462](https://github.com/adobe/spectrum-web-components/pull/6462) [`2865959`](https://github.com/adobe/spectrum-web-components/commit/286595965919b77dd2a17f4db5169171ca18a4db) - Refine the gen2 response status pattern API, animation, and docs.
  - **Added**: Header label roll animation on text changes; update cadence remains consumer-managed.
  - **Added**: `<swc-response-status-step>` as a dedicated step element with its own styles and exports.
  - **Updated**: AI stories, docs, and regression/a11y coverage for the new API and behaviors.

## 2.0.0-beta.1

### Minor Changes

- [#6340](https://github.com/adobe/spectrum-web-components/pull/6340) [`57a77bc`](https://github.com/adobe/spectrum-web-components/commit/57a77bcee7eeb8f5a7b1084f3ad91543c2f92034) - Added `<swc-action-button>` with full Spectrum 2 visual fidelity, migrated from the Spectrum 1 `<sp-action-button>`. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-action-button--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-action-button-migration-guide--docs).
  - **API**: `accessible-label` replaces `label`; `size` includes `xs` (not on `swc-button`); `quiet` and `static-color` retained as primary visual differentiators; `pending` / `pending-label` added (matching `swc-button`); `aria-haspopup` / `aria-expanded` forwarded to the inner `<button>` for menu-trigger patterns.
  - **Breaking changes**: `toggles`, `selected`, `emphasized`, and `aria-pressed` removed (toggle UX moves to `swc-toggle-button` / `swc-toggle-button-group`); `href` and the link API removed (use native `<a>`); `hold-affordance` / `longpress` deferred; `label` renamed to `accessible-label`.
  - **Accessibility**: semantics and focus land on the internal native `<button>` (`delegatesFocus: true`); host carries no `role="button"`; `aria-disabled="true"` on the inner `<button>` during pending state; dev-mode warning when icon-only usage is missing `accessible-label`.
  - **Styling**: exposes `--swc-action-button-*` custom properties (replaces `--mod-actionbutton-*` / `--spectrum-actionbutton-*`); full Spectrum 2 token coverage across all size × quiet × static-color combinations; Windows High Contrast support.
  - **Docs and tests**: per-component Storybook docs page, consumer migration guide, and full unit + accessibility test coverage.

- [#6454](https://github.com/adobe/spectrum-web-components/pull/6454) [`591fa65`](https://github.com/adobe/spectrum-web-components/commit/591fa65574f7f8175373683e7495059b8ca27fa4) - Added an `actions` slot to `<swc-illustrated-message>` for placing a `<swc-button>` or `<swc-button-group>` below the description. The component automatically propagates its `size` to every slotted element. Also adds `SlotAttributePropagationController`, an internal Lit `ReactiveController` that propagates any host attribute to slotted children; used by `IllustratedMessage` and `ButtonGroup`.

- [#6382](https://github.com/adobe/spectrum-web-components/pull/6382) [`a314298`](https://github.com/adobe/spectrum-web-components/commit/a3142985a20668ddbc8e9f0fe41c92739f8c4114) - `Link` — Added gen2 link styles for native `<a href>` elements (no `swc-link` custom element). Default prose and link-list appearance ships with Typography; explicit modifiers live in `link.css`, with optional `global-link.css` for application-wide bare-anchor baseline. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-link--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-link-migration-guide--docs). Consumer action: replace `<sp-link>` with native `<a href>` and the classes or Typography wrappers documented in the migration guide.

## 2.0.0-beta.0

### Major Changes

- [`@adobe/spectrum-wc@2.0.0-beta.0`](https://www.npmjs.com/package/@adobe/spectrum-wc/v/2.0.0-beta.0) is now available on npm under the `beta` tag. These releases are made available as release candidates for development and testing purposes — we encourage early adopters to try them out, but note that breaking changes are to be expected as the package matures toward a stable release.

### Minor Changes

- [#6268](https://github.com/adobe/spectrum-web-components/pull/6268) [`abe7cbd`](https://github.com/adobe/spectrum-web-components/commit/abe7cbdf7af837633e223ba033e08560111c95ce) - **feat(accordion):** Add gen2 `<swc-accordion>` and `<swc-accordion-item>` with Spectrum 2-oriented behavior. Key changes from 1st-gen `<sp-accordion>` / `<sp-accordion-item>`:
  - Core `AccordionBase` / `AccordionItemBase` with public API: `allow-multiple`, `level`, `size`, `density`, `quiet`, host `disabled`, item `open` / `disabled`, slotted heading (`slot="label"`), optional `slot="actions"`, and cancellable `swc-accordion-item-toggle`
  - APG-aligned accessibility: `<h*>` wrapping a native header `<button>`, `aria-expanded` / `aria-controls`, `role="region"` + `aria-labelledby`, closed panels use `aria-hidden="true"` plus CSS collapse (not HTML `hidden`; supports `calc-size()` height animation), disabled items use `aria-disabled` on the header and `inert` on the panel (no roving `tabindex` or arrow-key header navigation)
  - Space on the header calls `preventDefault()` and toggles without scrolling overflow containers
  - Controlled `open` is frozen while the host or item is disabled (imperative assignment cannot expand or collapse)

  **chore(accordion):** Add Spectrum 2 deprecation warnings in dev mode on 1st-gen accordion for `label`, item `level`, and host `focus()`, with matching tests.

- [#6395](https://github.com/adobe/spectrum-web-components/pull/6395) [`b4740eb`](https://github.com/adobe/spectrum-web-components/commit/b4740eb58f8a9410dbfae2969ca7a21c07bc63bd) - `Button Group` — Added `<swc-button-group>` with full Spectrum 2 visual fidelity. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-button-group--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-button-group-migration-guide--docs).

- [#6370](https://github.com/adobe/spectrum-web-components/pull/6370) [`7c1d0c5`](https://github.com/adobe/spectrum-web-components/commit/7c1d0c574c918474196fa0f6007b9f905455f772) - Add the gen2 `<swc-meter>`, migrated from the Spectrum 1 `<sp-meter>`.
  - **API**: `value` (replaces `progress`) with `min-value` / `max-value` for arbitrary ranges; `variant` (`informative` default, `positive`, `notice`, `negative`) with unknown values normalized to `informative`; `label-position` (`top` / `side`, replaces the `side-label` boolean); `value-label` and `formatOptions` for locale-aware value text; `label` and `description` named slots; `accessible-label` for the no-visible-label case.
  - **Accessibility**: the WAI-ARIA `meter` role and all `aria-value*`, `aria-labelledby`, and `aria-describedby` attributes live on the internal bar element, not the host; non-focusable, read-only; honors `prefers-reduced-motion: reduce` (WCAG 2.3.3) on the shared linear-progress base by dropping the fill transition.
  - **Styling**: exposes the `--swc-linear-progress-*` custom-property surface (replaces `--mod-progressbar-*` / `--mod-meter-*`); adds `static-color="black"` alongside `white`.
  - **Docs and tests**: per-component Storybook docs page, consumer migration guide, and full unit + accessibility test coverage.

- [#6387](https://github.com/adobe/spectrum-web-components/pull/6387) [`64a3d50`](https://github.com/adobe/spectrum-web-components/commit/64a3d50a6f4284cc32b8e13f2c8e05489012cef6) - Add the gen2 `<swc-tooltip>`, migrated from the Spectrum 1 `<sp-tooltip>`.
  - **API**: `for` attribute wires the tooltip to a trigger by ID; `trigger-element` property for programmatic or cross-shadow-root wiring; `manual` opts out of automatic wiring; `delay` (default 1500ms) for hover warm-up; `offset`, `cross-offset`, `container-padding`, and `should-flip` for viewport-aware positioning; `labeling` switches ARIA wiring to `ariaLabelledByElements` for icon-only triggers; `variant` accepts `neutral` (default), `informative`, and `negative`.
  - **Breaking changes from `<sp-tooltip>`**: `slot="icon"` removed; `variant="positive"` removed; `variant="info"` renamed to `variant="informative"`; `self-managed` attribute removed (automatic wiring is now the default; use `manual` to opt out); events renamed from `sp-opened`/`sp-closed` to `swc-open`/`swc-after-open`/`swc-close`/`swc-after-close`; authoring pattern changed — `<swc-tooltip>` is authored as a sibling of the trigger, not nested inside it.
  - **Accessibility**: `role="tooltip"` set on the host; `Element.ariaDescribedByElements` wired on the trigger's inner interactive element on open; `Escape` closes without moving focus via native `popover="auto"`; WCAG 1.4.13 pointer bridge keeps the tooltip open when the pointer moves from the trigger into the bubble; high-contrast border in forced-colors mode.
  - **Controllers**: `HoverController` manages hover and keyboard-focus wiring with warm-up/cooldown timing; `PlacementController` handles viewport-aware pixel positioning via Floating UI with automatic flip on viewport collision.
  - **Docs and tests**: per-component Storybook docs page, consumer migration guide, and full unit + accessibility test coverage.

## 0.2.0

### Minor Changes

- [#6184](https://github.com/adobe/spectrum-web-components/pull/6184) [`68261b1`](https://github.com/adobe/spectrum-web-components/commit/68261b1cf230f385be59f7e4fa1b09fd361b27c6) - `Color Loupe` — Added `<swc-color-loupe>` with Spectrum 2 visual fidelity. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-color-loupe--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-color-loupe-migration-guide--docs).

- [#6224](https://github.com/adobe/spectrum-web-components/pull/6224) [`3ec4028`](https://github.com/adobe/spectrum-web-components/commit/3ec4028bb417b1e0d13f82bdac7d8a34720d8d68) - `Suggestion Group` — Changed heading API to use `slot="heading"` instead of the `heading` string property. Consumer action: replace `heading="…"` with a slotted element like `<h3 slot="heading">…</h3>`.

### Patch Changes

- [#6315](https://github.com/adobe/spectrum-web-components/pull/6315) [`6ac4d14`](https://github.com/adobe/spectrum-web-components/commit/6ac4d1454613edf4134586e4eb67627455081711) - `Conversation Thread` — Simplified focus handling; removed `active-index` attribute and related public surface.

## 0.1.0

### Minor Changes

- [#6254](https://github.com/adobe/spectrum-web-components/pull/6254) [`38a463f`](https://github.com/adobe/spectrum-web-components/commit/38a463f7f4745373d143cdb08c7d87ba932cf1dd) - `Button` — Added `<swc-button>` with full Spectrum 2 visual fidelity. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-button--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-button-migration-guide--docs).

- [#6170](https://github.com/adobe/spectrum-web-components/pull/6170) [`668f357`](https://github.com/adobe/spectrum-web-components/commit/668f3573b881b6362fe5ccc60fc1080017c85cd7) - `AI Toolkit` — Added composable AI Toolkit chat pattern with message, action bar, and scroll components. See the [pattern docs](https://spectrum-web-components.adobe.com/?path=/docs/patterns-ai-toolkit-pattern-overview--docs).

- [#6122](https://github.com/adobe/spectrum-web-components/pull/6122) [`7b153b5`](https://github.com/adobe/spectrum-web-components/commit/7b153b5433a8f6d47850f8939b058f7bc431c48c) - `Badge` — Migrated to gen2 with `subtle`/`outline` styles, additional color variants, and updated defaults (`variant="neutral"`, reflected `size="s"`). See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-badge--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-badge-migration-guide--docs).
  `Divider` — Migrated to gen2; reflects `size="m"` when omitted. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-divider--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-divider-migration-guide--docs).
  `Progress Circle` — Migrated to gen2; removed `indeterminate` attribute (omit `progress` instead), removed light DOM label rendering. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-progress-circle--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-progress-circle-migration-guide--docs).
  `Status Light` — Migrated to gen2; removed `disabled` attribute and `accent` variant, defaults to `variant="neutral"`. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-status-light--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-status-light-migration-guide--docs).

- [#6183](https://github.com/adobe/spectrum-web-components/pull/6183) [`8aa488e`](https://github.com/adobe/spectrum-web-components/commit/8aa488e3867725b1ed93b2b5c31cba686f116688) - `Tabs` — Added `<swc-tabs>`, `<swc-tab>`, and `<swc-tab-panel>` with Spectrum 2 styling, selection indicator, and keyboard navigation. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-tabs--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-tabs-migration-guide--docs).

## 0.0.4

First public beta of `@adobe/spectrum-wc`.

### Minor Changes

- [#6113](https://github.com/adobe/spectrum-web-components/pull/6113) - `Avatar` — Added `<swc-avatar>` with Spectrum 2 tokens and updated size API. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-avatar--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-avatar-migration-guide--docs).
- [#5718](https://github.com/adobe/spectrum-web-components/pull/5718) - `Badge` — Added `<swc-badge>` with Spectrum 2 tokens and icon support. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-badge--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-badge-migration-guide--docs).
- [#5798](https://github.com/adobe/spectrum-web-components/pull/5798) - `Divider` — Added `<swc-divider>` with Spectrum 2 tokens and static color support. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-divider--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-divider-migration-guide--docs).
- [#6207](https://github.com/adobe/spectrum-web-components/pull/6207) - `Illustrated Message` — Added `<swc-illustrated-message>` with slot-based heading API and size/orientation attributes. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-illustrated-message--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-illustrated-message-migration-guide--docs).
- [#5743](https://github.com/adobe/spectrum-web-components/pull/5743) - `Progress Circle` — Added `<swc-progress-circle>` with ARIA attributes and Spectrum 2 tokens. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-progress-circle--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-progress-circle-migration-guide--docs).
- [#5800](https://github.com/adobe/spectrum-web-components/pull/5800) - `Status Light` — Added `<swc-status-light>` with Spectrum 2 tokens and extended color variants. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-status-light--docs) and [migration guide](https://spectrum-web-components.adobe.com/?path=/docs/components-status-light-migration-guide--docs).
- [#6031](https://github.com/adobe/spectrum-web-components/pull/6031) - `Typography` — Added typography utility classes for Spectrum 2 type scales. See the [component docs](https://spectrum-web-components.adobe.com/?path=/docs/components-typography--docs).
