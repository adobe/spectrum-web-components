# Choosing Spectrum 2 components (decision tree and Gen 2 boundary)

Use this reference at Step 1 of the authoring workflow to pick the right `swc-*` component by user intent and to avoid hallucinating components that have not migrated to Gen 2 yet.

## Choose by user intent (available in Gen 2)

### Trigger actions and commands

| User intent                                       | Component                                                 | Notes                                                                                                                         |
| ------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Primary, secondary, accent, or destructive action | `<swc-button>`                                            | Supports `variant`, `fill-style="outline"` (`primary`/`secondary` only), `pending`, and icon-only with `accessible-label`.    |
| Compact toolbar or toggle action                  | `<swc-action-button>`                                     | Supports `selected`, `quiet`, `emphasized`, and `static-color`.                                                               |
| Cluster of related toolbar actions                | `<swc-action-group>`                                      | Groups `<swc-action-button>` items with consistent spacing and layout.                                                        |
| Cluster of form or dialog buttons                 | `<swc-button-group>`                                      | Pairs primary and secondary `<swc-button>` actions.                                                                           |
| Dismiss a dialog, banner, toast, or panel         | `<swc-close-button>`                                      | Always set `accessible-label` (or rely on default dismiss semantics).                                                         |
| Compact icon button embedded inside a field       | `<swc-infield-button>`                                    | Pointer-only control for field internals (increment/decrement, clear).                                                        |
| Navigate to another URL or route                  | Native `<a class="swc-Link">` or `<a class="swc-Button">` | Gen 2 uses global element stylesheets (`@adobe/spectrum-wc/link.css`, `global-button.css`) for links and link-styled buttons. |
| List of actions anchored to a trigger             | `<swc-menu>`                                              | Pair with `<swc-popover>` or trigger reference following the menu-button pattern.                                             |

### Collect input and selections

| User intent                                           | Component                                 | Notes                                                                     |
| ----------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------- |
| Single-line text input                                | `<swc-text-field>`                        | Provide `<span slot="label">` or `accessible-label`.                      |
| Single choice from visible mutually exclusive options | `<swc-radio-group>`                       | Spectrum 2 radio group (verify exact child tags via `swc api.get`).       |
| Drag-and-drop file upload target                      | `<swc-dropzone>`                          | Pair with `<swc-illustrated-message>` for the empty drop target state.    |
| Drag a point or inspect a selected color              | `<swc-color-handle>`, `<swc-color-loupe>` | Primitives for color pickers; pair with color fields/sliders when needed. |

### Organize layout, structure, and navigation

| User intent                                          | Component                                      | Notes                                                                                                           |
| ---------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Collapsible content sections or FAQs                 | `<swc-accordion>` + `<swc-accordion-item>`     | Provide `<span slot="label">` inside each item (never a `heading` attribute).                                   |
| Switch between related content views                 | `<swc-tabs>` + `<swc-tab>` + `<swc-tab-panel>` | Every `<swc-tab>` and `<swc-tab-panel>` requires matching `tab-id`; `<swc-tabs>` requires `accessible-label`.   |
| Summarize an entity with preview, title, and actions | `<swc-card>`                                   | Use named slots (`preview`, `media`, `title`, `description`, `actions`, `footer`), never a `heading` attribute. |
| Separate sections or groups                          | `<swc-divider>`                                | Supports horizontal and vertical orientation.                                                                   |
| Empty state or error illustration with message       | `<swc-illustrated-message>`                    | Use `heading`, `description`, and `actions` slots.                                                              |
| Floating contextual surface anchored to a trigger    | `<swc-popover>`                                | Uses the native top layer.                                                                                      |
| Brief hover/focus explanation for a control          | `<swc-tooltip>`                                | Keep short and non-interactive.                                                                                 |

### Show status, progress, media, and identity

| User intent                                              | Component                                                               | Notes                                                                                             |
| -------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Short color-coded label or count                         | `<swc-badge>`                                                           | Use `variant` (`positive`, `negative`, `notice`, `informative`, `neutral`, etc.).                 |
| Colored dot plus descriptive status label                | `<swc-status-light>`                                                    | Communicates entity state with visible text.                                                      |
| Scalar measurement within a fixed range (storage, quota) | `<swc-meter>`                                                           | Uses `min-value`, `max-value`, `value`, and `<span slot="label">` or `accessible-label`.          |
| Linear task progress (determinate or indeterminate)      | `<swc-progress-bar>`                                                    | Pair with visible label or `accessible-label`.                                                    |
| Circular task progress                                   | `<swc-progress-circle>`                                                 | Pair with `accessible-label`.                                                                     |
| User or entity profile photo                             | `<swc-avatar>`                                                          | Requires `alt` (or `decorative` when redundant with adjacent text).                               |
| Media frame, asset preview, or layer thumbnail           | `<swc-asset>`, `<swc-thumbnail>`                                        | `<swc-thumbnail>` includes checkerboard framing for transparency.                                 |
| Spectrum workflow icon, UI icon, or custom SVG           | `@adobe/spectrum-wc-icons/swc-icon-*.js`, `<swc-ui-icon>`, `<swc-icon>` | Never invent `<swc-icon-button>`; compose an icon inside `<swc-button>` or `<swc-action-button>`. |

### Build conversational and agentic AI UI (`patterns/ai-toolkit/`)

| User intent                                                 | Component                                                                                                                                     | Notes                                                                                     |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| AI prompt composer with attachments and stop control        | `<swc-prompt-field>` + `<swc-upload-attachment>`                                                                                              | Supports `generating`, `variant`, `size`, and `legal` slot.                               |
| Full chat thread with keyboard turn navigation              | `<swc-conversation-thread>` + `<swc-conversation-turn>`                                                                                       | Wrap turns directly inside `<swc-conversation-thread>`.                                   |
| User and assistant messages                                 | `<swc-user-message>`, `<swc-system-message>`                                                                                                  | `<swc-system-message>` provides `status`, `feedback`, `sources`, and `suggestions` slots. |
| Generation status and step-by-step execution trace          | `<swc-response-status>` + `<swc-response-status-step>`                                                                                        | Shows live active state and collapsible reasoning/tool steps.                             |
| Collapsible agent tool execution and approval card          | `<swc-tool-call>`                                                                                                                             | Supports `pending`, `running`, `complete`, `error`, `awaiting-approval`, `denied`.        |
| Human-in-the-loop scoped permission request                 | `<swc-permission-request>`                                                                                                                    | Names the resource, risk level, and Allow/Deny actions.                                   |
| Response feedback, citations, follow-ups, and thread alerts | `<swc-message-feedback>`, `<swc-message-sources>`, `<swc-suggestion-group>`, `<swc-suggestion-item>`, `<swc-thread-alert>`, `<swc-ai-button>` | Compose inside `<swc-system-message>` or beside the thread.                               |

## Not yet in Gen 2 (use Gen 1 coexistence)

Do **not** invent `<swc-*>` tag names for components that have not shipped in `@adobe/spectrum-wc` yet. Gen 1 (`sp-*`) and Gen 2 (`swc-*`) coexist cleanly in the same app when Gen 1 uses `<sp-theme system="spectrum-two">`.

| Needed UI control                                 | Do NOT hallucinate                                      | Use today (Gen 1 coexistence)                                                                                     |
| ------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Modal / confirmation dialog                       | `<swc-dialog>`, `<swc-modal>`, `<swc-alert-dialog>`     | `<sp-dialog>`, `<sp-dialog-wrapper>`, `<sp-alert-dialog>` from `@spectrum-web-components/dialog` / `alert-dialog` |
| Checkbox / checkbox group                         | `<swc-checkbox>`                                        | `<sp-checkbox>` from `@spectrum-web-components/checkbox`                                                          |
| Toggle switch                                     | `<swc-switch>`                                          | `<sp-switch>` from `@spectrum-web-components/switch`                                                              |
| Range slider                                      | `<swc-slider>`                                          | `<sp-slider>` from `@spectrum-web-components/slider`                                                              |
| Dropdown select / picker                          | `<swc-picker>`, `<swc-select>`, `<swc-dropdown>`        | `<sp-picker>` from `@spectrum-web-components/picker`                                                              |
| Autocomplete combobox                             | `<swc-combobox>`                                        | `<sp-combobox>` from `@spectrum-web-components/combobox`                                                          |
| Numeric stepper input                             | `<swc-number-field>`                                    | `<sp-number-field>` from `@spectrum-web-components/number-field`                                                  |
| Search input                                      | `<swc-search>`                                          | `<sp-search>` from `@spectrum-web-components/search`                                                              |
| Data table                                        | `<swc-table>`                                           | `<sp-table>` from `@spectrum-web-components/table`                                                                |
| Toast / alert banner                              | `<swc-toast>`, `<swc-alert-banner>`                     | `<sp-toast>`, `<sp-alert-banner>` from `@spectrum-web-components/toast` / `alert-banner`                          |
| Side navigation / top nav / breadcrumbs           | `<swc-sidenav>`, `<swc-breadcrumbs>`, `<swc-top-nav>`   | `<sp-sidenav>`, `<sp-breadcrumbs>`, `<sp-top-nav>`                                                                |
| Tags / chips                                      | `<swc-tag>`, `<swc-tags>`                               | `<sp-tags>` + `<sp-tag>` from `@spectrum-web-components/tags`                                                     |
| Swatch / color area / color wheel / color slider  | `<swc-swatch>`, `<swc-color-area>`, `<swc-color-wheel>` | `<sp-swatch>`, `<sp-color-area>`, `<sp-color-wheel>`, `<sp-color-slider>`                                         |
| Action bar / action menu / contextual help / tray | `<swc-action-bar>`, `<swc-action-menu>`, `<swc-tray>`   | `<sp-action-bar>`, `<sp-action-menu>`, `<sp-contextual-help>`, `<sp-tray>`                                        |

Whenever unsure whether a component exists in Gen 2, run `swc api.list` or `swc api.search <query>` before writing markup.
