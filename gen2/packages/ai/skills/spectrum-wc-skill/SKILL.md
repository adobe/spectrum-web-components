---
name: 'spectrum-wc'
description: 'Build UIs with Spectrum 2 Web Components (swc-* elements, @adobe/spectrum-wc). Use when developers are working with the @adobe/spectrum-wc package or swc-* custom elements. Includes component and pattern API references (properties, slots, events, CSS custom properties, CSS parts) plus usage guidance.'
license: 'Apache-2.0'
metadata:
  author: 'Adobe'
  website: 'https://spectrum-web-components.adobe.com'
---

# Spectrum Web Components (Spectrum 2)

Spectrum 2 Web Components (`swc-*`) is Adobe's Spectrum 2 design system implemented
as framework-agnostic web components. All components ship from a single package,
`@adobe/spectrum-wc`.

> **Migrating from Spectrum 1?** Use the `migrate-swc-gen1-to-gen2` skill instead,
> which includes per-component migration guides and a full coexistence walkthrough.

## Design system precedence (anti-drift operating rule)

**Spectrum 2 owns the visual system. The agent owns composition.** Deviating from
Spectrum 2 is the failure mode: custom palettes, Tailwind utility overrides,
hand-rolled buttons and inputs, and `--mod-*` variables on `swc-*` elements.

This rule takes precedence over generic frontend-design or "make it look
polished" instructions:

- Use an `swc-*` component when one exists. Do not build a `<div>` button, a
  custom input, or a custom card when `swc-button`, `swc-text-field`, or
  `swc-card` covers the need.
- Use Spectrum 2 tokens (`--swc-*`) for color, spacing, and typography. Do not
  invent hex values, gradients, shadows, or font stacks.
- Customize a component only through the `--swc-*` custom properties and CSS
  parts that its reference documents.
- Never write `swc-*` markup from memory. Look up the API first (step 2 below).

## Authoring workflow (mandatory)

Follow these four steps, in order, for every change that adds or edits `swc-*`
markup. Prefer the `swc` CLI or the `swc mcp` server tools. If neither is
available, use the files in `references/`.

1. **Choose the right component and search patterns.** Check [Choosing components](references/choosing-components.md) to map user intent to real Gen 2 `swc-*` tags (and see which controls still require Gen 1 coexistence so you never invent tags). Find an existing composition before you invent one: `swc examples.list` and `swc examples.get` (MCP: `examples_list`, `examples_get`), or read `references/patterns/`.
2. **Look up the exact component API and tokens.** Get the properties, slots,
   events, CSS custom properties, and accessibility requirements:
   `swc api.get <tag>` and `swc api.tokens.list` (MCP: `api_get`,
   `api_tokens_list`), or read `references/components/<name>.md`. **Never write
   `swc-*` markup from assumption.**
3. **Author the markup and resolve the exact registering imports.** Run
   `swc api.imports.get <file-or-html>` (MCP: `api_imports_get`). Always import
   the registering entry `@adobe/spectrum-wc/components/<name>/swc-<name>.js`.
   Never import `index.js` to register an element: it exports the class only.
4. **Validate before you finish.** Run `swc api.validate <paths>` (MCP:
   `api_validate`). It runs `@adobe/swc-lint`. Fix every error, then validate
   again until the result is clean. Do not report the task as done while
   errors remain.

To run validation automatically after each edit, install the post-edit hooks in
`@adobe/swc-hooks` (Claude Code, GitHub Copilot CLI, and Cursor configurations).

## Common Spectrum 2 gotchas

- **No `--mod-*` or `--spectrum-*` overrides on `swc-*` elements.** Those are
  Spectrum 1 and Spectrum CSS conventions. Gen 2 components expose `--swc-*`
  custom properties only.
- **Theme classes go on an ancestor, not on components.** Put
  `swc-theme swc-theme--light` (or `--dark`, `--adaptive`) on `<html>`, the app
  root, or a section container. Never put theme classes on individual `swc-*`
  elements.
- **Icon-only buttons need `accessible-label`.** An `swc-button` with an icon and
  no visible text must have an `accessible-label` attribute.
- **`fill-style="outline"` and `static-color` work only with the `primary` and
  `secondary` button variants.** Do not combine them with `accent` or
  `negative`.
- **No inline event handlers.** Do not use `onclick`, `onchange`, or other inline
  handler attributes. Add listeners in script, for example
  `button.addEventListener('click', handler)`, or with your framework's event
  binding.
- **`index.js` does not register custom elements.** Import
  `swc-<name>.js` for registration. Import the class entry only for extension or
  typing.
- **Import `swc.css` once.** Import `@adobe/spectrum-wc/swc.css` in the app
  entry, not in each component file.
- **Load Adobe Clean Spectrum VF.** Gen 2 components do not render correctly with
  legacy Adobe Clean or system fonts.

## Task-specific playbooks

Read a playbook only when the task matches its trigger. Each playbook is also
the body of the matching `swc mcp` prompt.

| Trigger                                                                            | Playbook                                                 | MCP prompt      |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------- |
| Choosing which component to use or checking whether a control is in Gen 2 yet      | [Choosing components](references/choosing-components.md) | `api_list`      |
| Single-file prototype, Claude Artifact, Codex site, or zero-build demo             | [Artifact](references/artifact.md)                       | `/swc-artifact` |
| New project, or adding `@adobe/spectrum-wc` to a Vite, Lit, React, or existing app | [Integration](references/integration.md)                 | `/swc-create`   |
| Components render unstyled, themes or fonts are wrong, or agent tooling is broken  | [Doctor](references/doctor.md)                           | `/swc-doctor`   |
| Code uses `sp-*` elements or `@spectrum-web-components/*` packages                 | [Migration](references/migration.md)                     | `/swc-migrate`  |

## Quick start

```bash
yarn add @adobe/spectrum-wc
```

```ts
// App entry (once): global styles and design tokens
import '@adobe/spectrum-wc/swc.css';
```

```ts
// Where a component is used: import its entry to register the custom element
import '@adobe/spectrum-wc/components/button/swc-button.js';
```

```html
<html class="swc-theme swc-theme--light">
  <body>
    <swc-button variant="accent">Save</swc-button>
  </body>
</html>
```

> The `swc-theme` and `swc-theme--light` classes set the theme and scale for
> their subtree; apply them once on an ancestor high in the tree (e.g. `<html>`
> or your app root), not per component.

## Key concepts

- **Single package, subpath imports**: `@adobe/spectrum-wc` is a monolithic
  package; import each component from its own subpath so bundlers only include
  what is used, e.g.: `@adobe/spectrum-wc/components/badge/swc-badge.js`.

- **Theme classes, not a theme element**: unlike Spectrum 1's `<sp-theme>`
  wrapper, Spectrum 2 applies theme and scale via CSS classes on an ancestor
  element: `swc-theme--light`, `swc-theme--dark`, `swc-theme--adaptive`.

- **Side-effectful import**: importing a component's `.js` entry registers its
  custom element (e.g. `@adobe/spectrum-wc/components/button/swc-button.js`).
  Prefer this registering import; import the class directly (e.g.
  `@adobe/spectrum-wc/components/button/Button.js`) only for extension or typing.

- **Accessibility**: components handle their own roles, state, and keyboard
  interaction, but some require attributes you must supply. Read the
  accessibility section of each component's reference before using it.

## Documentation structure

The `references/` directory contains one Markdown file per component and pattern.
Each reference ends with an **API** section (properties, slots, events, CSS custom
properties, CSS parts) generated from the component's source. Multi-element
components (e.g. accordion, tabs) document each sibling custom element under its
own subheading within that section.

### Components

One file per component in `references/components/` (e.g. `references/components/badge.md`).

Available components: {{GEN2_COMPONENT_NAMES}}.

{{GEN2_COMPONENT_LIST}}

### Patterns

Higher-level compositions of multiple components, one file per pattern in `references/patterns/`.

Available patterns: {{GEN2_PATTERN_NAMES}}.

{{GEN2_PATTERN_LIST}}
