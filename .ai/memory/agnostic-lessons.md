---
description: Accumulated lessons for agents working in this repository, covering path depths, module format, repository layout, the gen2 styling API prefix, generated build output, Storybook tag conventions, and documentation style.
paths:
  - '**'
excludeAgent: code-review
---

# Lessons learned

Accumulated lessons from working sessions on this project. Grouped by category. Update in place — do not append chronologically.

---

## Path resolution

- **`gen2/packages/swc/AGENTS.md` is 3 levels deep**: Relative paths from this file need `../../../` to reach the repo root — not `../../`. Wrong: `../../linters/foo.js`. Correct: `../../../linters/foo.js`.

---

## Project structure

- **Root `package.json` has `"type": "module"`**: All `.js` scripts in this repo use ESM `import`/`export` syntax. Write new scripts with `import`, not `require`.
- **`linters/` is at the repo root**: The `stylelint-property-order.js` and ESLint plugin live at `linters/`, not inside `gen2/` or `1st-gen/`.
- **`.ai/memory/` is the persistent lessons store**: Lessons and cross-session notes belong here, not in session-handoff documents or code comments. Each lessons file needs instruction frontmatter (`description` and a quoted `paths` list) so `yarn ai:sync` loads it as a path-scoped instruction; `yarn lint:ai` fails without it.
- **Stage new `.ai/` sources before `yarn lint:ai`**: `yarn ai:sync` reads untracked files, but the check in `yarn lint:ai` reads only git-tracked ones. An unstaged new rule or lessons file makes it report `.ai/README.md` as out of date.

---

## Component patterns

- **`.internal.stories.ts` files don't need `migrated` tag**: Files named `*.internal.stories.ts` (for example, `icon.internal.stories.ts`) are dev-only and are exempt from the `tags: ['migrated']` requirement on the meta object.
- **`utility` is a valid meta tag**: The `typography` component uses `tags: ['migrated', 'utility']` on its meta — `utility` is a legitimate tag alongside `migrated`.

---

## Styling API

- **gen2 components expose `--swc-*` custom properties**: A gen2 component's public styling API, meaning the custom properties it documents with `@cssprop` and that consumers set to override it, uses the `--swc-*` prefix (for example `--swc-badge-height`). `--mod-*` and `--spectrum-*` are 1st-gen and Spectrum CSS conventions. Use them in gen2 docs, examples, and JSDoc only when a 1st-gen to gen2 migration guide compares the two. Stylelint's `custom-property-pattern` doesn't enforce the prefix.

---

## Generated files

- **Keep regenerated build output**: When `yarn build` rewrites a generated file, such as `gen2/packages/swc/stylesheets/global/global-*.css` (built from component CSS by `gen2/packages/tools/vite-global-elements-css`), commit the regenerated file even if the diff looks unrelated, such as reordered properties. The committed copy was stale. Revert it only if the diff contradicts its source.

---

## Documentation

- **Contributor component-planning markdown**: Prefer plain sentences with backticks for roles, elements, and code. Bold is fine sparingly for scanning cues; follow `component-accessibility-specification` skill (≈30% cap on bold markup for body prose, single spans for multi-word emphasis).
- **Don't hard-wrap prose**: `.prettierrc.yaml` sets `printWidth: 80` but leaves `proseWrap` at its default, `preserve`, so Prettier never reflows Markdown prose. Write each paragraph on one line in `.md` and `.mdx` files, and break lines only for structure: list items, headings, tables, and code. Reviewers have flagged hand-wrapped prose as diff noise.
- **Changesets**: Use inline code (for example `` `Space` ``, `` `Enter` ``) or backtick-wrapped full tags rather than bare `<kbd>` HTML in `.changeset/*.md`.

---

## Testing and VRTs

- **Reuse shared VRT helpers**: Before writing popover-opening or layout scaffolding in a component's `.vrt.ts` file, check sibling components for shared helpers (for example `gen2/packages/swc/components/menu/test/vrt/menu-vrt-helpers.ts`) and import `createOpenPlay`, `menuVrtParameters`, and `vrtPage` instead of duplicating them.
- **Use section separators in `.test.ts` files**: Separate test helpers (`// ─── Test helpers ───`) and each exported test story (`// ──────\n// TEST: <Topic>\n// ──────`) to match existing gen2 suites such as `menu-item.test.ts`.
- **Add failure messages to every `expect()` call**: In both `.test.ts` (Vitest/Storybook) and `.a11y.spec.ts` (Playwright) files, pass a clear second-argument failure message to every `expect(actual, 'description')` assertion.
- **Query custom elements with `getComponent` / `getComponents`**: In `.test.ts` play functions, use `getComponent` and `getComponents` from `@swc-test-helpers/dom` instead of raw `canvasElement.querySelector` / `querySelectorAll` so every queried custom element awaits upgrade and `updateComplete`.
