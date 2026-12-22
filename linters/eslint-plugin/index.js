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

import chromaticOnlyInVrt from './rules/chromatic-only-in-vrt.js';
import documentActiveElement from './rules/document-active-element.js';
import gen2PackageImports from './rules/gen2-package-imports.js';
import noConditionalExpectInPlay from './rules/no-conditional-expect-in-play.js';
import noDirectDevWarning from './rules/no-direct-dev-warning.js';
import noDuplicateCssprop from './rules/no-duplicate-cssprop.js';
import noEarlyReturnInPlay from './rules/no-early-return-in-play.js';
import noExternalResources from './rules/no-external-resources.js';
import noLegacySpectrumNames from './rules/no-legacy-spectrum-names.js';
import noRestrictedRelativeImports from './rules/no-restricted-relative-imports.js';
import noStoryJsdoc from './rules/no-story-jsdoc.js';
import noTestSleep from './rules/no-test-sleep.js';
import noticeAfterShebang from './rules/notice-after-shebang.js';
import playRequiresAssertion from './rules/play-requires-assertion.js';
import preventArgumentNames from './rules/prevent-argument-names.js';
import requireDevGuard from './rules/require-dev-guard.js';
import requireDisableDescription from './rules/require-disable-description.js';
import requireElementExample from './rules/require-element-example.js';
import testTagRequiresReason from './rules/test-tag-requires-reason.js';

/** @type {import('eslint').ESLint.Plugin} */
const swcPlugin = {
  meta: {
    name: '@spectrum-web-components/eslint-plugin',
    version: '1.0.0',
  },
  rules: {
    'chromatic-only-in-vrt': chromaticOnlyInVrt,
    'document-active-element': documentActiveElement,
    'gen2-package-imports': gen2PackageImports,
    'no-conditional-expect-in-play': noConditionalExpectInPlay,
    'no-direct-dev-warning': noDirectDevWarning,
    'no-duplicate-cssprop': noDuplicateCssprop,
    'no-early-return-in-play': noEarlyReturnInPlay,
    'no-external-resources': noExternalResources,
    'no-legacy-spectrum-names': noLegacySpectrumNames,
    'no-restricted-relative-imports': noRestrictedRelativeImports,
    'no-story-jsdoc': noStoryJsdoc,
    'no-test-sleep': noTestSleep,
    'notice-after-shebang': noticeAfterShebang,
    'play-requires-assertion': playRequiresAssertion,
    'prevent-argument-names': preventArgumentNames,
    'require-dev-guard': requireDevGuard,
    'require-disable-description': requireDisableDescription,
    'require-element-example': requireElementExample,
    'test-tag-requires-reason': testTagRequiresReason,
  },
};

export { swcPlugin };
