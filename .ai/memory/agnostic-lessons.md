---
description: Accumulated lessons for agents working in this repository, covering the lessons store, the gen2 styling API prefix, generated build output, and documentation style.
paths:
  - '**'
---

# Lessons learned

Accumulated lessons from working sessions on this project. Grouped by category. Update in place; don't append chronologically. Lessons that a linter or validator enforces are deleted, not kept here.

---

## Project structure

- **`.ai/memory/` is the persistent lessons store**: Lessons and cross-session notes belong here, not in session-handoff documents or code comments.
- **Stage new `.ai/` sources before `yarn lint:ai`**: `yarn ai:sync` reads untracked files, but `yarn lint:ai` reads only git-tracked ones, so an unstaged new rule or lessons file makes it report `.ai/README.md` as out of date.

---

## Styling API

- **gen2 components expose `--swc-*` custom properties**: A gen2 component's public styling API, meaning the custom properties it documents with `@cssprop` and that consumers set to override it, uses the `--swc-*` prefix (for example `--swc-badge-height`). `--mod-*` and `--spectrum-*` are gen1 and Spectrum CSS conventions. Use them in gen2 docs, examples, and JSDoc only when a gen1 to gen2 migration guide compares the two. Stylelint's `custom-property-pattern` and `swc/no-spectrum-css-artifacts` enforce the prefix in gen2 CSS, and ESLint's `swc/no-legacy-spectrum-names` rejects the old prefixes in gen2 source; prose in MDX pages is still up to you.

---

## Generated files

- **Keep regenerated build output**: When `yarn build` rewrites a generated file, such as `gen2/packages/swc/stylesheets/global/global-*.css` (built from component CSS by `gen2/packages/tools/vite-global-elements-css`), commit the regenerated file even if the diff looks unrelated, such as reordered properties. The committed copy was stale. Revert it only if the diff contradicts its source.

---

## Documentation

- **Contributor component-planning markdown**: Prefer plain sentences with backticks for roles, elements, and code. Bold is fine sparingly for scanning cues; follow `component-accessibility-specification` skill (about 30% cap on bold markup for body prose, single spans for multi-word emphasis).
- **Don't hard-wrap prose**: `.prettierrc.yaml` sets `printWidth: 80` but leaves `proseWrap` at its default, `preserve`, so Prettier never reflows Markdown prose. Write each paragraph on one line in `.md` and `.mdx` files, and break lines only for structure: list items, headings, tables, and code. Reviewers have flagged hand-wrapped prose as diff noise. <!-- enforcedBy: yarn lint:prose -->
