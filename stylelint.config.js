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

import stylelintOrder from 'stylelint-order';
import stylelintDeclarationStrictValue from 'stylelint-declaration-strict-value';
import swcHeader from '@spectrum-web-components/stylelint-header-plugin';
import swcPlugins from '@spectrum-web-components/stylelint-plugin';
import propertyGroups from './linters/stylelint-property-order.js';

const HEADER = `/**
 * Copyright ${new Date().getFullYear()} Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */`;

/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  plugins: [
    swcHeader,
    ...swcPlugins,
    stylelintOrder,
    stylelintDeclarationStrictValue,
  ],
  // Every disable comment needs a reason (`-- reason`), must still be needed,
  // and must name rules that apply to the file.
  reportDescriptionlessDisables: true,
  reportInvalidScopeDisables: true,
  reportNeedlessDisables: true,
  rules: {
    'custom-property-pattern': [
      '^_?([a-z][a-z0-9]*)(-[a-z0-9]+)*(?:--(sizeM|sizeL|compact))?$',
      {
        message: (name) =>
          `"${name}" is invalid. Custom property names must be lowercase kebab-case (e.g. mod-token, spectrum-color). An optional leading underscore is allowed (e.g. _private). An optional suffix --sizeM, --sizeL, or --compact is allowed (e.g. swc-badge--sizeM).`,
      },
    ],
    'color-function-alias-notation': null,
    'declaration-block-no-redundant-longhand-properties': null,
    'declaration-property-value-no-unknown': [
      true,
      { ignoreProperties: { '/.+/': ['/token((.*))/'] } },
    ],
    'length-zero-no-unit': [true, { ignore: 'custom-properties' }],
    'selector-class-pattern': null,
    'selector-pseudo-element-colon-notation': ['double'],
    'selector-type-no-unknown': [true, { ignore: ['custom-elements'] }],
    'swc/header': HEADER,
    'order/properties-order': [
      propertyGroups,
      {
        unspecified: 'top',
        emptyLineBeforeUnspecified: 'always',
      },
    ],
  },
  overrides: [
    {
      files: ['gen2/**/*.css'],
      rules: {
        // gen2 exposes `--swc-*` and keeps private values in `--_swc-*`.
        // `--mod-*` and `--spectrum-*` are gen1 and Spectrum CSS names.
        'custom-property-pattern': [
          '^_?swc-[a-z0-9]+(-[a-z0-9]+)*(--(sizeM|sizeL|compact))?$',
          {
            message: (name) =>
              `"${name}" is invalid. gen2 custom properties must be "--swc-*" (public) or "--_swc-*" (private), lowercase kebab-case, with an optional --sizeM, --sizeL, or --compact suffix. "--mod-*" and "--spectrum-*" are gen1 names.`,
          },
        ],
        'keyframes-name-pattern': [
          '^swc-[a-z0-9]+(-[a-z0-9]+)*$',
          {
            message: (name) =>
              `"${name}" is invalid. Prefix gen2 keyframes with "swc-" so they can't clash with page styles.`,
          },
        ],
        // `.swc-ComponentName`, `.swc-ComponentName-part`, and
        // `.swc-ComponentName--modifier`, plus `is-*` and `has-*` state
        // classes. See CONTRIBUTOR-DOCS/02_style-guide/01_css/01_component-css.md.
        'selector-class-pattern': [
          '^(swc-[A-Za-z][A-Za-z0-9]*(-[A-Za-z0-9]+)*(--[A-Za-z0-9]+(-[A-Za-z0-9]+)*)?|(is|has)-[a-z0-9]+(-[a-z0-9]+)*)$',
          {
            message: (name) =>
              `"${name}" is invalid. gen2 classes are ".swc-ComponentName", ".swc-ComponentName-part", ".swc-ComponentName--modifier", or "is-*"/"has-*" state classes.`,
            resolveNestedSelectors: true,
          },
        ],
        // Spectrum reserves the pointer cursor for links (#6314).
        'declaration-property-value-disallowed-list': [
          { cursor: ['pointer'] },
          {
            message:
              'Only links use "cursor: pointer" in Spectrum. Controls keep the default cursor.',
          },
        ],
        'swc/host-hidden': true,
        'swc/no-focus-outline-none': true,
        'swc/no-host-compound-nesting': true,
        'swc/no-invalid-attribute-selector': true,
        'swc/no-private-property-on-host': true,
        'scale-unlimited/declaration-strict-value': [
          [
            'color',
            'background-color',
            'border-color',
            'fill',
            'stroke',
            'font-family',
            'font-size',
            'font-weight',
            'line-height',
          ],
          {
            disableFix: true,
            ignoreValues: [
              'currentcolor',
              'inherit',
              'initial',
              'none',
              'transparent',
              'unset',
              'AccentColor',
              'AccentColorText',
              'ActiveText',
              'ButtonBorder',
              'ButtonFace',
              'ButtonText',
              'Canvas',
              'CanvasText',
              'Field',
              'FieldText',
              'GrayText',
              'Highlight',
              'HighlightText',
              'LinkText',
              'Mark',
              'MarkText',
              'SelectedItem',
              'SelectedItemText',
              'VisitedText',
            ],
            message:
              "Use a design token (CSS custom property or token() function) instead of hardcoded value for '${property}'",
            severity: 'warning',
          },
        ],
      },
    },
    {
      files: ['gen2/packages/swc/stylesheets/link.css'],
      rules: {
        'declaration-property-value-disallowed-list': null,
      },
    },
    {
      // gen1 keeps its previous disable-comment behavior.
      files: ['1st-gen/**/*.css'],
      reportDescriptionlessDisables: false,
      reportInvalidScopeDisables: false,
      reportNeedlessDisables: false,
      rules: {
        'property-no-vendor-prefix': null,
        'no-descending-specificity': null,
        'no-duplicate-selectors': null,
      },
    },
  ],
};
