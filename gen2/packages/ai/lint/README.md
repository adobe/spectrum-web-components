# @adobe/spectrum-wc-lint

Deterministic guardrails for Spectrum Web Components markup written by people and AI agents. One rule set runs in two places:

- An ESLint 9+ plugin for editors and CI.
- A programmatic validator (`validateTemplate`, `validatePaths`) that returns JSON diagnostics for agent loops, CLIs, and MCP tools.

Rules read metadata from the Gen 2 custom elements manifest (`@adobe/spectrum-wc` and `@adobe/spectrum-wc-icons`) and the `--swc-*` tokens, plus a small overlay for rules the manifest cannot express (accessibility, composition, 1st-gen to Gen 2 mapping).

## Supported sources

| Source                           | How it is read                                                                   |
| -------------------------------- | -------------------------------------------------------------------------------- |
| HTML (`.html`, `.htm`)           | `parse5`, full documents and fragments, with `<style>` and `style="..."`         |
| Lit `html` and `css` templates   | ESLint AST or raw JS/TS source; `${...}` bindings are marked dynamic and skipped |
| JSX and TSX                      | `<swc-button>`, `<sp-action-menu>`, and React wrappers such as `<SwcButton>`     |
| CSS (`.css`)                     | Custom properties, gradients, and `display` on `swc-*` selectors                 |
| Markdown and MDX (`.md`, `.mdx`) | Fenced `html`, `xml`, `js`, `jsx`, `ts`, `tsx`, and `css` code blocks            |
| `package.json`                   | `@spectrum-web-components/*` dependencies                                        |

Every rule walks the full element tree, so problems inside wrappers such as `<sp-dialog-wrapper>` or `<swc-card>` are reported.

## ESLint

```js
// eslint.config.js
import swc from '@adobe/spectrum-wc-lint';

export default [
  ...swc.configs.recommended, // or strict, or migration
];
```

Each config enables the rules for JS and JSX, and adds the `swc/templates` processor for HTML, CSS, Markdown, MDX, and `package.json`. TS and TSX files are linted when your typescript-eslint config includes them.

Optional settings: `settings.swc = { cemPath, tokensDir, rootDir }`.

## Validator

```js
import {
  validateTemplate,
  validatePaths,
  applyFixes,
} from '@adobe/spectrum-wc-lint/validate';

const result = validateTemplate('<swc-btn variant="blue">Go</swc-btn>', {
  lang: 'html', // html, lit, js, jsx, ts, tsx, css, markdown, mdx, json
  preset: 'strict',
});
// {
//   ok: false,
//   summary: { errors, warnings, fixable },
//   diagnostics: [{ rule, severity, message, line, column, offset, suggestion, fixable, fix?, suggestedFix? }]
// }

const fixed = applyFixes(source, result.diagnostics, {
  includeSuggestions: true,
});
const report = await validatePaths(['src', 'docs/**/*.md'], {
  preset: 'migration',
});
```

`validatePaths` walks files, directories, and globs, skips `node_modules` and `.git`, and accepts `maxFiles` and `maxFileSize` limits.

## Rules

Severity per preset: recommended / strict / migration.

| Rule                             | Catches                                                                                 | Presets               |
| -------------------------------- | --------------------------------------------------------------------------------------- | --------------------- |
| `accessible-component`           | Missing accessible names (icon-only buttons, close buttons, avatars, meters, tabs, ...) | error / error / error |
| `no-deprecated`                  | Deprecated elements, attributes, and values; autofixes `variant="cta"`                  | warn / error / warn   |
| `required-attributes`            | Missing required attributes, such as `tab-id` on `<swc-tab>`                            | error / error / error |
| `valid-attribute-values`         | Values outside the manifest enum, and `disabled="false"` on boolean attributes          | error / error / error |
| `valid-slot-names`               | `slot` values the parent does not declare                                               | error / error / error |
| `valid-slot-children`            | Children a slot does not accept                                                         | error / error / error |
| `no-unknown-tags`                | Invented `swc-*` tags, with the closest real tag                                        | error / error / error |
| `no-misprefixed-tags`            | `<spectrum-button>`, `<s2-button>`, and `sp-*` tags mixed into Gen 2 templates          | error / error / error |
| `no-restricted-attributes`       | Attributes that are not in the manifest or global HTML, ARIA, or data attributes        | warn / error / warn   |
| `no-unknown-css-variable`        | `--swc-*` properties that are neither component properties nor tokens                   | warn / error / warn   |
| `no-mod-css-var-on-gen2`         | `--mod-*` and `--spectrum-*` properties on `swc-*` elements and in Gen 2 styles         | error / error / error |
| `no-tailwind-classes`            | Tailwind utilities on `swc-*` elements                                                  | warn / error / warn   |
| `no-custom-background-gradients` | Gradient backgrounds on `swc-*` elements                                                | warn / error / warn   |
| `no-display-override`            | `display` overrides on `swc-*` hosts (`display: none` is allowed)                       | warn / error / warn   |
| `no-excessive-primary-actions`   | More than `max` (default 2) accent buttons in one template                              | warn / error / warn   |
| `no-invalid-parent-elements`     | Items outside their container, such as `<swc-tab>` outside `<swc-tabs>`                 | error / error / error |
| `no-missing-slotted-elements`    | Empty required slots, such as the `label` slot of `<swc-accordion-item>`                | error / error / error |
| `no-nested-interactive-elements` | Controls inside controls, such as `<swc-button>` inside `<a href>`                      | error / error / error |
| `no-inline-event-handlers`       | `onclick="..."` and other inline handler attributes                                     | error / error / error |
| `no-per-component-theme-class`   | `swc-theme` classes on individual components instead of a root element                  | warn / error / warn   |
| `no-deprecated-sp-tags`          | 1st-gen `sp-*` tags with a Gen 2 replacement                                            | off / off / warn      |
| `no-deprecated-packages`         | `@spectrum-web-components/*` dependencies that `@adobe/spectrum-wc` replaces            | off / off / warn      |

## Metadata

Descriptors load from, in order: `cemPath`, `SWC_LINT_CEM_PATH`, `@adobe/spectrum-wc/customElements` resolved from `rootDir`, the sibling `gen2/packages/swc/dist` build, then the bundled `src/descriptors/snapshot.json`. Icons and tokens follow the same pattern.

To cover a new component, add its accessibility and composition rules to `src/descriptors/overlay.js`; no rule code changes are needed. After building `gen2/packages/swc` and `gen2/packages/icons`, refresh the snapshot with `node gen2/packages/ai/lint/scripts/build-snapshot.js` (or verify zero drift with `node gen2/packages/ai/lint/scripts/build-snapshot.js --check`).

## Tests

```sh
node --test gen2/packages/ai/lint/test/*.test.js
```

## Attribution

This package credits [`Rajdeepc/eslint-plugin-spectrum-wc`](https://github.com/Rajdeepc/eslint-plugin-spectrum-wc) (`Apache-2.0`, Adobe) as the original inspiration and starter architecture for its descriptor-driven Lit and JSX rules. See [`NOTICE.md`](./NOTICE.md) for license and attribution details.
