# Spectrum 2 icons (`@adobe/spectrum-wc-icons` and `<swc-ui-icon>`)

Authoritative icon inventory for Spectrum 2 Web Components: **417 workflow icons** (`S2 Icon Global Set Open Source` `v7.6.0`, package `@adobe/spectrum-wc-icons@2.0.0-beta.7`) and **10 optical UI icons** (`S2 UI Icon Global Set` `v2.0.1`, shipped in `@adobe/spectrum-wc`).

## Choosing the right icon mechanism

1. **Workflow icons (`@adobe/spectrum-wc-icons`)**: general-purpose product and AI iconography (`<swc-icon-add>`, `<swc-icon-search>`, `<swc-icon-ai-mark>`). Import only the icons you render so bundles tree-shake cleanly.
2. **UI icons (`<swc-ui-icon>` in `@adobe/spectrum-wc`)**: small control-chrome glyphs (chevrons, checkmarks, cross/dismiss, arrows) that switch optical numeral drawings across sizes.
3. **Custom SVG frame (`<swc-icon>` in `@adobe/spectrum-wc`)**: wrapper for product-specific non-Spectrum `<svg>` art only.

## Usage and accessibility

### Workflow icon custom element (recommended)

```ts
import '@adobe/spectrum-wc-icons/swc-icon-star.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
```

```html
<!-- Decorative icon inside a labeled control: omit accessible-label -->
<swc-button variant="primary">
  <swc-icon-star slot="icon"></swc-icon-star>
  Favorite
</swc-button>

<!-- Standalone semantic icon: provide accessible-label (renders role="img") -->
<swc-icon-star size="m" accessible-label="Favorite item"></swc-icon-star>
```

### Workflow icon SVG-string function (SSR and non-custom-element pipelines)

```ts
import { Icon_Star } from '@adobe/spectrum-wc-icons/Star.js';

container.innerHTML = Icon_Star();
```

### UI icon (`<swc-ui-icon>`)

```ts
import '@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js';
```

```html
<swc-ui-icon
  icon="chevron"
  size="m"
  accessible-label="Expand section"
></swc-ui-icon>
```

> ⚠️ **Important:** Never set `aria-hidden` manually on `<swc-icon-*>`, `<swc-ui-icon>`, or `<swc-icon>`; `IconBase` manages `aria-hidden="true"` automatically whenever `accessible-label` is omitted. Valid `size` values are `xs`, `s`, `m` (default), `l`, and `xl`.

## UI icon inventory (`<swc-ui-icon>`)

Each UI icon selects an optically-tuned drawing matching its `size` attribute:

| T-shirt `size` | Numeral optical step |
| -------------- | -------------------- |
| `xs`           | `50`                 |
| `s`            | `75`                 |
| `m`            | `100`                |
| `l`            | `200`                |
| `xl`           | `300`                |

| `icon` value      | Markup                                               | Registering import                                      |
| ----------------- | ---------------------------------------------------- | ------------------------------------------------------- |
| `add`             | `<swc-ui-icon icon="add"></swc-ui-icon>`             | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |
| `arrow`           | `<swc-ui-icon icon="arrow"></swc-ui-icon>`           | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |
| `asterisk`        | `<swc-ui-icon icon="asterisk"></swc-ui-icon>`        | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |
| `checkmark`       | `<swc-ui-icon icon="checkmark"></swc-ui-icon>`       | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |
| `chevron`         | `<swc-ui-icon icon="chevron"></swc-ui-icon>`         | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |
| `corner-triangle` | `<swc-ui-icon icon="corner-triangle"></swc-ui-icon>` | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |
| `cross`           | `<swc-ui-icon icon="cross"></swc-ui-icon>`           | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |
| `dash`            | `<swc-ui-icon icon="dash"></swc-ui-icon>`            | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |
| `drag-handle`     | `<swc-ui-icon icon="drag-handle"></swc-ui-icon>`     | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |
| `link-out`        | `<swc-ui-icon icon="link-out"></swc-ui-icon>`        | `@adobe/spectrum-wc/components/ui-icons/swc-ui-icon.js` |

## Common AI and conversational workflow icons

| Logical name         | Custom element                    | Registering import                                          | SVG function                |
| -------------------- | --------------------------------- | ----------------------------------------------------------- | --------------------------- |
| `AIChatConversation` | `<swc-icon-ai-chat-conversation>` | `@adobe/spectrum-wc-icons/swc-icon-ai-chat-conversation.js` | `Icon_AIChatConversation()` |
| `AIExpand`           | `<swc-icon-ai-expand>`            | `@adobe/spectrum-wc-icons/swc-icon-ai-expand.js`            | `Icon_AIExpand()`           |
| `AIFill`             | `<swc-icon-ai-fill>`              | `@adobe/spectrum-wc-icons/swc-icon-ai-fill.js`              | `Icon_AIFill()`             |
| `AIImage`            | `<swc-icon-ai-image>`             | `@adobe/spectrum-wc-icons/swc-icon-ai-image.js`             | `Icon_AIImage()`            |
| `AIImageGenerate`    | `<swc-icon-ai-image-generate>`    | `@adobe/spectrum-wc-icons/swc-icon-ai-image-generate.js`    | `Icon_AIImageGenerate()`    |
| `AILayer`            | `<swc-icon-ai-layer>`             | `@adobe/spectrum-wc-icons/swc-icon-ai-layer.js`             | `Icon_AILayer()`            |
| `AIMark`             | `<swc-icon-ai-mark>`              | `@adobe/spectrum-wc-icons/swc-icon-ai-mark.js`              | `Icon_AIMark()`             |
| `AISearch`           | `<swc-icon-ai-search>`            | `@adobe/spectrum-wc-icons/swc-icon-ai-search.js`            | `Icon_AISearch()`           |
| `Attach`             | `<swc-icon-attach>`               | `@adobe/spectrum-wc-icons/swc-icon-attach.js`               | `Icon_Attach()`             |
| `Chat`               | `<swc-icon-chat>`                 | `@adobe/spectrum-wc-icons/swc-icon-chat.js`                 | `Icon_Chat()`               |
| `Comment`            | `<swc-icon-comment>`              | `@adobe/spectrum-wc-icons/swc-icon-comment.js`              | `Icon_Comment()`            |
| `CommentCheckmark`   | `<swc-icon-comment-checkmark>`    | `@adobe/spectrum-wc-icons/swc-icon-comment-checkmark.js`    | `Icon_CommentCheckmark()`   |
| `CommentHide`        | `<swc-icon-comment-hide>`         | `@adobe/spectrum-wc-icons/swc-icon-comment-hide.js`         | `Icon_CommentHide()`        |
| `CommentRemove`      | `<swc-icon-comment-remove>`       | `@adobe/spectrum-wc-icons/swc-icon-comment-remove.js`       | `Icon_CommentRemove()`      |
| `CommentShow`        | `<swc-icon-comment-show>`         | `@adobe/spectrum-wc-icons/swc-icon-comment-show.js`         | `Icon_CommentShow()`        |
| `CommentText`        | `<swc-icon-comment-text>`         | `@adobe/spectrum-wc-icons/swc-icon-comment-text.js`         | `Icon_CommentText()`        |
| `Prompt`             | `<swc-icon-prompt>`               | `@adobe/spectrum-wc-icons/swc-icon-prompt.js`               | `Icon_Prompt()`             |
| `Send`               | `<swc-icon-send>`                 | `@adobe/spectrum-wc-icons/swc-icon-send.js`                 | `Icon_Send()`               |
| `StopProcessing`     | `<swc-icon-stop-processing>`      | `@adobe/spectrum-wc-icons/swc-icon-stop-processing.js`      | `Icon_StopProcessing()`     |
| `ThumbDown`          | `<swc-icon-thumb-down>`           | `@adobe/spectrum-wc-icons/swc-icon-thumb-down.js`           | `Icon_ThumbDown()`          |
| `ThumbUp`            | `<swc-icon-thumb-up>`             | `@adobe/spectrum-wc-icons/swc-icon-thumb-up.js`             | `Icon_ThumbUp()`            |

## Complete workflow icon inventory (417 icons)

| Logical name             | Custom element                         | Registering import                                               | SVG function                    |
| ------------------------ | -------------------------------------- | ---------------------------------------------------------------- | ------------------------------- |
| `3D`                     | `<swc-icon-3d>`                        | `@adobe/spectrum-wc-icons/swc-icon-3d.js`                        | `Icon_3D()`                     |
| `3DAsset`                | `<swc-icon-3d-asset>`                  | `@adobe/spectrum-wc-icons/swc-icon-3d-asset.js`                  | `Icon_3DAsset()`                |
| `3DMaterial`             | `<swc-icon-3d-material>`               | `@adobe/spectrum-wc-icons/swc-icon-3d-material.js`               | `Icon_3DMaterial()`             |
| `ABC`                    | `<swc-icon-abc>`                       | `@adobe/spectrum-wc-icons/swc-icon-abc.js`                       | `Icon_ABC()`                    |
| `Accessibility`          | `<swc-icon-accessibility>`             | `@adobe/spectrum-wc-icons/swc-icon-accessibility.js`             | `Icon_Accessibility()`          |
| `Add`                    | `<swc-icon-add>`                       | `@adobe/spectrum-wc-icons/swc-icon-add.js`                       | `Icon_Add()`                    |
| `AddCircle`              | `<swc-icon-add-circle>`                | `@adobe/spectrum-wc-icons/swc-icon-add-circle.js`                | `Icon_AddCircle()`              |
| `AddContent`             | `<swc-icon-add-content>`               | `@adobe/spectrum-wc-icons/swc-icon-add-content.js`               | `Icon_AddContent()`             |
| `AIChatConversation`     | `<swc-icon-ai-chat-conversation>`      | `@adobe/spectrum-wc-icons/swc-icon-ai-chat-conversation.js`      | `Icon_AIChatConversation()`     |
| `AIExpand`               | `<swc-icon-ai-expand>`                 | `@adobe/spectrum-wc-icons/swc-icon-ai-expand.js`                 | `Icon_AIExpand()`               |
| `AIFill`                 | `<swc-icon-ai-fill>`                   | `@adobe/spectrum-wc-icons/swc-icon-ai-fill.js`                   | `Icon_AIFill()`                 |
| `AIImage`                | `<swc-icon-ai-image>`                  | `@adobe/spectrum-wc-icons/swc-icon-ai-image.js`                  | `Icon_AIImage()`                |
| `AIImageGenerate`        | `<swc-icon-ai-image-generate>`         | `@adobe/spectrum-wc-icons/swc-icon-ai-image-generate.js`         | `Icon_AIImageGenerate()`        |
| `AILayer`                | `<swc-icon-ai-layer>`                  | `@adobe/spectrum-wc-icons/swc-icon-ai-layer.js`                  | `Icon_AILayer()`                |
| `AIMark`                 | `<swc-icon-ai-mark>`                   | `@adobe/spectrum-wc-icons/swc-icon-ai-mark.js`                   | `Icon_AIMark()`                 |
| `AISearch`               | `<swc-icon-ai-search>`                 | `@adobe/spectrum-wc-icons/swc-icon-ai-search.js`                 | `Icon_AISearch()`               |
| `AlertDiamond`           | `<swc-icon-alert-diamond>`             | `@adobe/spectrum-wc-icons/swc-icon-alert-diamond.js`             | `Icon_AlertDiamond()`           |
| `AlertDiamondOrange`     | `<swc-icon-alert-diamond-orange>`      | `@adobe/spectrum-wc-icons/swc-icon-alert-diamond-orange.js`      | `Icon_AlertDiamondOrange()`     |
| `AlertTriangle`          | `<swc-icon-alert-triangle>`            | `@adobe/spectrum-wc-icons/swc-icon-alert-triangle.js`            | `Icon_AlertTriangle()`          |
| `AlertTriangleRed`       | `<swc-icon-alert-triangle-red>`        | `@adobe/spectrum-wc-icons/swc-icon-alert-triangle-red.js`        | `Icon_AlertTriangleRed()`       |
| `AlignBottom`            | `<swc-icon-align-bottom>`              | `@adobe/spectrum-wc-icons/swc-icon-align-bottom.js`              | `Icon_AlignBottom()`            |
| `AlignCenter`            | `<swc-icon-align-center>`              | `@adobe/spectrum-wc-icons/swc-icon-align-center.js`              | `Icon_AlignCenter()`            |
| `AlignLeft`              | `<swc-icon-align-left>`                | `@adobe/spectrum-wc-icons/swc-icon-align-left.js`                | `Icon_AlignLeft()`              |
| `AlignMiddle`            | `<swc-icon-align-middle>`              | `@adobe/spectrum-wc-icons/swc-icon-align-middle.js`              | `Icon_AlignMiddle()`            |
| `AlignRight`             | `<swc-icon-align-right>`               | `@adobe/spectrum-wc-icons/swc-icon-align-right.js`               | `Icon_AlignRight()`             |
| `AlignTop`               | `<swc-icon-align-top>`                 | `@adobe/spectrum-wc-icons/swc-icon-align-top.js`                 | `Icon_AlignTop()`               |
| `Animation`              | `<swc-icon-animation>`                 | `@adobe/spectrum-wc-icons/swc-icon-animation.js`                 | `Icon_Animation()`              |
| `AnimationNo`            | `<swc-icon-animation-no>`              | `@adobe/spectrum-wc-icons/swc-icon-animation-no.js`              | `Icon_AnimationNo()`            |
| `App`                    | `<swc-icon-app>`                       | `@adobe/spectrum-wc-icons/swc-icon-app.js`                       | `Icon_App()`                    |
| `Apps`                   | `<swc-icon-apps>`                      | `@adobe/spectrum-wc-icons/swc-icon-apps.js`                      | `Icon_Apps()`                   |
| `AppsAll`                | `<swc-icon-apps-all>`                  | `@adobe/spectrum-wc-icons/swc-icon-apps-all.js`                  | `Icon_AppsAll()`                |
| `Archive`                | `<swc-icon-archive>`                   | `@adobe/spectrum-wc-icons/swc-icon-archive.js`                   | `Icon_Archive()`                |
| `ArrowCurved`            | `<swc-icon-arrow-curved>`              | `@adobe/spectrum-wc-icons/swc-icon-arrow-curved.js`              | `Icon_ArrowCurved()`            |
| `ArrowHeadTool`          | `<swc-icon-arrow-head-tool>`           | `@adobe/spectrum-wc-icons/swc-icon-arrow-head-tool.js`           | `Icon_ArrowHeadTool()`          |
| `ArrowUILeft`            | `<swc-icon-arrow-ui-left>`             | `@adobe/spectrum-wc-icons/swc-icon-arrow-ui-left.js`             | `Icon_ArrowUILeft()`            |
| `ArrowUIRight`           | `<swc-icon-arrow-ui-right>`            | `@adobe/spectrum-wc-icons/swc-icon-arrow-ui-right.js`            | `Icon_ArrowUIRight()`           |
| `ArrowUpSend`            | `<swc-icon-arrow-up-send>`             | `@adobe/spectrum-wc-icons/swc-icon-arrow-up-send.js`             | `Icon_ArrowUpSend()`            |
| `Artboard`               | `<swc-icon-artboard>`                  | `@adobe/spectrum-wc-icons/swc-icon-artboard.js`                  | `Icon_Artboard()`               |
| `AspectRatio`            | `<swc-icon-aspect-ratio>`              | `@adobe/spectrum-wc-icons/swc-icon-aspect-ratio.js`              | `Icon_AspectRatio()`            |
| `Asset`                  | `<swc-icon-asset>`                     | `@adobe/spectrum-wc-icons/swc-icon-asset.js`                     | `Icon_Asset()`                  |
| `Attach`                 | `<swc-icon-attach>`                    | `@adobe/spectrum-wc-icons/swc-icon-attach.js`                    | `Icon_Attach()`                 |
| `AudioWave`              | `<swc-icon-audio-wave>`                | `@adobe/spectrum-wc-icons/swc-icon-audio-wave.js`                | `Icon_AudioWave()`              |
| `AutoSelectSubject`      | `<swc-icon-auto-select-subject>`       | `@adobe/spectrum-wc-icons/swc-icon-auto-select-subject.js`       | `Icon_AutoSelectSubject()`      |
| `Background`             | `<swc-icon-background>`                | `@adobe/spectrum-wc-icons/swc-icon-background.js`                | `Icon_Background()`             |
| `BadgeVerified`          | `<swc-icon-badge-verified>`            | `@adobe/spectrum-wc-icons/swc-icon-badge-verified.js`            | `Icon_BadgeVerified()`          |
| `Bell`                   | `<swc-icon-bell>`                      | `@adobe/spectrum-wc-icons/swc-icon-bell.js`                      | `Icon_Bell()`                   |
| `BellRotated`            | `<swc-icon-bell-rotated>`              | `@adobe/spectrum-wc-icons/swc-icon-bell-rotated.js`              | `Icon_BellRotated()`            |
| `BetaApp`                | `<swc-icon-beta-app>`                  | `@adobe/spectrum-wc-icons/swc-icon-beta-app.js`                  | `Icon_BetaApp()`                |
| `Binoculars`             | `<swc-icon-binoculars>`                | `@adobe/spectrum-wc-icons/swc-icon-binoculars.js`                | `Icon_Binoculars()`             |
| `Blur`                   | `<swc-icon-blur>`                      | `@adobe/spectrum-wc-icons/swc-icon-blur.js`                      | `Icon_Blur()`                   |
| `Bookmark`               | `<swc-icon-bookmark>`                  | `@adobe/spectrum-wc-icons/swc-icon-bookmark.js`                  | `Icon_Bookmark()`               |
| `BookmarkSingleFilled`   | `<swc-icon-bookmark-single-filled>`    | `@adobe/spectrum-wc-icons/swc-icon-bookmark-single-filled.js`    | `Icon_BookmarkSingleFilled()`   |
| `Brand`                  | `<swc-icon-brand>`                     | `@adobe/spectrum-wc-icons/swc-icon-brand.js`                     | `Icon_Brand()`                  |
| `Briefcase`              | `<swc-icon-briefcase>`                 | `@adobe/spectrum-wc-icons/swc-icon-briefcase.js`                 | `Icon_Briefcase()`              |
| `BrightnessContrast`     | `<swc-icon-brightness-contrast>`       | `@adobe/spectrum-wc-icons/swc-icon-brightness-contrast.js`       | `Icon_BrightnessContrast()`     |
| `Brush`                  | `<swc-icon-brush>`                     | `@adobe/spectrum-wc-icons/swc-icon-brush.js`                     | `Icon_Brush()`                  |
| `Bug`                    | `<swc-icon-bug>`                       | `@adobe/spectrum-wc-icons/swc-icon-bug.js`                       | `Icon_Bug()`                    |
| `Building`               | `<swc-icon-building>`                  | `@adobe/spectrum-wc-icons/swc-icon-building.js`                  | `Icon_Building()`               |
| `Buildings`              | `<swc-icon-buildings>`                 | `@adobe/spectrum-wc-icons/swc-icon-buildings.js`                 | `Icon_Buildings()`              |
| `Calendar`               | `<swc-icon-calendar>`                  | `@adobe/spectrum-wc-icons/swc-icon-calendar.js`                  | `Icon_Calendar()`               |
| `CalendarAdd`            | `<swc-icon-calendar-add>`              | `@adobe/spectrum-wc-icons/swc-icon-calendar-add.js`              | `Icon_CalendarAdd()`            |
| `CalendarDay`            | `<swc-icon-calendar-day>`              | `@adobe/spectrum-wc-icons/swc-icon-calendar-day.js`              | `Icon_CalendarDay()`            |
| `CalendarEdit`           | `<swc-icon-calendar-edit>`             | `@adobe/spectrum-wc-icons/swc-icon-calendar-edit.js`             | `Icon_CalendarEdit()`           |
| `CalendarWeek`           | `<swc-icon-calendar-week>`             | `@adobe/spectrum-wc-icons/swc-icon-calendar-week.js`             | `Icon_CalendarWeek()`           |
| `CallCenter`             | `<swc-icon-call-center>`               | `@adobe/spectrum-wc-icons/swc-icon-call-center.js`               | `Icon_CallCenter()`             |
| `Camera`                 | `<swc-icon-camera>`                    | `@adobe/spectrum-wc-icons/swc-icon-camera.js`                    | `Icon_Camera()`                 |
| `CameraProperties`       | `<swc-icon-camera-properties>`         | `@adobe/spectrum-wc-icons/swc-icon-camera-properties.js`         | `Icon_CameraProperties()`       |
| `Cancel`                 | `<swc-icon-cancel>`                    | `@adobe/spectrum-wc-icons/swc-icon-cancel.js`                    | `Icon_Cancel()`                 |
| `CCLibrary`              | `<swc-icon-cc-library>`                | `@adobe/spectrum-wc-icons/swc-icon-cc-library.js`                | `Icon_CCLibrary()`              |
| `Channel`                | `<swc-icon-channel>`                   | `@adobe/spectrum-wc-icons/swc-icon-channel.js`                   | `Icon_Channel()`                |
| `ChartBarVert`           | `<swc-icon-chart-bar-vert>`            | `@adobe/spectrum-wc-icons/swc-icon-chart-bar-vert.js`            | `Icon_ChartBarVert()`           |
| `ChartPie`               | `<swc-icon-chart-pie>`                 | `@adobe/spectrum-wc-icons/swc-icon-chart-pie.js`                 | `Icon_ChartPie()`               |
| `ChartTrend`             | `<swc-icon-chart-trend>`               | `@adobe/spectrum-wc-icons/swc-icon-chart-trend.js`               | `Icon_ChartTrend()`             |
| `Chat`                   | `<swc-icon-chat>`                      | `@adobe/spectrum-wc-icons/swc-icon-chat.js`                      | `Icon_Chat()`                   |
| `CheckBox`               | `<swc-icon-check-box>`                 | `@adobe/spectrum-wc-icons/swc-icon-check-box.js`                 | `Icon_CheckBox()`               |
| `Checkmark`              | `<swc-icon-checkmark>`                 | `@adobe/spectrum-wc-icons/swc-icon-checkmark.js`                 | `Icon_Checkmark()`              |
| `CheckmarkCircle`        | `<swc-icon-checkmark-circle>`          | `@adobe/spectrum-wc-icons/swc-icon-checkmark-circle.js`          | `Icon_CheckmarkCircle()`        |
| `CheckmarkCircleGreen`   | `<swc-icon-checkmark-circle-green>`    | `@adobe/spectrum-wc-icons/swc-icon-checkmark-circle-green.js`    | `Icon_CheckmarkCircleGreen()`   |
| `ChevronDoubleLeft`      | `<swc-icon-chevron-double-left>`       | `@adobe/spectrum-wc-icons/swc-icon-chevron-double-left.js`       | `Icon_ChevronDoubleLeft()`      |
| `ChevronDoubleRight`     | `<swc-icon-chevron-double-right>`      | `@adobe/spectrum-wc-icons/swc-icon-chevron-double-right.js`      | `Icon_ChevronDoubleRight()`     |
| `ChevronDown`            | `<swc-icon-chevron-down>`              | `@adobe/spectrum-wc-icons/swc-icon-chevron-down.js`              | `Icon_ChevronDown()`            |
| `ChevronLeft`            | `<swc-icon-chevron-left>`              | `@adobe/spectrum-wc-icons/swc-icon-chevron-left.js`              | `Icon_ChevronLeft()`            |
| `ChevronRight`           | `<swc-icon-chevron-right>`             | `@adobe/spectrum-wc-icons/swc-icon-chevron-right.js`             | `Icon_ChevronRight()`           |
| `ChevronUp`              | `<swc-icon-chevron-up>`                | `@adobe/spectrum-wc-icons/swc-icon-chevron-up.js`                | `Icon_ChevronUp()`              |
| `Circle`                 | `<swc-icon-circle>`                    | `@adobe/spectrum-wc-icons/swc-icon-circle.js`                    | `Icon_Circle()`                 |
| `Clock`                  | `<swc-icon-clock>`                     | `@adobe/spectrum-wc-icons/swc-icon-clock.js`                     | `Icon_Clock()`                  |
| `ClockPending`           | `<swc-icon-clock-pending>`             | `@adobe/spectrum-wc-icons/swc-icon-clock-pending.js`             | `Icon_ClockPending()`           |
| `Close`                  | `<swc-icon-close>`                     | `@adobe/spectrum-wc-icons/swc-icon-close.js`                     | `Icon_Close()`                  |
| `CloseCaptions`          | `<swc-icon-close-captions>`            | `@adobe/spectrum-wc-icons/swc-icon-close-captions.js`            | `Icon_CloseCaptions()`          |
| `CloseCircle`            | `<swc-icon-close-circle>`              | `@adobe/spectrum-wc-icons/swc-icon-close-circle.js`              | `Icon_CloseCircle()`            |
| `Cloud`                  | `<swc-icon-cloud>`                     | `@adobe/spectrum-wc-icons/swc-icon-cloud.js`                     | `Icon_Cloud()`                  |
| `CloudStateDisconnected` | `<swc-icon-cloud-state-disconnected>`  | `@adobe/spectrum-wc-icons/swc-icon-cloud-state-disconnected.js`  | `Icon_CloudStateDisconnected()` |
| `CloudStateError`        | `<swc-icon-cloud-state-error>`         | `@adobe/spectrum-wc-icons/swc-icon-cloud-state-error.js`         | `Icon_CloudStateError()`        |
| `CloudStateInProgress`   | `<swc-icon-cloud-state-in-progress>`   | `@adobe/spectrum-wc-icons/swc-icon-cloud-state-in-progress.js`   | `Icon_CloudStateInProgress()`   |
| `CloudStateOnline`       | `<swc-icon-cloud-state-online>`        | `@adobe/spectrum-wc-icons/swc-icon-cloud-state-online.js`        | `Icon_CloudStateOnline()`       |
| `CloudStatePaused`       | `<swc-icon-cloud-state-paused>`        | `@adobe/spectrum-wc-icons/swc-icon-cloud-state-paused.js`        | `Icon_CloudStatePaused()`       |
| `CloudStatePending`      | `<swc-icon-cloud-state-pending>`       | `@adobe/spectrum-wc-icons/swc-icon-cloud-state-pending.js`       | `Icon_CloudStatePending()`      |
| `Code`                   | `<swc-icon-code>`                      | `@adobe/spectrum-wc-icons/swc-icon-code.js`                      | `Icon_Code()`                   |
| `Collection`             | `<swc-icon-collection>`                | `@adobe/spectrum-wc-icons/swc-icon-collection.js`                | `Icon_Collection()`             |
| `Color`                  | `<swc-icon-color>`                     | `@adobe/spectrum-wc-icons/swc-icon-color.js`                     | `Icon_Color()`                  |
| `ColorFill`              | `<swc-icon-color-fill>`                | `@adobe/spectrum-wc-icons/swc-icon-color-fill.js`                | `Icon_ColorFill()`              |
| `ColorHarmony`           | `<swc-icon-color-harmony>`             | `@adobe/spectrum-wc-icons/swc-icon-color-harmony.js`             | `Icon_ColorHarmony()`           |
| `Comment`                | `<swc-icon-comment>`                   | `@adobe/spectrum-wc-icons/swc-icon-comment.js`                   | `Icon_Comment()`                |
| `CommentCheckmark`       | `<swc-icon-comment-checkmark>`         | `@adobe/spectrum-wc-icons/swc-icon-comment-checkmark.js`         | `Icon_CommentCheckmark()`       |
| `CommentHide`            | `<swc-icon-comment-hide>`              | `@adobe/spectrum-wc-icons/swc-icon-comment-hide.js`              | `Icon_CommentHide()`            |
| `CommentRemove`          | `<swc-icon-comment-remove>`            | `@adobe/spectrum-wc-icons/swc-icon-comment-remove.js`            | `Icon_CommentRemove()`          |
| `CommentShow`            | `<swc-icon-comment-show>`              | `@adobe/spectrum-wc-icons/swc-icon-comment-show.js`              | `Icon_CommentShow()`            |
| `CommentText`            | `<swc-icon-comment-text>`              | `@adobe/spectrum-wc-icons/swc-icon-comment-text.js`              | `Icon_CommentText()`            |
| `Community`              | `<swc-icon-community>`                 | `@adobe/spectrum-wc-icons/swc-icon-community.js`                 | `Icon_Community()`              |
| `Compare`                | `<swc-icon-compare>`                   | `@adobe/spectrum-wc-icons/swc-icon-compare.js`                   | `Icon_Compare()`                |
| `ContextualTaskBar`      | `<swc-icon-contextual-task-bar>`       | `@adobe/spectrum-wc-icons/swc-icon-contextual-task-bar.js`       | `Icon_ContextualTaskBar()`      |
| `Contrast`               | `<swc-icon-contrast>`                  | `@adobe/spectrum-wc-icons/swc-icon-contrast.js`                  | `Icon_Contrast()`               |
| `Copy`                   | `<swc-icon-copy>`                      | `@adobe/spectrum-wc-icons/swc-icon-copy.js`                      | `Icon_Copy()`                   |
| `CornerRadius`           | `<swc-icon-corner-radius>`             | `@adobe/spectrum-wc-icons/swc-icon-corner-radius.js`             | `Icon_CornerRadius()`           |
| `CornerRadiusBottomLeft` | `<swc-icon-corner-radius-bottom-left>` | `@adobe/spectrum-wc-icons/swc-icon-corner-radius-bottom-left.js` | `Icon_CornerRadiusBottomLeft()` |
| `CornerRadiusEach`       | `<swc-icon-corner-radius-each>`        | `@adobe/spectrum-wc-icons/swc-icon-corner-radius-each.js`        | `Icon_CornerRadiusEach()`       |
| `CornerRadiusTopLeft`    | `<swc-icon-corner-radius-top-left>`    | `@adobe/spectrum-wc-icons/swc-icon-corner-radius-top-left.js`    | `Icon_CornerRadiusTopLeft()`    |
| `CornerRadiusTopRight`   | `<swc-icon-corner-radius-top-right>`   | `@adobe/spectrum-wc-icons/swc-icon-corner-radius-top-right.js`   | `Icon_CornerRadiusTopRight()`   |
| `Crop`                   | `<swc-icon-crop>`                      | `@adobe/spectrum-wc-icons/swc-icon-crop.js`                      | `Icon_Crop()`                   |
| `CropRotate`             | `<swc-icon-crop-rotate>`               | `@adobe/spectrum-wc-icons/swc-icon-crop-rotate.js`               | `Icon_CropRotate()`             |
| `CursorClick`            | `<swc-icon-cursor-click>`              | `@adobe/spectrum-wc-icons/swc-icon-cursor-click.js`              | `Icon_CursorClick()`            |
| `Cut`                    | `<swc-icon-cut>`                       | `@adobe/spectrum-wc-icons/swc-icon-cut.js`                       | `Icon_Cut()`                    |
| `Data`                   | `<swc-icon-data>`                      | `@adobe/spectrum-wc-icons/swc-icon-data.js`                      | `Icon_Data()`                   |
| `DataAdd`                | `<swc-icon-data-add>`                  | `@adobe/spectrum-wc-icons/swc-icon-data-add.js`                  | `Icon_DataAdd()`                |
| `DataRefresh`            | `<swc-icon-data-refresh>`              | `@adobe/spectrum-wc-icons/swc-icon-data-refresh.js`              | `Icon_DataRefresh()`            |
| `DataSettings`           | `<swc-icon-data-settings>`             | `@adobe/spectrum-wc-icons/swc-icon-data-settings.js`             | `Icon_DataSettings()`           |
| `DataUpload`             | `<swc-icon-data-upload>`               | `@adobe/spectrum-wc-icons/swc-icon-data-upload.js`               | `Icon_DataUpload()`             |
| `Delete`                 | `<swc-icon-delete>`                    | `@adobe/spectrum-wc-icons/swc-icon-delete.js`                    | `Icon_Delete()`                 |
| `DeviceAll`              | `<swc-icon-device-all>`                | `@adobe/spectrum-wc-icons/swc-icon-device-all.js`                | `Icon_DeviceAll()`              |
| `DeviceDesktop`          | `<swc-icon-device-desktop>`            | `@adobe/spectrum-wc-icons/swc-icon-device-desktop.js`            | `Icon_DeviceDesktop()`          |
| `DeviceDesktopMobile`    | `<swc-icon-device-desktop-mobile>`     | `@adobe/spectrum-wc-icons/swc-icon-device-desktop-mobile.js`     | `Icon_DeviceDesktopMobile()`    |
| `DeviceLaptop`           | `<swc-icon-device-laptop>`             | `@adobe/spectrum-wc-icons/swc-icon-device-laptop.js`             | `Icon_DeviceLaptop()`           |
| `DeviceMobile`           | `<swc-icon-device-mobile>`             | `@adobe/spectrum-wc-icons/swc-icon-device-mobile.js`             | `Icon_DeviceMobile()`           |
| `DeviceMultiscreen`      | `<swc-icon-device-multiscreen>`        | `@adobe/spectrum-wc-icons/swc-icon-device-multiscreen.js`        | `Icon_DeviceMultiscreen()`      |
| `DevicePhone`            | `<swc-icon-device-phone>`              | `@adobe/spectrum-wc-icons/swc-icon-device-phone.js`              | `Icon_DevicePhone()`            |
| `DeviceTablet`           | `<swc-icon-device-tablet>`             | `@adobe/spectrum-wc-icons/swc-icon-device-tablet.js`             | `Icon_DeviceTablet()`           |
| `DirectSelect`           | `<swc-icon-direct-select>`             | `@adobe/spectrum-wc-icons/swc-icon-direct-select.js`             | `Icon_DirectSelect()`           |
| `Discover`               | `<swc-icon-discover>`                  | `@adobe/spectrum-wc-icons/swc-icon-discover.js`                  | `Icon_Discover()`               |
| `DistributeBottomEdge`   | `<swc-icon-distribute-bottom-edge>`    | `@adobe/spectrum-wc-icons/swc-icon-distribute-bottom-edge.js`    | `Icon_DistributeBottomEdge()`   |
| `DistributeLeftEdge`     | `<swc-icon-distribute-left-edge>`      | `@adobe/spectrum-wc-icons/swc-icon-distribute-left-edge.js`      | `Icon_DistributeLeftEdge()`     |
| `DistributeRightEdge`    | `<swc-icon-distribute-right-edge>`     | `@adobe/spectrum-wc-icons/swc-icon-distribute-right-edge.js`     | `Icon_DistributeRightEdge()`    |
| `DistributeTopEdge`      | `<swc-icon-distribute-top-edge>`       | `@adobe/spectrum-wc-icons/swc-icon-distribute-top-edge.js`       | `Icon_DistributeTopEdge()`      |
| `Download`               | `<swc-icon-download>`                  | `@adobe/spectrum-wc-icons/swc-icon-download.js`                  | `Icon_Download()`               |
| `Draw`                   | `<swc-icon-draw>`                      | `@adobe/spectrum-wc-icons/swc-icon-draw.js`                      | `Icon_Draw()`                   |
| `Duplicate`              | `<swc-icon-duplicate>`                 | `@adobe/spectrum-wc-icons/swc-icon-duplicate.js`                 | `Icon_Duplicate()`              |
| `Edit`                   | `<swc-icon-edit>`                      | `@adobe/spectrum-wc-icons/swc-icon-edit.js`                      | `Icon_Edit()`                   |
| `EditNo`                 | `<swc-icon-edit-no>`                   | `@adobe/spectrum-wc-icons/swc-icon-edit-no.js`                   | `Icon_EditNo()`                 |
| `Education`              | `<swc-icon-education>`                 | `@adobe/spectrum-wc-icons/swc-icon-education.js`                 | `Icon_Education()`              |
| `EffectBorder`           | `<swc-icon-effect-border>`             | `@adobe/spectrum-wc-icons/swc-icon-effect-border.js`             | `Icon_EffectBorder()`           |
| `Effects`                | `<swc-icon-effects>`                   | `@adobe/spectrum-wc-icons/swc-icon-effects.js`                   | `Icon_Effects()`                |
| `Email`                  | `<swc-icon-email>`                     | `@adobe/spectrum-wc-icons/swc-icon-email.js`                     | `Icon_Email()`                  |
| `Emoji`                  | `<swc-icon-emoji>`                     | `@adobe/spectrum-wc-icons/swc-icon-emoji.js`                     | `Icon_Emoji()`                  |
| `Enterprise`             | `<swc-icon-enterprise>`                | `@adobe/spectrum-wc-icons/swc-icon-enterprise.js`                | `Icon_Enterprise()`             |
| `Erase`                  | `<swc-icon-erase>`                     | `@adobe/spectrum-wc-icons/swc-icon-erase.js`                     | `Icon_Erase()`                  |
| `Export`                 | `<swc-icon-export>`                    | `@adobe/spectrum-wc-icons/swc-icon-export.js`                    | `Icon_Export()`                 |
| `ExportTo`               | `<swc-icon-export-to>`                 | `@adobe/spectrum-wc-icons/swc-icon-export-to.js`                 | `Icon_ExportTo()`               |
| `Exposure`               | `<swc-icon-exposure>`                  | `@adobe/spectrum-wc-icons/swc-icon-exposure.js`                  | `Icon_Exposure()`               |
| `Eyedropper`             | `<swc-icon-eyedropper>`                | `@adobe/spectrum-wc-icons/swc-icon-eyedropper.js`                | `Icon_Eyedropper()`             |
| `Feedback`               | `<swc-icon-feedback>`                  | `@adobe/spectrum-wc-icons/swc-icon-feedback.js`                  | `Icon_Feedback()`               |
| `File`                   | `<swc-icon-file>`                      | `@adobe/spectrum-wc-icons/swc-icon-file.js`                      | `Icon_File()`                   |
| `FileAdd`                | `<swc-icon-file-add>`                  | `@adobe/spectrum-wc-icons/swc-icon-file-add.js`                  | `Icon_FileAdd()`                |
| `FileConvert`            | `<swc-icon-file-convert>`              | `@adobe/spectrum-wc-icons/swc-icon-file-convert.js`              | `Icon_FileConvert()`            |
| `Files`                  | `<swc-icon-files>`                     | `@adobe/spectrum-wc-icons/swc-icon-files.js`                     | `Icon_Files()`                  |
| `FileText`               | `<swc-icon-file-text>`                 | `@adobe/spectrum-wc-icons/swc-icon-file-text.js`                 | `Icon_FileText()`               |
| `FileUser`               | `<swc-icon-file-user>`                 | `@adobe/spectrum-wc-icons/swc-icon-file-user.js`                 | `Icon_FileUser()`               |
| `Filmstrip`              | `<swc-icon-filmstrip>`                 | `@adobe/spectrum-wc-icons/swc-icon-filmstrip.js`                 | `Icon_Filmstrip()`              |
| `Filter`                 | `<swc-icon-filter>`                    | `@adobe/spectrum-wc-icons/swc-icon-filter.js`                    | `Icon_Filter()`                 |
| `Filters`                | `<swc-icon-filters>`                   | `@adobe/spectrum-wc-icons/swc-icon-filters.js`                   | `Icon_Filters()`                |
| `FindAndReplace`         | `<swc-icon-find-and-replace>`          | `@adobe/spectrum-wc-icons/swc-icon-find-and-replace.js`          | `Icon_FindAndReplace()`         |
| `Flag`                   | `<swc-icon-flag>`                      | `@adobe/spectrum-wc-icons/swc-icon-flag.js`                      | `Icon_Flag()`                   |
| `FlipHorizontal`         | `<swc-icon-flip-horizontal>`           | `@adobe/spectrum-wc-icons/swc-icon-flip-horizontal.js`           | `Icon_FlipHorizontal()`         |
| `FlipVertical`           | `<swc-icon-flip-vertical>`             | `@adobe/spectrum-wc-icons/swc-icon-flip-vertical.js`             | `Icon_FlipVertical()`           |
| `Folder`                 | `<swc-icon-folder>`                    | `@adobe/spectrum-wc-icons/swc-icon-folder.js`                    | `Icon_Folder()`                 |
| `FolderAdd`              | `<swc-icon-folder-add>`                | `@adobe/spectrum-wc-icons/swc-icon-folder-add.js`                | `Icon_FolderAdd()`              |
| `FolderBreadcrumb`       | `<swc-icon-folder-breadcrumb>`         | `@adobe/spectrum-wc-icons/swc-icon-folder-breadcrumb.js`         | `Icon_FolderBreadcrumb()`       |
| `FolderClock`            | `<swc-icon-folder-clock>`              | `@adobe/spectrum-wc-icons/swc-icon-folder-clock.js`              | `Icon_FolderClock()`            |
| `FolderMoveTo`           | `<swc-icon-folder-move-to>`            | `@adobe/spectrum-wc-icons/swc-icon-folder-move-to.js`            | `Icon_FolderMoveTo()`           |
| `FolderOpen`             | `<swc-icon-folder-open>`               | `@adobe/spectrum-wc-icons/swc-icon-folder-open.js`               | `Icon_FolderOpen()`             |
| `FolderSearch`           | `<swc-icon-folder-search>`             | `@adobe/spectrum-wc-icons/swc-icon-folder-search.js`             | `Icon_FolderSearch()`           |
| `FontPicker`             | `<swc-icon-font-picker>`               | `@adobe/spectrum-wc-icons/swc-icon-font-picker.js`               | `Icon_FontPicker()`             |
| `FullScreen`             | `<swc-icon-full-screen>`               | `@adobe/spectrum-wc-icons/swc-icon-full-screen.js`               | `Icon_FullScreen()`             |
| `FullScreenExit`         | `<swc-icon-full-screen-exit>`          | `@adobe/spectrum-wc-icons/swc-icon-full-screen-exit.js`          | `Icon_FullScreenExit()`         |
| `Gift`                   | `<swc-icon-gift>`                      | `@adobe/spectrum-wc-icons/swc-icon-gift.js`                      | `Icon_Gift()`                   |
| `GlobeGrid`              | `<swc-icon-globe-grid>`                | `@adobe/spectrum-wc-icons/swc-icon-globe-grid.js`                | `Icon_GlobeGrid()`              |
| `Gradient`               | `<swc-icon-gradient>`                  | `@adobe/spectrum-wc-icons/swc-icon-gradient.js`                  | `Icon_Gradient()`               |
| `GradientHorizontal`     | `<swc-icon-gradient-horizontal>`       | `@adobe/spectrum-wc-icons/swc-icon-gradient-horizontal.js`       | `Icon_GradientHorizontal()`     |
| `GradientRadial`         | `<swc-icon-gradient-radial>`           | `@adobe/spectrum-wc-icons/swc-icon-gradient-radial.js`           | `Icon_GradientRadial()`         |
| `GridsAndRulers`         | `<swc-icon-grids-and-rulers>`          | `@adobe/spectrum-wc-icons/swc-icon-grids-and-rulers.js`          | `Icon_GridsAndRulers()`         |
| `GridTypeDots`           | `<swc-icon-grid-type-dots>`            | `@adobe/spectrum-wc-icons/swc-icon-grid-type-dots.js`            | `Icon_GridTypeDots()`           |
| `GridTypeLines`          | `<swc-icon-grid-type-lines>`           | `@adobe/spectrum-wc-icons/swc-icon-grid-type-lines.js`           | `Icon_GridTypeLines()`          |
| `Group`                  | `<swc-icon-group>`                     | `@adobe/spectrum-wc-icons/swc-icon-group.js`                     | `Icon_Group()`                  |
| `GroupNo`                | `<swc-icon-group-no>`                  | `@adobe/spectrum-wc-icons/swc-icon-group-no.js`                  | `Icon_GroupNo()`                |
| `Hand`                   | `<swc-icon-hand>`                      | `@adobe/spectrum-wc-icons/swc-icon-hand.js`                      | `Icon_Hand()`                   |
| `Heart`                  | `<swc-icon-heart>`                     | `@adobe/spectrum-wc-icons/swc-icon-heart.js`                     | `Icon_Heart()`                  |
| `HeartFilled`            | `<swc-icon-heart-filled>`              | `@adobe/spectrum-wc-icons/swc-icon-heart-filled.js`              | `Icon_HeartFilled()`            |
| `HelpCircle`             | `<swc-icon-help-circle>`               | `@adobe/spectrum-wc-icons/swc-icon-help-circle.js`               | `Icon_HelpCircle()`             |
| `History`                | `<swc-icon-history>`                   | `@adobe/spectrum-wc-icons/swc-icon-history.js`                   | `Icon_History()`                |
| `Home`                   | `<swc-icon-home>`                      | `@adobe/spectrum-wc-icons/swc-icon-home.js`                      | `Icon_Home()`                   |
| `Image`                  | `<swc-icon-image>`                     | `@adobe/spectrum-wc-icons/swc-icon-image.js`                     | `Icon_Image()`                  |
| `ImageAdd`               | `<swc-icon-image-add>`                 | `@adobe/spectrum-wc-icons/swc-icon-image-add.js`                 | `Icon_ImageAdd()`               |
| `ImageBackgroundRemove`  | `<swc-icon-image-background-remove>`   | `@adobe/spectrum-wc-icons/swc-icon-image-background-remove.js`   | `Icon_ImageBackgroundRemove()`  |
| `Images`                 | `<swc-icon-images>`                    | `@adobe/spectrum-wc-icons/swc-icon-images.js`                    | `Icon_Images()`                 |
| `Import`                 | `<swc-icon-import>`                    | `@adobe/spectrum-wc-icons/swc-icon-import.js`                    | `Icon_Import()`                 |
| `InfoCircle`             | `<swc-icon-info-circle>`               | `@adobe/spectrum-wc-icons/swc-icon-info-circle.js`               | `Icon_InfoCircle()`             |
| `Interaction`            | `<swc-icon-interaction>`               | `@adobe/spectrum-wc-icons/swc-icon-interaction.js`               | `Icon_Interaction()`            |
| `Invert`                 | `<swc-icon-invert>`                    | `@adobe/spectrum-wc-icons/swc-icon-invert.js`                    | `Icon_Invert()`                 |
| `Invite`                 | `<swc-icon-invite>`                    | `@adobe/spectrum-wc-icons/swc-icon-invite.js`                    | `Icon_Invite()`                 |
| `Key`                    | `<swc-icon-key>`                       | `@adobe/spectrum-wc-icons/swc-icon-key.js`                       | `Icon_Key()`                    |
| `Keyboard`               | `<swc-icon-keyboard>`                  | `@adobe/spectrum-wc-icons/swc-icon-keyboard.js`                  | `Icon_Keyboard()`               |
| `LassoSelect`            | `<swc-icon-lasso-select>`              | `@adobe/spectrum-wc-icons/swc-icon-lasso-select.js`              | `Icon_LassoSelect()`            |
| `Layers`                 | `<swc-icon-layers>`                    | `@adobe/spectrum-wc-icons/swc-icon-layers.js`                    | `Icon_Layers()`                 |
| `Layout`                 | `<swc-icon-layout>`                    | `@adobe/spectrum-wc-icons/swc-icon-layout.js`                    | `Icon_Layout()`                 |
| `Leave`                  | `<swc-icon-leave>`                     | `@adobe/spectrum-wc-icons/swc-icon-leave.js`                     | `Icon_Leave()`                  |
| `Lightbulb`              | `<swc-icon-lightbulb>`                 | `@adobe/spectrum-wc-icons/swc-icon-lightbulb.js`                 | `Icon_Lightbulb()`              |
| `Lighten`                | `<swc-icon-lighten>`                   | `@adobe/spectrum-wc-icons/swc-icon-lighten.js`                   | `Icon_Lighten()`                |
| `Line`                   | `<swc-icon-line>`                      | `@adobe/spectrum-wc-icons/swc-icon-line.js`                      | `Icon_Line()`                   |
| `LineHeight`             | `<swc-icon-line-height>`               | `@adobe/spectrum-wc-icons/swc-icon-line-height.js`               | `Icon_LineHeight()`             |
| `Link`                   | `<swc-icon-link>`                      | `@adobe/spectrum-wc-icons/swc-icon-link.js`                      | `Icon_Link()`                   |
| `LinkVertical`           | `<swc-icon-link-vertical>`             | `@adobe/spectrum-wc-icons/swc-icon-link-vertical.js`             | `Icon_LinkVertical()`           |
| `ListBulleted`           | `<swc-icon-list-bulleted>`             | `@adobe/spectrum-wc-icons/swc-icon-list-bulleted.js`             | `Icon_ListBulleted()`           |
| `ListMultiSelect`        | `<swc-icon-list-multi-select>`         | `@adobe/spectrum-wc-icons/swc-icon-list-multi-select.js`         | `Icon_ListMultiSelect()`        |
| `ListNumbered`           | `<swc-icon-list-numbered>`             | `@adobe/spectrum-wc-icons/swc-icon-list-numbered.js`             | `Icon_ListNumbered()`           |
| `Location`               | `<swc-icon-location>`                  | `@adobe/spectrum-wc-icons/swc-icon-location.js`                  | `Icon_Location()`               |
| `Lock`                   | `<swc-icon-lock>`                      | `@adobe/spectrum-wc-icons/swc-icon-lock.js`                      | `Icon_Lock()`                   |
| `LockOpen`               | `<swc-icon-lock-open>`                 | `@adobe/spectrum-wc-icons/swc-icon-lock-open.js`                 | `Icon_LockOpen()`               |
| `Logo`                   | `<swc-icon-logo>`                      | `@adobe/spectrum-wc-icons/swc-icon-logo.js`                      | `Icon_Logo()`                   |
| `MagicWand`              | `<swc-icon-magic-wand>`                | `@adobe/spectrum-wc-icons/swc-icon-magic-wand.js`                | `Icon_MagicWand()`              |
| `Market`                 | `<swc-icon-market>`                    | `@adobe/spectrum-wc-icons/swc-icon-market.js`                    | `Icon_Market()`                 |
| `Mask`                   | `<swc-icon-mask>`                      | `@adobe/spectrum-wc-icons/swc-icon-mask.js`                      | `Icon_Mask()`                   |
| `MaskDisable`            | `<swc-icon-mask-disable>`              | `@adobe/spectrum-wc-icons/swc-icon-mask-disable.js`              | `Icon_MaskDisable()`            |
| `Maximize`               | `<swc-icon-maximize>`                  | `@adobe/spectrum-wc-icons/swc-icon-maximize.js`                  | `Icon_Maximize()`               |
| `MediaOffline`           | `<swc-icon-media-offline>`             | `@adobe/spectrum-wc-icons/swc-icon-media-offline.js`             | `Icon_MediaOffline()`           |
| `Mention`                | `<swc-icon-mention>`                   | `@adobe/spectrum-wc-icons/swc-icon-mention.js`                   | `Icon_Mention()`                |
| `MenuHamburger`          | `<swc-icon-menu-hamburger>`            | `@adobe/spectrum-wc-icons/swc-icon-menu-hamburger.js`            | `Icon_MenuHamburger()`          |
| `Microphone`             | `<swc-icon-microphone>`                | `@adobe/spectrum-wc-icons/swc-icon-microphone.js`                | `Icon_Microphone()`             |
| `MicrophoneOff`          | `<swc-icon-microphone-off>`            | `@adobe/spectrum-wc-icons/swc-icon-microphone-off.js`            | `Icon_MicrophoneOff()`          |
| `Minimize`               | `<swc-icon-minimize>`                  | `@adobe/spectrum-wc-icons/swc-icon-minimize.js`                  | `Icon_Minimize()`               |
| `More`                   | `<swc-icon-more>`                      | `@adobe/spectrum-wc-icons/swc-icon-more.js`                      | `Icon_More()`                   |
| `MoreVertical`           | `<swc-icon-more-vertical>`             | `@adobe/spectrum-wc-icons/swc-icon-more-vertical.js`             | `Icon_MoreVertical()`           |
| `Move`                   | `<swc-icon-move>`                      | `@adobe/spectrum-wc-icons/swc-icon-move.js`                      | `Icon_Move()`                   |
| `MovieCamera`            | `<swc-icon-movie-camera>`              | `@adobe/spectrum-wc-icons/swc-icon-movie-camera.js`              | `Icon_MovieCamera()`            |
| `MusicNote`              | `<swc-icon-music-note>`                | `@adobe/spectrum-wc-icons/swc-icon-music-note.js`                | `Icon_MusicNote()`              |
| `NamingOrder`            | `<swc-icon-naming-order>`              | `@adobe/spectrum-wc-icons/swc-icon-naming-order.js`              | `Icon_NamingOrder()`            |
| `New`                    | `<swc-icon-new>`                       | `@adobe/spectrum-wc-icons/swc-icon-new.js`                       | `Icon_New()`                    |
| `Nudge`                  | `<swc-icon-nudge>`                     | `@adobe/spectrum-wc-icons/swc-icon-nudge.js`                     | `Icon_Nudge()`                  |
| `OpenIn`                 | `<swc-icon-open-in>`                   | `@adobe/spectrum-wc-icons/swc-icon-open-in.js`                   | `Icon_OpenIn()`                 |
| `Order`                  | `<swc-icon-order>`                     | `@adobe/spectrum-wc-icons/swc-icon-order.js`                     | `Icon_Order()`                  |
| `OrderBottom`            | `<swc-icon-order-bottom>`              | `@adobe/spectrum-wc-icons/swc-icon-order-bottom.js`              | `Icon_OrderBottom()`            |
| `OrderOneDown`           | `<swc-icon-order-one-down>`            | `@adobe/spectrum-wc-icons/swc-icon-order-one-down.js`            | `Icon_OrderOneDown()`           |
| `OrderOneUp`             | `<swc-icon-order-one-up>`              | `@adobe/spectrum-wc-icons/swc-icon-order-one-up.js`              | `Icon_OrderOneUp()`             |
| `OrderTop`               | `<swc-icon-order-top>`                 | `@adobe/spectrum-wc-icons/swc-icon-order-top.js`                 | `Icon_OrderTop()`               |
| `OrientationLandscape`   | `<swc-icon-orientation-landscape>`     | `@adobe/spectrum-wc-icons/swc-icon-orientation-landscape.js`     | `Icon_OrientationLandscape()`   |
| `OrientationPortrait`    | `<swc-icon-orientation-portrait>`      | `@adobe/spectrum-wc-icons/swc-icon-orientation-portrait.js`      | `Icon_OrientationPortrait()`    |
| `PanelCollapse`          | `<swc-icon-panel-collapse>`            | `@adobe/spectrum-wc-icons/swc-icon-panel-collapse.js`            | `Icon_PanelCollapse()`          |
| `PanelExpand`            | `<swc-icon-panel-expand>`              | `@adobe/spectrum-wc-icons/swc-icon-panel-expand.js`              | `Icon_PanelExpand()`            |
| `PanelRightCollapse`     | `<swc-icon-panel-right-collapse>`      | `@adobe/spectrum-wc-icons/swc-icon-panel-right-collapse.js`      | `Icon_PanelRightCollapse()`     |
| `PanelRightExpand`       | `<swc-icon-panel-right-expand>`        | `@adobe/spectrum-wc-icons/swc-icon-panel-right-expand.js`        | `Icon_PanelRightExpand()`       |
| `Paste`                  | `<swc-icon-paste>`                     | `@adobe/spectrum-wc-icons/swc-icon-paste.js`                     | `Icon_Paste()`                  |
| `Path`                   | `<swc-icon-path>`                      | `@adobe/spectrum-wc-icons/swc-icon-path.js`                      | `Icon_Path()`                   |
| `Pattern`                | `<swc-icon-pattern>`                   | `@adobe/spectrum-wc-icons/swc-icon-pattern.js`                   | `Icon_Pattern()`                |
| `Pause`                  | `<swc-icon-pause>`                     | `@adobe/spectrum-wc-icons/swc-icon-pause.js`                     | `Icon_Pause()`                  |
| `PauseCircle`            | `<swc-icon-pause-circle>`              | `@adobe/spectrum-wc-icons/swc-icon-pause-circle.js`              | `Icon_PauseCircle()`            |
| `PenBrush`               | `<swc-icon-pen-brush>`                 | `@adobe/spectrum-wc-icons/swc-icon-pen-brush.js`                 | `Icon_PenBrush()`               |
| `People`                 | `<swc-icon-people>`                    | `@adobe/spectrum-wc-icons/swc-icon-people.js`                    | `Icon_People()`                 |
| `PeopleGroup`            | `<swc-icon-people-group>`              | `@adobe/spectrum-wc-icons/swc-icon-people-group.js`              | `Icon_PeopleGroup()`            |
| `Percentage`             | `<swc-icon-percentage>`                | `@adobe/spectrum-wc-icons/swc-icon-percentage.js`                | `Icon_Percentage()`             |
| `PinOff`                 | `<swc-icon-pin-off>`                   | `@adobe/spectrum-wc-icons/swc-icon-pin-off.js`                   | `Icon_PinOff()`                 |
| `PinOn`                  | `<swc-icon-pin-on>`                    | `@adobe/spectrum-wc-icons/swc-icon-pin-on.js`                    | `Icon_PinOn()`                  |
| `Play`                   | `<swc-icon-play>`                      | `@adobe/spectrum-wc-icons/swc-icon-play.js`                      | `Icon_Play()`                   |
| `Plugin`                 | `<swc-icon-plugin>`                    | `@adobe/spectrum-wc-icons/swc-icon-plugin.js`                    | `Icon_Plugin()`                 |
| `PluginGear`             | `<swc-icon-plugin-gear>`               | `@adobe/spectrum-wc-icons/swc-icon-plugin-gear.js`               | `Icon_PluginGear()`             |
| `Polygon3`               | `<swc-icon-polygon3>`                  | `@adobe/spectrum-wc-icons/swc-icon-polygon3.js`                  | `Icon_Polygon3()`               |
| `Polygon4`               | `<swc-icon-polygon4>`                  | `@adobe/spectrum-wc-icons/swc-icon-polygon4.js`                  | `Icon_Polygon4()`               |
| `Polygon5`               | `<swc-icon-polygon5>`                  | `@adobe/spectrum-wc-icons/swc-icon-polygon5.js`                  | `Icon_Polygon5()`               |
| `Polygon6`               | `<swc-icon-polygon6>`                  | `@adobe/spectrum-wc-icons/swc-icon-polygon6.js`                  | `Icon_Polygon6()`               |
| `PremiumIcon`            | `<swc-icon-premium-icon>`              | `@adobe/spectrum-wc-icons/swc-icon-premium-icon.js`              | `Icon_PremiumIcon()`            |
| `Preview`                | `<swc-icon-preview>`                   | `@adobe/spectrum-wc-icons/swc-icon-preview.js`                   | `Icon_Preview()`                |
| `Print`                  | `<swc-icon-print>`                     | `@adobe/spectrum-wc-icons/swc-icon-print.js`                     | `Icon_Print()`                  |
| `Project`                | `<swc-icon-project>`                   | `@adobe/spectrum-wc-icons/swc-icon-project.js`                   | `Icon_Project()`                |
| `ProjectAddInto`         | `<swc-icon-project-add-into>`          | `@adobe/spectrum-wc-icons/swc-icon-project-add-into.js`          | `Icon_ProjectAddInto()`         |
| `ProjectCreate`          | `<swc-icon-project-create>`            | `@adobe/spectrum-wc-icons/swc-icon-project-create.js`            | `Icon_ProjectCreate()`          |
| `Promote`                | `<swc-icon-promote>`                   | `@adobe/spectrum-wc-icons/swc-icon-promote.js`                   | `Icon_Promote()`                |
| `Prompt`                 | `<swc-icon-prompt>`                    | `@adobe/spectrum-wc-icons/swc-icon-prompt.js`                    | `Icon_Prompt()`                 |
| `Properties`             | `<swc-icon-properties>`                | `@adobe/spectrum-wc-icons/swc-icon-properties.js`                | `Icon_Properties()`             |
| `Prototyping`            | `<swc-icon-prototyping>`               | `@adobe/spectrum-wc-icons/swc-icon-prototyping.js`               | `Icon_Prototyping()`            |
| `Publish`                | `<swc-icon-publish>`                   | `@adobe/spectrum-wc-icons/swc-icon-publish.js`                   | `Icon_Publish()`                |
| `PublishNo`              | `<swc-icon-publish-no>`                | `@adobe/spectrum-wc-icons/swc-icon-publish-no.js`                | `Icon_PublishNo()`              |
| `RadioButton`            | `<swc-icon-radio-button>`              | `@adobe/spectrum-wc-icons/swc-icon-radio-button.js`              | `Icon_RadioButton()`            |
| `RectangleHoriz`         | `<swc-icon-rectangle-horiz>`           | `@adobe/spectrum-wc-icons/swc-icon-rectangle-horiz.js`           | `Icon_RectangleHoriz()`         |
| `Redo`                   | `<swc-icon-redo>`                      | `@adobe/spectrum-wc-icons/swc-icon-redo.js`                      | `Icon_Redo()`                   |
| `Refresh`                | `<swc-icon-refresh>`                   | `@adobe/spectrum-wc-icons/swc-icon-refresh.js`                   | `Icon_Refresh()`                |
| `RemoveCircle`           | `<swc-icon-remove-circle>`             | `@adobe/spectrum-wc-icons/swc-icon-remove-circle.js`             | `Icon_RemoveCircle()`           |
| `Rename`                 | `<swc-icon-rename>`                    | `@adobe/spectrum-wc-icons/swc-icon-rename.js`                    | `Icon_Rename()`                 |
| `Replace`                | `<swc-icon-replace>`                   | `@adobe/spectrum-wc-icons/swc-icon-replace.js`                   | `Icon_Replace()`                |
| `ReportAbuse`            | `<swc-icon-report-abuse>`              | `@adobe/spectrum-wc-icons/swc-icon-report-abuse.js`              | `Icon_ReportAbuse()`            |
| `Resize`                 | `<swc-icon-resize>`                    | `@adobe/spectrum-wc-icons/swc-icon-resize.js`                    | `Icon_Resize()`                 |
| `Revert`                 | `<swc-icon-revert>`                    | `@adobe/spectrum-wc-icons/swc-icon-revert.js`                    | `Icon_Revert()`                 |
| `ReviewLink`             | `<swc-icon-review-link>`               | `@adobe/spectrum-wc-icons/swc-icon-review-link.js`               | `Icon_ReviewLink()`             |
| `Ribbon`                 | `<swc-icon-ribbon>`                    | `@adobe/spectrum-wc-icons/swc-icon-ribbon.js`                    | `Icon_Ribbon()`                 |
| `RocketQuickActions`     | `<swc-icon-rocket-quick-actions>`      | `@adobe/spectrum-wc-icons/swc-icon-rocket-quick-actions.js`      | `Icon_RocketQuickActions()`     |
| `RotateCCW`              | `<swc-icon-rotate-ccw>`                | `@adobe/spectrum-wc-icons/swc-icon-rotate-ccw.js`                | `Icon_RotateCCW()`              |
| `RotateCW`               | `<swc-icon-rotate-cw>`                 | `@adobe/spectrum-wc-icons/swc-icon-rotate-cw.js`                 | `Icon_RotateCW()`               |
| `RotateOrientation`      | `<swc-icon-rotate-orientation>`        | `@adobe/spectrum-wc-icons/swc-icon-rotate-orientation.js`        | `Icon_RotateOrientation()`      |
| `Ruler`                  | `<swc-icon-ruler>`                     | `@adobe/spectrum-wc-icons/swc-icon-ruler.js`                     | `Icon_Ruler()`                  |
| `Saturation`             | `<swc-icon-saturation>`                | `@adobe/spectrum-wc-icons/swc-icon-saturation.js`                | `Icon_Saturation()`             |
| `SaveFloppy`             | `<swc-icon-save-floppy>`               | `@adobe/spectrum-wc-icons/swc-icon-save-floppy.js`               | `Icon_SaveFloppy()`             |
| `Search`                 | `<swc-icon-search>`                    | `@adobe/spectrum-wc-icons/swc-icon-search.js`                    | `Icon_Search()`                 |
| `Select`                 | `<swc-icon-select>`                    | `@adobe/spectrum-wc-icons/swc-icon-select.js`                    | `Icon_Select()`                 |
| `SelectAllItems`         | `<swc-icon-select-all-items>`          | `@adobe/spectrum-wc-icons/swc-icon-select-all-items.js`          | `Icon_SelectAllItems()`         |
| `SelectAndMove`          | `<swc-icon-select-and-move>`           | `@adobe/spectrum-wc-icons/swc-icon-select-and-move.js`           | `Icon_SelectAndMove()`          |
| `SelectMulti`            | `<swc-icon-select-multi>`              | `@adobe/spectrum-wc-icons/swc-icon-select-multi.js`              | `Icon_SelectMulti()`            |
| `SelectNo`               | `<swc-icon-select-no>`                 | `@adobe/spectrum-wc-icons/swc-icon-select-no.js`                 | `Icon_SelectNo()`               |
| `SelectNone`             | `<swc-icon-select-none>`               | `@adobe/spectrum-wc-icons/swc-icon-select-none.js`               | `Icon_SelectNone()`             |
| `SelectRectangle`        | `<swc-icon-select-rectangle>`          | `@adobe/spectrum-wc-icons/swc-icon-select-rectangle.js`          | `Icon_SelectRectangle()`        |
| `Send`                   | `<swc-icon-send>`                      | `@adobe/spectrum-wc-icons/swc-icon-send.js`                      | `Icon_Send()`                   |
| `Settings`               | `<swc-icon-settings>`                  | `@adobe/spectrum-wc-icons/swc-icon-settings.js`                  | `Icon_Settings()`               |
| `Shapes`                 | `<swc-icon-shapes>`                    | `@adobe/spectrum-wc-icons/swc-icon-shapes.js`                    | `Icon_Shapes()`                 |
| `Share`                  | `<swc-icon-share>`                     | `@adobe/spectrum-wc-icons/swc-icon-share.js`                     | `Icon_Share()`                  |
| `ShareAndroid`           | `<swc-icon-share-android>`             | `@adobe/spectrum-wc-icons/swc-icon-share-android.js`             | `Icon_ShareAndroid()`           |
| `ShoppingCart`           | `<swc-icon-shopping-cart>`             | `@adobe/spectrum-wc-icons/swc-icon-shopping-cart.js`             | `Icon_ShoppingCart()`           |
| `Shuffle`                | `<swc-icon-shuffle>`                   | `@adobe/spectrum-wc-icons/swc-icon-shuffle.js`                   | `Icon_Shuffle()`                |
| `Similar`                | `<swc-icon-similar>`                   | `@adobe/spectrum-wc-icons/swc-icon-similar.js`                   | `Icon_Similar()`                |
| `Slideshow`              | `<swc-icon-slideshow>`                 | `@adobe/spectrum-wc-icons/swc-icon-slideshow.js`                 | `Icon_Slideshow()`              |
| `SlowConnectionCircle`   | `<swc-icon-slow-connection-circle>`    | `@adobe/spectrum-wc-icons/swc-icon-slow-connection-circle.js`    | `Icon_SlowConnectionCircle()`   |
| `SocialNetwork`          | `<swc-icon-social-network>`            | `@adobe/spectrum-wc-icons/swc-icon-social-network.js`            | `Icon_SocialNetwork()`          |
| `Sort`                   | `<swc-icon-sort>`                      | `@adobe/spectrum-wc-icons/swc-icon-sort.js`                      | `Icon_Sort()`                   |
| `SortDown`               | `<swc-icon-sort-down>`                 | `@adobe/spectrum-wc-icons/swc-icon-sort-down.js`                 | `Icon_SortDown()`               |
| `SortUp`                 | `<swc-icon-sort-up>`                   | `@adobe/spectrum-wc-icons/swc-icon-sort-up.js`                   | `Icon_SortUp()`                 |
| `SpeedFast`              | `<swc-icon-speed-fast>`                | `@adobe/spectrum-wc-icons/swc-icon-speed-fast.js`                | `Icon_SpeedFast()`              |
| `StampClone`             | `<swc-icon-stamp-clone>`               | `@adobe/spectrum-wc-icons/swc-icon-stamp-clone.js`               | `Icon_StampClone()`             |
| `Star`                   | `<swc-icon-star>`                      | `@adobe/spectrum-wc-icons/swc-icon-star.js`                      | `Icon_Star()`                   |
| `StarFilled`             | `<swc-icon-star-filled>`               | `@adobe/spectrum-wc-icons/swc-icon-star-filled.js`               | `Icon_StarFilled()`             |
| `StepBackward`           | `<swc-icon-step-backward>`             | `@adobe/spectrum-wc-icons/swc-icon-step-backward.js`             | `Icon_StepBackward()`           |
| `StepForward`            | `<swc-icon-step-forward>`              | `@adobe/spectrum-wc-icons/swc-icon-step-forward.js`              | `Icon_StepForward()`            |
| `StickyNote`             | `<swc-icon-sticky-note>`               | `@adobe/spectrum-wc-icons/swc-icon-sticky-note.js`               | `Icon_StickyNote()`             |
| `StopProcessing`         | `<swc-icon-stop-processing>`           | `@adobe/spectrum-wc-icons/swc-icon-stop-processing.js`           | `Icon_StopProcessing()`         |
| `StrokeDotted`           | `<swc-icon-stroke-dotted>`             | `@adobe/spectrum-wc-icons/swc-icon-stroke-dotted.js`             | `Icon_StrokeDotted()`           |
| `StrokeSolid`            | `<swc-icon-stroke-solid>`              | `@adobe/spectrum-wc-icons/swc-icon-stroke-solid.js`              | `Icon_StrokeSolid()`            |
| `StrokeWidth`            | `<swc-icon-stroke-width>`              | `@adobe/spectrum-wc-icons/swc-icon-stroke-width.js`              | `Icon_StrokeWidth()`            |
| `Switch`                 | `<swc-icon-switch>`                    | `@adobe/spectrum-wc-icons/swc-icon-switch.js`                    | `Icon_Switch()`                 |
| `SwitchVertical`         | `<swc-icon-switch-vertical>`           | `@adobe/spectrum-wc-icons/swc-icon-switch-vertical.js`           | `Icon_SwitchVertical()`         |
| `Table`                  | `<swc-icon-table>`                     | `@adobe/spectrum-wc-icons/swc-icon-table.js`                     | `Icon_Table()`                  |
| `Tag`                    | `<swc-icon-tag>`                       | `@adobe/spectrum-wc-icons/swc-icon-tag.js`                       | `Icon_Tag()`                    |
| `TagBold`                | `<swc-icon-tag-bold>`                  | `@adobe/spectrum-wc-icons/swc-icon-tag-bold.js`                  | `Icon_TagBold()`                |
| `TagItalic`              | `<swc-icon-tag-italic>`                | `@adobe/spectrum-wc-icons/swc-icon-tag-italic.js`                | `Icon_TagItalic()`              |
| `TagStrikeThrough`       | `<swc-icon-tag-strike-through>`        | `@adobe/spectrum-wc-icons/swc-icon-tag-strike-through.js`        | `Icon_TagStrikeThrough()`       |
| `TagUnderline`           | `<swc-icon-tag-underline>`             | `@adobe/spectrum-wc-icons/swc-icon-tag-underline.js`             | `Icon_TagUnderline()`           |
| `Target`                 | `<swc-icon-target>`                    | `@adobe/spectrum-wc-icons/swc-icon-target.js`                    | `Icon_Target()`                 |
| `Temperature`            | `<swc-icon-temperature>`               | `@adobe/spectrum-wc-icons/swc-icon-temperature.js`               | `Icon_Temperature()`            |
| `Template`               | `<swc-icon-template>`                  | `@adobe/spectrum-wc-icons/swc-icon-template.js`                  | `Icon_Template()`               |
| `Text`                   | `<swc-icon-text>`                      | `@adobe/spectrum-wc-icons/swc-icon-text.js`                      | `Icon_Text()`                   |
| `TextAdd`                | `<swc-icon-text-add>`                  | `@adobe/spectrum-wc-icons/swc-icon-text-add.js`                  | `Icon_TextAdd()`                |
| `TextAlignCenter`        | `<swc-icon-text-align-center>`         | `@adobe/spectrum-wc-icons/swc-icon-text-align-center.js`         | `Icon_TextAlignCenter()`        |
| `TextAlignJustify`       | `<swc-icon-text-align-justify>`        | `@adobe/spectrum-wc-icons/swc-icon-text-align-justify.js`        | `Icon_TextAlignJustify()`       |
| `TextAlignLeft`          | `<swc-icon-text-align-left>`           | `@adobe/spectrum-wc-icons/swc-icon-text-align-left.js`           | `Icon_TextAlignLeft()`          |
| `TextAlignRight`         | `<swc-icon-text-align-right>`          | `@adobe/spectrum-wc-icons/swc-icon-text-align-right.js`          | `Icon_TextAlignRight()`         |
| `TextBold`               | `<swc-icon-text-bold>`                 | `@adobe/spectrum-wc-icons/swc-icon-text-bold.js`                 | `Icon_TextBold()`               |
| `TextCapsAll`            | `<swc-icon-text-caps-all>`             | `@adobe/spectrum-wc-icons/swc-icon-text-caps-all.js`             | `Icon_TextCapsAll()`            |
| `TextCapsSmall`          | `<swc-icon-text-caps-small>`           | `@adobe/spectrum-wc-icons/swc-icon-text-caps-small.js`           | `Icon_TextCapsSmall()`          |
| `TextHighlight`          | `<swc-icon-text-highlight>`            | `@adobe/spectrum-wc-icons/swc-icon-text-highlight.js`            | `Icon_TextHighlight()`          |
| `TextIncrease`           | `<swc-icon-text-increase>`             | `@adobe/spectrum-wc-icons/swc-icon-text-increase.js`             | `Icon_TextIncrease()`           |
| `TextItalic`             | `<swc-icon-text-italic>`               | `@adobe/spectrum-wc-icons/swc-icon-text-italic.js`               | `Icon_TextItalic()`             |
| `TextNumbers`            | `<swc-icon-text-numbers>`              | `@adobe/spectrum-wc-icons/swc-icon-text-numbers.js`              | `Icon_TextNumbers()`            |
| `TextParagraph`          | `<swc-icon-text-paragraph>`            | `@adobe/spectrum-wc-icons/swc-icon-text-paragraph.js`            | `Icon_TextParagraph()`          |
| `TextReplaceComment`     | `<swc-icon-text-replace-comment>`      | `@adobe/spectrum-wc-icons/swc-icon-text-replace-comment.js`      | `Icon_TextReplaceComment()`     |
| `TextSize`               | `<swc-icon-text-size>`                 | `@adobe/spectrum-wc-icons/swc-icon-text-size.js`                 | `Icon_TextSize()`               |
| `TextStrikeThrough`      | `<swc-icon-text-strike-through>`       | `@adobe/spectrum-wc-icons/swc-icon-text-strike-through.js`       | `Icon_TextStrikeThrough()`      |
| `TextSubscript`          | `<swc-icon-text-subscript>`            | `@adobe/spectrum-wc-icons/swc-icon-text-subscript.js`            | `Icon_TextSubscript()`          |
| `TextSuperscript`        | `<swc-icon-text-superscript>`          | `@adobe/spectrum-wc-icons/swc-icon-text-superscript.js`          | `Icon_TextSuperscript()`        |
| `TextUnderline`          | `<swc-icon-text-underline>`            | `@adobe/spectrum-wc-icons/swc-icon-text-underline.js`            | `Icon_TextUnderline()`          |
| `ThumbDown`              | `<swc-icon-thumb-down>`                | `@adobe/spectrum-wc-icons/swc-icon-thumb-down.js`                | `Icon_ThumbDown()`              |
| `ThumbUp`                | `<swc-icon-thumb-up>`                  | `@adobe/spectrum-wc-icons/swc-icon-thumb-up.js`                  | `Icon_ThumbUp()`                |
| `Toggle`                 | `<swc-icon-toggle>`                    | `@adobe/spectrum-wc-icons/swc-icon-toggle.js`                    | `Icon_Toggle()`                 |
| `Tools`                  | `<swc-icon-tools>`                     | `@adobe/spectrum-wc-icons/swc-icon-tools.js`                     | `Icon_Tools()`                  |
| `Transcript`             | `<swc-icon-transcript>`                | `@adobe/spectrum-wc-icons/swc-icon-transcript.js`                | `Icon_Transcript()`             |
| `TransformDistort`       | `<swc-icon-transform-distort>`         | `@adobe/spectrum-wc-icons/swc-icon-transform-distort.js`         | `Icon_TransformDistort()`       |
| `TransformGeneric`       | `<swc-icon-transform-generic>`         | `@adobe/spectrum-wc-icons/swc-icon-transform-generic.js`         | `Icon_TransformGeneric()`       |
| `TransformPerspective`   | `<swc-icon-transform-perspective>`     | `@adobe/spectrum-wc-icons/swc-icon-transform-perspective.js`     | `Icon_TransformPerspective()`   |
| `TransformSkew`          | `<swc-icon-transform-skew>`            | `@adobe/spectrum-wc-icons/swc-icon-transform-skew.js`            | `Icon_TransformSkew()`          |
| `TransformWarp`          | `<swc-icon-transform-warp>`            | `@adobe/spectrum-wc-icons/swc-icon-transform-warp.js`            | `Icon_TransformWarp()`          |
| `Translate`              | `<swc-icon-translate>`                 | `@adobe/spectrum-wc-icons/swc-icon-translate.js`                 | `Icon_Translate()`              |
| `Tutorials`              | `<swc-icon-tutorials>`                 | `@adobe/spectrum-wc-icons/swc-icon-tutorials.js`                 | `Icon_Tutorials()`              |
| `Undo`                   | `<swc-icon-undo>`                      | `@adobe/spectrum-wc-icons/swc-icon-undo.js`                      | `Icon_Undo()`                   |
| `UnLink`                 | `<swc-icon-un-link>`                   | `@adobe/spectrum-wc-icons/swc-icon-un-link.js`                   | `Icon_UnLink()`                 |
| `UnlinkHoriz`            | `<swc-icon-unlink-horiz>`              | `@adobe/spectrum-wc-icons/swc-icon-unlink-horiz.js`              | `Icon_UnlinkHoriz()`            |
| `UnlinkVertical`         | `<swc-icon-unlink-vertical>`           | `@adobe/spectrum-wc-icons/swc-icon-unlink-vertical.js`           | `Icon_UnlinkVertical()`         |
| `Upload`                 | `<swc-icon-upload>`                    | `@adobe/spectrum-wc-icons/swc-icon-upload.js`                    | `Icon_Upload()`                 |
| `UploadToCloud`          | `<swc-icon-upload-to-cloud>`           | `@adobe/spectrum-wc-icons/swc-icon-upload-to-cloud.js`           | `Icon_UploadToCloud()`          |
| `User`                   | `<swc-icon-user>`                      | `@adobe/spectrum-wc-icons/swc-icon-user.js`                      | `Icon_User()`                   |
| `UserAdd`                | `<swc-icon-user-add>`                  | `@adobe/spectrum-wc-icons/swc-icon-user-add.js`                  | `Icon_UserAdd()`                |
| `UserAvatar`             | `<swc-icon-user-avatar>`               | `@adobe/spectrum-wc-icons/swc-icon-user-avatar.js`               | `Icon_UserAvatar()`             |
| `UserAvatarCursor`       | `<swc-icon-user-avatar-cursor>`        | `@adobe/spectrum-wc-icons/swc-icon-user-avatar-cursor.js`        | `Icon_UserAvatarCursor()`       |
| `UserEdit`               | `<swc-icon-user-edit>`                 | `@adobe/spectrum-wc-icons/swc-icon-user-edit.js`                 | `Icon_UserEdit()`               |
| `UserFollowing`          | `<swc-icon-user-following>`            | `@adobe/spectrum-wc-icons/swc-icon-user-following.js`            | `Icon_UserFollowing()`          |
| `UserGroup`              | `<swc-icon-user-group>`                | `@adobe/spectrum-wc-icons/swc-icon-user-group.js`                | `Icon_UserGroup()`              |
| `UserLock`               | `<swc-icon-user-lock>`                 | `@adobe/spectrum-wc-icons/swc-icon-user-lock.js`                 | `Icon_UserLock()`               |
| `UserSettings`           | `<swc-icon-user-settings>`             | `@adobe/spectrum-wc-icons/swc-icon-user-settings.js`             | `Icon_UserSettings()`           |
| `UsersLock`              | `<swc-icon-users-lock>`                | `@adobe/spectrum-wc-icons/swc-icon-users-lock.js`                | `Icon_UsersLock()`              |
| `VectorDraw`             | `<swc-icon-vector-draw>`               | `@adobe/spectrum-wc-icons/swc-icon-vector-draw.js`               | `Icon_VectorDraw()`             |
| `Video`                  | `<swc-icon-video>`                     | `@adobe/spectrum-wc-icons/swc-icon-video.js`                     | `Icon_Video()`                  |
| `ViewGrid`               | `<swc-icon-view-grid>`                 | `@adobe/spectrum-wc-icons/swc-icon-view-grid.js`                 | `Icon_ViewGrid()`               |
| `ViewGridFluid`          | `<swc-icon-view-grid-fluid>`           | `@adobe/spectrum-wc-icons/swc-icon-view-grid-fluid.js`           | `Icon_ViewGridFluid()`          |
| `ViewList`               | `<swc-icon-view-list>`                 | `@adobe/spectrum-wc-icons/swc-icon-view-list.js`                 | `Icon_ViewList()`               |
| `ViewTransparency`       | `<swc-icon-view-transparency>`         | `@adobe/spectrum-wc-icons/swc-icon-view-transparency.js`         | `Icon_ViewTransparency()`       |
| `Visibility`             | `<swc-icon-visibility>`                | `@adobe/spectrum-wc-icons/swc-icon-visibility.js`                | `Icon_Visibility()`             |
| `VisibilityOff`          | `<swc-icon-visibility-off>`            | `@adobe/spectrum-wc-icons/swc-icon-visibility-off.js`            | `Icon_VisibilityOff()`          |
| `VolumeOff`              | `<swc-icon-volume-off>`                | `@adobe/spectrum-wc-icons/swc-icon-volume-off.js`                | `Icon_VolumeOff()`              |
| `VolumeOne`              | `<swc-icon-volume-one>`                | `@adobe/spectrum-wc-icons/swc-icon-volume-one.js`                | `Icon_VolumeOne()`              |
| `VolumeTwo`              | `<swc-icon-volume-two>`                | `@adobe/spectrum-wc-icons/swc-icon-volume-two.js`                | `Icon_VolumeTwo()`              |
| `Wallet`                 | `<swc-icon-wallet>`                    | `@adobe/spectrum-wc-icons/swc-icon-wallet.js`                    | `Icon_Wallet()`                 |
| `WebNavBar`              | `<swc-icon-web-nav-bar>`               | `@adobe/spectrum-wc-icons/swc-icon-web-nav-bar.js`               | `Icon_WebNavBar()`              |
| `WebPage`                | `<swc-icon-web-page>`                  | `@adobe/spectrum-wc-icons/swc-icon-web-page.js`                  | `Icon_WebPage()`                |
| `ZoomFitToHeight`        | `<swc-icon-zoom-fit-to-height>`        | `@adobe/spectrum-wc-icons/swc-icon-zoom-fit-to-height.js`        | `Icon_ZoomFitToHeight()`        |
| `ZoomFitToScreen`        | `<swc-icon-zoom-fit-to-screen>`        | `@adobe/spectrum-wc-icons/swc-icon-zoom-fit-to-screen.js`        | `Icon_ZoomFitToScreen()`        |
| `ZoomFitToWidth`         | `<swc-icon-zoom-fit-to-width>`         | `@adobe/spectrum-wc-icons/swc-icon-zoom-fit-to-width.js`         | `Icon_ZoomFitToWidth()`         |
| `ZoomIn`                 | `<swc-icon-zoom-in>`                   | `@adobe/spectrum-wc-icons/swc-icon-zoom-in.js`                   | `Icon_ZoomIn()`                 |
| `ZoomOut`                | `<swc-icon-zoom-out>`                  | `@adobe/spectrum-wc-icons/swc-icon-zoom-out.js`                  | `Icon_ZoomOut()`                |
