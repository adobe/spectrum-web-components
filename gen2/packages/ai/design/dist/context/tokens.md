# Spectrum 2 design tokens (`@adobe/spectrum-wc`)

Distilled semantic reference generated from `@adobe/swc-tokens` (`1783` live Spectrum 2 tokens). Import `@adobe/spectrum-wc/swc.css` once at your application root and apply `class="swc-theme swc-theme--light"` (`--dark` or `--adaptive`) on `<html>` or a root container.

> ⚠️ **Important:** Always reference `var(--swc-*)` custom properties in CSS so light, dark, adaptive, and mobile scale (`swc-theme--sizeL`) contexts resolve dynamically. Never hardcode resolved `rgb()` values in application CSS.

## Color tokens

### Surfaces and layers

| Token                               | Light value        | Dark value      |
| ----------------------------------- | ------------------ | --------------- |
| `--swc-background-base-color`       | `rgb(255 255 255)` | `rgb(17 17 17)` |
| `--swc-background-layer-1-color`    | `rgb(248 248 248)` | `rgb(27 27 27)` |
| `--swc-background-layer-2-color`    | `rgb(255 255 255)` | `rgb(34 34 34)` |
| `--swc-background-elevated-color`   | `rgb(255 255 255)` | `rgb(34 34 34)` |
| `--swc-background-pasteboard-color` | `rgb(233 233 233)` | `rgb(17 17 17)` |
| `--swc-disabled-background-color`   | `rgb(233 233 233)` | `rgb(44 44 44)` |

### Semantic interactive and status colors

| Token                                               | Light value        | Dark value         |
| --------------------------------------------------- | ------------------ | ------------------ |
| `--swc-neutral-background-color-default`            | `rgb(41 41 41)`    | `rgb(219 219 219)` |
| `--swc-neutral-background-color-hover`              | `rgb(19 19 19)`    | `rgb(242 242 242)` |
| `--swc-neutral-background-color-down`               | `rgb(19 19 19)`    | `rgb(242 242 242)` |
| `--swc-neutral-background-color-key-focus`          | `rgb(19 19 19)`    | `rgb(242 242 242)` |
| `--swc-neutral-subdued-background-color-default`    | `rgb(80 80 80)`    | `rgb(109 109 109)` |
| `--swc-neutral-subtle-background-color-default`     | `rgb(233 233 233)` | `rgb(57 57 57)`    |
| `--swc-neutral-visual-color`                        | `rgb(143 143 143)` | `rgb(138 138 138)` |
| `--swc-accent-background-color-default`             | `rgb(59 99 251)`   | `rgb(64 105 253)`  |
| `--swc-accent-background-color-hover`               | `rgb(39 77 234)`   | `rgb(52 91 248)`   |
| `--swc-accent-background-color-down`                | `rgb(39 77 234)`   | `rgb(52 91 248)`   |
| `--swc-accent-background-color-key-focus`           | `rgb(39 77 234)`   | `rgb(52 91 248)`   |
| `--swc-accent-subtle-background-color-default`      | `rgb(229 240 254)` | `rgb(12 33 117)`   |
| `--swc-accent-visual-color`                         | `rgb(75 117 255)`  | `rgb(86 129 255)`  |
| `--swc-negative-background-color-default`           | `rgb(215 50 32)`   | `rgb(223 52 34)`   |
| `--swc-negative-background-color-hover`             | `rgb(183 40 24)`   | `rgb(205 46 29)`   |
| `--swc-negative-background-color-down`              | `rgb(183 40 24)`   | `rgb(205 46 29)`   |
| `--swc-negative-background-color-key-focus`         | `rgb(183 40 24)`   | `rgb(205 46 29)`   |
| `--swc-negative-subtle-background-color-default`    | `rgb(255 235 232)` | `rgb(87 17 7)`     |
| `--swc-negative-visual-color`                       | `rgb(240 56 35)`   | `rgb(252 67 46)`   |
| `--swc-positive-background-color-default`           | `rgb(5 131 78)`    | `rgb(6 136 80)`    |
| `--swc-positive-background-color-hover`             | `rgb(3 110 69)`    | `rgb(4 124 75)`    |
| `--swc-positive-background-color-down`              | `rgb(3 110 69)`    | `rgb(4 124 75)`    |
| `--swc-positive-background-color-key-focus`         | `rgb(3 110 69)`    | `rgb(4 124 75)`    |
| `--swc-positive-subtle-background-color-default`    | `rgb(215 247 225)` | `rgb(0 51 38)`     |
| `--swc-positive-visual-color`                       | `rgb(7 147 85)`    | `rgb(9 157 89)`    |
| `--swc-notice-background-color-default`             | `rgb(252 125 0)`   | `rgb(224 100 0)`   |
| `--swc-notice-subtle-background-color-default`      | `rgb(255 236 207)` | `rgb(80 27 0)`     |
| `--swc-notice-visual-color`                         | `rgb(212 91 0)`    | `rgb(224 100 0)`   |
| `--swc-informative-background-color-default`        | `rgb(59 99 251)`   | `rgb(64 105 253)`  |
| `--swc-informative-background-color-hover`          | `rgb(39 77 234)`   | `rgb(52 91 248)`   |
| `--swc-informative-background-color-down`           | `rgb(39 77 234)`   | `rgb(52 91 248)`   |
| `--swc-informative-background-color-key-focus`      | `rgb(39 77 234)`   | `rgb(52 91 248)`   |
| `--swc-informative-subtle-background-color-default` | `rgb(229 240 254)` | `rgb(12 33 117)`   |
| `--swc-informative-visual-color`                    | `rgb(75 117 255)`  | `rgb(86 129 255)`  |

### Text, content, border, and focus colors

| Token                                         | Light value             | Dark value         |
| --------------------------------------------- | ----------------------- | ------------------ |
| `--swc-heading-color`                         | `rgb(19 19 19)`         | `rgb(242 242 242)` |
| `--swc-title-color`                           | `rgb(19 19 19)`         | `rgb(242 242 242)` |
| `--swc-body-color`                            | `rgb(41 41 41)`         | `rgb(219 219 219)` |
| `--swc-detail-color`                          | `rgb(113 113 113)`      | `rgb(138 138 138)` |
| `--swc-code-color`                            | `rgb(41 41 41)`         | `rgb(219 219 219)` |
| `--swc-neutral-content-color-default`         | `rgb(41 41 41)`         | `rgb(219 219 219)` |
| `--swc-neutral-content-color-hover`           | `rgb(19 19 19)`         | `rgb(242 242 242)` |
| `--swc-neutral-content-color-down`            | `rgb(19 19 19)`         | `rgb(242 242 242)` |
| `--swc-neutral-subdued-content-color-default` | `rgb(80 80 80)`         | `rgb(175 175 175)` |
| `--swc-accent-content-color-default`          | `rgb(59 99 251)`        | `rgb(86 129 255)`  |
| `--swc-accent-content-color-hover`            | `rgb(39 77 234)`        | `rgb(105 149 254)` |
| `--swc-accent-content-color-down`             | `rgb(39 77 234)`        | `rgb(105 149 254)` |
| `--swc-negative-content-color-default`        | `rgb(215 50 32)`        | `rgb(252 67 46)`   |
| `--swc-negative-content-color-hover`          | `rgb(183 40 24)`        | `rgb(255 103 86)`  |
| `--swc-disabled-content-color`                | `rgb(198 198 198)`      | `rgb(68 68 68)`    |
| `--swc-gray-300`                              | `rgb(218 218 218)`      | `rgb(57 57 57)`    |
| `--swc-gray-400`                              | `rgb(198 198 198)`      | `rgb(68 68 68)`    |
| `--swc-disabled-border-color`                 | `rgb(218 218 218)`      | `rgb(57 57 57)`    |
| `--swc-negative-border-color-default`         | `rgb(215 50 32)`        | `rgb(252 67 46)`   |
| `--swc-negative-border-color-hover`           | `rgb(183 40 24)`        | `rgb(255 103 86)`  |
| `--swc-negative-border-color-down`            | `rgb(156 33 19)`        | `rgb(255 134 120)` |
| `--swc-negative-border-color-key-focus`       | `rgb(183 40 24)`        | `rgb(255 103 86)`  |
| `--swc-popover-border-color`                  | `rgb(255 255 255 / 0%)` | `rgb(68 68 68)`    |
| `--swc-select-box-selected-border-color`      | `rgb(41 41 41)`         | `rgb(219 219 219)` |
| `--swc-thumbnail-border-color`                | `rgb(41 41 41)`         | `rgb(219 219 219)` |
| `--swc-focus-indicator-color`                 | `rgb(75 117 255)`       | `rgb(64 105 253)`  |

## Typography tokens

### Font family stacks

| Token                           | Resolved stack                                                                                                                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--swc-sans-font-family-stack`  | `adobe-clean-spectrum-vf, 'Adobe Clean Spectrum VF', 'Source Sans Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Ubuntu, 'Trebuchet MS', 'Lucida Grande', sans-serif` |
| `--swc-serif-font-family-stack` | `adobe-clean-spectrum-srf-vf, 'Adobe Clean Serif', 'Source Serif Pro', Georgia, serif`                                                                                              |
| `--swc-code-font-family-stack`  | `source-code-pro, 'Source Code Pro', Monaco, monospace`                                                                                                                             |

### Type scale tokens

| Token                    | Desktop (`sizeM`) | Mobile (`sizeL`) | Font weight | Line height (`sizeM`) |
| ------------------------ | ----------------- | ---------------- | ----------- | --------------------- |
| `--swc-heading-size-xxl` | `45px`            | `55px`           | `800`       | `52px`                |
| `--swc-heading-size-xl`  | `36px`            | `44px`           | `800`       | `42px`                |
| `--swc-heading-size-l`   | `28px`            | `34px`           | `800`       | `32px`                |
| `--swc-heading-size-m`   | `22px`            | `27px`           | `800`       | `26px`                |
| `--swc-heading-size-s`   | `20px`            | `24px`           | `800`       | `24px`                |
| `--swc-heading-size-xs`  | `18px`            | `22px`           | `800`       | `22px`                |
| `--swc-title-size-xl`    | `20px`            | `24px`           | `700`       | `24px`                |
| `--swc-title-size-l`     | `18px`            | `22px`           | `700`       | `22px`                |
| `--swc-title-size-m`     | `16px`            | `19px`           | `700`       | `20px`                |
| `--swc-title-size-s`     | `14px`            | `17px`           | `700`       | `18px`                |
| `--swc-body-size-xl`     | `20px`            | `24px`           | `400`       | `24px`                |
| `--swc-body-size-l`      | `18px`            | `22px`           | `400`       | `22px`                |
| `--swc-body-size-m`      | `16px`            | `19px`           | `400`       | `20px`                |
| `--swc-body-size-s`      | `14px`            | `17px`           | `400`       | `18px`                |
| `--swc-body-size-xs`     | `12px`            | `15px`           | `400`       | `16px`                |
| `--swc-detail-size-l`    | `16px`            | `19px`           | `500`       | `20px`                |
| `--swc-detail-size-m`    | `14px`            | `17px`           | `500`       | `18px`                |
| `--swc-detail-size-s`    | `12px`            | `15px`           | `500`       | `16px`                |
| `--swc-detail-size-xs`   | `11px`            | `13px`           | `500`       | `14px`                |
| `--swc-code-size-l`      | `18px`            | `22px`           | `400`       | `22px`                |
| `--swc-code-size-m`      | `16px`            | `19px`           | `400`       | `20px`                |
| `--swc-code-size-s`      | `14px`            | `17px`           | `400`       | `18px`                |
| `--swc-code-size-xs`     | `12px`            | `15px`           | `400`       | `16px`                |

## Spacing scale

| Token                | Value  |
| -------------------- | ------ |
| `--swc-spacing-25`   | `1px`  |
| `--swc-spacing-50`   | `2px`  |
| `--swc-spacing-75`   | `4px`  |
| `--swc-spacing-85`   | `6px`  |
| `--swc-spacing-100`  | `8px`  |
| `--swc-spacing-200`  | `12px` |
| `--swc-spacing-300`  | `16px` |
| `--swc-spacing-350`  | `20px` |
| `--swc-spacing-400`  | `24px` |
| `--swc-spacing-500`  | `32px` |
| `--swc-spacing-600`  | `40px` |
| `--swc-spacing-700`  | `48px` |
| `--swc-spacing-800`  | `64px` |
| `--swc-spacing-900`  | `80px` |
| `--swc-spacing-1000` | `96px` |

## Corner radius scale

| Token                                     | Value  |
| ----------------------------------------- | ------ |
| `--swc-corner-radius-none`                | `0px`  |
| `--swc-corner-radius-75`                  | `3px`  |
| `--swc-corner-radius-100`                 | `4px`  |
| `--swc-corner-radius-200`                 | `5px`  |
| `--swc-corner-radius-300`                 | `6px`  |
| `--swc-corner-radius-400`                 | `7px`  |
| `--swc-corner-radius-500`                 | `8px`  |
| `--swc-corner-radius-600`                 | `9px`  |
| `--swc-corner-radius-700`                 | `10px` |
| `--swc-corner-radius-800`                 | `16px` |
| `--swc-corner-radius-small-default`       | `4px`  |
| `--swc-corner-radius-medium-default`      | `8px`  |
| `--swc-corner-radius-large-default`       | `10px` |
| `--swc-corner-radius-extra-large-default` | `16px` |
| `--swc-corner-radius-full`                | `50%`  |

## Border, focus, and animation tokens

| Token                             | Value   |
| --------------------------------- | ------- |
| `--swc-border-width-100`          | `1px`   |
| `--swc-border-width-200`          | `2px`   |
| `--swc-border-width-400`          | `4px`   |
| `--swc-focus-indicator-thickness` | `2px`   |
| `--swc-animation-duration-100`    | `130ms` |
| `--swc-animation-duration-200`    | `160ms` |
| `--swc-animation-duration-300`    | `190ms` |
| `--swc-animation-duration-400`    | `220ms` |
| `--swc-animation-duration-500`    | `250ms` |

## Elevation shadow tokens

| Token                          | CSS value                                                                                                                                                                    |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--swc-drop-shadow-emphasized` | `0px 2px 8px 0px var(--swc-drop-shadow-ambient-color), 0px 1px 4px 0px var(--swc-drop-shadow-transition-color), 0px 0px 1px 0px var(--swc-drop-shadow-emphasized-key-color)` |
| `--swc-drop-shadow-elevated`   | `0px 4px 12px 0px var(--swc-drop-shadow-ambient-color), 0px 2px 6px 0px var(--swc-drop-shadow-transition-color), 0px 0px 2px 0px var(--swc-drop-shadow-elevated-key-color)`  |
| `--swc-drop-shadow-dragged`    | `0px 12px 16px 0px var(--swc-drop-shadow-ambient-color), 0px 6px 8px 0px var(--swc-drop-shadow-transition-color), 0px 0px 6px 0px var(--swc-drop-shadow-dragged-key-color)`  |
