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
 * Stylelint rules for gen2 component stylesheets. Each rule enforces a
 * guideline from `CONTRIBUTOR-DOCS/02_style-guide/01_css/` that migrations
 * from Spectrum CSS commonly miss.
 */

import stylelint from 'stylelint';

import { allTokenData } from '../gen2/packages/tools/swc-tokens/src/tokens.js';

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

const DOCS_URL =
  'https://github.com/adobe/spectrum-web-components/tree/main/CONTRIBUTOR-DOCS/02_style-guide/01_css';

const TOKEN_PATTERN = /token\(\s*(['"])([\s\S]*?)\1\s*\)/g;

const isHostOnlySelector = (selector) =>
  /^:host(\([^)]*(\([^)]*\))*[^)]*\))?$/.test(selector.trim());

/* ── swc/valid-token ─────────────────────────────────── */

const validTokenName = 'swc/valid-token';

const validTokenMessages = ruleMessages(validTokenName, {
  renamed: (name, replacement) =>
    `token("${name}") was renamed to "${replacement}". Run \`yarn tokens:fix\` to update references.`,
  deleted: (name) =>
    `token("${name}") was deleted. Run \`yarn tokens:fix\` and review any TODO it leaves.`,
  unknown: (name) => `token("${name}") does not exist in the swc token table.`,
});

const validToken = createPlugin(
  validTokenName,
  (primary) => async (root, result) => {
    if (!validateOptions(result, validTokenName, { actual: primary })) {
      return;
    }

    const { tokens, renamed, deleted } = await allTokenData('swc');

    root.walkDecls((decl) => {
      for (const [, , name] of decl.value.matchAll(TOKEN_PATTERN)) {
        if (name in tokens) {
          continue;
        }

        let message = validTokenMessages.unknown(name);
        if (renamed?.[name]) {
          message = validTokenMessages.renamed(name, renamed[name]);
        } else if (deleted && name in deleted) {
          message = validTokenMessages.deleted(name);
        }

        report({
          ruleName: validTokenName,
          result,
          node: decl,
          word: name,
          message,
        });
      }
    });
  }
);
validToken.ruleName = validTokenName;
validToken.messages = validTokenMessages;
validToken.meta = { url: `${DOCS_URL}/02_custom-properties.md#using-token` };

/* ── swc/no-private-property-on-host ─────────────────── */

const noPrivateOnHostName = 'swc/no-private-property-on-host';

const noPrivateOnHostMessages = ruleMessages(noPrivateOnHostName, {
  rejected: (prop) =>
    `"${prop}" is declared on :host, which makes it part of the public style surface. Declare private properties on the internal wrapper. To vary a value by size, variant, or state, set an exposed --swc-* property from :host() and read it on the wrapper with var(--swc-*, token(...)).`,
});

const noPrivateOnHost = createPlugin(
  noPrivateOnHostName,
  (primary) => (root, result) => {
    if (!validateOptions(result, noPrivateOnHostName, { actual: primary })) {
      return;
    }

    root.walkDecls(/^--_/, (decl) => {
      const rule = decl.parent;
      if (rule?.type !== 'rule') {
        return;
      }

      if (rule.selectors.some(isHostOnlySelector)) {
        report({
          ruleName: noPrivateOnHostName,
          result,
          node: decl,
          word: decl.prop,
          message: noPrivateOnHostMessages.rejected(decl.prop),
        });
      }
    });
  }
);
noPrivateOnHost.ruleName = noPrivateOnHostName;
noPrivateOnHost.messages = noPrivateOnHostMessages;
noPrivateOnHost.meta = {
  url: `${DOCS_URL}/02_custom-properties.md#private-properties`,
};

/* ── swc/no-spectrum-css-artifacts ───────────────────── */

const noArtifactsName = 'swc/no-spectrum-css-artifacts';

const LEGACY_PROPERTY = /--(mod|spectrum|highcontrast)-[\w-]+/;
const LEGACY_CLASS = /\.spectrum-[\w-]+/;

const noArtifactsMessages = ruleMessages(noArtifactsName, {
  property: (prop) =>
    `"${prop}" is a Spectrum CSS custom property. Collapse --mod-* and --highcontrast-* chains into one --swc-* property or a token(), and replace --spectrum-* with token().`,
  className: (className) =>
    `"${className}" is a Spectrum CSS class. Use the .swc-* class emitted by render(), or a :host() attribute selector.`,
});

const noArtifacts = createPlugin(
  noArtifactsName,
  (primary) => (root, result) => {
    if (!validateOptions(result, noArtifactsName, { actual: primary })) {
      return;
    }

    root.walkDecls((decl) => {
      const match =
        decl.prop.match(LEGACY_PROPERTY) ?? decl.value.match(LEGACY_PROPERTY);
      if (match) {
        report({
          ruleName: noArtifactsName,
          result,
          node: decl,
          word: match[0],
          message: noArtifactsMessages.property(match[0]),
        });
      }
    });

    root.walkRules((rule) => {
      const match = rule.selector.match(LEGACY_CLASS);
      if (match) {
        report({
          ruleName: noArtifactsName,
          result,
          node: rule,
          word: match[0],
          message: noArtifactsMessages.className(match[0]),
        });
      }
    });
  }
);
noArtifacts.ruleName = noArtifactsName;
noArtifacts.messages = noArtifactsMessages;
noArtifacts.meta = { url: `${DOCS_URL}/04_spectrum-swc-migration.md` };

/* ── swc/component-rule-order ────────────────────────── */

const ruleOrderName = 'swc/component-rule-order';

const ruleOrderMessages = ruleMessages(ruleOrderName, {
  hostFirst:
    'The base `:host` rule must come before all other rules (after any @layer or @keyframes).',
  universalAfterHost:
    'The `*` box-sizing rule must come directly after the base `:host` rule, before any size, variant, or state rule.',
  forcedColorsLast:
    '`@media (forced-colors: active)` must be the last rule in the stylesheet.',
});

const ruleOrder = createPlugin(ruleOrderName, (primary) => (root, result) => {
  if (!validateOptions(result, ruleOrderName, { actual: primary })) {
    return;
  }

  const nodes = root.nodes.filter(
    (node) =>
      (node.type === 'rule' || node.type === 'atrule') &&
      !(node.type === 'atrule' && ['layer', 'keyframes'].includes(node.name))
  );

  const isBaseHost = (node) =>
    node.type === 'rule' && node.selector.trim() === ':host';

  const hostIndex = nodes.findIndex(isBaseHost);
  if (hostIndex > 0) {
    report({
      ruleName: ruleOrderName,
      result,
      node: nodes[hostIndex],
      message: ruleOrderMessages.hostFirst,
    });
  }

  // The base `:host` may be split across consecutive rules; the `*` reset
  // follows the last of them, before any size, variant, or state rule.
  let expectedUniversalIndex = hostIndex + 1;
  while (isBaseHost(nodes[expectedUniversalIndex] ?? {})) {
    expectedUniversalIndex += 1;
  }

  const universalIndex = nodes.findIndex(
    (node) =>
      node.type === 'rule' &&
      node.selectors.some((selector) => selector.trim() === '*')
  );
  if (
    hostIndex !== -1 &&
    universalIndex !== -1 &&
    universalIndex !== expectedUniversalIndex
  ) {
    report({
      ruleName: ruleOrderName,
      result,
      node: nodes[universalIndex],
      message: ruleOrderMessages.universalAfterHost,
    });
  }

  const forcedColors = nodes.filter(
    (node) =>
      node.type === 'atrule' &&
      node.name === 'media' &&
      /forced-colors\s*:\s*active/.test(node.params)
  );
  const last = forcedColors.at(-1);
  if (last && nodes.at(-1) !== last) {
    report({
      ruleName: ruleOrderName,
      result,
      node: last,
      message: ruleOrderMessages.forcedColorsLast,
    });
  }
});
ruleOrder.ruleName = ruleOrderName;
ruleOrder.messages = ruleOrderMessages;
ruleOrder.meta = { url: `${DOCS_URL}/01_component-css.md#rule-order` };

/* ── swc/no-slot-styles ──────────────────────────────── */

const noSlotStylesName = 'swc/no-slot-styles';

const noSlotStylesMessages = ruleMessages(noSlotStylesName, {
  rejected: (selector) =>
    `"${selector}" styles a slot element. Use ::slotted() for assigned elements, or wrap the slot in an element and style that.`,
});

// A selector whose subject is a `slot` element rather than a ::slotted() target.
const SLOT_SUBJECT = /(^|[\s>+~(])slot(\[[^\]]*\]|:(?!:)[\w-]+(\([^)]*\))?)*$/;

const noSlotStyles = createPlugin(
  noSlotStylesName,
  (primary) => (root, result) => {
    if (!validateOptions(result, noSlotStylesName, { actual: primary })) {
      return;
    }

    root.walkRules((rule) => {
      const slotSelectors = rule.selectors.filter((selector) =>
        SLOT_SUBJECT.test(selector.trim())
      );
      for (const selector of slotSelectors) {
        report({
          ruleName: noSlotStylesName,
          result,
          node: rule,
          word: selector,
          message: noSlotStylesMessages.rejected(selector.trim()),
        });
      }
    });
  }
);
noSlotStyles.ruleName = noSlotStylesName;
noSlotStyles.messages = noSlotStylesMessages;
noSlotStyles.meta = {
  url: `${DOCS_URL}/05_anti-patterns.md#14-styling-the-slot-element`,
};

/* ── swc/section-banner ──────────────────────────────── */

const sectionBannerName = 'swc/section-banner';

const sectionBannerMessages = ruleMessages(sectionBannerName, {
  singleFormat:
    'Single-line banners use the form `/* ── Label ──── */`, with one space on each side of the label.',
  singleCase: (label) =>
    `Single-line banner label "${label}" should be sentence case, not ALL CAPS.`,
  multiNeedsRationale: (label) =>
    `Multi-line banner "${label}" has no rationale. Use the single-line form: /* ── Label ──── */`,
  multiCase: (label) =>
    `Multi-line banner label "${label}" should be ALL CAPS. Use a single-line banner for sentence-case labels.`,
});

const RULE_LINE = /^[\s*]*─{3,}[\s*]*$/;
const hasLowercase = (text) => /\p{Ll}/u.test(text);
const hasLetters = (text) => /\p{L}/u.test(text);

const sectionBanner = createPlugin(
  sectionBannerName,
  (primary) => (root, result) => {
    if (!validateOptions(result, sectionBannerName, { actual: primary })) {
      return;
    }

    root.walkComments((comment) => {
      const source = comment.toString();
      const lines = source.split('\n');

      if (lines.length === 1) {
        if (!/^\/\*\s*──/.test(source)) {
          return;
        }
        const match = source.match(/^\/\* ── (.+?) ─+ \*\/$/);
        if (!match) {
          report({
            ruleName: sectionBannerName,
            result,
            node: comment,
            message: sectionBannerMessages.singleFormat,
          });
          return;
        }
        const label = match[1];
        // A short acronym such as RTL or CJK is a valid sentence-case label.
        const isAcronym = /^\p{Lu}{2,4}$/u.test(label.trim());
        if (hasLetters(label) && !hasLowercase(label) && !isAcronym) {
          report({
            ruleName: sectionBannerName,
            result,
            node: comment,
            message: sectionBannerMessages.singleCase(label),
          });
        }
        return;
      }

      const first = lines[0].replace(/^\/\*/, '');
      const last = lines.at(-1).replace(/\*\/$/, '');
      if (!RULE_LINE.test(first) || !RULE_LINE.test(last)) {
        return;
      }

      const content = lines
        .slice(1, -1)
        .map((line) => line.replace(/^[\s*]*/, '').trim())
        .filter(Boolean);
      const label = content[0] ?? '';

      if (content.length < 2) {
        report({
          ruleName: sectionBannerName,
          result,
          node: comment,
          message: sectionBannerMessages.multiNeedsRationale(label),
        });
        return;
      }

      if (hasLowercase(label)) {
        report({
          ruleName: sectionBannerName,
          result,
          node: comment,
          message: sectionBannerMessages.multiCase(label),
        });
      }
    });
  }
);
sectionBanner.ruleName = sectionBannerName;
sectionBanner.messages = sectionBannerMessages;
sectionBanner.meta = {
  url: `${DOCS_URL}/01_component-css.md#comment-conventions`,
};

export default [
  validToken,
  noPrivateOnHost,
  noArtifacts,
  ruleOrder,
  noSlotStyles,
  sectionBanner,
];
