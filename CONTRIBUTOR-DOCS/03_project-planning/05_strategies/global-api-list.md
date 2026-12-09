<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Project planning](../README.md) / Strategies / Global API list

<!-- Document title (editable) -->

# Global API list

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Properties](#properties)
    - [`accessibleDescribedby`](#accessibledescribedby)
    - [`accessibleLabel`](#accessiblelabel)
    - [`accessibleLabelledby`](#accessiblelabelledby)
    - [`align`](#align)
    - [`allowMultiple`](#allowmultiple)
    - [`alt`](#alt)
    - [`animateLoader`](#animateloader)
    - [`aspectRatio`](#aspectratio)
    - [`attachmentScrollNextAccessibleLabel`](#attachmentscrollnextaccessiblelabel)
    - [`attachmentScrollPrevAccessibleLabel`](#attachmentscrollprevaccessiblelabel)
    - [`attachmentStripAccessibleLabel`](#attachmentstripaccessiblelabel)
    - [`autocomplete`](#autocomplete)
    - [`background`](#background)
    - [`checked`](#checked)
    - [`color`](#color)
    - [`compact`](#compact)
    - [`containerPadding`](#containerpadding)
    - [`crossOffset`](#crossoffset)
    - [`decorative`](#decorative)
    - [`delay`](#delay)
    - [`density`](#density)
    - [`dependencies`](#dependencies)
    - [`direction`](#direction)
    - [`disabled`](#disabled)
    - [`dismissible`](#dismissible)
    - [`dismissLabel`](#dismisslabel)
    - [`dragged`](#dragged)
    - [`draggedMessage`](#draggedmessage)
    - [`dropEffect`](#dropeffect)
    - [`emphasized`](#emphasized)
    - [`fieldStatus`](#fieldstatus)
    - [`fill`](#fill)
    - [`filled`](#filled)
    - [`filledMessage`](#filledmessage)
    - [`fillStyle`](#fillstyle)
    - [`fit`](#fit)
    - [`fixed`](#fixed)
    - [`focused`](#focused)
    - [`for`](#for)
    - [`form`](#form)
    - [`formAssociated`](#formassociated)
    - [`formatOptions`](#formatoptions)
    - [`generating`](#generating)
    - [`groupLabel`](#grouplabel)
    - [`height`](#height)
    - [`hideArrow`](#hidearrow)
    - [`icon`](#icon)
    - [`indeterminate`](#indeterminate)
    - [`inputmode`](#inputmode)
    - [`justified`](#justified)
    - [`keyboardActivation`](#keyboardactivation)
    - [`label`](#label)
    - [`LABEL_POSITIONS`](#labelpositions)
    - [`labeling`](#labeling)
    - [`labelPosition`](#labelposition)
    - [`labelText`](#labeltext)
    - [`level`](#level)
    - [`loader`](#loader)
    - [`loadState`](#loadstate)
    - [`manual`](#manual)
    - [`maxlength`](#maxlength)
    - [`maxRows`](#maxrows)
    - [`maxValue`](#maxvalue)
    - [`minlength`](#minlength)
    - [`minRows`](#minrows)
    - [`minValue`](#minvalue)
    - [`modal`](#modal)
    - [`name`](#name)
    - [`necessityIndicator`](#necessityindicator)
    - [`negativeLabel`](#negativelabel)
    - [`offset`](#offset)
    - [`open`](#open)
    - [`orientation`](#orientation)
    - [`ORIENTATIONS`](#orientations)
    - [`outline`](#outline)
    - [`pattern`](#pattern)
    - [`paused`](#paused)
    - [`pending`](#pending)
    - [`pendingActive`](#pendingactive)
    - [`pendingLabel`](#pendinglabel)
    - [`placeholder`](#placeholder)
    - [`placement`](#placement)
    - [`positiveLabel`](#positivelabel)
    - [`preset`](#preset)
    - [`progress`](#progress)
    - [`progressLabel`](#progresslabel)
    - [`quiet`](#quiet)
    - [`replaceMessage`](#replacemessage)
    - [`required`](#required)
    - [`roleElement`](#roleelement)
    - [`selectable`](#selectable)
    - [`selected`](#selected)
    - [`sendAccessibleLabel`](#sendaccessiblelabel)
    - [`shadowRootOptions`](#shadowrootoptions)
    - [`shouldFlip`](#shouldflip)
    - [`size`](#size)
    - [`src`](#src)
    - [`staticColor`](#staticcolor)
    - [`status`](#status)
    - [`stopAccessibleLabel`](#stopaccessiblelabel)
    - [`subtle`](#subtle)
    - [`tabId`](#tabid)
    - [`tagName`](#tagname)
    - [`titleAsLink`](#titleaslink)
    - [`triggerElement`](#triggerelement)
    - [`truncate`](#truncate)
    - [`type`](#type)
    - [`uploadAccessibleLabel`](#uploadaccessiblelabel)
    - [`validationMessage`](#validationmessage)
    - [`validity`](#validity)
    - [`value`](#value)
    - [`valueLabel`](#valuelabel)
    - [`variant`](#variant)
    - [`vertical`](#vertical)
    - [`width`](#width)
    - [`willValidate`](#willvalidate)
- [Slots](#slots)
    - [`(default)`](#default)
    - [`actions`](#actions)
    - [`attachment`](#attachment)
    - [`badge`](#badge)
    - [`collection`](#collection)
    - [`description`](#description)
    - [`dismiss`](#dismiss)
    - [`error-text`](#error-text)
    - [`feedback`](#feedback)
    - [`filled-content`](#filled-content)
    - [`footer`](#footer)
    - [`heading`](#heading)
    - [`icon`](#icon)
    - [`label`](#label)
    - [`legal`](#legal)
    - [`media`](#media)
    - [`prefix`](#prefix)
    - [`preview`](#preview)
    - [`secondary`](#secondary)
    - [`sources`](#sources)
    - [`status`](#status)
    - [`subtitle`](#subtitle)
    - [`suggestions`](#suggestions)
    - [`tab-panel`](#tab-panel)
    - [`thumbnail`](#thumbnail)
    - [`title`](#title)
    - [`visual`](#visual)
- [Events](#events)
    - [`change`](#change)
    - [`click`](#click)
    - [`input`](#input)
    - [`invalid`](#invalid)
    - [`swc-accordion-item-toggle`](#swc-accordion-item-toggle)
    - [`swc-after-close`](#swc-after-close)
    - [`swc-after-open`](#swc-after-open)
    - [`swc-asset-error`](#swc-asset-error)
    - [`swc-asset-load`](#swc-asset-load)
    - [`swc-card-click`](#swc-card-click)
    - [`swc-close`](#swc-close)
    - [`swc-dropzone-dragleave`](#swc-dropzone-dragleave)
    - [`swc-dropzone-dragover`](#swc-dropzone-dragover)
    - [`swc-dropzone-drop`](#swc-dropzone-drop)
    - [`swc-dropzone-should-accept`](#swc-dropzone-should-accept)
    - [`swc-message-feedback-change`](#swc-message-feedback-change)
    - [`swc-message-sources-toggle`](#swc-message-sources-toggle)
    - [`swc-open`](#swc-open)
    - [`swc-prompt-field-drop`](#swc-prompt-field-drop)
    - [`swc-prompt-field-input`](#swc-prompt-field-input)
    - [`swc-prompt-field-stop`](#swc-prompt-field-stop)
    - [`swc-prompt-field-submit`](#swc-prompt-field-submit)
    - [`swc-prompt-field-upload-click`](#swc-prompt-field-upload-click)
    - [`swc-response-status-step-active-label-change`](#swc-response-status-step-active-label-change)
    - [`swc-response-status-step-open-change`](#swc-response-status-step-open-change)
    - [`swc-response-status-step-toggle`](#swc-response-status-step-toggle)
    - [`swc-response-status-toggle`](#swc-response-status-toggle)
    - [`swc-suggestion`](#swc-suggestion)
    - [`swc-upload-attachment-dismiss`](#swc-upload-attachment-dismiss)
- [Methods](#methods)
    - [`checkValidity`](#checkvalidity)
    - [`click`](#click)
    - [`define`](#define)
    - [`focus`](#focus)
    - [`getPendingAccessibleName`](#getpendingaccessiblename)
    - [`getUpdateComplete`](#getupdatecomplete)
    - [`renderPendingState`](#renderpendingstate)
    - [`reportValidity`](#reportvalidity)
    - [`requestClose`](#requestclose)
    - [`requestOpen`](#requestopen)
    - [`select`](#select)
    - [`setSelectionRange`](#setselectionrange)

</details>

<!-- Document content (editable) -->

_(updated from v.2.0.0-beta.8 on 12/9/2026)_

Consolidated API surface across all Spectrum Web Components and patterns. Each entry lists every component or pattern that exposes that property, slot, event, or method.

## Properties

### `accessibleDescribedby`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | accessible-describedby | Space-separated description IDs in the field's document or shadow root. Combines with the visible description or error text. | string \| undefined | — | — |
| TextField | Component | accessible-describedby | Space-separated description IDs in the field's document or shadow root. Combines with the visible description or error text. | string \| undefined | — | — |

### `accessibleLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ActionButton | Component | accessible-label | Accessible label forwarded to the internal `<button>` element as `aria-label`. Required for icon-only buttons, which have no visible text. | string \| undefined | — | — |
| ActionGroup | Component | accessible-label | Accessible label for the group. Reflected to `aria-label` on the host. Providing a label is recommended whenever the strip has a distinct purpose (e.g., "Image adjustments" or "Edit"). An empty value removes the `aria-label` attribute. | string | — | '' |
| AiButton | Pattern | accessible-label | Accessible label forwarded to the internal `<button>` element as `aria-label`. Required for icon-only buttons, which have no visible text. | string \| undefined | — | — |
| Asset | Component | accessible-label | A fallback accessible name, applied to the slotted `<img>` or `<svg>` only when it doesn't already carry its own accessible name. | string \| undefined | — | — |
| Button | Component | accessible-label | Accessible label forwarded to the internal `<button>` element as `aria-label`. Required for icon-only buttons, which have no visible text. | string \| undefined | — | — |
| CloseButton | Component | accessible-label | Accessible label forwarded to the internal `<button>` element as `aria-label`. Required for icon-only buttons, which have no visible text. | string \| undefined | — | — |
| ConversationTurn | Pattern | accessible-label | Optional accessible label override for the turn group. When omitted, the label falls back to `type` ("User message" / "System message"). | string | — | '' |
| Icon | Component | accessible-label | Accessible label for the icon. When empty the icon is decorative. | string | — | '' |
| InfieldButton | Component | accessible-label | Accessible label forwarded to the internal `<button>` element as `aria-label`. Required for icon-only buttons, which have no visible text. | string \| undefined | — | — |
| MessageSources | Pattern | accessible-label | Optional accessible label override for assistive technologies. | string | — | '' |
| Meter | Component | accessible-label | Rare-case accessible-name fallback used when there is no visible `label` slot content (for example, a data grid of meters). Renders into `aria-label` on the role element when set. | string | — | '' |
| Popover | Component | accessible-label | Accessible name for the popover's dialog surface, forwarded as `aria-label` to the internal element. Required in both modes (the surface is a dialog); the component dev-warns when opened without one. | string | — | '' |
| ProgressBar | Component | accessible-label | Rare-case accessible-name fallback used when there is no visible `label` slot content (for example, a data grid of meters). Renders into `aria-label` on the role element when set. | string | — | '' |
| PromptField | Pattern | accessible-label | Accessible name for the textarea, applied as `aria-label`. Not rendered as visible text. | string | — | 'AI prompt' |
| RadioGroup | Component | accessible-label | Accessible name supplied as `aria-label`. `accessible-labelledby` takes precedence when both are set. | string | — | '' |
| ResponseStatus | Pattern | accessible-label | Accessible name for the step list panel. | string | — | '' |
| SuggestionGroup | Pattern | accessible-label | Accessible name override for the host `role="group"`. When set, it takes precedence over `aria-labelledby` from the heading slot. | string | — | '' |
| Tabs | Component | accessible-label | Accessible label for the tablist. Rendered as `aria-label` on the element with `role="tablist"` in the concrete template. | string | — | '' |
| TextField | Component | accessible-label | Accessible name supplied as `aria-label`. `accessible-labelledby` takes precedence when both are set. | string | — | '' |
| UiIcon | Component | accessible-label | Accessible label for the icon. When empty the icon is decorative. | string | — | '' |
| UploadAttachment | Pattern | accessible-label | Accessible name for the tile itself. When unset, derives from the `title` slot's text content (typically the file name and type). | string | — | '' |

### `accessibleLabelledby`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | accessible-labelledby | Space-separated label IDs in the field's document or shadow root. Takes precedence over `accessible-label` and the visible label. | string \| undefined | — | — |
| TextField | Component | accessible-labelledby | Space-separated label IDs in the field's document or shadow root. Takes precedence over `accessible-label` and the visible label. | string \| undefined | — | — |

### `align`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ButtonGroup | Component | align | The alignment of buttons within the group along the main axis. | ButtonGroupAlignment | start \| end \| center | 'start' |

### `allowMultiple`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Accordion | Component | allow-multiple | When set, multiple items may be open at the same time. By default only one item can be open. | boolean | — | false |

### `alt`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Avatar | Component | alt | Text description of the avatar image. | string \| undefined | — | — |

### `animateLoader`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | animate-loader | Animates the status loader while generating; otherwise it stays static. Has no visible effect unless `generating` is also `true`. | boolean | — | false |

### `aspectRatio`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Asset | Component | aspect-ratio | The aspect ratio to apply to the asset, in CSS `<ratio>` syntax (e.g. `"16/9"`), plus the `square` keyword. `:`-separated ratios (e.g. `"16:9"`) are normalized to `/`. Falls through to an ancestor-supplied default, else `auto`, when unset. Has no effect when both `width` and `height` are also set. | string \| undefined | — | — |

### `attachmentScrollNextAccessibleLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | attachment-scroll-next-accessible-label | Accessible name for the next-attachment scroll button. | string | — | 'Show more attachments' |

### `attachmentScrollPrevAccessibleLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | attachment-scroll-prev-accessible-label | Accessible name for the previous-attachment scroll button. | string | — | 'Show previous attachments' |

### `attachmentStripAccessibleLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | attachment-strip-accessible-label | Accessible name for the uploaded-attachments strip landmark. | string | — | 'Uploaded assets strip' |

### `autocomplete`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| TextField | Component | autocomplete | Browser autofill hint, such as `email` or `username`. | TextFieldAutocomplete \| undefined |  \| tel \| email \| off \| on \| additional-name \| address-level1 \| address-level2 \| address-level3 \| address-level4 \| address-line1 \| address-line2 \| address-line3 \| bday-day \| bday-month \| bday-year \| cc-csc \| cc-exp \| cc-exp-month \| cc-exp-year \| cc-family-name \| cc-given-name \| cc-name \| cc-number \| cc-type \| country \| country-name \| current-password \| family-name \| given-name \| honorific-prefix \| honorific-suffix \| name \| new-password \| one-time-code \| organization \| postal-code \| street-address \| transaction-amount \| transaction-currency \| username \| tel-area-code \| tel-country-code \| tel-extension \| tel-local \| tel-local-prefix \| tel-local-suffix \| tel-national \| home tel \| home email \| home tel-area-code \| home tel-country-code \| home tel-extension \| home tel-local \| home tel-local-prefix \| home tel-local-suffix \| home tel-national \| mobile tel \| mobile email \| mobile tel-area-code \| mobile tel-country-code \| mobile tel-extension \| mobile tel-local \| mobile tel-local-prefix \| mobile tel-local-suffix \| mobile tel-national \| work tel \| work email \| work tel-area-code \| work tel-country-code \| work tel-extension \| work tel-local \| work tel-local-prefix \| work tel-local-suffix \| work tel-national \| additional-name webauthn \| address-level1 webauthn \| address-level2 webauthn \| address-level3 webauthn \| address-level4 webauthn \| address-line1 webauthn \| address-line2 webauthn \| address-line3 webauthn \| bday-day webauthn \| bday-month webauthn \| bday-year webauthn \| cc-csc webauthn \| cc-exp webauthn \| cc-exp-month webauthn \| cc-exp-year webauthn \| cc-family-name webauthn \| cc-given-name webauthn \| cc-name webauthn \| cc-number webauthn \| cc-type webauthn \| country webauthn \| country-name webauthn \| current-password webauthn \| family-name webauthn \| given-name webauthn \| honorific-prefix webauthn \| honorific-suffix webauthn \| name webauthn \| new-password webauthn \| one-time-code webauthn \| organization webauthn \| postal-code webauthn \| street-address webauthn \| transaction-amount webauthn \| transaction-currency webauthn \| username webauthn \| tel webauthn \| email webauthn \| tel-area-code webauthn \| tel-country-code webauthn \| tel-extension webauthn \| tel-local webauthn \| tel-local-prefix webauthn \| tel-local-suffix webauthn \| tel-national webauthn \| home tel webauthn \| home email webauthn \| home tel-area-code webauthn \| home tel-country-code webauthn \| home tel-extension webauthn \| home tel-local webauthn \| home tel-local-prefix webauthn \| home tel-local-suffix webauthn \| home tel-national webauthn \| mobile tel webauthn \| mobile email webauthn \| mobile tel-area-code webauthn \| mobile tel-country-code webauthn \| mobile tel-extension webauthn \| mobile tel-local webauthn \| mobile tel-local-prefix webauthn \| mobile tel-local-suffix webauthn \| mobile tel-national webauthn \| work tel webauthn \| work email webauthn \| work tel-area-code webauthn \| work tel-country-code webauthn \| work tel-extension webauthn \| work tel-local webauthn \| work tel-local-prefix webauthn \| work tel-local-suffix webauthn \| work tel-national webauthn \| billing additional-name \| billing additional-name webauthn \| billing address-level1 \| billing address-level1 webauthn \| billing address-level2 \| billing address-level2 webauthn \| billing address-level3 \| billing address-level3 webauthn \| billing address-level4 \| billing address-level4 webauthn \| billing address-line1 \| billing address-line1 webauthn \| billing address-line2 \| billing address-line2 webauthn \| billing address-line3 \| billing address-line3 webauthn \| billing bday-day \| billing bday-day webauthn \| billing bday-month \| billing bday-month webauthn \| billing bday-year \| billing bday-year webauthn \| billing cc-csc \| billing cc-csc webauthn \| billing cc-exp \| billing cc-exp webauthn \| billing cc-exp-month \| billing cc-exp-month webauthn \| billing cc-exp-year \| billing cc-exp-year webauthn \| billing cc-family-name \| billing cc-family-name webauthn \| billing cc-given-name \| billing cc-given-name webauthn \| billing cc-name \| billing cc-name webauthn \| billing cc-number \| billing cc-number webauthn \| billing cc-type \| billing cc-type webauthn \| billing country \| billing country webauthn \| billing country-name \| billing country-name webauthn \| billing current-password \| billing current-password webauthn \| billing family-name \| billing family-name webauthn \| billing given-name \| billing given-name webauthn \| billing honorific-prefix \| billing honorific-prefix webauthn \| billing honorific-suffix \| billing honorific-suffix webauthn \| billing name \| billing name webauthn \| billing new-password \| billing new-password webauthn \| billing one-time-code \| billing one-time-code webauthn \| billing organization \| billing organization webauthn \| billing postal-code \| billing postal-code webauthn \| billing street-address \| billing street-address webauthn \| billing transaction-amount \| billing transaction-amount webauthn \| billing transaction-currency \| billing transaction-currency webauthn \| billing username \| billing username webauthn \| billing tel \| billing tel webauthn \| billing email \| billing email webauthn \| billing tel-area-code \| billing tel-area-code webauthn \| billing tel-country-code \| billing tel-country-code webauthn \| billing tel-extension \| billing tel-extension webauthn \| billing tel-local \| billing tel-local webauthn \| billing tel-local-prefix \| billing tel-local-prefix webauthn \| billing tel-local-suffix \| billing tel-local-suffix webauthn \| billing tel-national \| billing tel-national webauthn \| billing home tel \| billing home tel webauthn \| billing home email \| billing home email webauthn \| billing home tel-area-code \| billing home tel-area-code webauthn \| billing home tel-country-code \| billing home tel-country-code webauthn \| billing home tel-extension \| billing home tel-extension webauthn \| billing home tel-local \| billing home tel-local webauthn \| billing home tel-local-prefix \| billing home tel-local-prefix webauthn \| billing home tel-local-suffix \| billing home tel-local-suffix webauthn \| billing home tel-national \| billing home tel-national webauthn \| billing mobile tel \| billing mobile tel webauthn \| billing mobile email \| billing mobile email webauthn \| billing mobile tel-area-code \| billing mobile tel-area-code webauthn \| billing mobile tel-country-code \| billing mobile tel-country-code webauthn \| billing mobile tel-extension \| billing mobile tel-extension webauthn \| billing mobile tel-local \| billing mobile tel-local webauthn \| billing mobile tel-local-prefix \| billing mobile tel-local-prefix webauthn \| billing mobile tel-local-suffix \| billing mobile tel-local-suffix webauthn \| billing mobile tel-national \| billing mobile tel-national webauthn \| billing work tel \| billing work tel webauthn \| billing work email \| billing work email webauthn \| billing work tel-area-code \| billing work tel-area-code webauthn \| billing work tel-country-code \| billing work tel-country-code webauthn \| billing work tel-extension \| billing work tel-extension webauthn \| billing work tel-local \| billing work tel-local webauthn \| billing work tel-local-prefix \| billing work tel-local-prefix webauthn \| billing work tel-local-suffix \| billing work tel-local-suffix webauthn \| billing work tel-national \| billing work tel-national webauthn \| shipping additional-name \| shipping additional-name webauthn \| shipping address-level1 \| shipping address-level1 webauthn \| shipping address-level2 \| shipping address-level2 webauthn \| shipping address-level3 \| shipping address-level3 webauthn \| shipping address-level4 \| shipping address-level4 webauthn \| shipping address-line1 \| shipping address-line1 webauthn \| shipping address-line2 \| shipping address-line2 webauthn \| shipping address-line3 \| shipping address-line3 webauthn \| shipping bday-day \| shipping bday-day webauthn \| shipping bday-month \| shipping bday-month webauthn \| shipping bday-year \| shipping bday-year webauthn \| shipping cc-csc \| shipping cc-csc webauthn \| shipping cc-exp \| shipping cc-exp webauthn \| shipping cc-exp-month \| shipping cc-exp-month webauthn \| shipping cc-exp-year \| shipping cc-exp-year webauthn \| shipping cc-family-name \| shipping cc-family-name webauthn \| shipping cc-given-name \| shipping cc-given-name webauthn \| shipping cc-name \| shipping cc-name webauthn \| shipping cc-number \| shipping cc-number webauthn \| shipping cc-type \| shipping cc-type webauthn \| shipping country \| shipping country webauthn \| shipping country-name \| shipping country-name webauthn \| shipping current-password \| shipping current-password webauthn \| shipping family-name \| shipping family-name webauthn \| shipping given-name \| shipping given-name webauthn \| shipping honorific-prefix \| shipping honorific-prefix webauthn \| shipping honorific-suffix \| shipping honorific-suffix webauthn \| shipping name \| shipping name webauthn \| shipping new-password \| shipping new-password webauthn \| shipping one-time-code \| shipping one-time-code webauthn \| shipping organization \| shipping organization webauthn \| shipping postal-code \| shipping postal-code webauthn \| shipping street-address \| shipping street-address webauthn \| shipping transaction-amount \| shipping transaction-amount webauthn \| shipping transaction-currency \| shipping transaction-currency webauthn \| shipping username \| shipping username webauthn \| shipping tel \| shipping tel webauthn \| shipping email \| shipping email webauthn \| shipping tel-area-code \| shipping tel-area-code webauthn \| shipping tel-country-code \| shipping tel-country-code webauthn \| shipping tel-extension \| shipping tel-extension webauthn \| shipping tel-local \| shipping tel-local webauthn \| shipping tel-local-prefix \| shipping tel-local-prefix webauthn \| shipping tel-local-suffix \| shipping tel-local-suffix webauthn \| shipping tel-national \| shipping tel-national webauthn \| shipping home tel \| shipping home tel webauthn \| shipping home email \| shipping home email webauthn \| shipping home tel-area-code \| shipping home tel-area-code webauthn \| shipping home tel-country-code \| shipping home tel-country-code webauthn \| shipping home tel-extension \| shipping home tel-extension webauthn \| shipping home tel-local \| shipping home tel-local webauthn \| shipping home tel-local-prefix \| shipping home tel-local-prefix webauthn \| shipping home tel-local-suffix \| shipping home tel-local-suffix webauthn \| shipping home tel-national \| shipping home tel-national webauthn \| shipping mobile tel \| shipping mobile tel webauthn \| shipping mobile email \| shipping mobile email webauthn \| shipping mobile tel-area-code \| shipping mobile tel-area-code webauthn \| shipping mobile tel-country-code \| shipping mobile tel-country-code webauthn \| shipping mobile tel-extension \| shipping mobile tel-extension webauthn \| shipping mobile tel-local \| shipping mobile tel-local webauthn \| shipping mobile tel-local-prefix \| shipping mobile tel-local-prefix webauthn \| shipping mobile tel-local-suffix \| shipping mobile tel-local-suffix webauthn \| shipping mobile tel-national \| shipping mobile tel-national webauthn \| shipping work tel \| shipping work tel webauthn \| shipping work email \| shipping work email webauthn \| shipping work tel-area-code \| shipping work tel-area-code webauthn \| shipping work tel-country-code \| shipping work tel-country-code webauthn \| shipping work tel-extension \| shipping work tel-extension webauthn \| shipping work tel-local \| shipping work tel-local webauthn \| shipping work tel-local-prefix \| shipping work tel-local-prefix webauthn \| shipping work tel-local-suffix \| shipping work tel-local-suffix webauthn \| shipping work tel-national \| shipping work tel-national webauthn | — |

### `background`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Asset | Component | background | The background shown behind slotted content: `transparent` (no background), a `solid` color, or an opacity `checkerboard`. | AssetBackground | transparent \| solid \| checkerboard | 'transparent' |

### `checked`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Radio | Component | checked | Kept in sync with the enclosing group's `selected`; never emits `"mixed"`. | boolean | — | false |

### `color`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ColorHandle | Component | color | The CSS color value shown inside the handle. Supports any valid CSS color string, including alpha transparency (which reveals the checkerboard). Default is semi-transparent red so the opacity checkerboard is visible when the component is rendered without a `color` attribute. | string | — | 'rgba(255, 0, 0, 0.5)' |
| ColorLoupe | Component | color | The CSS color value to display inside the loupe. Supports any valid CSS color string, including those with alpha transparency (which reveals the checkerboard behind). Default is semi-transparent red so the opacity checkerboard is visible when the component is rendered without a `color` attribute. | string | — | 'rgba(255, 0, 0, 0.5)' |

### `compact`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ActionGroup | Component | compact | Whether the group uses compact density. Buttons visually join by collapsing shared borders and resetting interior border-radius values. Has no visual effect when `quiet` is also set. | boolean | — | false |

### `containerPadding`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Tooltip | Component | container-padding | Minimum inset from the viewport edge, in pixels, for collision detection. | number | — | 12 |

### `crossOffset`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Popover | Component | cross-offset | Cross-axis offset in pixels from the trigger. | number | — | 0 |
| Tooltip | Component | cross-offset | Slide along the trigger edge perpendicular to the placement direction, in pixels. | number | — | 0 |

### `decorative`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Asset | Component | decorative | Marks the asset as decorative, removing it from the accessibility tree (`aria-hidden="true"` on the host) regardless of slotted content or `accessibleLabel`. | boolean | — | false |
| Avatar | Component | decorative | Marks the avatar as decorative, hiding it from assistive technology. | boolean | — | false |
| Thumbnail | Component | decorative | Marks the thumbnail as decorative, hiding it (and its slotted image) from assistive technology via `aria-hidden`, and gives the slotted image `alt=""` when unset. | boolean | — | false |

### `delay`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Tooltip | Component | delay | Warm-up delay in milliseconds before the tooltip opens on pointer hover. Set to `0` to open immediately. Keyboard focus always opens immediately. | number | — | 1500 |

### `density`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Accordion | Component | density | Controls vertical spacing between items. | AccordionDensity | compact \| regular \| spacious | 'regular' |
| Card | Component | density | The density of the card, controlling internal spacing and gaps. | CardDensity | compact \| regular \| spacious | 'regular' |
| Tabs | Component | density | Layout density: `regular` (default) or `compact` (reduced tab spacing). | TabDensity | compact \| regular | regular |

### `dependencies`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Accordion | Component | — |  | array | — | [AccordionItem] |
| AccordionItem | Component | — |  | array | — | [UiIcon] |
| CloseButton | Component | — |  | array | — | [UiIcon] |
| ColorHandle | Component | — |  | array | — | [ColorLoupe] |
| Menu | Component | — |  | array | — | [MenuItem, MenuSeparator] |
| MessageFeedback | Pattern | — |  | array | — | [Icon] |
| MessageSources | Pattern | — |  | array | — | [UiIcon] |
| PromptField | Pattern | — |  | array | — | [ Icon, ActionButton, PixelLoader, ] |
| RadioGroup | Component | — |  | array | — | [Radio, UiIcon, Icon] |
| ResponseStatus | Pattern | — |  | array | — | [ Icon, UiIcon, PixelLoader, ResponseStatusStep, ] |
| ResponseStatusStep | Pattern | — |  | array | — | [Icon] |
| SuggestionItem | Pattern | — |  | array | — | [Button, Icon] |
| Tabs | Component | — |  | array | — | [Tab, TabPanel] |
| TextField | Component | — |  | array | — | [UiIcon, Icon] |
| ThreadAlert | Pattern | — |  | array | — | [Icon] |
| UploadAttachment | Pattern | — |  | array | — | [ ActionButton, Card, ProgressCircle, ] |

### `direction`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Tabs | Component | direction | The layout direction of the tab list: `horizontal` (default) or `vertical`. | TabsDirection | horizontal \| vertical | horizontal |

### `disabled`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Accordion | Component | disabled | Disables all items in the accordion. Individual items may also be disabled independently. | boolean | — | false |
| AccordionItem | Component | disabled | Whether the accordion item is disabled. A disabled item keeps its header in the tab order but blocks toggling. | boolean | — | false |
| ActionButton | Component | disabled | Whether the button is disabled. Removes focusability and prevents interaction. | boolean | — | false |
| ActionGroup | Component | disabled | Whether the group and all of its children are disabled. Sets `aria-disabled="true"` on the host and propagates `aria-disabled` to each managed child. Children remain keyboard-reachable so that screen reader users can still discover the group. Native `disabled` is not applied to children. | boolean | — | false |
| AiButton | Pattern | disabled | Whether the button is disabled. Removes focusability and prevents interaction. | boolean | — | false |
| Avatar | Component | disabled | Renders the avatar at reduced opacity, indicating the entity is inactive or unavailable. | boolean | — | false |
| Button | Component | disabled | Whether the button is disabled. Removes focusability and prevents interaction. | boolean | — | false |
| ButtonGroup | Component | disabled | Whether all buttons in the group are disabled. When `true`, forces every slotted button child to `disabled`. When `false`, children retain their individual disabled state — a button slotted with `disabled` remains disabled even when the group is enabled. | boolean | — | false |
| CloseButton | Component | disabled | Whether the button is disabled. Removes focusability and prevents interaction. | boolean | — | false |
| ColorHandle | Component | disabled | Reflected. Suppresses the loupe (`open && !disabled`). | boolean | — | false |
| InfieldButton | Component | disabled | Whether the button is disabled. Removes focusability and prevents interaction. | boolean | — | false |
| MenuItem | Component | disabled | Whether the row is unavailable for interaction. Exposed as `aria-disabled`, never the native `disabled` attribute, so the row keeps its place in the menu's roving tabindex and stays reachable by arrow keys. A row a user cannot find is a row they cannot be told about. | boolean | — | false |
| PromptField | Pattern | disabled | Disables the textarea, the upload button, file drop, and send. While `generating`, the stop button stays enabled so generation can still be stopped. | boolean | — | false |
| Radio | Component | disabled | The item's own disabled state. A disabled group also disables the item without changing this property, so the item's own state returns when the group is enabled. | boolean | — | false |
| Tab | Component | disabled | Whether this tab is disabled. Disabled tabs are announced as unavailable by assistive technology and cannot be activated, but remain focusable via arrow keys within the tablist. | boolean | — | false |
| Tabs | Component | disabled | Whether the entire tab list is disabled. When `true`, `aria-disabled="true"` is applied to the tablist element and all interaction is suppressed. | boolean | — | false |
| Tooltip | Component | disabled | When set, the tooltip does not respond to hover or focus events and cannot be opened. `disabled` takes priority over `open`: setting `open` to `true` while disabled is a no-op, and disabling an open tooltip closes it. Applies in `manual` mode as well. | boolean | — | false |

### `dismissible`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| UploadAttachment | Pattern | dismissible | When `true`, show a dismiss affordance and emit `swc-upload-attachment-dismiss` on click. | boolean | — | false |

### `dismissLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| UploadAttachment | Pattern | dismiss-label | Accessible label for the dismiss/remove attachment button. When unset, derives "Remove [title]" from the `title` slot, falling back to "Remove attachment". Appends nonempty `badge` slot text for media attachments. | string | — | '' |

### `dragged`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Dropzone | Component | dragged | Whether files are currently being dragged over the drop zone. Set automatically by the component; also settable to reflect programmatic state. | boolean | — | false |

### `draggedMessage`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Dropzone | Component | dragged-message | Message announced via the built-in status region when a file is dragged over an empty drop zone. Override to localize. | string | — | 'File ready to drop' |

### `dropEffect`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Dropzone | Component | drop-effect | The OS drag-cursor feedback shown while a file is held over the zone. Maps directly to `DataTransfer.dropEffect`. Settable via the `drop-effect` attribute, but property changes do not reflect back to the attribute because it controls browser chrome, not component state. | 'copy' \| 'move' \| 'link' \| 'none' | — | copy |

### `emphasized`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | emphasized | Emphasis applied to all items' checked indicator. | boolean | — | false |

### `fieldStatus`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | field-status | Sets one interaction or validation status; `undefined` clears it. `disabled` cascades to every slotted item and blocks form participation. `invalid` sets a custom error that blocks form submission even when an item is selected. `readonly` blocks selection changes while keeping focus movement working. `required` is separate. | RadioGroupStatus \| undefined | disabled \| invalid \| readonly | — |
| TextField | Component | field-status | Sets one interaction or validation status. `undefined` clears authored status. An eligible field with `invalid` fails validation; `valid` does not override native constraints. | TextFieldStatus \| undefined | disabled \| invalid \| valid \| readonly | — |

### `fill`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ColorHandle | Component | fill | Reflected. `true` shows the inner color swatch (1st-gen behavior); `false` renders an outline-only handle. | boolean | — | true |

### `filled`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Dropzone | Component | filled | Whether the drop zone has received a file and is in the filled state. Set by consuming code after a successful drop or browse-file selection to switch the zone to its filled visual. | boolean | — | false |

### `filledMessage`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Dropzone | Component | filled-message | Message announced via the built-in status region when a file is accepted. Override to localize. | string | — | 'File accepted' |

### `fillStyle`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Button | Component | fill-style | The fill style of the button. `outline` is only supported with `primary` and `secondary` variants. | ButtonFillStyle | fill \| outline | 'fill' |

### `fit`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Asset | Component | fit | How slotted image/SVG content fits within the asset's box. | AssetFit | cover \| contain | 'cover' |
| Thumbnail | Component | fit | How the slotted image fits within the thumbnail's bounds. Invalid values are kept as set, warn in dev mode, and render the default (`'contain'`). | ThumbnailFit | cover \| contain | contain |

### `fixed`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Badge | Component | fixed | The fixed position of the badge. | FixedValues \| undefined | block-start \| block-end \| inline-start \| inline-end | — |

### `focused`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ColorHandle | Component | focused | Reflected. Set by the parent color component when the parent picker is focused (keyboard or programmatic); enlarges the handle as the focus indicator. | boolean | — | false |

### `for`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Menu | Component | for | The `id` of the trigger element in the same document tree root. | string \| undefined | — | — |
| Popover | Component | for | ID of the trigger element in the same document tree root. | string \| undefined | — | — |
| Tooltip | Component | for | The `id` of the trigger element in the same document tree root. | string \| undefined | — | — |

### `form`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — | The form the group participates in, or `null`. | HTMLFormElement \| null | — | — |
| TextField | Component | — | Associated form, or `null` when the field is not associated with a form. | HTMLFormElement \| null | — | — |

### `formAssociated`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — | Opts the element into native form participation. | boolean | — | true |
| TextField | Component | — | Opts the element into native form participation. | boolean | — | true |

### `formatOptions`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Meter | Component | — | `Intl.NumberFormatOptions` used to format the visible value and `aria-valuetext` when `valueLabel` is unset. JS property only — no attribute (full `Intl.NumberFormat` pass-through). | Intl.NumberFormatOptions \| undefined | — | — |
| ProgressBar | Component | — | `Intl.NumberFormatOptions` used to format the visible value and `aria-valuetext` when `valueLabel` is unset. JS property only — no attribute (full `Intl.NumberFormat` pass-through). | Intl.NumberFormatOptions \| undefined | — | — |

### `generating`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | generating | Replaces the send button with a stop button that fires `swc-prompt-field-stop`. The textarea stays editable, but Enter doesn't submit until `generating` is removed. | boolean | — | false |

### `groupLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| MessageFeedback | Pattern | group-label | Accessible label for the feedback button group. | string | — | 'Response feedback' |

### `height`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Asset | Component | height | An explicit height, as a CSS `<length-percentage>` (e.g. `"100px"`, `"90%"`). An alternative to `aspectRatio` for sizing the asset. | string \| undefined | — | — |

### `hideArrow`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Popover | Component | hide-arrow | Hide the popover's arrow (tip). The arrow is shown by default. | boolean | — | false |

### `icon`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| AiButton | Pattern | icon | The icon shown before the label: `ai-mark` (the AI mark), `ai-chat-conversation`, `ai-expand`, `ai-fill`, `ai-image`, `ai-image-generate`, `ai-layer`, or `ai-search`. An unknown name shows the AI mark. | AiButtonIcon | ai-mark \| ai-chat-conversation \| ai-expand \| ai-fill \| ai-image \| ai-image-generate \| ai-layer \| ai-search | 'ai-mark' |
| PixelLoader | Pattern | icon | Icon to display. Ignored while `preset` is set. | PixelLoaderIconName | arrow \| aiLogo \| brush \| eye \| hourglass \| mag \| crop \| flower \| image \| lasso \| page \| wand \| bargraph \| trefoil \| dial \| folder \| cloud \| comment \| filter \| microphone \| pencil \| potion \| slider \| timeline \| eyedrop \| adobeA \| adobeD \| adobeO \| adobeB \| adobeE | 'aiLogo' |
| UiIcon | Component | icon | The logical UI icon to render, matching a key in the icon-set registry (for example `chevron` or `corner-triangle`). Reflected so RTL mirroring can key off the host attribute regardless of whether a consumer sets `icon` via markup or a property binding. | UiIconName | add \| arrow \| asterisk \| checkmark \| chevron \| corner-triangle \| cross \| dash \| drag-handle \| link-out | — |

### `indeterminate`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ProgressBar | Component | indeterminate | When true, the bar runs a looping fill animation and all four `aria-value*` attributes are omitted from the DOM. The visible value text is also omitted. | boolean | — | false |

### `inputmode`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| TextField | Component | inputmode | Suggests a virtual keyboard layout without changing validation. | string \| undefined | — | — |

### `justified`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ActionGroup | Component | justified | Whether slotted children should expand equally to fill the available inline width of the group. | boolean | — | false |
| Button | Component | justified | Enables the button to become full-width, if the container allows it. | boolean | — | false |

### `keyboardActivation`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Tabs | Component | keyboard-activation | Whether selection follows keyboard focus (`automatic`, default) or the user must press Enter or Space to activate (`manual`). Prefer `manual` when tab panels are expensive to render or not fully present in the DOM. | KeyboardActivation | manual \| automatic | automatic |

### `label`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| MessageSources | Pattern | label | Label shown in the disclosure button and applied to list ARIA labelling. | string | — | 'Sources' |
| PixelLoader | Pattern | label | Accessible label for the loading indicator. | string | — | 'Loading' |
| ProgressCircle | Component | label | Accessible label for the progress circle. Used to provide context about what is loading or progressing. When no accessible name is provided (no label, aria-label, or aria-labelledby), a default "Loading" label is applied. | string | — | '' |

### `LABEL_POSITIONS`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — |  | readonly RadioGroupLabelPosition[] | — | RADIO_GROUP_LABEL_POSITIONS |

### `labeling`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Tooltip | Component | labeling | When set, the tooltip acts as the trigger's accessible name rather than its description. Use for icon-only triggers where the tooltip text is the sole accessible name. | boolean | — | false |

### `labelPosition`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Meter | Component | label-position | Position of the label relative to the bar. | LinearProgressLabelPosition | top \| side | 'top' |
| ProgressBar | Component | label-position | Position of the label relative to the bar. | LinearProgressLabelPosition | top \| side | 'top' |
| RadioGroup | Component | label-position | Position of the group's label relative to its items. | RadioGroupLabelPosition | top \| side | 'top' |
| TextField | Component | label-position | Position of the visible label relative to the control. | TextFieldLabelPosition | top \| side | 'top' |

### `labelText`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| MenuItem | Component | — | Text of the row's `label` slot, the same content that names the row, or an empty string when no label is slotted. The owning menu matches typeahead against this rather than `textContent`, which concatenates every slot in DOM order. The row's grid layout makes visual order independent of DOM order, so a `secondary` or `description` slot authored first would otherwise prefix what typeahead searches. | string | — | — |
| ResponseStatusStep | Pattern | — | This step's current label text, read on demand. Exposed so the parent can look up a newly-active step's starting label without reaching into its light DOM itself; ongoing updates while active arrive instead via `swc-response-status-step-active-label-change`. | string | — | — |

### `level`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Accordion | Component | level | Heading level applied to every item header (2–6). Defaults to 3. Other values are kept as set and warn in dev mode. Other numbers render the nearest level, rounded and then clamped (`1` renders `h2`, `7` renders `h6`, `4.6` renders `h5`), so the page outline keeps the intended depth; non-numbers render the default. | AccordionHeadingLevel | 2 \| 3 \| 4 \| 5 \| 6 | 3 |

### `loader`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | loader | Status loader artwork: a single icon name (static), or a preset name (`cc`, `dc`, `exp`, `analyze`, `mega`) that cycles a themed sequence. Routed to the loader's icon/preset in `_renderStatusIcon`. | PixelLoaderIconName \| PixelLoaderPresetName | arrow \| aiLogo \| brush \| eye \| hourglass \| mag \| crop \| flower \| image \| lasso \| page \| wand \| bargraph \| trefoil \| dial \| folder \| cloud \| comment \| filter \| microphone \| pencil \| potion \| slider \| timeline \| eyedrop \| adobeA \| adobeD \| adobeO \| adobeB \| adobeE \| cc \| dc \| exp \| analyze \| mega | 'aiLogo' |
| ResponseStatus | Pattern | loader | Status loader artwork shown while `status="active"`, matching `swc-prompt-field`'s `loader` attribute for the same underlying control: a preset name (`cc`, `dc`, `exp`, `analyze`, `mega`) cycles a themed icon sequence; an icon name shows a single static icon. Invalid values are kept as set, warn in dev mode, and render the `mega` preset. | PixelLoaderIconName \| PixelLoaderPresetName | arrow \| aiLogo \| brush \| eye \| hourglass \| mag \| crop \| flower \| image \| lasso \| page \| wand \| bargraph \| trefoil \| dial \| folder \| cloud \| comment \| filter \| microphone \| pencil \| potion \| slider \| timeline \| eyedrop \| adobeA \| adobeD \| adobeO \| adobeB \| adobeE \| cc \| dc \| exp \| analyze \| mega | 'mega' |

### `loadState`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Asset | Component | load-state | The load status of the slotted `<img>`: `'loading'` while its request is in flight, `'loaded'` on success, `'error'` on failure. Immediately `'loaded'` for a slotted `<svg>` or no slotted content, since there's nothing asynchronous to wait for. Set internally by Asset; a consumer influences it only by changing what's slotted, not by setting it directly. | AssetLoadState | loading \| loaded \| error | 'loading' |

### `manual`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Popover | Component | manual | Suppress the automatic click-to-toggle wiring on the resolved trigger. When set, control visibility through the `open` property instead. ARIA relationship wiring still applies. | boolean | — | false |
| Tooltip | Component | manual | Suppresses automatic hover and focus wiring. The consumer manages visibility via the `open` property or the popover API. | boolean | — | false |

### `maxlength`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| TextField | Component | maxlength | Maximum length for user input, measured in UTF-16 code units. | number \| undefined | — | — |

### `maxRows`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | max-rows | Maximum visible textarea rows before internal scrolling; unset relies on max-block-size alone. | number \| undefined | — | — |

### `maxValue`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Meter | Component | max-value | Top of the value range. Non-numeric text is kept as set, warns in dev mode, and renders as `100`; a removed attribute resets to `100`. | number | — | 100 |
| ProgressBar | Component | max-value | Top of the value range. Non-numeric text is kept as set, warns in dev mode, and renders as `100`; a removed attribute resets to `100`. | number | — | 100 |

### `minlength`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| TextField | Component | minlength | Minimum nonempty input length, measured in UTF-16 code units. Applies to user edits, not programmatically assigned values. | number \| undefined | — | — |

### `minRows`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | min-rows | Minimum visible textarea rows before growth; unset relies on the natural single-line height. | number \| undefined | — | — |

### `minValue`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Meter | Component | min-value | Bottom of the value range. Non-numeric text is kept as set, warns in dev mode, and renders as `0`; a removed attribute resets to `0`. | number | — | 0 |
| ProgressBar | Component | min-value | Bottom of the value range. Non-numeric text is kept as set, warns in dev mode, and renders as `0`; a removed attribute resets to `0`. | number | — | 0 |

### `modal`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Popover | Component | modal | Opt in to blocking modal behavior (`<dialog>.showModal()`): focus trap, background inert, native `role="dialog"`. When unset, the popover uses `popover="auto"` light-dismiss behavior. | boolean | — | false |

### `name`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | name | The form control name submitted with the group's selected value. | string | — | '' |
| TextField | Component | name | Name used for the field's entry in `FormData`. | string \| undefined | — | — |

### `necessityIndicator`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | necessity-indicator | How the group's necessity is marked in the visible label. `icon` shows an asterisk only when `required`. `label` appends `(required)` when required and `(optional)` when not required. Requires a visible label to show. | RadioGroupNecessityIndicator | icon \| label | 'icon' |
| TextField | Component | necessity-indicator | Necessity marker added to a visible label. `icon` shows an asterisk only when required; `label` shows `(required)` or `(optional)`. | TextFieldNecessityIndicator | icon \| label | 'icon' |

### `negativeLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| MessageFeedback | Pattern | negative-label | Accessible label for the negative feedback button. | string | — | 'Negative response' |

### `offset`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Popover | Component | offset | Main-axis offset in pixels from the trigger. | number | — | 8 |
| Tooltip | Component | offset | Pixel gap along the placement axis between the trigger and the tooltip bubble. | number | — | 4 |

### `open`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| AccordionItem | Component | open | Whether the accordion item panel is expanded. | boolean | — | false |
| ColorHandle | Component | open | Reflected. Shows the built-in loupe; auto-toggled by touch pointers. | boolean | — | false |
| ColorLoupe | Component | open | Whether the loupe is visible. When `false` the loupe is hidden via CSS opacity and transform transitions. | boolean | — | false |
| Menu | Component | open | Whether the menu is open. | boolean | — | false |
| MessageSources | Pattern | open | Whether the sources list is open. | boolean | — | false |
| Popover | Component | open | Whether the popover is open. | boolean | — | false |
| ResponseStatus | Pattern | open | `true`: step timeline open. | boolean | — | false |
| ResponseStatusStep | Pattern | open | Whether this step's description is expanded in the timeline. Steps are collapsed by default regardless of `status`. | boolean | — | false |
| Tooltip | Component | open | Whether the tooltip is visible. | boolean | — | false |

### `orientation`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ActionGroup | Component | orientation | The layout direction of the action group. When set to `"vertical"`, the group stacks children vertically and `FocusgroupNavigationController` moves focus with the Up/Down arrow keys instead of Left/Right. Note: this property does NOT set `aria-orientation` on the host. The host's role is fixed to `role="group"`, and `aria-orientation` is only a supported ARIA attribute on roles that expose it (`toolbar`, `listbox`, `menu`, etc.), not `group`, regardless of this component's roving-tabindex keyboard model. Setting it anyway fails axe's `aria-allowed-attr` rule. | ActionGroupOrientation | horizontal \| vertical | 'horizontal' |
| ButtonGroup | Component | orientation | The layout direction of the button group. Note: this property does NOT set `aria-orientation` on the host because `aria-orientation` is only meaningful for roles that manage arrow-key navigation (e.g. `toolbar`, `listbox`). Since button-group uses sequential Tab navigation (not roving tabindex), the attribute would be invalid. | ButtonGroupOrientation | horizontal \| vertical | 'horizontal' |
| IllustratedMessage | Component | orientation | The layout orientation | IllustratedMessageOrientation | horizontal \| vertical | 'vertical' |
| RadioGroup | Component | orientation | Layout direction of the managed items. | RadioGroupOrientation | horizontal \| vertical | 'vertical' |

### `ORIENTATIONS`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — |  | readonly RadioGroupOrientation[] | — | RADIO_GROUP_ORIENTATIONS |

### `outline`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Avatar | Component | outline | Renders a visual outline around the avatar image. | boolean | — | false |
| Badge | Component | outline | Whether the badge is outlined. Can only be used with semantic variants. | boolean | — | false |

### `pattern`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| TextField | Component | pattern | Regular expression the entire nonempty value must match to pass validation. | string \| undefined | — | — |

### `paused`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PixelLoader | Pattern | paused | Renders the fully-settled, non-animating appearance. | boolean | — | false |

### `pending`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ActionButton | Component | pending | Whether the element is in a pending (busy) state. The element remains focusable but activation is suppressed. | boolean | — | false |
| Button | Component | pending | Whether the element is in a pending (busy) state. The element remains focusable but activation is suppressed. | boolean | — | false |

### `pendingActive`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ActionButton | Component | — | Whether the delayed busy visual is active. Read this in `render()` to apply the busy styling. | boolean | — | — |
| Button | Component | — | Whether the delayed busy visual is active. Read this in `render()` to apply the busy styling. | boolean | — | — |

### `pendingLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ActionButton | Component | pending-label | Custom accessible label used during the pending state. When omitted, the pending label is derived from the resolved non-busy accessible name plus a busy suffix (e.g. "Save, busy"). | string \| undefined | — | — |
| Button | Component | pending-label | Custom accessible label used during the pending state. When omitted, the pending label is derived from the resolved non-busy accessible name plus a busy suffix (e.g. "Save, busy"). | string \| undefined | — | — |

### `placeholder`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | placeholder | Placeholder text shown inside the textarea. | string | — | 'Ready to get started? Ask a question, share an idea, or add a task.' |
| TextField | Component | placeholder | Hint displayed when the field is empty. Does not replace a visible label. | string | — | '' |

### `placement`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Menu | Component | placement | Where the anchored surface opens relative to the trigger, and its cross-axis alignment against it. | MenuPlacement | bottom-start \| bottom-end \| top-start \| top-end \| left-top \| left-bottom \| start-top \| start-bottom \| right-top \| right-bottom \| end-top \| end-bottom | 'bottom-start' |
| Popover | Component | placement | The placement of the popover relative to its trigger. | Placement | bottom \| bottom-left \| bottom-right \| bottom-start \| bottom-end \| top \| top-left \| top-right \| top-start \| top-end \| left \| left-top \| left-bottom \| start \| start-top \| start-bottom \| right \| right-top \| right-bottom \| end \| end-top \| end-bottom | 'bottom' |
| Tooltip | Component | placement | Preferred placement of the tooltip relative to its trigger. This is always the consumer's requested side; the resolved physical side (after any viewport-driven flip) is reflected as `actual-placement`. | TooltipPlacement | bottom \| top \| left \| start \| right \| end | 'top' |

### `positiveLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| MessageFeedback | Pattern | positive-label | Accessible label for the positive feedback button. | string | — | 'Positive response' |

### `preset`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PixelLoader | Pattern | preset | Cycles through a themed sequence of icons, one per loop, instead of a single `icon`. The `mega` preset shuffles its sequence per instance while keeping `aiLogo` first and the Adobe letter icons in order. | PixelLoaderPresetName \| undefined | cc \| dc \| exp \| analyze \| mega | — |

### `progress`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ProgressCircle | Component | progress | Progress value from 0 to 100. When `null` (indeterminate), the component shows a loading animation. Setting a number switches to determinate mode. Removing the `progress` attribute or setting this property to `null` returns to indeterminate. Values outside 0–100, non-finite numbers, and non-numeric text are kept as set, warn in dev mode, and render clamped (anything that isn't a finite number renders as 0). Reflected to the `progress` attribute when set; the attribute is omitted when indeterminate. | number \| null | — | null |
| UploadAttachment | Pattern | progress | Upload progress percentage (0-100), shown as a `swc-progress-circle` overlay on the `type="media"` preview. Hidden when unset or at 100 (complete); update as the upload advances to show it mid-transfer. The thumbnail itself stays hidden for the whole transfer so a partially uploaded asset is never shown; the progress-circle overlay is delayed by 1s after upload starts, so a fast upload doesn't flash the loading state. | number \| undefined | — | — |

### `progressLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| UploadAttachment | Pattern | progress-label | Accessible label for the upload-progress circle shown while `loading`. | string | — | 'Uploading' |

### `quiet`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Accordion | Component | quiet | Renders the accordion in its quiet (no-border) visual variant. | boolean | — | false |
| ActionButton | Component | quiet | Applies the quiet (low-emphasis) visual treatment. | boolean | — | false |
| ActionGroup | Component | quiet | Whether the group and its children use the quiet visual style. Propagated to all slotted `swc-action-button` and `swc-action-menu` children. Also disables the compact border-join styling when both `compact` and `quiet` are set. | boolean | — | false |
| InfieldButton | Component | quiet | Applies the quiet (no-background) visual treatment. Used when the infield button is part of a quiet field variant. | boolean | — | false |

### `replaceMessage`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Dropzone | Component | replace-message | Message announced via the built-in status region when a file is dragged over an already-filled drop zone. Override to localize. | string | — | 'Drop to replace existing file' |

### `required`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | required | Requires a selection for form submission. | boolean | — | false |
| TextField | Component | required | Requires a nonempty value when the field participates in validation. | boolean | — | false |

### `roleElement`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — |  | Element \| null | — | — |
| TextField | Component | — | Native input element, or `null` before rendering. | HTMLInputElement \| null | — | — |

### `selectable`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Card | Component | selectable | Makes the card focusable and captures surface clicks (excluding nested interactive targets) to dispatch a `swc-card-click` event, independent of `titleAsLink`. | boolean | — | false |

### `selected`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | selected | The `value` of the currently-selected item. On first update, a slotted item's own declarative `checked` takes precedence over this attribute. | string | — | '' |
| Tab | Component | selected | Whether this tab is currently selected. Managed by the parent `swc-tabs` container — consumers should not set this directly. Use `swc-tabs[selected]` instead. | boolean | — | false |
| TabPanel | Component | selected | Whether this panel is currently visible (its associated tab is selected). Managed by the parent `swc-tabs` — consumers should not set this directly. | boolean | — | false |
| Tabs | Component | selected | The `tab-id` of the currently selected tab. Setting this property updates which tab appears selected and which panel is visible. | string | — | '' |

### `sendAccessibleLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | send-accessible-label | Accessible name for the send button. | string | — | 'Submit AI prompt' |

### `shadowRootOptions`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ActionButton | Component | — |  | ShadowRootInit | — | { ...SpectrumElement.shadowRootOptions, delegatesFocus: true, } |
| ActionGroup | Component | — |  | object | — | { ...SpectrumElement.shadowRootOptions, delegatesFocus: true, } |
| AiButton | Pattern | — |  | ShadowRootInit | — | { ...SpectrumElement.shadowRootOptions, delegatesFocus: true, } |
| Button | Component | — |  | ShadowRootInit | — | { ...SpectrumElement.shadowRootOptions, delegatesFocus: true, } |
| CloseButton | Component | — |  | ShadowRootInit | — | { ...SpectrumElement.shadowRootOptions, delegatesFocus: true, } |
| InfieldButton | Component | — |  | ShadowRootInit | — | { ...SpectrumElement.shadowRootOptions, delegatesFocus: false, } |
| TextField | Component | — | Route host focus to the internal native `<input>` so the field is a single tab stop with focus landing on the real control. | ShadowRootInit | — | { ...SpectrumElement.shadowRootOptions, delegatesFocus: true, } |

### `shouldFlip`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Menu | Component | should-flip | Whether the surface may reposition to the opposite side when the requested direction does not fit within the viewport. | boolean | — | true |
| Popover | Component | should-flip | Allow the popover to flip to the opposite side when constrained. When `false`, the popover stays in the requested placement. | boolean | — | true |
| Tooltip | Component | should-flip | Whether the tooltip may reposition to the opposite side when the requested placement does not fit within the viewport. | boolean | — | true |

### `size`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Accordion | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | — |
| AccordionItem | Component | size | The size of the item. Inherited from the parent accordion; controls which chevron icon is displayed. Has no effect when the item is used standalone. Invalid values are kept as set, warn in dev mode, and render the default. | AccordionSize \| undefined | s \| m \| l \| xl | — |
| ActionButton | Component | size | The `m` size is the default and most frequently used option. Use the other sizes sparingly; they should be used to create a hierarchy of importance within the page. | ElementSize | xs \| s \| m \| l \| xl | m |
| ActionGroup | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | xs \| s \| m \| l \| xl | — |
| AiButton | Pattern | size | The size of the button: `m`, `l`, or `xl`. Given the intended use cases of the AI button, there's no small size, and `s` renders as `m`. | ElementSize | m \| l \| xl | m |
| Avatar | Component | size | The size of the avatar. Invalid values are kept as set, warn in dev mode, and render at the default size. | AvatarSize | 50 \| 75 \| 100 \| 200 \| 300 \| 400 \| 500 \| 600 \| 700 \| 800 \| 900 \| 1000 \| 1100 \| 1200 \| 1300 \| 1400 \| 1500 | 100 |
| Badge | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | s |
| Button | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | m |
| ButtonGroup | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | m |
| Card | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | xs \| s \| m \| l \| xl | m |
| CloseButton | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | m |
| Divider | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l | m |
| Dropzone | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l | m |
| Icon | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | xs \| s \| m \| l \| xl | m |
| IllustratedMessage | Component | size | The size of the message | IllustratedMessageSize | s \| m \| l | 'm' |
| InfieldButton | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | m |
| Menu | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | m |
| MenuItem | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | m |
| Meter | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | m |
| Popover | Component | size | Optional fixed size. When set, the popover uses a fixed inline size (`s` → 336px, `m` → 416px, `l` → 576px); when unset, it fits its contents. | PopoverSize \| undefined | s \| m \| l | — |
| ProgressBar | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | m |
| ProgressCircle | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l | m |
| PromptField | Pattern | size | Size of the prompt field. An invalid value is kept as set, warns in dev mode, and renders the default (`m`). | 's' \| 'm' | — | 'm' |
| RadioGroup | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | — |
| StatusLight | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | — |
| TextField | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | s \| m \| l \| xl | m |
| Thumbnail | Component | size | The size of the thumbnail. Invalid values are kept as set, warn in dev mode, and render at the default size (500). | ThumbnailSize | 50 \| 75 \| 100 \| 200 \| 300 \| 400 \| 500 \| 600 \| 700 \| 800 \| 900 \| 1000 | 500 |
| UiIcon | Component | size | The size of the element. An invalid value is kept as set, warns in dev mode, and renders at the default size. | ElementSize | xs \| s \| m \| l \| xl | m |
| UploadAttachment | Pattern | size | Tile size for `type="media"` (64px `m`, 96px `l`). Has no effect on `type="card"`. | 'm' \| 'l' | — | 'm' |

### `src`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Avatar | Component | src | URL of the profile image to display. | string | — | '' |

### `staticColor`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ActionButton | Component | static-color | Static color treatment for display over colored or image backgrounds. | ActionButtonStaticColor \| undefined | white \| black | — |
| ActionGroup | Component | static-color | The static color variant to apply when the group is placed over an image or colored background. Propagated to all slotted children. - `"white"`: use on dark or colored backgrounds. - `"black"`: use on light backgrounds. | ActionGroupStaticColor \| undefined | white \| black | — |
| Button | Component | static-color | Static color treatment for display over colored or image backgrounds. Only supported with `primary` and `secondary` variants. | ButtonStaticColor \| undefined | white \| black | — |
| CloseButton | Component | static-color | Static color treatment for display over colored or image backgrounds. | ButtonStaticColor \| undefined | white \| black | — |
| Divider | Component | static-color | The static color variant to use for the divider. | DividerStaticColor \| undefined | white \| black | — |
| Meter | Component | static-color | Static color override for use on images or colored backgrounds. | LinearProgressStaticColor \| undefined | white \| black | — |
| ProgressBar | Component | static-color | Static color override for use on images or colored backgrounds. | LinearProgressStaticColor \| undefined | white \| black | — |
| ProgressCircle | Component | static-color | Static color variant for use on different backgrounds. When set to 'white', the component uses white styling for images with a dark tinted background. When set to 'black', the component uses black styling for images with a light tinted background. | ProgressCircleStaticColor \| undefined | white \| black | — |

### `status`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| MessageFeedback | Pattern | status | The currently selected feedback status. - `positive`: positive feedback selected - `negative`: negative feedback selected - `undefined`: no feedback selected This is controlled by the consumer. The component dispatches `swc-message-feedback-change` on click and expects the parent to update `status`. | 'positive' \| 'negative' \| undefined | — | — |
| ResponseStatus | Pattern | status | Whole response lifecycle status. | ResponseStatusStatus | active \| complete \| stopped | 'active' |
| ResponseStatusStep | Pattern | status | Timeline state for connector icons. | ResponseStatusStepStatus | active \| complete \| stopped | 'active' |

### `stopAccessibleLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | stop-accessible-label | Accessible name for the send button while it acts as stop during `generating`. | string | — | 'Stop generating' |

### `subtle`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Badge | Component | subtle | Whether the badge is subtle. | boolean | — | false |

### `tabId`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Tab | Component | tab-id | Unique identifier for this tab. Used by the parent `swc-tabs` to match this tab to its corresponding `swc-tab-panel`. | string | — | '' |
| TabPanel | Component | tab-id | Unique identifier linking this panel to its corresponding tab. Must match the `tab-id` attribute on the associated `swc-tab`. | string | — | '' |

### `tagName`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Accordion | Component | — |  | string | swc-accordion | 'swc-accordion' |
| AccordionItem | Component | — |  | string | swc-accordion-item | 'swc-accordion-item' |
| ActionButton | Component | — |  | string | swc-action-button | 'swc-action-button' |
| ActionGroup | Component | — |  | string | swc-action-group | 'swc-action-group' |
| AiButton | Pattern | — |  | string | swc-ai-button | 'swc-ai-button' |
| Asset | Component | — |  | string | swc-asset | 'swc-asset' |
| Avatar | Component | — |  | string | swc-avatar | 'swc-avatar' |
| Badge | Component | — |  | string | swc-badge | 'swc-badge' |
| Button | Component | — |  | string | swc-button | 'swc-button' |
| ButtonGroup | Component | — |  | string | swc-button-group | 'swc-button-group' |
| Card | Component | — |  | string | swc-card | 'swc-card' |
| CloseButton | Component | — |  | string | swc-close-button | 'swc-close-button' |
| ColorHandle | Component | — |  | string | swc-color-handle | 'swc-color-handle' |
| ColorLoupe | Component | — |  | string | swc-color-loupe | 'swc-color-loupe' |
| ConversationThread | Pattern | — |  | string | swc-conversation-thread | 'swc-conversation-thread' |
| ConversationTurn | Pattern | — |  | string | swc-conversation-turn | 'swc-conversation-turn' |
| Divider | Component | — |  | string | swc-divider | 'swc-divider' |
| Dropzone | Component | — |  | string | swc-dropzone | 'swc-dropzone' |
| Icon | Component | — |  | string | swc-icon | 'swc-icon' |
| IllustratedMessage | Component | — |  | string | swc-illustrated-message | 'swc-illustrated-message' |
| InfieldButton | Component | — |  | string | swc-infield-button | 'swc-infield-button' |
| Menu | Component | — |  | string | swc-menu | 'swc-menu' |
| MenuItem | Component | — |  | string | swc-menu-item | 'swc-menu-item' |
| MenuSeparator | Component | — |  | string | swc-menu-separator | 'swc-menu-separator' |
| MessageFeedback | Pattern | — |  | string | swc-message-feedback | 'swc-message-feedback' |
| MessageSources | Pattern | — |  | string | swc-message-sources | 'swc-message-sources' |
| Meter | Component | — |  | string | swc-meter | 'swc-meter' |
| PixelLoader | Pattern | — |  | string | swc-pixel-loader | 'swc-pixel-loader' |
| Popover | Component | — |  | string | swc-popover | 'swc-popover' |
| ProgressBar | Component | — |  | string | swc-progress-bar | 'swc-progress-bar' |
| ProgressCircle | Component | — |  | string | swc-progress-circle | 'swc-progress-circle' |
| PromptField | Pattern | — |  | string | swc-prompt-field | 'swc-prompt-field' |
| Radio | Component | — |  | string | swc-radio | 'swc-radio' |
| RadioGroup | Component | — |  | string | swc-radio-group | 'swc-radio-group' |
| ResponseStatus | Pattern | — |  | string | swc-response-status | 'swc-response-status' |
| ResponseStatusStep | Pattern | — |  | string | swc-response-status-step | 'swc-response-status-step' |
| StatusLight | Component | — |  | string | swc-status-light | 'swc-status-light' |
| SuggestionGroup | Pattern | — |  | string | swc-suggestion-group | 'swc-suggestion-group' |
| SuggestionItem | Pattern | — |  | string | swc-suggestion-item | 'swc-suggestion-item' |
| SystemMessage | Pattern | — |  | string | swc-system-message | 'swc-system-message' |
| Tab | Component | — |  | string | swc-tab | 'swc-tab' |
| TabPanel | Component | — |  | string | swc-tab-panel | 'swc-tab-panel' |
| Tabs | Component | — |  | string | swc-tabs | 'swc-tabs' |
| TextField | Component | — |  | string | swc-text-field | 'swc-text-field' |
| ThreadAlert | Pattern | — |  | string | swc-thread-alert | 'swc-thread-alert' |
| Thumbnail | Component | — |  | string | swc-thumbnail | 'swc-thumbnail' |
| Tooltip | Component | — |  | string | swc-tooltip | 'swc-tooltip' |
| UiIcon | Component | — |  | string | swc-ui-icon | 'swc-ui-icon' |
| UploadAttachment | Pattern | — |  | string | swc-upload-attachment | 'swc-upload-attachment' |
| UserMessage | Pattern | — |  | string | swc-user-message | 'swc-user-message' |

### `titleAsLink`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Card | Component | title-as-link | Indicates the consumer has wrapped their `title` slot content in a real link. Extends that link's hit area to cover the card surface while leaving navigation entirely consumer-owned; Card accepts no `href`. | boolean | — | false |

### `triggerElement`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Menu | Component | — | Explicit trigger element reference; overrides `for` when set. Use when `getElementById` cannot reach the trigger, such as across a shadow boundary. | HTMLElement \| null | — | null |
| Popover | Component | — | Direct trigger reference. Overrides `for` when both are set. Use for cross-shadow-root triggers or programmatic wiring. | HTMLElement \| VirtualTrigger \| null | — | null |
| Tooltip | Component | — | Explicit trigger element reference; overrides `for` when set. Use when `getElementById` cannot reach the trigger, such as across a shadow boundary. | HTMLElement \| null | — | null |

### `truncate`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Button | Component | truncate | Whether overflowing text is truncated with an ellipsis rather than wrapping. Replaces the legacy `no-wrap` attribute from 1st-gen. | boolean | — | false |

### `type`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| ConversationTurn | Pattern | type | `user` — end-aligned; `system` — start-aligned, full width of the column. Drives the accessible name of the turn (`User message` vs `System message`). | 'system' \| 'user' | — | 'user' |
| TextField | Component | type | Native input type. Unsupported values fall back to `text`. | TextFieldType | text \| url \| tel \| email \| password | 'text' |
| UploadAttachment | Pattern | type | Visual treatment type for this attachment. | 'card' \| 'media' | — | 'card' |
| UserMessage | Pattern | type | Visual content type. Defaults to `copy` for message text. | UserMessageType | copy \| card \| media | 'copy' |

### `uploadAccessibleLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| PromptField | Pattern | upload-accessible-label | Accessible name for the upload button. | string | — | 'Add attachment' |

### `validationMessage`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — | The localized validation message. | string | — | — |
| TextField | Component | — | Validation message, or `''` when valid or excluded from validation. | string | — | — |

### `validity`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — | The group's constraint-validation state. | ValidityState | — | — |
| TextField | Component | — | Current native and application-controlled constraint-validation flags. | ValidityState | — | — |

### `value`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Meter | Component | value | Current value. Sanitized via `clampedValue` for rendering and `aria-valuenow`. Non-numeric text is kept as set, warns in dev mode, and renders as the minimum; a removed attribute resets to `0`. | number | — | 0 |
| ProgressBar | Component | value | Current value. Sanitized via `clampedValue` for rendering and `aria-valuenow`. Non-numeric text is kept as set, warns in dev mode, and renders as the minimum; a removed attribute resets to `0`. | number | — | 0 |
| PromptField | Pattern | value | The current textarea value; internally updated and externally mirrorable. | string | — | '' |
| Radio | Component | value | Identifies this option as the group's selected value. Plain content attribute, not ARIA. | string | — | '' |
| TextField | Component | value | Current input value, normalized using the native input type's rules. | string | — | '' |

### `valueLabel`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Meter | Component | value-label | Custom value text (e.g. `"1 of 4"`). Overrides the auto-formatted value in both rendered text and `aria-valuetext`. | string \| undefined | — | — |
| ProgressBar | Component | value-label | Custom value text (e.g. `"1 of 4"`). Overrides the auto-formatted value in both rendered text and `aria-valuetext`. | string \| undefined | — | — |

### `variant`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Badge | Component | variant | The semantic or non-semantic color variant of the badge. | BadgeVariant | accent \| negative \| informative \| neutral \| positive \| notice \| fuchsia \| indigo \| magenta \| purple \| seafoam \| yellow \| gray \| red \| orange \| chartreuse \| celery \| green \| cyan \| blue \| pink \| turquoise \| brown \| cinnamon \| silver | 'neutral' |
| Button | Component | variant | The visual variant of the button. `outline` fill-style is only supported with `primary` and `secondary`. `static-color` is only supported with `primary` and `secondary`. | ButtonVariant | primary \| secondary \| accent \| negative | 'primary' |
| Card | Component | variant | The visual variant of the card. | CardVariant | primary \| secondary \| tertiary \| quiet | 'primary' |
| Meter | Component | variant | The variant of the meter. Drives the bar fill color. | MeterVariant | negative \| informative \| positive \| notice | 'informative' |
| PromptField | Pattern | variant | Visual intensity of the AI brand treatment. | 'subtle' \| 'balanced' \| 'prominent' | — | 'balanced' |
| StatusLight | Component | variant | Semantic or non-semantic color variant for the status dot. | string | negative \| neutral \| positive \| notice \| fuchsia \| indigo \| magenta \| purple \| seafoam \| yellow \| chartreuse \| celery \| cyan \| pink \| turquoise \| brown \| cinnamon \| silver \| info | 'neutral' |
| Tooltip | Component | variant | The semantic variant of the tooltip. | TooltipVariant | negative \| informative \| neutral | 'neutral' |

### `vertical`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Divider | Component | vertical | Whether the divider is vertical. If false, the divider is horizontal. The default is false. | boolean | — | false |
| Tab | Component | vertical | Whether the tab is displayed in vertical orientation. Orientation is primarily driven by the parent `swc-tabs` `direction` attribute; this property remains for styling and any consumers that read it explicitly. We can remove it in a future major once vertical layout is fully parent-driven only—track that cleanup in the component backlog if it becomes redundant in practice. | boolean | — | false |

### `width`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| Asset | Component | width | An explicit width, as a CSS `<length-percentage>` (e.g. `"100px"`, `"90%"`). An alternative to `aspectRatio` for sizing the asset. | string \| undefined | — | — |

### `willValidate`

| Component | Category | Attribute | Description | Data type | Allowed values | Default value |
| --- | --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — | Whether the group is a candidate for constraint validation. | boolean | — | — |
| TextField | Component | — | Whether the field participates in constraint validation. | boolean | — | — |

## Slots

### `(default)`

| Component | Category | Description |
| --- | --- | --- |
| Accordion | Component | One or more `swc-accordion-item` elements. |
| AccordionItem | Component | The panel content revealed when the item is open. |
| ActionButton | Component | Visible button label. |
| ActionGroup | Component | One or more `swc-action-button` or `swc-action-menu` elements. |
| AiButton | Pattern | Visible button label. Leave empty for an icon-only button. |
| Asset | Component | a single `<img>` or `<svg>` element to display |
| Badge | Component | Text label of the badge. |
| Button | Component | Visible button label. |
| ButtonGroup | Component | One or more `swc-button` elements. |
| Card | Component | Additional body content |
| ConversationThread | Pattern | Conversation turns, typically `<swc-conversation-turn>` elements. |
| ConversationTurn | Pattern | Turn body (message stack or bubble) |
| Dropzone | Component | Slot for the illustrated message and browse control. Hidden automatically when `filled` is `true`. A browse button or link **must** always be provided so keyboard users can upload files. |
| IllustratedMessage | Component | Decorative or informative SVG illustration |
| Menu | Component | `swc-menu-item` and `swc-menu-separator` elements. |
| MessageSources | Pattern | Anchor (`<a>`) elements projected into a numbered list when expanded |
| Popover | Component | Popover content. |
| RadioGroup | Component | The `swc-radio` items to manage. |
| ResponseStatus | Pattern | `<swc-response-status-step>` elements. |
| StatusLight | Component | The text label of the status light. |
| SuggestionGroup | Pattern | Suggestion items (recommended: `<swc-suggestion-item>`) |
| SuggestionItem | Pattern | Suggestion label text/content. |
| SystemMessage | Pattern | System message body (semantic HTML; styled with Spectrum token variables) |
| Tab | Component | Text label of the tab |
| TabPanel | Component | Content displayed when the associated tab is selected |
| Tabs | Component | Tab items (`swc-tab` elements) |
| ThreadAlert | Pattern | Meaningful message text or inline HTML, including content links. |
| Thumbnail | Component | Image element to present in the thumbnail. Other slotted elements are hidden. |
| Tooltip | Component | Text label displayed in the tooltip. |
| UserMessage | Pattern | Message text for `type="copy"` (the default) or when the `type` attribute is removed. |

### `actions`

| Component | Category | Description |
| --- | --- | --- |
| AccordionItem | Component | Optional actions rendered adjacent to the heading, outside the toggle button so they remain independently interactive. |
| Card | Component | Optional action controls |
| IllustratedMessage | Component | Optional action controls displayed below the description, typically a button or button group. Receives `size` automatically from the illustrated message. |
| ThreadAlert | Pattern | Optional single named action button. |
| UploadAttachment | Pattern | Optional trailing actions. |

### `attachment`

| Component | Category | Description |
| --- | --- | --- |
| PromptField | Pattern | Optional attachment preview(s). Use one `swc-upload-attachment` type per session (cards only, or media only). |

### `badge`

| Component | Category | Description |
| --- | --- | --- |
| UploadAttachment | Pattern | Optional file-type badge rendered over `type="media"` previews (for example, "PDF"). Requires a `swc-badge` element; other content (for example a bare `<span>`) isn't positioned and gets clipped. Use only at `size="l"` and above; it crowds the default `size="m"` (64px) preview. |

### `collection`

| Component | Category | Description |
| --- | --- | --- |
| Card | Component | Optional collection images. Assign each image to the slot. |

### `description`

| Component | Category | Description |
| --- | --- | --- |
| Card | Component | Supporting description text |
| IllustratedMessage | Component | Supporting description text |
| MenuItem | Component | Optional supporting text below the label; provides the accessible description. |
| Meter | Component | Additional description text below the meter. Referenced via `aria-describedby` on the shadow `meter` role element when assigned nodes are present. |
| ProgressBar | Component | Additional description text below the progress bar. Referenced via `aria-describedby` on the shadow `progressbar` role element when assigned nodes are present. |
| Radio | Component | Optional secondary text, included in the accessible name. |
| RadioGroup | Component | Group-level guidance text. |
| ResponseStatusStep | Pattern | Step detail shown in the expanded timeline. Falls back to bare/unslotted children when no `slot="description"` element is present. A `<pre>` inside this slot (e.g. a pasted code sample) automatically gets monospace styling; lines never wrap and scroll horizontally instead. |
| TextField | Component | Help text included in the accessible description. While `field-status="invalid"`, shown in the error color unless replaced by supplied `error-text`. |

### `dismiss`

| Component | Category | Description |
| --- | --- | --- |
| ThreadAlert | Pattern | Required single swc-close-button with a localized accessible-label. |

### `error-text`

| Component | Category | Description |
| --- | --- | --- |
| RadioGroup | Component | Error message shown while `field-status="invalid"`; also the validation message. |
| TextField | Component | Error text shown, included in the accessible description, and used as the validation message while `field-status="invalid"`. Supply translated text when needed. Missing or whitespace-only text uses "Enter a valid value." for validation without showing a fallback inline message. |

### `feedback`

| Component | Category | Description |
| --- | --- | --- |
| SystemMessage | Pattern | Positive / negative feedback controls |

### `filled-content`

| Component | Category | Description |
| --- | --- | --- |
| Dropzone | Component | Slot for the uploaded-state content (e.g. an image preview). Shown automatically when `filled` is `true`; hidden otherwise. |

### `footer`

| Component | Category | Description |
| --- | --- | --- |
| Card | Component | Optional footer content |

### `heading`

| Component | Category | Description |
| --- | --- | --- |
| IllustratedMessage | Component | Optional heading; when present, must be a single h2–h6 element. Both constraints (allowed h2–h6 children and a single heading) are validated in dev mode. |
| SuggestionGroup | Pattern | Required heading content; consumer controls semantic element. |

### `icon`

| Component | Category | Description |
| --- | --- | --- |
| ActionButton | Component | Optional leading icon displayed before the label. |
| AiButton | Pattern | Custom icon that overrides the `icon` attribute. Use it only when no AI icon fits. |
| Badge | Component | Optional icon that appears to the left of the label |
| Button | Component | Leading icon displayed before the label. |
| InfieldButton | Component | Icon to display inside the button. |
| Tab | Component | Optional icon displayed before the label |

### `label`

| Component | Category | Description |
| --- | --- | --- |
| AccordionItem | Component | The heading text for this accordion item. |
| MenuItem | Component | Required text of the row; provides its accessible name. |
| Meter | Component | Visible label for the meter. Referenced via `aria-labelledby` on the shadow `meter` role element. |
| ProgressBar | Component | Visible label for the progress bar. Referenced via `aria-labelledby` on the shadow `progressbar` role element. |
| Radio | Component | Visible label content. |
| RadioGroup | Component | Visible group label. |
| ResponseStatus | Pattern | Header row label. Falls back to the active step label while the step timeline is closed, or a generic "Processing…" label while it's open with at least one incomplete step. |
| ResponseStatusStep | Pattern | Step title. Also shown in the parent's header while `status="active"`. |
| TextField | Component | Visible label. Clicking it focuses the input. |

### `legal`

| Component | Category | Description |
| --- | --- | --- |
| PromptField | Pattern | Legal disclaimer content. Required in product implementations; provide Legal-approved copy. |

### `media`

| Component | Category | Description |
| --- | --- | --- |
| Card | Component | Optional overlay content (e.g. a badge or avatar) layered over the preview/collection media region. |

### `prefix`

| Component | Category | Description |
| --- | --- | --- |
| TextField | Component | Non-interactive content before the input, such as an icon, symbol, or avatar. |

### `preview`

| Component | Category | Description |
| --- | --- | --- |
| Card | Component | Primary preview content |

### `secondary`

| Component | Category | Description |
| --- | --- | --- |
| MenuItem | Component | Optional trailing text, such as a keyboard shortcut; appended to the accessible description after `description`. |

### `sources`

| Component | Category | Description |
| --- | --- | --- |
| SystemMessage | Pattern | Collapsible list of sources |

### `status`

| Component | Category | Description |
| --- | --- | --- |
| SystemMessage | Pattern | Response status indicator (thinking / complete) |

### `subtitle`

| Component | Category | Description |
| --- | --- | --- |
| UploadAttachment | Pattern | Secondary text label. |

### `suggestions`

| Component | Category | Description |
| --- | --- | --- |
| SystemMessage | Pattern | Follow-up suggestion chips (rendered outside the main body) |

### `tab-panel`

| Component | Category | Description |
| --- | --- | --- |
| Tabs | Component | Tab panel content (`swc-tab-panel` elements) |

### `thumbnail`

| Component | Category | Description |
| --- | --- | --- |
| UploadAttachment | Pattern | Shared visual slot for icon/thumbnail/preview image. When slotting `swc-asset`, it defaults to a square aspect ratio; pass `aspect-ratio` on it to override. |
| UserMessage | Pattern | Attachments grouped by their card or media presentation, regardless of file format. |

### `title`

| Component | Category | Description |
| --- | --- | --- |
| Card | Component | Card title |
| UploadAttachment | Pattern | Primary text label. |

### `visual`

| Component | Category | Description |
| --- | --- | --- |
| MenuItem | Component | Optional leading icon or thumbnail. |

## Events

### `change`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| RadioGroup | Component | User selection only, not `selected` changes in code. Cancelable; `preventDefault()` reverts it. | Event |
| Tabs | Component | The selected tab has changed. Cancelable — calling `preventDefault()` reverts the selection. | Event |
| TextField | Component | Fires when the user commits an edited value, such as on blur. Bubbles and crosses shadow boundaries; not cancelable. | Event |

### `click`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| ActionButton | Component | Dispatched when the button is activated by pointer, Enter, or Space. Bubbles and crosses shadow boundaries. Suppressed while `disabled`, `pending`, or `aria-disabled="true"` (such as inside a disabled `swc-action-group`). | — |
| Button | Component | Dispatched when the button is activated by pointer, Enter, or Space. Bubbles and crosses shadow boundaries. Suppressed while `disabled` or `pending`. | — |
| CloseButton | Component | Dispatched when the button is activated by pointer, Enter, or Space. Bubbles and crosses shadow boundaries. Suppressed while `disabled`. | — |
| InfieldButton | Component | Dispatched when the button is activated by pointer. Bubbles and crosses shadow boundaries. Suppressed while `disabled`. The parent field owns keyboard activation. | — |

### `input`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| TextField | Component | Fires during user edits, after the value, form data, and validity update. Bubbles and crosses shadow boundaries; not cancelable. | InputEvent |

### `invalid`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| TextField | Component | Fires on the host when validation fails. Cancelable; does not bubble or cross shadow boundaries. Canceling suppresses native validation UI, not the failure. | Event |

### `swc-accordion-item-toggle`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| AccordionItem | Component | Dispatched when the item open state is toggled. Cancelable; `preventDefault()` reverts the change. | — |

### `swc-after-close`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| AccordionItem | Component | Dispatched after the item has fully closed. | — |
| Menu | Component | Dispatched after the close transition completes. | CustomEvent |
| Popover | Component | Dispatched after the close transition completes. | CustomEvent |
| Tooltip | Component | Dispatched after the tooltip finishes closing, once the transition completes. | — |

### `swc-after-open`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| AccordionItem | Component | Dispatched after the item has fully opened. | — |
| Menu | Component | Dispatched after the open transition completes. | CustomEvent |
| Popover | Component | Dispatched after the open transition completes. | CustomEvent |
| Tooltip | Component | Dispatched after the tooltip finishes opening, once the transition completes. | — |

### `swc-asset-error`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| Asset | Component | The slotted `<img>` failed to load. | — |

### `swc-asset-load`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| Asset | Component | The slotted `<img>` finished loading successfully. | — |

### `swc-card-click`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| Card | Component | Dispatched when a `selectable` card is activated (click, Enter, or Space). | — |

### `swc-close`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| AccordionItem | Component | Dispatched when the item begins closing. | — |
| Menu | Component | Dispatched when the menu begins closing. | CustomEvent |
| Popover | Component | Dispatched when the popover begins closing. `detail.source` reports `'escape'`, `'outside'`, or `'programmatic'`. | CustomEvent |
| Tooltip | Component | Dispatched when the tooltip begins to close, before the transition plays. | — |

### `swc-dropzone-dragleave`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| Dropzone | Component | Fired when an accepted drag leaves the zone or becomes rejected. | — |

### `swc-dropzone-dragover`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| Dropzone | Component | Fired once when dragged files enter the zone and are accepted; does not repeat on subsequent `dragover` ticks while still hovering. | — |

### `swc-dropzone-drop`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| Dropzone | Component | Fired when files are dropped on the zone. Set `filled` in your handler to transition the zone to its filled state. | — |

### `swc-dropzone-should-accept`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| Dropzone | Component | Cancelable event fired on every native `dragover` tick while a drag is over the zone, not just on entry. Cancel to reject the dragged payload and set the cursor to `none`. | — |

### `swc-message-feedback-change`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| MessageFeedback | Pattern | Dispatched when the user toggles feedback selection. Detail: `{ status: 'positive' \| 'negative' \| undefined }` | CustomEvent |

### `swc-message-sources-toggle`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| MessageSources | Pattern | Dispatched when the panel is toggled. Detail: `{ open: boolean }` | CustomEvent |

### `swc-open`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| AccordionItem | Component | Dispatched when the item begins opening. | — |
| Menu | Component | Dispatched when the menu begins opening. | CustomEvent |
| Popover | Component | Dispatched when the popover begins opening. | CustomEvent |
| Tooltip | Component | Dispatched when the tooltip begins to open, before the transition plays. | — |

### `swc-prompt-field-drop`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| PromptField | Pattern | Dispatched when files are dropped anywhere on the field. Detail: `{ files: File[] }`. Consumers should build and slot `swc-upload-attachment` elements from `files` externally, same as the upload-click flow. | — |

### `swc-prompt-field-input`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| PromptField | Pattern | Dispatched after the textarea value is internally updated. Detail: `{ value: string }` | CustomEvent |

### `swc-prompt-field-stop`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| PromptField | Pattern | Dispatched when stop generation is requested while generating. | CustomEvent |

### `swc-prompt-field-submit`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| PromptField | Pattern | Dispatched when send is triggered. Detail: `{ value: string }` | CustomEvent |

### `swc-prompt-field-upload-click`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| PromptField | Pattern | Dispatched when upload affordance is activated. Consumers should handle file picker flow externally. | CustomEvent |

### `swc-response-status-step-active-label-change`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| ResponseStatusStep | Pattern | Dispatched when this step's label text changes while `status="active"`, so the parent can keep its header label in sync with streamed text. Detail: `{ label: string }` | — |

### `swc-response-status-step-open-change`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| ResponseStatusStep | Pattern | Internal signal consumed by the parent to re-dispatch its public `swc-response-status-step-toggle` event with an index; not intended for external use. Detail: `{ open: boolean }` | — |

### `swc-response-status-step-toggle`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| ResponseStatus | Pattern | Dispatched when the user expands or collapses a step's description. Detail: `{ open: boolean, index: number }` | — |

### `swc-response-status-toggle`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| ResponseStatus | Pattern | Dispatched when the user opens or closes the panel. Detail: `{ open: boolean }` | — |

### `swc-suggestion`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| SuggestionItem | Pattern | Dispatched when the suggestion chip is activated. Detail: `{ label: string }` | CustomEvent |

### `swc-upload-attachment-dismiss`

| Component | Category | Description | Returns |
| --- | --- | --- | --- |
| UploadAttachment | Pattern | Dispatched when the dismiss button is pressed. Detail: `{ attachment: this }` | CustomEvent |

## Methods

### `checkValidity`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — | Runs constraint validation; returns whether the group is valid. | () => boolean | boolean |
| TextField | Component | — | Returns whether the field passes validation. Fires `invalid` on failure. | () => boolean | boolean |

### `click`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| AccordionItem | Component | — |  | () => void | void |

### `define`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| Accordion | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| AccordionItem | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ActionButton | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ActionGroup | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| AiButton | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Asset | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Avatar | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Badge | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Button | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ButtonGroup | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Card | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| CloseButton | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ColorHandle | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ColorLoupe | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ConversationThread | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ConversationTurn | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Divider | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Dropzone | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Icon | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| IllustratedMessage | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| InfieldButton | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Menu | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| MenuItem | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| MenuSeparator | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| MessageFeedback | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| MessageSources | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Meter | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| PixelLoader | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Popover | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ProgressBar | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ProgressCircle | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| PromptField | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Radio | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| RadioGroup | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ResponseStatus | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ResponseStatusStep | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| StatusLight | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| SuggestionGroup | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| SuggestionItem | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| SystemMessage | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Tab | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| TabPanel | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Tabs | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| TextField | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| ThreadAlert | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Thumbnail | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| Tooltip | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| UiIcon | Component | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| UploadAttachment | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |
| UserMessage | Pattern | — | Defines this component and its `dependencies` in `registry`. The global registry is the default. Pass a scoped registry to use more than one version of Spectrum Web Components on a page. | (registry) => void | void |

### `focus`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| AccordionItem | Component | — |  | (options?) => void | void |
| ActionGroup | Component | — | Focuses the roving tab stop within the group. When the `FocusgroupNavigationController` has memory, restores focus to the last active item; otherwise falls back to the first managed child. | (options?) => void | void |
| ConversationThread | Pattern | — | Focuses the current active turn. Before focusing, we refresh the slotted turn list and roving-tabindex state so we never target a stale turn when messages were added/removed just before focus. | (options?) => void | void |
| RadioGroup | Component | — | Focuses the checked radio, or the first enabled one, like a native radio group. Falls back to the group element when no radio is enabled. | (options?) => void | void |
| Tabs | Component | — | Focuses the selected tab, or the first tab when none is selected yet. Slotted tabs live in the light DOM; this is more reliable than relying only on shadow `delegatesFocus` across browsers and test harnesses. | (options?) => void | void |

### `getPendingAccessibleName`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| ActionButton | Component | — | Derives the pending-state accessible label. | () => string | string |
| Button | Component | — | Derives the pending-state accessible label. | () => string | string |

### `getUpdateComplete`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| Tabs | Component | — | Waits for all child tab elements to finish their update cycle before resolving so layout-dependent callers see stable geometry. | () => Promise<boolean> | Promise<boolean> |

### `renderPendingState`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| ActionButton | Component | — | Renders the pending spinner for the current state, via the controller. Lets hosts render the indicator with `${this.renderPendingState()}` and no separate directive import. | () => PendingSpinnerResult | PendingSpinnerResult |
| Button | Component | — | Renders the pending spinner for the current state, via the controller. Lets hosts render the indicator with `${this.renderPendingState()}` and no separate directive import. | () => PendingSpinnerResult | PendingSpinnerResult |

### `reportValidity`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| RadioGroup | Component | — | Runs constraint validation and reports any problem to the user. | () => boolean | boolean |
| TextField | Component | — | Returns whether the field passes validation and reports failures through native validation UI. | () => boolean | boolean |

### `requestClose`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| Tooltip | Component | — | HoverControllerHost contract. Asks the tooltip to close by setting `open`; `updated()` reconciles the popover. | () => void | void |

### `requestOpen`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| Tooltip | Component | — | HoverControllerHost contract. `open` is the single source of truth for visibility; the controller asks to open via this method rather than driving the Popover API directly. `updated()` then reconciles the popover. | () => void | void |

### `select`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| TextField | Component | — | Selects all text in the field. | () => void | void |

### `setSelectionRange`

| Component | Category | Attribute | Description | Data type | Returns |
| --- | --- | --- | --- | --- | --- |
| TextField | Component | — | Sets the selection's start, end, and optional direction. | (start, end, direction?) => void | void |
