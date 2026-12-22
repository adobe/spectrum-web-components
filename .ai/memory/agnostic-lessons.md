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
- **Add new core controllers to the shared-resources inventory**: Whenever adding a new controller under `gen2/packages/core/controllers/`, add a row for it in `CONTRIBUTOR-DOCS/01_contributor-guides/16_gen2-shared-resources.md` under `## Controllers`.
- **Keep controller fields on `*Base` classes non-public**: Reactive controller fields on `*Base` classes should be `private` (when referenced internally) or annotated with `/** @internal */` when `protected` (for subclass access or to satisfy `noUnusedLocals` when instantiated purely for host side effects).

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
