# @adobe/swc-hooks

Drop-in post-edit hooks that validate Spectrum Web Components markup after each coding-agent edit. When an agent writes or edits a file that contains `swc-*` or `sp-*` markup, the hook runs `@adobe/swc-lint` and sends the diagnostics back to the agent on the same turn, so that the agent fixes them before it continues.

The hook is step 4 of the closed-loop authoring workflow in the `spectrum-wc` agent skill (search patterns, look up the API, author and resolve imports, validate), made automatic.

## How it works

1. The agent edits a file with a write or edit tool.
2. The harness runs `src/post-edit-validate.js` and sends the tool-call payload on stdin.
3. The hook reads the edited paths from the payload. It skips the file unless the extension is `.html`, `.htm`, `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.css`, `.md`, or `.mdx`, and the file contains `swc-*`, `sp-*`, or `--swc-*`.
4. The hook loads `@adobe/swc-lint` and calls `validatePaths([file], { cwd })`. If that export is not available, it calls `validateTemplate(source, { filename, filePath, cwd })`.
5. If there are errors or warnings, the hook returns a short report in the format that the harness reads. Each line has the location, severity, rule, message, and a fix hint. If the file is valid, the hook prints nothing.

The hook never blocks an edit because of its own failure. If `@adobe/swc-lint` is not installed or the validator throws, the hook writes a note to stderr and exits `0`.

## Install

```bash
npm install --save-dev @adobe/swc-hooks @adobe/swc-lint
```

The hook is one dependency-free file. If you cannot add the package, copy `src/post-edit-validate.js` into your repository and change the path in the configuration that you use.

## Set up your agent

### Claude Code

Merge [`configs/claude-code-settings.json`](./configs/claude-code-settings.json) into `.claude/settings.json` (shared with the team) or `.claude/settings.local.json` (only for you):

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "hooks": [
          {
            "command": "node \"${CLAUDE_PROJECT_DIR:-.}/node_modules/@adobe/swc-hooks/src/post-edit-validate.js\" --format claude",
            "timeout": 30,
            "type": "command"
          }
        ],
        "matcher": "Write|Edit|MultiEdit"
      }
    ]
  }
}
```

With `--format claude`, the hook returns `decision: "block"` with the report as the `reason` when there are errors, so Claude fixes them right away. Warnings come back as `additionalContext` only. Run `/hooks` in Claude Code to confirm that the hook is registered.

### GitHub Copilot CLI and Copilot cloud agent

Copy [`configs/copilot-hooks.json`](./configs/copilot-hooks.json) to `.github/hooks/swc-validate.json`:

```json
{
  "hooks": {
    "postToolUse": [
      {
        "bash": "node ./node_modules/@adobe/swc-hooks/src/post-edit-validate.js --format copilot",
        "cwd": ".",
        "matcher": "edit|create|apply_patch",
        "powershell": "node .\\node_modules\\@adobe\\swc-hooks\\src\\post-edit-validate.js --format copilot",
        "timeoutSec": 30,
        "type": "command"
      }
    ]
  },
  "version": 1
}
```

With `--format copilot`, the hook returns the report as `additionalContext`, which Copilot appends to the tool result. The same file works for the Copilot cloud agent, which reads `.github/hooks/*.json` from the repository. The cloud agent sandbox must have `node_modules` installed, for example with a `copilot-setup-steps.yml` workflow.

Copilot CLI also reads `.claude/settings.json`. If you add both configurations to one repository, Copilot runs the hook twice. Keep one of them, or put the Claude Code configuration in `.claude/settings.local.json`.

### Cursor

Cursor hooks do not return output to the agent, so use a rule instead. Copy [`configs/cursor-rule.mdc`](./configs/cursor-rule.mdc) to `.cursor/rules/swc-validate.mdc`. The rule applies when the agent works on matching files and tells it to run the validator after each edit and to fix every error:

```bash
node node_modules/@adobe/swc-hooks/src/post-edit-validate.js <file> [file...]
```

### Other agents and CI

Run the script with file paths to validate them directly:

```bash
npx swc-post-edit-validate src/index.html src/app.ts
```

| Exit code | Meaning                                                                              |
| --------- | ------------------------------------------------------------------------------------ |
| `0`       | No errors. Warnings, if any, are printed.                                            |
| `1`       | At least one error. The report is printed to stdout.                                 |
| `2`       | The validator could not run, for example because `@adobe/swc-lint` is not installed. |

For an agent harness that sends a JSON payload on stdin, pass `--format claude`, `--format copilot`, or `--format text`. Without `--format`, the hook detects Claude Code payloads (`hook_event_name`) and GitHub Copilot CLI payloads (`toolName`), and uses text for anything else.

## Configuration

| Variable               | Description                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SWC_HOOK_LINT_MODULE` | Module specifier or path to load instead of `@adobe/swc-lint`. The module must export `validatePaths` or `validateTemplate`. Relative paths resolve from the project folder. |

The hook resolves `@adobe/swc-lint` (and then `@adobe/swc-lint/validate`) from the project folder first, then from its own location.

## Validator contract

The hook accepts any of these result shapes from `validatePaths` or `validateTemplate`:

- An array of diagnostics.
- `{ ok, diagnostics: [...] }`.
- `{ results: [{ filePath, messages: [...] }] }` (ESLint style), or `files` instead of `results` and `diagnostics` instead of `messages`.

Each diagnostic has `message` and at least one of `rule`, `ruleId`, or `severity`. The hook also reads `line`, `column`, `suggestion`, and `fixable` (or an ESLint `fix`). Severity is `error`, `warning`, or `info`, or the ESLint numbers `2`, `1`, and `0`. The hook does not report `info` diagnostics.

## Test

```bash
node --test gen2/packages/ai/hooks/test/hooks.test.js
```

The tests use a fake validator in `test/fixtures/`, so they do not need `@adobe/swc-lint`. They also check that each consumer `SKILL.md` keeps valid front matter and every `{{TOKEN}}` placeholder that `scripts/generate-agent-skills.mjs` resolves.
