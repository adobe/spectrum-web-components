---
name: clone-component-epic
description: >
  Clones a Jira component epic template and its 7 child stories into new Jira
  issues, replacing the [COMPONENT] placeholders with the target component name.
  Two templates: "migration" (SWC-1727, migrating a gen1 component to gen2)
  and "new" (SWC-2164, a new component with no gen1 counterpart). TRIGGER
  whenever a user asks to create a component migration epic or a new component
  epic, clone the migration or new component template, scaffold component tickets
  in Jira, or says anything like "set up migration tickets for [component]",
  "create the migration epic for [component]", "clone 1727 for [component]",
  "set up new component tickets for [component]", "create the new component epic
  for [component]", or "clone 2164 for [component]". Requires the component name
  and the template type; ask for any that are missing.
---

# Clone a component epic

Clones a component epic template and all 7 child stories into a fresh set of Jira issues for one component, replacing every `[COMPONENT]` placeholder with the real component name.

## Required input

1. **Template type:** `migration` or `new`. Infer it from the request ("migration epic", "clone 1727" → `migration`; "new component epic", "clone 2164" → `new`). If the request doesn't say, ask.
2. **Component name.** If not given, ask: "What is the name of the component you want to create an epic for? (for example `button`, `tooltip`, `action-button`)"

Use the lowercase-hyphenated form (for example `action-button`) for file paths and Jira summaries. Derive a sentence-case form (for example `Action button`) for descriptions and overview text. If the name contains spaces, convert it to the lowercase-hyphenated form and confirm with the user before you proceed.

## Templates

| Story | Short name         | `migration` key | `migration` summary                                                           | `new` key | `new` summary                                                                 |
| ----- | ------------------ | --------------- | ----------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------- |
| Epic  | Epic               | SWC-1727        | Migration of the [COMPONENT]                                                  | SWC-2164  | New component: [COMPONENT]                                                    |
| 1     | A11y               | SWC-1757        | [A11y([COMPONENT])] Accessibility recommendations for gen2 migration          | SWC-2183  | [[Component]]: New component a11y analysis                                    |
| 2     | Analyze            | SWC-1758        | [[COMPONENT]] Analyze component and create migration plan                     | SWC-2209  | [[COMPONENT]]: New component analysis                                         |
| 3     | Foundations        | SWC-1759        | [[COMPONENT]] Foundations: file structure, API, TypeScript, and accessibility | SWC-2184  | [[COMPONENT]] Foundations: file structure, API, TypeScript, and accessibility |
| 4     | Visual fidelity    | SWC-1762        | [[COMPONENT]] Full S2 visual fidelity                                         | SWC-2185  | [[COMPONENT]] S2 visual fidelity                                              |
| 5     | Styles and testing | SWC-1763        | [[COMPONENT]] Code style conformance and testing                              | SWC-2186  | [[COMPONENT]] Code style conformance and testing                              |
| 6     | Docs               | SWC-1765        | [[COMPONENT]] Storybook documentation and consumer migration guide            | SWC-2187  | [[COMPONENT]] Storybook documentation and consumer migration guide            |
| 7     | Review             | SWC-1767        | [[COMPONENT]] Review and finalize migration                                   | SWC-2188  | [[COMPONENT]] Review and finalize                                             |

## Jira tools

Use the Jira tools available in your environment. Tool names differ by host (for example `corp-jira:search_jira_issues` in one setup and `adobe-builder-gateway-jira_search` in another). You need four operations: search (JQL), create, link, and update. If no Jira tool is available or every call times out, stop and tell the user; don't fall back to guessing keys.

## Steps

### Step 1 — Fetch template content

Search for the 8 template keys of the chosen template type and fetch `summary`, `description`, `customfield_10003` (story points), `issuetype`, and `labels`. For example, for `migration`:

```
jql: key in (SWC-1727, SWC-1757, SWC-1758, SWC-1759, SWC-1762, SWC-1763, SWC-1765, SWC-1767)
```

### Step 2 — Replace placeholders

For every fetched issue (summary and description):

| Placeholder                         | Replace with                                           |
| ----------------------------------- | ------------------------------------------------------ |
| `[COMPONENT]`                       | lowercase component name (for example `action-button`) |
| `[A11y([COMPONENT])]`               | `[A11y(action-button)]`                                |
| `[[COMPONENT]]` and `[[Component]]` | `[Action button]` (sentence case in summary brackets)  |

Don't replace `[PLACEHOLDER: ...]` markers. The engineer fills those in by hand (Figma links, Stackblitz links, source paths).

### Step 3: Create the issues one at a time

Create every issue with a batch size of 1. Parallel batch creation assigns keys out of order. Create the epic first, then stories 1 to 7 in table order.

Fields to set on every issue:

- `project`: `{ "key": "SWC" }`
- `issuetype`: `{ "id": "6" }` for the epic, `{ "id": "7" }` for stories
- `summary`: replaced summary text
- `description`: replaced description text
- `labels`: copy from the template (keep `gen2`, `new-component`, and `engineering-processes` where present)
- `customfield_10003`: story points from the template (numeric)
- `customfield_11801`: epic name, the same as the summary (epic only)

Record every new key in order.

### Step 4: Link stories to the epic

For each of the 7 new story keys, link `inwardIssue` = new epic key, `linkType` = `Child-Issue`, `outwardIssue` = new story key. One at a time.

### Step 5: Link the epic to SWC-1607 (`migration` only)

Link `inwardIssue` = `SWC-1607`, `linkType` = `Child-Issue`, `outwardIssue` = new epic key.

### Step 6: Add "is blocked by" links

One at a time. For each row, `inwardIssue` = the blocked story, `outwardIssue` = the blocker.

| Blocked story (inward)       | Blocked by (outward)           |
| ---------------------------- | ------------------------------ |
| Story 2 (Analyze)            | Story 1 (A11y)                 |
| Story 3 (Foundations)        | Story 1 (A11y)                 |
| Story 3 (Foundations)        | Story 2 (Analyze)              |
| Story 4 (Visual fidelity)    | Story 3 (Foundations)          |
| Story 5 (Styles and testing) | Story 4 (Visual fidelity)      |
| Story 6 (Docs)               | Story 3 (Foundations)          |
| Story 6 (Docs)               | Story 4 (Visual fidelity)      |
| Story 6 (Docs)               | Story 5 (Styles and testing)   |
| Story 7 (Review)             | Stories 1 to 6 (one link each) |

### Step 7: Update the epic description with the new keys

Update the new epic's description: replace the template story keys in the child story table with the new keys. Keep the table structure of the template epic.

## Confirmation Summary

Present a summary table with the epic and the 7 stories (number, new key, short name, story points). Then list the `[PLACEHOLDER: ...]` items that still need manual updates in Jira:

- Figma design link (stories 4 and 6)
- Stackblitz link (story 6)
- Component source path: gen1 source for stories 1, 2, and 3 (`migration`), or the new source path for stories 2, 3, and 6 (`new`)
- Test path: gen1 tests for story 2 (`migration`), or the new test path for story 6 (`new`)

For `new`, also remind the user to create a new `Component` in Jira, select all the child stories with "Bulk Change", put them into the epic, and set the new component in the `Component` field.

## Error handling

- If an issue creation fails, stop and report which step failed. Don't skip it.
- If a link call fails, report it and continue with the remaining links. Link failures are recoverable by hand.
