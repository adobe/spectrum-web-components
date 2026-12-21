<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../README.md) / [Contributor guides](README.md) / Working in the SWC repo

<!-- Document title (editable) -->

# Working in the SWC repo

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [About this guide](#about-this-guide)
- [Getting started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Installation](#installation)
    - [Configure git blame ignores (recommended)](#configure-git-blame-ignores-recommended)
- [Repository structure](#repository-structure)
- [Development workflow](#development-workflow)
    - [Developing](#developing)
    - [Testing](#testing)
    - [Linting](#linting)
    - [Checking your change](#checking-your-change)
    - [Git hooks](#git-hooks)
    - [Building](#building)
- [Command reference](#command-reference)

</details>

<!-- Document content (editable) -->

## About this guide

This guide covers the essential information you need to work effectively in the Spectrum Web Components (SWC) repository.

## Getting started

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: Version 20.10.0 or higher (check with `node --version`)
- **Yarn**: Version 4.6.0 or higher (check with `yarn --version`)
- **Git**: For version control (check with `git --version`)

### Installation

1. Clone the repository:

```bash
git clone https://github.com/adobe/spectrum-web-components.git
```

1. Install dependencies:

```bash
cd spectrum-web-components
yarn install
```

### Configure git blame ignores (recommended)

To make local `git blame` output ignore repository-wide formatting commits, run:

```bash
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

This setting uses the `.git-blame-ignore-revs` file in the repository root.

## Repository structure

SWC is currently in transition from its first generation (**1st-gen**) to its second generation (**gen2**).

> This transition is motivated by some important strategic goals. For more information, see [Objectives and Strategy](../03_project-planning/01_objectives-and-strategy.md).

Instead of creating a separate branch or repo for gen2, we are working on both projects side-by-side in this repository. The two generations are **independent** — there is no runtime dependency between them. Code in gen2 does not affect 1st-gen, and vice versa.

Reflecting this structure, the repository is organized into two top-level workspaces:

- **`1st-gen/`** contains all of the 1st-gen packages, tooling, and supporting materials. It is self-contained.

    While we'll continue doing work in `1st-gen` as needed to accomplish our goals, we expect this work to decrease steadily toward none.

- **`gen2/`** is a new workspace that we're building from the ground up to serve as a clean foundation for our future work. It includes:
  - A Core library (`packages/core/`), which contains behavior, API, and shared logic for gen2 components

  - The gen2 SWC library (`packages/swc/`).

Within both 1st-gen and gen2, the repo separates **components** (user-facing UI that matches Spectrum design) from **tools/utilities** (base classes, theme, grid, tokens, reactive controllers, etc.). For how we decide where new or existing code belongs, see [Tools vs packages](12_tools-vs-packages.md).

During this transition, depending on what you're trying to accomplish, you may end up working in `[1st-gen](/1st-gen/README.md)`, `[gen2](/gen2/README.md)`, or both. If you have any questions, [please ask](./01_getting-involved.md#community--support)—we're happy to help.

## Development workflow

The project's top-level `package.json` file defines [several commands](#command-reference) that can be run from the repository root, covering the most important parts of the development workflow.

> By default, each command is run in both the 1st-gen and gen2 workspaces, but you can add a `:1st-gen` or `:gen2` suffix to any command to run it for only one workspace.

### Developing

We use Storybook to interact with and test components as we develop them, as well as to document components and demonstrate usage patterns for our customers. There are separate Storybooks for 1st- and gen2.

**To start Storybook:**

```bash
yarn start
```

This command launches Storybook for both 1st- and gen2 and opens a browser tab for each.

### Testing

**To run all tests:**

```bash
yarn test
```

### Linting

The linter runs before each commit, but you can also run it manually.

**To check for linting issues:**

```bash
yarn lint
```

### Checking your change

Run the same gate that CI and the pre-push hook run before you open or update a pull request:

```bash
yarn verify:changed
```

It checks the files changed since the merge base with `origin/main`, including uncommitted and untracked files: ESLint, Stylelint, and Prettier on whole changed files, `yarn type-check:gen2`, `yarn lint:lit` when gen2 core or swc TypeScript changed, `yarn validate`, `yarn lint:ai` when `.ai/`, an `AGENTS.md`, or contributor docs changed, the tool tests that cover changed tool files, and `vitest related` for changed gen2 files. Useful flags:

- `--base <ref>`: compare with another ref instead of `origin/main`.
- `--only <checks>` and `--skip <checks>`: run a subset, for example `--only eslint,prettier`.
- `--json`: print one JSON report (each check with its status, duration, and diagnostics) for tools and agents.

`yarn verify` runs the full gen2 gate on the whole repository: lint, type-check, `yarn validate`, `yarn lint:ai`, Knip, jscpd, every tool test suite, the CEM, and the whole gen2 Vitest suite.

Other checks you may need:

| Command | Use it when |
| --- | --- |
| `yarn validate` | Runs every `validate:*` script (repository contracts such as exports, docs links, the API report, and generated tables). Add a new contract check as a `validate:<name>` script and it runs here, in `verify`, and in CI. |
| `yarn verify:generated` | You changed a source of a generated file (component CSS, tokens, icons, contributor docs). It regenerates everything and fails if a committed file is stale. |
| `yarn validate:test-collection --update` | You added or deliberately removed tests. Commit the updated `scripts/verify-test-collection.baseline.json`. |
| `yarn api:update` | You changed a gen2 element's public API (attributes, properties, types, defaults, events, slots, CSS parts or custom properties). Commit `gen2/packages/swc/api/swc.api.json` and add a changeset; `yarn validate:api-report` fails otherwise. |
| `yarn lint:knip` | You added or removed a gen2 dependency or export. |
| `yarn lint:duplication` | Runs jscpd on gen2 source. When duplication drops, lower the threshold in `.jscpd.json`; never raise it. |
| `yarn test:tools` | You changed repository tooling (scripts, linters, CEM plugins, token tools). |

### Git hooks

Husky installs three hooks when you run `yarn install`:

- **pre-commit** runs lint-staged on staged files (ESLint, Prettier, and Stylelint, including JSON, Markdown, and MDX), regenerates the AI instruction files, contributor docs navigation, and global element CSS when their sources are staged, and validates gen2 docs pages.
- **commit-msg** checks the message with commitlint (conventional commits, lowercase subject, body lines of 100 characters or fewer). CI checks the pull request title the same way.
- **pre-push** blocks the push when `yarn ai:sync` output is stale or when `node scripts/verify.mjs --changed --skip cem,tests` fails (ESLint, Stylelint, Prettier, type-check, `yarn lint:lit`, and `yarn validate` on changed files).

Hooks run in a non-interactive shell, so a Node version manager that only loads in your interactive shell profile isn't available to them. Husky sources `~/.config/husky/init.sh` before each hook; with nvm, put this in that file:

```bash
export NVM_DIR="$HOME/.nvm"
. "$NVM_DIR/nvm.sh"
```

### Building

You should rarely need to trigger build explicitly, but you can do so as necessary.

**To build all packages:**

```bash
yarn build
```

## Command reference

Here are the most frequently used commands available from the repository root:

| Command                | Description                                  |
| ---------------------- | -------------------------------------------- |
| `yarn start`           | Start Storybook for both 1st-gen and gen2 |
| `yarn start:1st-gen`   | Start Storybook for 1st-gen only             |
| `yarn start:gen2`   | Start Storybook for gen2 only             |
| `yarn test`            | Run tests for both 1st-gen and gen2       |
| `yarn test:1st-gen`    | Run tests for 1st-gen only                   |
| `yarn test:gen2`    | Run tests for gen2 only                   |
| `yarn test:a11y`       | Run accessibility tests (both generations)   |
| `yarn test:a11y:1st`   | Run accessibility tests for 1st-gen only     |
| `yarn test:a11y:gen2`   | Run accessibility tests for gen2 only     |
| `yarn test:a11y:ui`    | Interactive accessibility test UI            |
| `yarn lint`            | Check for linting issues in the whole repository |
| `yarn verify:changed`  | Fast gate for your changed files (lint, types, `validate`, related tests) |
| `yarn verify`          | Full gen2 gate                               |
| `yarn validate`        | Repository contract checks (`validate:*`)    |
| `yarn lint:1st-gen`    | Check for linting issues in 1st-gen only     |
| `yarn lint:gen2`    | Check for linting issues in gen2 only     |
| `yarn build`           | Build all packages (gen2 then 1st-gen)    |
| `yarn build:1st-gen`   | Build 1st-gen packages only                  |
| `yarn build:gen2`   | Build gen2 packages only                  |

For more specific workflows and advanced topics, refer to the other contributor guides, especially [Accessibility testing](./09_accessibility-testing.md) for detailed information about writing and running accessibility tests.
