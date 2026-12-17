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

import accessibleComponent from './accessible-component.js';
import noCustomBackgroundGradients from './no-custom-background-gradients.js';
import noDeprecated from './no-deprecated.js';
import noDeprecatedPackages from './no-deprecated-packages.js';
import noDeprecatedSpTags from './no-deprecated-sp-tags.js';
import noDisplayOverride from './no-display-override.js';
import noExcessivePrimaryActions from './no-excessive-primary-actions.js';
import noInlineEventHandlers from './no-inline-event-handlers.js';
import noInvalidParentElements from './no-invalid-parent-elements.js';
import noMisprefixedTags from './no-misprefixed-tags.js';
import noMissingSlottedElements from './no-missing-slotted-elements.js';
import noModCssVarOnGen2 from './no-mod-css-var-on-gen2.js';
import noNestedInteractiveElements from './no-nested-interactive-elements.js';
import noPerComponentThemeClass from './no-per-component-theme-class.js';
import noRestrictedAttributes from './no-restricted-attributes.js';
import noTailwindClasses from './no-tailwind-classes.js';
import noUnknownCssVariable from './no-unknown-css-variable.js';
import noUnknownTags from './no-unknown-tags.js';
import requiredAttributes from './required-attributes.js';
import validAttributeValues from './valid-attribute-values.js';
import validSlotChildren from './valid-slot-children.js';
import validSlotNames from './valid-slot-names.js';

/**
 * Every rule definition, keyed by rule name (without the `swc/` prefix).
 *
 * @type {Record<string, import('../core/rule-factory.js').RuleDefinition>}
 */
export const ruleDefinitions = Object.fromEntries(
  [
    // Starter rules (upgraded from eslint-plugin-spectrum-wc v0.4.0).
    accessibleComponent,
    noDeprecated,
    requiredAttributes,
    validAttributeValues,
    validSlotNames,
    validSlotChildren,
    // Anti-hallucination.
    noUnknownTags,
    noMisprefixedTags,
    noRestrictedAttributes,
    noUnknownCssVariable,
    // Anti-visual-drift.
    noModCssVarOnGen2,
    noTailwindClasses,
    noCustomBackgroundGradients,
    noDisplayOverride,
    noExcessivePrimaryActions,
    // Composition, accessibility, and security.
    noInvalidParentElements,
    noMissingSlottedElements,
    noNestedInteractiveElements,
    noInlineEventHandlers,
    noPerComponentThemeClass,
    // Gen 1 to Gen 2 migration.
    noDeprecatedSpTags,
    noDeprecatedPackages,
  ].map((rule) => [rule.name, rule])
);

export const PRESETS = ['recommended', 'strict', 'migration'];

/**
 * Returns the severity of every rule in a preset (`swc/`-prefixed keys).
 *
 * @param {'recommended' | 'strict' | 'migration'} preset Preset name.
 * @returns {Record<string, 'off' | 'warn' | 'error'>} Severity for each `swc/` rule id.
 */
export function getPresetRules(preset) {
  if (!PRESETS.includes(preset)) {
    throw new TypeError(
      `Unknown preset "${preset}". Use one of: ${PRESETS.join(', ')}.`
    );
  }
  return Object.fromEntries(
    Object.values(ruleDefinitions).map((rule) => [
      `swc/${rule.name}`,
      rule.meta.presets[preset],
    ])
  );
}
