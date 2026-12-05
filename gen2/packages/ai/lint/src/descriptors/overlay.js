/**
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

/**
 * Semantic overlay: rules that the custom elements manifest cannot express.
 *
 * The CEM gives tags, attributes, enum values, slots, and CSS properties.
 * This overlay adds accessibility requirements, composition contracts,
 * interactivity, and 1st-gen to 2nd-gen mappings. To cover a new component,
 * add an entry here; no rule code changes are needed.
 *
 * `accessibility.requireOneOf` accepts attribute names and two special
 * tokens: `@text` (visible text content) and `@slot:<name>` (a child
 * assigned to that slot).
 *
 * @typedef {object} OverlaySlot
 * @property {string} name `''` for the default slot.
 * @property {string[]} [acceptedChildren] Allowed child tags; a trailing `*` matches a prefix (`sp-icon-*`). Omit to accept anything.
 * @property {boolean} [required] At least one child (or text, for the default slot) is required.
 *
 * @typedef {object} ConditionalRule
 * @property {{ hasAttribute?: string, hasAttributes?: string[], attributeEquals?: Record<string, string> }} when
 * @property {string[]} [requireOneOf]
 * @property {string} [message]
 *
 * @typedef {object} DeprecatedValue
 * @property {string} value
 * @property {string} message
 * @property {string} [replacement] Safe autofix value.
 *
 * @typedef {object} OverlayEntry
 * @property {{ requireOneOf?: string[], requireAll?: string[], conditionalRules?: ConditionalRule[], message?: string }} [accessibility]
 * @property {string[]} [requiredAttributes]
 * @property {OverlaySlot[]} [slots] Merged by name with CEM slots.
 * @property {Record<string, string[]>} [validAttributeValues]
 * @property {{ attributes?: Array<{ attribute: string, message?: string, deprecatedValues?: DeprecatedValue[] }>, warnOnTextContent?: { message: string } }} [deprecations]
 * @property {string[]} [allowedParents] The element must be inside one of these tags.
 * @property {string} [autoSlot] Slot the element assigns itself to.
 * @property {boolean} [interactive] The element is a focusable control.
 * @property {string[]} [interactiveSlots] Slots rendered inside the element's own control.
 * @property {string[]} [ownsItems] Interactive item tags this container manages, such as menu items in a submenu.
 */

const BUTTON_LABEL = ['@text', 'accessible-label'];
const GEN1_ICONS = ['sp-icon', 'sp-icon-*', 'svg', 'img'];
const ICON_BUTTON_LABEL = ['accessible-label'];

/** @type {Record<string, OverlayEntry>} */
export const gen2Overlay = {
  'swc-accordion': {
    slots: [
      { name: '', acceptedChildren: ['swc-accordion-item'], required: true },
    ],
  },
  'swc-accordion-item': {
    allowedParents: ['swc-accordion'],
    slots: [{ name: 'label', required: true }],
    interactiveSlots: ['label'],
  },
  'swc-action-button': {
    interactive: true,
    accessibility: {
      requireOneOf: BUTTON_LABEL,
      message:
        'Icon-only <swc-action-button> needs an `accessible-label` because it has no visible text.',
    },
  },
  'swc-action-group': {
    slots: [
      { name: '', acceptedChildren: ['swc-action-button', 'swc-action-menu'] },
    ],
  },
  'swc-ai-button': {
    interactive: true,
    accessibility: {
      requireOneOf: BUTTON_LABEL,
      message:
        'Icon-only <swc-ai-button> needs an `accessible-label` because it has no visible text.',
    },
  },
  'swc-avatar': {
    requiredAttributes: ['src'],
    accessibility: {
      requireOneOf: ['alt', 'decorative'],
      message:
        '<swc-avatar> needs `alt` text, or `decorative` when it repeats nearby text.',
    },
  },
  'swc-button': {
    interactive: true,
    accessibility: {
      requireOneOf: BUTTON_LABEL,
      message:
        'Icon-only <swc-button> needs an `accessible-label` because it has no visible text.',
    },
  },
  'swc-button-group': {
    slots: [{ name: '', acceptedChildren: ['swc-button'] }],
  },
  'swc-close-button': {
    interactive: true,
    accessibility: {
      requireOneOf: ICON_BUTTON_LABEL,
      message:
        '<swc-close-button> needs a localized `accessible-label`, for example `accessible-label="Close"`.',
    },
  },
  'swc-conversation-thread': {
    slots: [{ name: '', acceptedChildren: ['swc-conversation-turn'] }],
  },
  'swc-conversation-turn': {
    allowedParents: ['swc-conversation-thread'],
  },
  'swc-infield-button': {
    interactive: true,
    accessibility: {
      requireOneOf: ICON_BUTTON_LABEL,
      message:
        '<swc-infield-button> is icon-only and needs an `accessible-label`.',
    },
  },
  'swc-menu': {
    ownsItems: ['swc-menu-item'],
    slots: [{ name: '', acceptedChildren: ['swc-menu-item'], required: true }],
  },
  'swc-menu-item': {
    interactive: true,
    allowedParents: ['swc-menu'],
    accessibility: {
      requireOneOf: ['@slot:label', 'aria-label'],
      message:
        '<swc-menu-item> needs a `slot="label"` child for its visible name.',
    },
  },
  'swc-message-sources': {
    slots: [{ name: '', acceptedChildren: ['a'] }],
  },
  'swc-meter': {
    accessibility: {
      requireOneOf: ['@slot:label', 'accessible-label'],
      message:
        '<swc-meter> needs a `slot="label"` child or an `accessible-label`.',
    },
  },
  'swc-progress-bar': {
    accessibility: {
      requireOneOf: ['@slot:label', 'accessible-label'],
      message:
        '<swc-progress-bar> needs a `slot="label"` child or an `accessible-label`.',
    },
  },
  'swc-progress-circle': {
    accessibility: {
      requireOneOf: ['label', 'aria-label', 'aria-labelledby'],
      message:
        '<swc-progress-circle> needs a `label`, `aria-label`, or `aria-labelledby` that describes what is loading.',
    },
  },
  'swc-radio': {
    interactive: true,
    allowedParents: ['swc-radio-group'],
    accessibility: {
      requireOneOf: ['@slot:label', '@text', 'aria-label'],
      message: '<swc-radio> needs a `slot="label"` child for its visible name.',
    },
  },
  'swc-radio-group': {
    slots: [{ name: '', acceptedChildren: ['swc-radio'], required: true }],
    accessibility: {
      requireOneOf: [
        '@slot:label',
        'accessible-label',
        'accessible-labelledby',
      ],
      message:
        '<swc-radio-group> needs a `slot="label"` child, `accessible-label`, or `accessible-labelledby`.',
    },
  },
  'swc-response-status': {
    slots: [{ name: '', acceptedChildren: ['swc-response-status-step'] }],
  },
  'swc-response-status-step': {
    allowedParents: ['swc-response-status'],
  },
  'swc-suggestion-group': {
    slots: [{ name: 'heading', required: true }],
  },
  'swc-suggestion-item': {
    interactive: true,
    allowedParents: ['swc-suggestion-group'],
  },
  'swc-tab': {
    interactive: true,
    allowedParents: ['swc-tabs'],
    requiredAttributes: ['tab-id'],
    accessibility: {
      requireOneOf: ['@text', 'aria-label', 'aria-labelledby'],
      message: 'Icon-only <swc-tab> needs an `aria-label`.',
    },
  },
  'swc-tab-panel': {
    allowedParents: ['swc-tabs'],
    requiredAttributes: ['tab-id'],
    autoSlot: 'tab-panel',
  },
  'swc-tabs': {
    slots: [
      { name: '', acceptedChildren: ['swc-tab'], required: true },
      { name: 'tab-panel', acceptedChildren: ['swc-tab-panel'] },
    ],
    accessibility: {
      requireOneOf: ['accessible-label', 'aria-label', 'aria-labelledby'],
      message:
        '<swc-tabs> needs an `accessible-label` that names the tab list.',
    },
  },
  'swc-text-field': {
    accessibility: {
      requireOneOf: [
        '@slot:label',
        'accessible-label',
        'accessible-labelledby',
      ],
      message:
        '<swc-text-field> needs a `slot="label"` child, `accessible-label`, or `accessible-labelledby`.',
    },
  },
  'swc-thread-alert': {
    slots: [
      {
        name: 'dismiss',
        acceptedChildren: ['swc-close-button'],
        required: true,
      },
      {
        name: 'actions',
        acceptedChildren: ['swc-button', 'swc-action-button'],
      },
    ],
  },
  'swc-ui-icon': {
    requiredAttributes: ['icon'],
  },
};

/**
 * 1st-gen descriptors carried over from `eslint-plugin-spectrum-wc` v0.4.0,
 * plus composition and interactivity data.
 *
 * @type {Record<string, OverlayEntry>}
 */
export const gen1Overlay = {
  'sp-accordion-item': { allowedParents: ['sp-accordion'] },
  'sp-action-button': { interactive: true },
  'sp-action-menu': {
    interactive: true,
    accessibility: { requireOneOf: ['label', 'aria-label', 'aria-labelledby'] },
    slots: [
      {
        name: '',
        acceptedChildren: ['sp-menu-item', 'sp-menu-group', 'sp-menu-divider'],
      },
      { name: 'icon', acceptedChildren: GEN1_ICONS },
      { name: 'label' },
      { name: 'label-only' },
      { name: 'tooltip', acceptedChildren: ['sp-tooltip'] },
    ],
  },
  'sp-avatar': {
    accessibility: {
      requireOneOf: ['label', 'is-decorative'],
      conditionalRules: [
        {
          when: { hasAttributes: ['is-decorative', 'href'] },
          requireOneOf: ['label'],
          message:
            '<sp-avatar> with `is-decorative` and `href` requires a `label` attribute for the link to be accessible.',
        },
      ],
    },
  },
  'sp-button': {
    interactive: true,
    slots: [{ name: '' }, { name: 'icon', acceptedChildren: GEN1_ICONS }],
    deprecations: {
      attributes: [
        {
          attribute: 'variant',
          deprecatedValues: [
            {
              value: 'cta',
              message:
                'The "cta" variant on <sp-button> is deprecated. Use variant="accent" instead.',
              replacement: 'accent',
            },
            {
              value: 'overBackground',
              message:
                'The "overBackground" variant on <sp-button> is deprecated. Use static-color="white" with treatment="outline" instead.',
            },
            {
              value: 'white',
              message:
                'The "white" variant on <sp-button> is deprecated. Use static-color="white" instead.',
            },
            {
              value: 'black',
              message:
                'The "black" variant on <sp-button> is deprecated. Use static-color="black" instead.',
            },
          ],
        },
        {
          attribute: 'href',
          message:
            'The "href" attribute on <sp-button> is deprecated. Use a native <a> element with Spectrum global element styling instead.',
        },
      ],
    },
    validAttributeValues: {
      variant: [
        'accent',
        'primary',
        'secondary',
        'negative',
        'cta',
        'overBackground',
        'white',
        'black',
      ],
      size: ['s', 'm', 'l', 'xl'],
      treatment: ['fill', 'outline'],
    },
  },
  'sp-checkbox': { interactive: true },
  'sp-clear-button': {
    interactive: true,
    accessibility: { requireOneOf: ['label'] },
  },
  'sp-close-button': { interactive: true },
  'sp-dialog-wrapper': {
    accessibility: { requireOneOf: ['headline'] },
    slots: [
      { name: '' },
      { name: 'hero' },
      { name: 'heading' },
      { name: 'footer' },
      { name: 'button', acceptedChildren: ['sp-button'] },
    ],
  },
  'sp-illustrated-message': {
    slots: [
      { name: '' },
      { name: 'heading' },
      { name: 'description' },
      { name: 'illustration', acceptedChildren: GEN1_ICONS },
    ],
    deprecations: {
      attributes: [
        {
          attribute: 'heading',
          message:
            'The "heading" property on <sp-illustrated-message> is deprecated. Use <h2 slot="heading"> instead.',
        },
        {
          attribute: 'description',
          message:
            'The "description" property on <sp-illustrated-message> is deprecated. Use <span slot="description"> instead.',
        },
      ],
    },
  },
  'sp-link': { interactive: true },
  'sp-menu': { ownsItems: ['sp-menu-item'] },
  'sp-menu-group': { ownsItems: ['sp-menu-item'] },
  'sp-menu-item': { interactive: true },
  'sp-overlay': {
    deprecations: {
      attributes: [
        {
          attribute: 'allow-outside-click',
          message:
            'The "allow-outside-click" attribute on <sp-overlay> is deprecated and not recommended for accessibility reasons.',
        },
      ],
    },
  },
  'overlay-trigger': {
    requiredAttributes: ['triggered-by'],
    slots: [
      { name: 'trigger', required: true },
      { name: 'click-content' },
      { name: 'hover-content' },
      { name: 'longpress-content' },
    ],
  },
  'sp-picker': {
    interactive: true,
    accessibility: { requireOneOf: ['label', 'aria-label', 'aria-labelledby'] },
    slots: [
      {
        name: '',
        acceptedChildren: ['sp-menu-item', 'sp-menu-group', 'sp-menu-divider'],
      },
      { name: 'label' },
      { name: 'tooltip', acceptedChildren: ['sp-tooltip'] },
      { name: 'description' },
    ],
  },
  'sp-progress-bar': {
    accessibility: { requireOneOf: ['label', 'aria-label', 'aria-labelledby'] },
  },
  'sp-progress-circle': {
    accessibility: { requireOneOf: ['label', 'aria-label', 'aria-labelledby'] },
  },
  'sp-radio': { interactive: true },
  'sp-search': { interactive: true },
  'sp-slider': {
    interactive: true,
    deprecations: {
      warnOnTextContent: {
        message:
          'The default slot for text label in <sp-slider> has been deprecated. Use the "label" attribute instead.',
      },
    },
  },
  'sp-status-light': {
    accessibility: {
      requireOneOf: ['@text', 'label', 'aria-label', 'aria-labelledby'],
    },
    deprecations: {
      attributes: [
        {
          attribute: 'variant',
          deprecatedValues: [
            {
              value: 'accent',
              message:
                '<sp-status-light> does not support the "accent" variant in Spectrum 2. Use "neutral" or "info" depending on intent.',
            },
          ],
        },
        {
          attribute: 'disabled',
          message:
            'The "disabled" attribute on <sp-status-light> was deprecated in Spectrum 1 and removed in Spectrum 2.',
        },
      ],
    },
    validAttributeValues: {
      variant: [
        'neutral',
        'info',
        'positive',
        'notice',
        'negative',
        'accent',
        'yellow',
        'fuchsia',
        'indigo',
        'magenta',
        'purple',
        'seafoam',
        'chartreuse',
        'celery',
        'cyan',
        'pink',
        'turquoise',
        'brown',
        'cinnamon',
        'silver',
      ],
    },
  },
  'sp-switch': { interactive: true },
  'sp-tab': { interactive: true, allowedParents: ['sp-tabs'] },
  'sp-tab-panel': { allowedParents: ['sp-tabs'] },
  'sp-tabs': {
    accessibility: {
      requireOneOf: ['accessible-label', 'aria-label', 'aria-labelledby'],
    },
    validAttributeValues: {
      direction: ['horizontal', 'vertical'],
      density: ['compact', 'regular'],
    },
    slots: [{ name: '', acceptedChildren: ['sp-tab', 'sp-tab-panel'] }],
  },
  'sp-theme': {
    requiredAttributes: ['color', 'scale', 'system'],
    validAttributeValues: {
      color: ['light', 'dark'],
      scale: ['medium', 'large'],
      system: ['spectrum', 'express', 'spectrum-two'],
    },
  },
};

/** Native elements that are focusable controls. `a` counts only with `href`. */
export const NATIVE_INTERACTIVE = new Set([
  'button',
  'select',
  'textarea',
  'input',
  'summary',
]);

/**
 * Gen 2 component directories that replace a 1st-gen package. Keys are
 * the gen2 `components/<dir>` folder; values are the 1st-gen package name.
 */
export const GEN1_PACKAGE_BY_GEN2_DIR = {
  accordion: 'accordion',
  'action-button': 'action-button',
  'action-group': 'action-group',
  asset: 'asset',
  avatar: 'avatar',
  badge: 'badge',
  button: 'button',
  'button-group': 'button-group',
  card: 'card',
  'close-button': 'close-button',
  'color-handle': 'color-handle',
  'color-loupe': 'color-loupe',
  divider: 'divider',
  dropzone: 'dropzone',
  icon: 'icon',
  'illustrated-message': 'illustrated-message',
  'infield-button': 'infield-button',
  menu: 'menu',
  meter: 'meter',
  popover: 'popover',
  'progress-bar': 'progress-bar',
  'progress-circle': 'progress-circle',
  'radio-group': 'radio',
  'status-light': 'status-light',
  tabs: 'tabs',
  'text-field': 'textfield',
  thumbnail: 'thumbnail',
  tooltip: 'tooltip',
};

/** 1st-gen tag names that do not follow `swc-x` -> `sp-x`. */
export const GEN1_TAG_OVERRIDES = {
  'swc-text-field': 'sp-textfield',
};

/** 1st-gen packages replaced by something other than a single element. */
export const EXTRA_MIGRATED_PACKAGES = {
  '@spectrum-web-components/theme':
    'Replace `<sp-theme>` with `@adobe/spectrum-wc/swc.css` and `class="swc-theme swc-theme--light"` on the root element.',
  '@spectrum-web-components/styles':
    'Gen 2 tokens ship in `@adobe/spectrum-wc/tokens.css` as `--swc-*` custom properties.',
};

/** Package that ships every Gen 2 element. */
export const GEN2_PACKAGE = '@adobe/spectrum-wc';

/**
 * Words LLMs reach for that map to a real Gen 2 element.
 * Used by `no-unknown-tags` and `no-misprefixed-tags` suggestions.
 */
export const TAG_SYNONYMS = {
  btn: 'swc-button',
  'icon-button': 'swc-action-button',
  'action-btn': 'swc-action-button',
  'close-btn': 'swc-close-button',
  dropdown: 'swc-menu',
  'dropdown-menu': 'swc-menu',
  'context-menu': 'swc-menu',
  modal: 'swc-popover',
  dialog: 'swc-popover',
  overlay: 'swc-popover',
  input: 'swc-text-field',
  textfield: 'swc-text-field',
  'text-input': 'swc-text-field',
  spinner: 'swc-progress-circle',
  loader: 'swc-progress-circle',
  'loading-spinner': 'swc-progress-circle',
  progress: 'swc-progress-bar',
  progressbar: 'swc-progress-bar',
  chip: 'swc-badge',
  tag: 'swc-badge',
  pill: 'swc-badge',
  separator: 'swc-divider',
  hr: 'swc-divider',
  image: 'swc-asset',
  img: 'swc-asset',
  'tab-list': 'swc-tabs',
  tablist: 'swc-tabs',
  tabpanel: 'swc-tab-panel',
  radiogroup: 'swc-radio-group',
  'radio-button': 'swc-radio',
  alert: 'swc-thread-alert',
  banner: 'swc-thread-alert',
  'empty-state': 'swc-illustrated-message',
  'status-indicator': 'swc-status-light',
  'chat-thread': 'swc-conversation-thread',
  'chat-message': 'swc-conversation-turn',
  'prompt-input': 'swc-prompt-field',
  'chat-input': 'swc-prompt-field',
  suggestion: 'swc-suggestion-item',
  menuitem: 'swc-menu-item',
};

/**
 * Attribute names from 1st-gen or other libraries mapped to the Gen 2 name.
 * Suggested only when the target attribute exists on the element.
 */
export const ATTRIBUTE_RENAMES = {
  label: 'accessible-label',
  'aria-label': 'accessible-label',
  treatment: 'fill-style',
  'no-wrap': 'truncate',
  static: 'static-color',
  'is-decorative': 'decorative',
  min: 'min-value',
  max: 'max-value',
  'heading-level': 'level',
  color: 'variant',
  type: 'variant',
  kind: 'variant',
  appearance: 'variant',
};

/**
 * Prefixes LLMs invent instead of `swc-`. Flagged only when the rest of the
 * tag name maps to a real Gen 2 element, so custom app elements are safe.
 */
export const MISPREFIXES = [
  'spectrum',
  'spectrum2',
  'spectrum-wc',
  'spectrum-web',
  's2',
  'sp2',
  'swc2',
  'adobe',
  'adobe-spectrum',
  'spwc',
];
