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

import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import stylelint from 'stylelint';

import { allTokenData } from '../gen2/packages/tools/swc-tokens/src/tokens.js';

const {
  createPlugin,
  utils: { report, ruleMessages, validateOptions },
} = stylelint;

// postcss-selector-parser ships with stylelint, so resolve it from there.
const selectorParser = createRequire(
  createRequire(import.meta.url).resolve('stylelint')
)('postcss-selector-parser');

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
validToken.rule.meta = {
  url: `${DOCS_URL}/02_custom-properties.md#using-token`,
};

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
      const rule = closestRule(decl);
      if (!rule) {
        return;
      }

      if (resolvedSelectors(rule).some(isOnHost)) {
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
noPrivateOnHost.rule.meta = {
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
noArtifacts.rule.meta = { url: `${DOCS_URL}/04_spectrum-swc-migration.md` };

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
ruleOrder.rule.meta = { url: `${DOCS_URL}/01_component-css.md#rule-order` };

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
noSlotStyles.rule.meta = {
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
// The most common single-line banner width in gen2, in characters.
const BANNER_WIDTH = 57;

const isAllCapsLabel = (label) =>
  hasLetters(label) &&
  !hasLowercase(label) &&
  // A short acronym such as RTL or CJK is a valid sentence-case label.
  !/^\p{Lu}{2,4}$/u.test(label.trim());

// Rewrites a comment as a single-line banner. The label's case is left as is,
// since only a person can tell an acronym from an ALL CAPS label.
const toSingleLineBanner = (comment, label) => {
  const rule = '─'.repeat(Math.max(3, BANNER_WIDTH - label.length - 10));
  comment.text = `── ${label} ${rule}`;
  comment.raws.left = ' ';
  comment.raws.right = ' ';
};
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
        let label = match?.[1];
        if (!match) {
          const found = source
            .replace(/^\/\*|\*\/$/g, '')
            .replace(/─+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          report({
            ruleName: sectionBannerName,
            result,
            node: comment,
            message: sectionBannerMessages.singleFormat,
            fix: found
              ? {
                  apply: () => {
                    toSingleLineBanner(comment, found);
                    label = found;
                  },
                  node: comment,
                }
              : undefined,
          });
          if (!label) {
            return;
          }
        }
        if (isAllCapsLabel(label)) {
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
        let converted = false;
        report({
          ruleName: sectionBannerName,
          result,
          node: comment,
          message: sectionBannerMessages.multiNeedsRationale(label),
          fix: label
            ? {
                apply: () => {
                  toSingleLineBanner(comment, label);
                  converted = true;
                },
                node: comment,
              }
            : undefined,
        });
        if (converted && isAllCapsLabel(label)) {
          report({
            ruleName: sectionBannerName,
            result,
            node: comment,
            message: sectionBannerMessages.singleCase(label),
          });
        }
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
sectionBanner.rule.meta = {
  url: `${DOCS_URL}/01_component-css.md#comment-conventions`,
  fixable: true,
};

/* ── Shared helpers for the rules below ───────────────── */

// Builds a rule whose check receives (root, report) and calls
// report(node, messageKey, ...args). A fixable rule passes a fix as the last
// argument: { apply, node }, where apply() rewrites the node.
const defineRule = (name, messages, url, check, { fixable = false } = {}) => {
  const ruleMessagesFor = ruleMessages(name, messages);
  const plugin = createPlugin(name, (primary) => (root, result) => {
    if (!validateOptions(result, name, { actual: primary })) {
      return;
    }
    check(root, (node, key, ...args) => {
      const last = args.at(-1);
      const fix = typeof last?.apply === 'function' ? args.pop() : undefined;
      const message = ruleMessagesFor[key];
      report({
        ruleName: name,
        result,
        node,
        message: typeof message === 'function' ? message(...args) : message,
        fix,
      });
    });
  });
  plugin.ruleName = name;
  plugin.messages = ruleMessagesFor;
  plugin.rule.meta = { url, fixable };
  return plugin;
};

// Resolves a rule's selectors against its parent rules, so nested rules are
// checked as the full selector they produce.
// Nearest ancestor rule, skipping @media, @container, and @supports.
const closestRule = (node) => {
  let parent = node.parent;
  while (parent && parent.type !== 'rule') {
    parent = parent.parent;
  }
  return parent;
};

// True when the selector targets the host element itself, including invalid
// forms like :host[size] that nesting can produce.
const isOnHost = (selector) => {
  const rest = afterHost(selector);
  return rest !== null && !rest.startsWith('-') && !/[\s>+~]|::/.test(rest);
};

const resolvedSelectors = (rule) => {
  const parent = closestRule(rule);
  if (!parent) {
    return rule.selectors;
  }
  return resolvedSelectors(parent).flatMap((outer) =>
    rule.selectors.map((inner) =>
      inner.includes('&') ? inner.replaceAll('&', outer) : `${outer} ${inner}`
    )
  );
};

const hasAncestorAtRule = (node, name, paramsPattern) => {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (
      parent.type === 'atrule' &&
      parent.name === name &&
      paramsPattern.test(parent.params)
    ) {
      return true;
    }
  }
  return false;
};

const hasAncestorSelector = (node, pattern) => {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === 'rule' && pattern.test(parent.selector)) {
      return true;
    }
  }
  return false;
};

// Removes functional pseudo-classes and attribute selectors, including nested
// parentheses, so class counting only sees the compound's own classes.
const stripNested = (selector) => {
  let out = '';
  let depth = 0;
  let inAttribute = false;
  for (let i = 0; i < selector.length; i += 1) {
    const char = selector[i];
    if (!depth && char === '[') {
      inAttribute = true;
    } else if (inAttribute && char === ']') {
      inAttribute = false;
      continue;
    }
    if (inAttribute) {
      continue;
    }
    if (char === '(') {
      depth += 1;
      continue;
    }
    if (char === ')') {
      depth -= 1;
      continue;
    }
    if (!depth) {
      out += char;
    }
  }
  return out;
};

/* ── swc/no-size-suffixed-property ───────────────────── */

const SIZE_SUFFIX =
  /-(xs|s|m|l|xl|xxl|small|medium|large|extra-small|extra-large|[23]x-small|[23]x-large)$/;

const noSizeSuffixedProperty = defineRule(
  'swc/no-size-suffixed-property',
  {
    rejected: (prop) =>
      `"${prop}" is size-specific. Use one property and override it in each :host([size]) rule.`,
  },
  `${DOCS_URL}/05_anti-patterns.md#10-size-specific-custom-properties`,
  (root, report) => {
    root.walkDecls(/^--/, (decl) => {
      if (SIZE_SUFFIX.test(decl.prop)) {
        report(decl, 'rejected', decl.prop);
      }
    });
  }
);

/* ── swc/no-focus-outline-removal ────────────────────── */

const REMOVED_OUTLINE = {
  outline: /^(none|0)(\s|$)/,
  'outline-style': /^none$/,
  'outline-width': /^0(px)?$/,
};

const noFocusOutlineRemoval = defineRule(
  'swc/no-focus-outline-removal',
  {
    rejected:
      'Removing the outline on :focus hides the keyboard focus indicator. Let :focus-visible decide when the ring shows. To draw the ring on an internal element instead, reset it in the same :focus-visible state.',
  },
  `${DOCS_URL}/05_anti-patterns.md#11-suppressing-focus-outlines-with-focus--outline-none-`,
  (root, report) => {
    root.walkDecls((decl) => {
      const pattern = REMOVED_OUTLINE[decl.prop];
      const rule = decl.parent;
      if (
        pattern?.test(decl.value.trim()) &&
        rule?.type === 'rule' &&
        rule.selectors.some((selector) => /:focus(?![\w-])/.test(selector))
      ) {
        report(decl, 'rejected');
      }
    });
  }
);

/* ── swc/important-only-on-slotted ───────────────────── */

const importantOnlyOnSlotted = defineRule(
  'swc/important-only-on-slotted',
  {
    rejected: (prop) =>
      `"${prop}" uses !important outside a ::slotted() rule. !important is only for resetting slotted content that light DOM styles would otherwise override, and for "display: none" in ":host([hidden])".`,
  },
  `${DOCS_URL}/01_component-css.md#important-on-slotted-content`,
  (root, report) => {
    root.walkDecls((decl) => {
      if (
        decl.important &&
        !(
          decl.parent?.type === 'rule' &&
          (/::slotted\(/.test(decl.parent.selector) ||
            // swc/host-hidden asks for this when a stronger rule sets display.
            (decl.parent.selectors.every(isHiddenSelector) &&
              isDisplayDecl(decl) &&
              isDisplayNone(decl)))
        ) &&
        !hasAncestorSelector(decl, /::slotted\(/)
      ) {
        report(decl, 'rejected', decl.prop);
      }
    });
  }
);

/* ── swc/reduced-motion ──────────────────────────────── */

const MOVEMENT_PROPERTY =
  /^(all|transform|translate|rotate|scale|inset(-[\w-]+)?|top|right|bottom|left|inline-size|block-size|width|height|(min|max)-(inline-size|block-size|width|height)|margin(-[\w-]+)?|padding(-[\w-]+)?|border(-[\w-]+)?-width|offset(-[\w-]+)?)$/;
const TIME = /^-?[\d.]+m?s$/;

const splitTopLevel = (value) => {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of value) {
    if (char === '(') {
      depth += 1;
    }
    if (char === ')') {
      depth -= 1;
    }
    if (char === ',' && !depth) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current.trim());
  return parts.filter(Boolean);
};

const transitionedProperties = (decl) => {
  if (decl.prop === 'transition-property') {
    return splitTopLevel(decl.value);
  }
  return splitTopLevel(decl.value).map((part) => {
    const first = part.split(/\s+/)[0];
    return TIME.test(first) || first.includes('(') ? 'all' : first;
  });
};

// The element a selector styles, for matching a moving rule to the rule in the
// reduced-motion block that stops it. State pseudo-classes and attribute
// selectors are dropped, so `.swc-A:hover` and `:host([size]) .swc-A` both
// style `.swc-A`. Pseudo-elements stay, since `::before` is a separate box.
const motionSubject = (selector) => {
  const compounds = selector
    .trim()
    .split(/\s*[>+~]\s*|\s+(?![^(]*\))/)
    .filter(Boolean);
  const last = compounds.at(-1) ?? '';
  const pseudoElements = [
    ...last.matchAll(/::[\w-]+(\((?:[^()]|\([^()]*\))*\))?/g),
  ].map(([match]) => match);
  const base = stripNested(
    last.replace(/::[\w-]+(\((?:[^()]|\([^()]*\))*\))?/g, '')
  );
  const classes = base.match(/\.[\w-]+/g) ?? [];
  const tag = last.startsWith(':host')
    ? ':host'
    : (base.match(/^[a-z][\w-]*/i)?.[0] ?? '');
  return { tag, classes, pseudoElements: pseudoElements.join('') };
};

// Whether a reduced-motion selector reaches the element a moving selector
// styles: the same pseudo-element, the same tag (or none), and a subset of its
// classes. `*` reaches everything with the same pseudo-element. A hidden
// element (`display: none`) also stops its pseudo-elements.
const subjectCovers = (reduced, moving, hidden = false) =>
  (reduced.pseudoElements === moving.pseudoElements ||
    (hidden && !reduced.pseudoElements)) &&
  (!reduced.tag || reduced.tag === '*' || reduced.tag === moving.tag) &&
  reduced.classes.every((name) => moving.classes.includes(name)) &&
  (reduced.tag || reduced.classes.length > 0 || reduced.pseudoElements);

const MOTION_FAMILY = {
  transition: /^transition(-duration)?$/,
  animation: /^animation(-name|-duration|-play-state)?$/,
  scroll: /^scroll-behavior$/,
};

const reducedMotion = defineRule(
  'swc/reduced-motion',
  {
    missing:
      'This stylesheet has motion (a transform, position, or size change, or a repeating animation) but no @media (prefers-reduced-motion: reduce) block.',
    uncovered: (selector, family) =>
      `"${selector}" has motion, but the @media (prefers-reduced-motion: reduce) block doesn't set its ${family === 'scroll' ? 'scroll-behavior' : `${family}`}. Add the element to the block.`,
    transitionNone:
      'Use transition-duration: 0ms instead of transition: none, so the reduced-motion block overrides only the timing and keeps the base transition intact.',
  },
  `${DOCS_URL}/01_component-css.md#reduced-motion`,
  (root, report) => {
    const isReduced = (node) =>
      hasAncestorAtRule(node, 'media', /prefers-reduced-motion\s*:\s*reduce/);
    const movingKeyframes = new Set();
    const knownKeyframes = new Set();
    root.walkAtRules('keyframes', (atRule) => {
      knownKeyframes.add(atRule.params.trim());
      atRule.walkDecls((decl) => {
        if (MOVEMENT_PROPERTY.test(decl.prop)) {
          movingKeyframes.add(atRule.params.trim());
        }
      });
    });

    // Each reduced-motion override: the element it reaches and what it stops.
    const overrides = [];
    let hasReducedMotion = false;
    root.walkAtRules('media', (atRule) => {
      if (/prefers-reduced-motion\s*:\s*reduce/.test(atRule.params)) {
        hasReducedMotion = true;
      }
    });

    const moving = [];
    root.walkDecls((decl) => {
      const value = decl.value.trim();
      if (isReduced(decl)) {
        if (decl.prop === 'transition' && value === 'none') {
          report(decl, 'transitionNone', {
            apply: () => {
              decl.prop = 'transition-duration';
              decl.value = '0ms';
            },
            node: decl,
          });
        }
        // A block nested in a rule applies to that rule's element.
        const owner = closestRule(decl);
        if (owner && decl.prop === 'display' && value === 'none') {
          for (const selector of resolvedSelectors(owner)) {
            overrides.push({
              family: 'hidden',
              subject: motionSubject(selector),
            });
          }
        }
        if (owner) {
          for (const [family, pattern] of Object.entries(MOTION_FAMILY)) {
            if (pattern.test(decl.prop)) {
              for (const selector of resolvedSelectors(owner)) {
                overrides.push({ family, subject: motionSubject(selector) });
              }
            }
          }
        }
        return;
      }
      if (
        hasAncestorAtRule(decl, 'media', /prefers-reduced-motion/) ||
        value === 'none' ||
        TIME.test(value)
      ) {
        return;
      }
      let family;
      if (decl.prop === 'transition' || decl.prop === 'transition-property') {
        if (
          transitionedProperties(decl).some((prop) =>
            MOVEMENT_PROPERTY.test(prop)
          )
        ) {
          family = 'transition';
        }
      } else if (decl.prop === 'animation' || decl.prop === 'animation-name') {
        const tokens = value.split(/[\s,]+/);
        const named = tokens.filter((token) => knownKeyframes.has(token));
        // A repeating animation can blink or flash whatever it changes.
        if (
          tokens.includes('infinite') ||
          (named.length
            ? named.some((name) => movingKeyframes.has(name))
            : decl.prop === 'animation-name')
        ) {
          family = 'animation';
        }
      } else if (decl.prop === 'animation-iteration-count') {
        if (value.split(/[\s,]+/).includes('infinite')) {
          family = 'animation';
        }
      } else if (decl.prop === 'scroll-behavior' && value === 'smooth') {
        family = 'scroll';
      }
      if (family) {
        moving.push({ decl, family });
      }
    });

    if (!moving.length) {
      return;
    }
    if (!hasReducedMotion) {
      report(moving[0].decl, 'missing');
      return;
    }
    for (const { decl, family } of moving) {
      const owner = closestRule(decl);
      if (!owner) {
        continue;
      }
      const uncovered = resolvedSelectors(owner).find((selector) => {
        const subject = motionSubject(selector);
        return !overrides.some(
          (override) =>
            (override.family === family &&
              subjectCovers(override.subject, subject)) ||
            (override.family === 'hidden' &&
              subjectCovers(override.subject, subject, true))
        );
      });
      if (uncovered) {
        report(decl, 'uncovered', uncovered.trim(), family);
      }
    }
  },
  { fixable: true }
);

/* ── swc/no-condition-after-host ─────────────────────── */

const noConditionAfterHost = defineRule(
  'swc/no-condition-after-host',
  {
    rejected: (selector) =>
      `"${selector}" puts a condition after :host, which never matches. Put it inside the parentheses, for example :host(:focus-visible).`,
  },
  `${DOCS_URL}/01_component-css.md#when-to-use-host`,
  (root, report) => {
    root.walkRules((rule) => {
      const invalid = rule.selectors.find((selector) =>
        /^(:(?!:)|[[.#])/.test(afterHost(selector) ?? '')
      );
      if (invalid) {
        report(rule, 'rejected', invalid.trim());
      }
    });
  }
);

/* ── swc/no-nested-host-pseudo ───────────────────────── */

const noNestedHostPseudo = defineRule(
  'swc/no-nested-host-pseudo',
  {
    rejected: (selector) =>
      `"${selector}" nested in a :host() rule expands to a selector after :host(), which browsers ignore. Move the condition inside the :host() argument.`,
  },
  `${DOCS_URL}/05_anti-patterns.md#9-nesting-compound-pseudo-classes-on-host-via-css-nesting`,
  (root, report) => {
    root.walkRules((rule) => {
      const parent = closestRule(rule);
      if (!parent || !resolvedSelectors(parent).every(isHostOnlySelector)) {
        return;
      }
      const nested = rule.selectors.find((selector) =>
        /^&(?!::)[^\s>+~]/.test(selector.trim())
      );
      if (nested) {
        report(rule, 'rejected', nested.trim());
      }
    });
  }
);

/* ── swc/slotted-box-sizing ──────────────────────────── */

const SLOTTED_SIZING =
  /^(inline-size|block-size|width|height|aspect-ratio|max-(inline-size|block-size|width|height))$/;

// Keywords that don't size the box from its own dimensions, so box-sizing
// makes no difference.
const SIZE_KEYWORD =
  /^(auto|none|unset|initial|inherit|revert|revert-layer|fit-content|min-content|max-content)$/;

const slottedBoxSizing = defineRule(
  'swc/slotted-box-sizing',
  {
    rejected:
      "A ::slotted() rule that sets a size needs its own box-sizing: border-box. The * reset doesn't reach slotted light DOM content.",
  },
  `${DOCS_URL}/05_anti-patterns.md#13-missing-box-sizing-on-sized-slotted-rules`,
  (root, report) => {
    root.walkRules((rule) => {
      if (!/::slotted\(/.test(rule.selector)) {
        return;
      }
      const sizing = rule.nodes.find(
        (node) =>
          node.type === 'decl' &&
          SLOTTED_SIZING.test(node.prop) &&
          !SIZE_KEYWORD.test(node.value.trim())
      );
      const hasBoxSizing = rule.some(
        (node) => node.type === 'decl' && node.prop === 'box-sizing'
      );
      if (sizing && !hasBoxSizing) {
        report(sizing, 'rejected');
      }
    });
  }
);

/* ── swc/compound-class-where ────────────────────────── */

// Keeps the first class in each compound and moves the others into :where(),
// so `.a.b.c` becomes `.a:where(.b.c)`.
const wrapExtraClasses = (selector) =>
  selectorParser((selectors) => {
    selectors.each((complex) => {
      let compound = [];
      const flush = () => {
        const classes = compound.filter((node) => node.type === 'class');
        if (classes.length > 1) {
          const [first, ...extra] = classes;
          const inner = selectorParser.selector();
          for (const node of extra) {
            node.remove();
            inner.append(node);
          }
          const where = selectorParser.pseudo({ value: ':where' });
          where.append(inner);
          first.parent.insertAfter(first, where);
        }
        compound = [];
      };
      for (const node of [...complex.nodes]) {
        if (node.type === 'combinator') {
          flush();
        } else {
          compound.push(node);
        }
      }
      flush();
    });
  }).processSync(selector);

const compoundClassWhere = defineRule(
  'swc/compound-class-where',
  {
    rejected: (selector) =>
      `"${selector}" chains classes on one element. Wrap the extra classes in :where() to keep specificity at one class.`,
  },
  `${DOCS_URL}/01_component-css.md#managing-specificity`,
  (root, report) => {
    root.walkRules((rule) => {
      const chained = rule.selectors.find((selector) =>
        stripNested(selector)
          .split(/\s*[\s>+~]\s*/)
          .some((compound) => (compound.match(/\.[\w-]+/g) ?? []).length > 1)
      );
      if (chained) {
        report(rule, 'rejected', chained.trim(), {
          apply: () => {
            rule.selector = wrapExtraClasses(rule.selector);
          },
          node: rule,
        });
      }
    });
  },
  { fixable: true }
);

/* ── swc/size-variant-sets-custom-properties ─────────── */

// Properties that decide how the host takes part in layout, which the host
// layout rules allow a :host() rule to set directly.
const HOST_LAYOUT_PROPERTY =
  /^(display|position|inset(-[\w-]+)?|z-index|inline-size|block-size|width|height|(min|max)-(inline-size|block-size|width|height)|align-self|justify-self|place-self|flex(-[\w-]+)?|grid(-[\w-]+)?|order|box-sizing|vertical-align|contain(-[\w-]+)?|container(-[\w-]+)?)$/;

const sizeVariantSetsCustomProperties = defineRule(
  'swc/size-variant-sets-custom-properties',
  {
    rejected: (prop) =>
      `"${prop}" is set directly in a :host([size]) or :host([variant]) rule. Size and variant rules set exposed custom properties, which the internal element reads, so consumers can still override them.`,
  },
  `${DOCS_URL}/02_custom-properties.md#selector-conventions`,
  (root, report) => {
    root.walkRules((rule) => {
      const applies = rule.selectors.some(
        (selector) =>
          isHostOnlySelector(selector) &&
          /\[(size|variant)\b/.test(selector) &&
          !/:(?!not\b|where\b|is\b|lang\b|dir\b)[\w-]+/.test(
            selector.trim().replace(/^:host/, '')
          )
      );
      if (!applies) {
        return;
      }
      for (const node of rule.nodes ?? []) {
        if (
          node.type === 'decl' &&
          !node.prop.startsWith('--') &&
          !HOST_LAYOUT_PROPERTY.test(node.prop)
        ) {
          report(node, 'rejected', node.prop);
        }
      }
    });
  }
);

/* ── swc/exposed-property-on-host ───────────────────── */

// Returns what follows the leading :host or :host(...) compound, or null when
// the selector doesn't start with :host.
const afterHost = (selector) => {
  const trimmed = selector.trim();
  if (!trimmed.startsWith(':host')) {
    return null;
  }
  let index = ':host'.length;
  if (trimmed[index] === '(') {
    let depth = 0;
    for (; index < trimmed.length; index += 1) {
      if (trimmed[index] === '(') {
        depth += 1;
      } else if (trimmed[index] === ')' && --depth === 0) {
        index += 1;
        break;
      }
    }
  }
  return trimmed.slice(index);
};

const exposedPropertyOnHost = defineRule(
  'swc/exposed-property-on-host',
  {
    rejected: (prop) =>
      `"${prop}" is set on an internal element, which wins over a consumer's override on the host. Set it in the :host() rule instead. For an intentional exclusion, disable this rule with a reason.`,
  },
  `${DOCS_URL}/02_custom-properties.md#selector-conventions`,
  (root, report) => {
    const file = root.source?.input?.file;
    if (!file) {
      return;
    }
    const prefix = `--swc-${path.basename(file, '.css')}-`;
    root.walkDecls((decl) => {
      if (
        !decl.prop.startsWith(prefix) ||
        decl.parent?.type !== 'rule' ||
        hasAncestorAtRule(decl, 'media', /forced-colors/)
      ) {
        return;
      }
      const internal = resolvedSelectors(decl.parent).some((selector) => {
        const rest = afterHost(selector);
        return (
          rest !== null && /^\s+\S/.test(rest) && !rest.includes('::slotted')
        );
      });
      if (internal) {
        report(decl, 'rejected', decl.prop);
      }
    });
  }
);

/* ── swc/no-single-use-private-property ─────────────── */

// A value that only passes another value along: one var(), optionally with a
// var() or token() fallback, or one token().
const RENAME_VALUE =
  /^(var\(--[\w-]+(,\s*(token\([^()]*\)|var\(--[\w-]+(,\s*token\([^()]*\))?\)))?\)|token\([^()]*\))$/;
const MATH_FUNCTIONS = new Set(['calc', 'min', 'max', 'clamp']);

// Whether the position sits inside a math function, at any nesting depth.
const insideMathFunction = (value, index) => {
  const open = [];
  for (const [token, name] of value
    .slice(0, index)
    .matchAll(/([\w-]*)\(|\)/g)) {
    if (token === ')') {
      open.pop();
    } else {
      open.push(name.toLowerCase());
    }
  }
  return open.some((name) => MATH_FUNCTIONS.has(name));
};

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);
const PRIVATE_SEARCH_ROOTS = ['gen2/packages/swc', 'gen2/packages/core'];
const SKIPPED_DIRECTORY =
  /[/\\](node_modules|dist|storybook-static|global)([/\\]|$)/;

// Every file outside the stylesheet being linted that mentions each private
// property, so a property set from TypeScript or read by another stylesheet
// is never reported. Built once per process.
let privateReferences;
const filesReferencing = (name) => {
  if (!privateReferences) {
    privateReferences = new Map();
    for (const root of PRIVATE_SEARCH_ROOTS) {
      for (const entry of readdirSync(path.join(repoRoot, root), {
        recursive: true,
      })) {
        const file = path.join(repoRoot, root, entry);
        if (
          !/\.(ts|css)$/.test(file) ||
          file.endsWith('.d.ts') ||
          SKIPPED_DIRECTORY.test(file)
        ) {
          continue;
        }
        for (const [match] of readFileSync(file, 'utf8').matchAll(
          /--_swc-[\w-]+/g
        )) {
          if (!privateReferences.has(match)) {
            privateReferences.set(match, new Set());
          }
          privateReferences.get(match).add(file);
        }
      }
    }
  }
  return privateReferences.get(name) ?? new Set();
};

const atRuleAncestors = (node) => {
  const ancestors = [];
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === 'atrule') {
      ancestors.push(parent);
    }
  }
  return ancestors;
};

// The declaration must apply wherever the read does: the same rule, an
// unconditional wrapper class, or a rule whose selector the read's selector
// extends, all under the same at-rules.
const declarationCoversRead = (declRule, readRule) => {
  if (declRule === readRule) {
    return true;
  }
  const readContext = atRuleAncestors(readRule);
  if (
    atRuleAncestors(declRule).some((atRule) => !readContext.includes(atRule))
  ) {
    return false;
  }
  if (
    declRule.selectors.every((selector) => /^\.[\w-]+$/.test(selector.trim()))
  ) {
    return true;
  }
  return readRule.selectors.every((readSelector) =>
    declRule.selectors.some((declSelector) =>
      readSelector.trim().startsWith(`${declSelector.trim()} `)
    )
  );
};

const noSingleUsePrivateProperty = defineRule(
  'swc/no-single-use-private-property',
  {
    rejected: (prop) =>
      `"${prop}" only passes along one value and is read once. Use the value directly where it's read. Keep a private property when it's read more than once or inside calc(), where a name keeps the expression readable.`,
  },
  `${DOCS_URL}/02_custom-properties.md#private-properties`,
  (root, report) => {
    const file = root.source?.input?.file;
    const declarations = new Map();
    const reads = new Map();
    root.walkDecls((decl) => {
      if (decl.prop.startsWith('--_swc-')) {
        declarations.set(decl.prop, [
          ...(declarations.get(decl.prop) ?? []),
          decl,
        ]);
      }
      for (const match of decl.value.matchAll(
        /var\(\s*(--_swc-[\w-]+)\s*([,)])/g
      )) {
        reads.set(match[1], [
          ...(reads.get(match[1]) ?? []),
          {
            decl,
            hasFallback: match[2] === ',',
            insideMath: insideMathFunction(decl.value, match.index),
          },
        ]);
      }
    });

    for (const [name, [decl, ...moreDecls]] of declarations) {
      const [read, ...moreReads] = reads.get(name) ?? [];
      if (
        moreDecls.length ||
        !read ||
        moreReads.length ||
        read.hasFallback ||
        read.insideMath ||
        !RENAME_VALUE.test(decl.value.replace(/\s+/g, ' ').trim()) ||
        decl.parent?.type !== 'rule' ||
        read.decl.parent?.type !== 'rule' ||
        !declarationCoversRead(decl.parent, read.decl.parent)
      ) {
        continue;
      }
      const elsewhere = [...filesReferencing(name)].filter(
        (other) => !file || path.resolve(other) !== path.resolve(file)
      );
      if (elsewhere.length) {
        continue;
      }
      report(decl, 'rejected', name);
    }
  }
);

/* ── swc/host-hidden ───────────────────────────────── */

const HIDDEN_SELECTOR = ':host([hidden])';

const parseOneSelector = (selector) => {
  try {
    return selectorParser().astSync(selector.trim()).nodes[0];
  } catch {
    // Unparseable selectors are reported by stylelint's own syntax rules.
    return undefined;
  }
};

const compareSpecificity = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

// Specificity as [ids, classes, types]. `:host(x)` counts as one pseudo-class
// plus the specificity of `x`.
const specificityOfNode = (node) => {
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const max = (list) =>
    list.reduce(
      (best, value) => (compareSpecificity(value, best) > 0 ? value : best),
      [0, 0, 0]
    );
  switch (node.type) {
    case 'selector':
      return node.nodes.reduce(
        (sum, child) => add(sum, specificityOfNode(child)),
        [0, 0, 0]
      );
    case 'id':
      return [1, 0, 0];
    case 'class':
    case 'attribute':
      return [0, 1, 0];
    case 'tag':
      return [0, 0, 1];
    case 'pseudo': {
      const value = node.value.toLowerCase();
      if (value.startsWith('::')) {
        return [0, 0, 1];
      }
      const args = max(node.nodes.map(specificityOfNode));
      if (value === ':where') {
        return [0, 0, 0];
      }
      if ([':is', ':not', ':has', ':matches'].includes(value)) {
        return args;
      }
      return add([0, 1, 0], value.startsWith(':host') ? args : [0, 0, 0]);
    }
    default:
      return [0, 0, 0];
  }
};

const specificityOf = (selector) => {
  const parsed = parseOneSelector(selector);
  return parsed ? specificityOfNode(parsed) : [0, 0, 0];
};

const HIDDEN_SPECIFICITY = specificityOf(HIDDEN_SELECTOR);

const isDisplayDecl = (node) =>
  node.type === 'decl' && node.prop.toLowerCase() === 'display';

const isDisplayNone = (decl) => decl.value.trim().toLowerCase() === 'none';

const sourceOffset = (node, edge = 'start') => node.source?.[edge]?.offset ?? 0;

// Whether `decl` keeps the host displayed over a `display: none` rule with the
// hidden selector's specificity at `hidden.offset`.
const displayWins = (decl, hostSpecificity, hidden) => {
  if (Boolean(decl.important) !== hidden.important) {
    return Boolean(decl.important);
  }
  const order = compareSpecificity(hostSpecificity, HIDDEN_SPECIFICITY);
  return order > 0 || (order === 0 && sourceOffset(decl) > hidden.offset);
};

const isHiddenSelector = (selector) =>
  selector.replace(/\s+/g, '') === HIDDEN_SELECTOR;

const hostHiddenName = 'swc/host-hidden';

const hostHiddenMessages = ruleMessages(hostHiddenName, {
  missing: (value) =>
    `":host" sets "display: ${value}", which overrides the hidden attribute. Add ":host([hidden]) { display: none; }" after the "*" rule, outside any at-rule.`,
  overridden: (value) =>
    `This ":host(...)" rule sets "display: ${value}" and wins over ":host([hidden])" (higher specificity, "!important", or a later rule). Move ":host([hidden])" below it, or use "display: none !important" there.`,
});

// An author `display` on :host beats the user agent's `[hidden] { display:
// none }`, so without this rule the hidden attribute stops hiding the element.
const hostHidden = createPlugin(hostHiddenName, (primary) => (root, result) => {
  if (!validateOptions(result, hostHiddenName, { actual: primary })) {
    return;
  }

  const displays = [];
  root.walkRules((rule) => {
    const hostSelectors = resolvedSelectors(rule).filter(
      (selector) =>
        isOnHost(selector) && !/:not\(\s*\[hidden\]\s*\)/.test(selector)
    );
    if (hostSelectors.length === 0) {
      return;
    }
    const hostSpecificity = hostSelectors
      .map(specificityOf)
      .reduce((best, value) =>
        compareSpecificity(value, best) > 0 ? value : best
      );
    rule.each((node) => {
      if (isDisplayDecl(node) && !isDisplayNone(node)) {
        displays.push({ decl: node, specificity: hostSpecificity });
      }
    });
  });

  if (displays.length === 0) {
    return;
  }

  // The last top-level `:host([hidden]) { display: none }`; no media,
  // support, or container query can switch it off.
  let hidden;
  root.each((rule) => {
    if (rule.type !== 'rule' || !rule.selectors.some(isHiddenSelector)) {
      return;
    }
    rule.each((node) => {
      if (isDisplayDecl(node) && isDisplayNone(node)) {
        hidden = {
          important: Boolean(node.important),
          offset: sourceOffset(rule),
        };
      }
    });
  });

  if (hidden) {
    for (const { decl, specificity } of displays) {
      if (displayWins(decl, specificity, hidden)) {
        report({
          ruleName: hostHiddenName,
          result,
          node: decl,
          word: decl.prop,
          message: hostHiddenMessages.overridden(decl.value),
        });
      }
    }
    return;
  }

  const firstDisplay = displays[0].decl;
  report({
    ruleName: hostHiddenName,
    result,
    node: firstDisplay,
    word: firstDisplay.prop,
    message: hostHiddenMessages.missing(firstDisplay.value),
    fix: () => {
      // Insert after the `*` reset (swc/component-rule-order wants it right
      // after the base :host), or after a later top-level rule that sets
      // display on the host.
      let anchor = displays.at(-1).decl.parent;
      while (anchor.parent && anchor.parent.type !== 'root') {
        anchor = anchor.parent;
      }
      const universal = root.nodes.find(
        (node) =>
          node.type === 'rule' &&
          node.selectors.some((selector) => selector.trim() === '*')
      );
      if (
        universal &&
        (anchor.type !== 'rule' ||
          sourceOffset(anchor) < sourceOffset(universal))
      ) {
        anchor = universal;
      }
      const position = {
        important: false,
        offset: sourceOffset(anchor, 'end'),
      };
      const important = displays.some(({ decl, specificity }) =>
        displayWins(decl, specificity, position)
      );
      anchor.after(
        `\n\n${HIDDEN_SELECTOR} {\n  display: none${important ? ' !important' : ''};\n}`
      );
      // postcss drops `source` from inserted nodes; other rules need it.
      const inserted = anchor.next();
      inserted.source = anchor.source;
      inserted.walk((node) => {
        node.source = anchor.source;
      });
    },
  });
});
hostHidden.ruleName = hostHiddenName;
hostHidden.messages = hostHiddenMessages;
hostHidden.rule.meta = {
  url: `${DOCS_URL}/01_component-css.md#rule-order`,
  fixable: true,
};

/* ── swc/no-invalid-attribute-selector ─────────────── */

// `[.swc-A--x]` and `[#id]` parse as attribute selectors and never match.
const noInvalidAttributeSelector = defineRule(
  'swc/no-invalid-attribute-selector',
  {
    rejected: (attribute) =>
      `"[${attribute}]" is an attribute selector, so it never matches a ${attribute.startsWith('.') ? 'class' : 'ID'}. Use "${attribute}" without brackets.`,
  },
  `${DOCS_URL}/01_component-css.md`,
  (root, report) => {
    root.walkRules((rule) => {
      for (const selector of rule.selectors) {
        parseOneSelector(selector)?.walkAttributes((attribute) => {
          if (/^[.#]/.test(attribute.attribute)) {
            report(rule, 'rejected', attribute.attribute);
          }
        });
      }
    });
  }
);

export default [
  validToken,
  noPrivateOnHost,
  noArtifacts,
  ruleOrder,
  noSlotStyles,
  sectionBanner,
  noSizeSuffixedProperty,
  noFocusOutlineRemoval,
  importantOnlyOnSlotted,
  reducedMotion,
  noConditionAfterHost,
  noNestedHostPseudo,
  slottedBoxSizing,
  compoundClassWhere,
  sizeVariantSetsCustomProperties,
  exposedPropertyOnHost,
  noSingleUsePrivateProperty,
  hostHidden,
  noInvalidAttributeSelector,
];
