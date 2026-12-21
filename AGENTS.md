# Agent instructions

`.ai/` is the canonical, tool-agnostic source for this repository's AI rules, skills, and lessons. Coding agents read it through native discovery paths, symlinks, and generated files, so there's nothing to load by hand. See [`.ai/README.md`](./.ai/README.md) for the catalog and the authoring guide.

## Where things live

| What                   | Location                                                              | How tools load it                                                 |
| ---------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Always-on instructions | `AGENTS.md` files (this one, plus nested ones in `gen2/`, `1st-gen/`) | Read directly; the nearest one applies to the directory you're in |
| Path-scoped rules      | [`.ai/rules/`](./.ai/rules/)                                          | Loaded when a matching file is in context                         |
| Lessons learned        | [`.ai/memory/`](./.ai/memory/)                                        | Loaded as path-scoped instructions                                |
| Skills                 | [`.ai/skills/`](./.ai/skills/) (`<name>/SKILL.md`)                    | Loaded when a task matches a skill's description, or by name      |
| Generated tool copies  | `.github/instructions/`, `.cursor/rules/`                             | Written by `yarn ai:sync`; never edit these                       |

Edit only `.ai/` sources. The pre-commit hook runs `yarn ai:sync`; run `yarn lint:ai` before you push.

## Conventions

- **Branch names:** follow the `branch-naming` skill (`<username>/<type>-<description>[-swc-<issue>]`). Branches that the Copilot app creates for its own sessions are exempt.
- **Commits:** conventional commits with a lowercase subject, enforced by commitlint. See the `conventional-commits` skill.
- **Generations:** gen1 (`1st-gen/`) and gen2 are independent. No gen1 package imports `@adobe/spectrum-wc-core`, so a fix in gen2 core doesn't fix gen1. For where gen2 code goes, see the [`gen2-placement`](./.ai/rules/gen2-placement.md) rule.

## Verification

Claim only what a command proved. Use the command in this table for each claim, and report the exact command and its result.

| Claim                                         | Command that proves it                                                                                                                                                                                                                             |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| My change passes the fast checks              | `yarn verify:changed` (lint, type-check, CEM, and related tests for changed files)                                                                                                                                                                 |
| gen2 is ready to merge                        | `yarn verify` (the full gen2 gate)                                                                                                                                                                                                                 |
| Types are correct                             | `yarn type-check:gen2`. `yarn build:gen2` uses esbuild, doesn't type-check, and skips `*.vrt.ts` files, so a green build is not type evidence                                                                                                      |
| Lit templates bind correctly                  | `yarn lint:lit` (lit-analyzer on gen2 core and swc)                                                                                                                                                                                                |
| gen2 tests pass                               | `yarn test:gen2`. The tests need the Custom Elements Manifest: run `yarn workspace @adobe/spectrum-wc analyze` first if `dist/custom-elements.json` is missing, otherwise every test file fails with "Failed to fetch dynamically imported module" |
| Repository contracts hold                     | `yarn validate` (all `validate:*` checks)                                                                                                                                                                                                          |
| Per-unit MDX docs pages conform               | `yarn lint:docs-pages`                                                                                                                                                                                                                             |
| Prose follows the mechanical writing rules    | `yarn lint:prose`                                                                                                                                                                                                                                  |
| `.ai/` sources and generated copies are valid | `yarn lint:ai`                                                                                                                                                                                                                                     |

Skills and rules point to this table. Don't copy it into them.

## Non-trivial changes

For non-trivial work (multiple files, unfamiliar areas, or complex behavior), follow the [`deep-understanding`](./.ai/skills/deep-understanding/SKILL.md) skill: research first, write findings to a persistent file (for example `research.md` at the repo root) when appropriate, and align with the user before large implementations.
