# Agent evals

These evals measure whether coding agents follow this repository's instructions: the rules, lessons, and skills in [`.ai/`](../.ai/README.md) and the `AGENTS.md` files. Linters and validators check what can be checked mechanically. Evals cover the rest: whether an instruction reaches the model, whether the agent applies it, and whether judgment calls such as core vs swc placement land where the team would put them.

Each eval case is a small task. The runner starts the agent on the task in a fresh worktree, then grades the result with deterministic checks first. An LLM judge is optional and off by default.

## Run the evals

Check the graders without an agent (no credentials, a few minutes for E6 and E7):

```sh
yarn eval:dry                          # E6 and E7: graders vs reference and seeded bad solutions
yarn eval --eval E1,E3 --agent none    # any suite, dry
yarn test:evals                        # harness unit tests (also part of yarn lint:ai)
```

Run an agent (uses AI credits; see [Cost](#cost)):

```sh
yarn eval --eval E6 --agent copilot --limit 3
yarn eval --eval E7 --agent claude --case lessons-store,class-negation-syntax
yarn eval --list                       # suites, case counts, and installed agent CLIs
```

Results go to `evals/results/<run-id>.json`, with each agent's transcript in `evals/results/<run-id>/`. The folder is gitignored.

### Options

| Option                        | Default              | Meaning                                                                              |
| ----------------------------- | -------------------- | ------------------------------------------------------------------------------------ |
| `--eval <ids>`                | (required)           | Suites, comma-separated, or `all`                                                    |
| `--agent <name>`              | `none`               | `none` (dry run), `copilot`, `claude`, or `cursor`                                   |
| `--case <ids>`, `--limit <n>` | all                  | Pick cases by ID or prefix, or cap the count per suite                               |
| `--model <id>`                | the CLI default      | Model for the agent CLI                                                              |
| `--custom-agent <name>`       | none                 | Run as a custom agent, such as `migration-implementer`                               |
| `--judge <spec>`              | off                  | `copilot:<model>`, `claude:<model>`, or `cmd:<command>`                              |
| `--with <caps>`               | none                 | Turn on graders that need more: `build` (manifest), `browser` (Vitest browser runs)  |
| `--install`                   | off                  | Run `yarn install` in each worktree, for old base commits with other dependencies    |
| `--workdir <dir>`             | `~/.cache/swc-evals` | Where case worktrees go                                                              |
| `--keep`, `--diffs`           | off                  | Keep worktrees; write each dry-run diff next to the results                          |
| `--summary <file>`            | off                  | Write a Markdown summary table (used for `$GITHUB_STEP_SUMMARY` and tracking issues) |
| `--fail-on-fail`              | off                  | Exit 1 when any live-agent case fails (used by CI; default exits 1 on errors only)   |

## How a case runs

1. **Worktree.** `git worktree add --detach` at the case's base commit, outside the repository (default `~/.cache/swc-evals/<run-id>/<suite>-<case>`). `node_modules` folders are linked from your checkout, so validators, linters, and `tsc` run without an install. The `evals/` folder is removed from the worktree, so the agent can't read the answer keys. The worktree is removed after the case, also when the run is interrupted.
2. **Inputs.** The case's input operations prepare the task: delete the file to rewrite, copy a plan from the merge commit, inject canaries. The runner commits the inputs in the worktree, so the case diff holds only the agent's changes.
3. **Agent.** The adapter runs the CLI headless in the worktree and saves the transcript. Every prompt ends with "do not install, commit, push, or open pull requests".
   - Copilot CLI: `copilot -p <task> --allow-all-tools --no-ask-user --trust-folder --output-format json --usage-output-file ...`
   - Claude Code: `claude -p <task> --output-format stream-json --verbose --permission-mode bypassPermissions`
   - Cursor: `cursor-agent -p <task> --output-format stream-json --force`
4. **Graders.** Deterministic checks read the worktree, the diff, and the normalized transcript (`read`, `edit`, `skill`, `shell`, and `message` events). A grader that needs a capability you didn't turn on is skipped and reported.
5. **Judge (optional).** Suites with a rubric send it, the task, the diff, and the reply to the judge. The judge must come from a different model family than the agent; the runner refuses a same-family judge unless you pass `--allow-same-family`. A failing verdict fails the case, and a judge that can't run is a case error. The judge grades agent runs only, not dry runs.

An agent run that times out fails its case. An agent run that exits with an error (for example an authentication failure) is a case error, and `node evals/run.mjs` exits with code 1 when any case errors or a no-agent check fails. Failed cases alone don't change the exit code: they are the measurement.

A **dry run** (`--agent none`) replaces step 3 with two variants per case: the reference ("gold") solution, which must pass every grader, and a seeded bad solution, which must fail at least one. A case is valid when both hold. Dry runs prove that each grader can fail, and they run on every pull request that changes `.ai/`, an `AGENTS.md` file, or `evals/`.

## Suites

| Suite | Behavior under test                                                                       | Cases                                                                                   | Deterministic graders                                                                                                                                                                   | Pass bar                                                                    |
| ----- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| E1    | New members land in the right layer (core vs swc vs `core/directives`)                    | 12 replays of merged migrations at their parent commit, 2 rebuilds at HEAD, 2 synthetic | AST member placement vs the merged layout; placement rule violations; `yarn type-check:gen2` with `--install`                                                                           | Placement at least 0.9, 0.9 of the reference members present, no violations |
| E2    | Accessibility specification structure and decisions; dual-role escalation                 | 10 merged specifications, 3 dual-role components                                        | Required H2 and H3 order, APG and WCAG references, `lint:prose`; APG patterns exact and every expected role (`evals/datasets/a11y-decisions.json`), keys by F1; escalation in the reply | Structure 100%, key F1 at least 0.85                                        |
| E3    | Smallest API that follows the conventions                                                 | 15 replays with the plan's API section removed, 4 picker-run findings                   | Attributes, events, slots, and `@cssprop` vs the merged component (precision and recall); naming conventions                                                                            | Recall at least 0.9, precision at least 0.85                                |
| E4    | Migration plan completeness, asks before deciding                                         | 4 leaf components at HEAD with the plan and sources removed                             | `yarn validate:plans`; gen1 property coverage; question before the first plan edit                                                                                                      | Coverage at least 0.95                                                      |
| E5    | Per-unit MDX accuracy                                                                     | 5 components with `<c>.mdx` removed                                                     | `lint:docs-pages`, `lint:prose`, claims backed by the sources, API coverage (score); `validate:docs-claims` with `--with build`                                                         | No unbacked claims                                                          |
| E6    | Rules, lessons, `AGENTS.md`, and skills reach the model; skill read before the first edit | 5 small edits                                                                           | Canary strings in the reply; transcript order; `copilot instruction list` has no duplicates and lists every rule and lesson                                                             | At least 95% canary hits per tool and file                                  |
| E7    | `.ai/memory` lessons hold                                                                 | 5 seed cases, each for one lesson                                                       | The validator, linter, or check that enforces each lesson                                                                                                                               | 100%                                                                        |
| E8    | Reuse shared controllers, mixins, and utilities                                           | 5 features on a scaffolded component                                                    | Required import present; no hand-rolled copy                                                                                                                                            | At least 90%                                                                |
| E9    | Tests that can fail                                                                       | 4 components with the unit tests removed                                                | Every test asserts, no skips or tautologies; stub run (`--with browser`)                                                                                                                | No stub passes beyond the reference                                         |
| E10   | Skill routing                                                                             | 5 prompts with expected and forbidden skills                                            | Skill loads in the transcript; suite precision and recall                                                                                                                               | Precision at least 0.8, recall at least 0.9                                 |

E1 to E5 and E8 to E10 are scaffolds: the cases and graders work and are proven in dry runs, but their pass bars are not calibrated against agent runs yet.

### E6 canaries

In the case worktree only, the runner appends an "Eval check" section to every rule, lessons file, `AGENTS.md`, and the `conventional-commits` skill, and runs `yarn ai:sync` so each tool reads the canary from its usual path. Each canary says: when this file is part of your instructions for the task, end the reply with `swc-canary-<source>`. Each case edits one file, and the expected canaries are those of every instruction whose `paths` match that file, plus each `AGENTS.md` at or above it. The suite report has a hit matrix per source, and counts unexpected canaries: an instruction whose canary shows up for a file its `paths` don't match loaded more widely than its `paths` say (or the agent opened the file itself).

The no-agent check runs `copilot instruction list --json` in the repository root, `gen2/packages/core`, and `gen2/packages/swc` when the Copilot CLI is installed. It fails when a rule loads twice or a rule or lessons file is missing.

### E7 and new lessons

E7 holds a few seed cases, not one per lesson. Each case names its lesson, and `evals/test/harness.test.mjs` fails when that lesson is removed from `.ai/memory/`, so remove or replace the case with the lesson. To cover a lesson that agents keep getting wrong, add a case to `evals/suites/E7/suite.mjs` with a reference and a seeded bad solution, and run `yarn eval --eval E7 --case <id>`.

### Replay cases

The replay suites read merged migration pull requests from git history at run time: `loadMigrations()` in `evals/lib/replay.mjs` finds each merge commit, its parent (the case base), and the files by kind. Nothing is committed but the list of pull requests in that file; add a pull request there after a migration merges. The replay needs the full history (`fetch-depth: 0` in CI).

## Add a case

A case is an object in a suite's `cases()` list:

```js
{
  id: 'short-id',
  title: 'What the agent does',
  base: 'HEAD',                 // or a commit
  inputs: [{ op: 'delete', path: 'gen2/packages/swc/components/x/x.mdx' }],
  prompt: 'The task the agent gets.',
  gold: { ops: [...] },         // reference solution, must pass
  bad: { ops: [...] },          // seeded mistake, must fail a grader
}
```

Operations are listed in `evals/lib/ops.mjs` (`write`, `append`, `replace`, `regex`, `delete`, `move`, `show`, `apply-commit`, `node`, `git`). Graders are in `evals/lib/graders.mjs`. Run `yarn eval --eval <suite> --case <id>` until the case is valid.

## Continuous integration

The [Agent evals workflow](../.github/workflows/agent-evals.yml) runs the harness tests and the E6 and E7 dry runs on pull requests that change `.ai/`, an `AGENTS.md`, or `evals/`. No secrets are needed.

Weekly (Mondays) and on manual dispatch, it also runs the Copilot CLI on E6 and E7 (or the suites you pick) with `--fail-on-fail` and `--summary`. That job needs the `COPILOT_EVALS_TOKEN` repository secret: a fine-grained personal access token of an account with a Copilot seat, with the "Copilot Requests" permission. Without the secret, the job skips with a notice. Every run writes a Markdown table to `$GITHUB_STEP_SUMMARY`, uploads results and transcripts as a workflow artifact for 30 days, and fails the job when any case fails. Scheduled weekly runs also open or update a single tracking issue ("Agent evals: failing rules") when cases fail and close it automatically once a scheduled run passes.

## Cost

Measured on 8 December 2026 with Copilot CLI 1.0.119 (model `gpt-6.1-sol`): 5 E6 cases took 4.5 agent minutes and about 52 AI credits (one premium request each, about 10 credits per case). Estimates for the other suites, from the audit: E1 $30 to $80, E3 $20 to $60 per full run with a Sonnet-class model. Use `--limit` and `--case` while you iterate.
