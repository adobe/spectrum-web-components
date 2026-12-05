<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../README.md) / [Contributor guides](README.md) / Agent tooling

<!-- Document title (editable) -->

# Agent tooling

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [The Policy Compiler principle](#the-policy-compiler-principle)
- [Build Inside Out](#build-inside-out)
    - [1. Metadata](#1-metadata)
    - [2. Static lint, types, and tests](#2-static-lint-types-and-tests)
    - [3. Human CLI](#3-human-cli)
    - [4. Skills](#4-skills)
    - [5. MCP and MCP Apps](#5-mcp-and-mcp-apps)
- [Decision checklist](#decision-checklist)
- [Example: permission-aware file changes](#example-permission-aware-file-changes)
- [Validation and review](#validation-and-review)

</details>

<!-- Document content (editable) -->

Build SWC tools from reusable facts and deterministic operations, then expose them to people and agents. This guide defines the Policy Compiler approach, the Build Inside Out sequence, and the decision checklist for a new AI-facing tool or instruction. For the surrounding architecture and accountability model, see [Agent harness engineering](agent-harness.md).

## The Policy Compiler principle

**Policy Compiler** is an architectural principle: express a rule in the lowest practical authoritative layer, enforce its deterministic parts with code, and generate or derive the outer interfaces from that contract. It does not mean that SWC already has a universal compiler for prose policies.

For example, a component's permitted attribute values belong in its TypeScript API and generated metadata. A rule detecting an invalid combination belongs in a static check with a diagnostic and tests. A Skill explains when and how to use that check; it should not become the only place that knows the combination is invalid.

Some requirements still need human judgment, such as whether a workflow communicates consequences clearly. Keep those review obligations explicit. Do not pretend that a lint rule, model response, or test score proves the whole experience correct.

## Build Inside Out

Follow this dependency sequence for a new capability:

```text
Metadata
   -> Static lint / types / tests
      -> Human CLI
         -> Skills
            -> MCP and MCP Apps
```

Each layer adds a way to use the same contract. Skip a layer when it adds no value, but do not move domain logic outward into prompts or transports simply because that is faster to prototype.

### 1. Metadata

Identify the source of truth before writing a tool. Reuse the CEM for public API facts, the token package for token facts, and curated metadata for relationships or constraints not represented elsewhere.

Define a stable, serializable schema with provenance and version or generation information. Represent missing or unsupported data explicitly rather than inventing a default answer. Add fixtures for valid, invalid, and stale records as appropriate.

Do not scrape documentation at runtime to rediscover facts that a build artifact already provides. If a necessary fact is absent, repair the authoritative source or add a curated field with a clear owner.

### 2. Static lint, types, and tests

Turn deterministic policy into an executable check. Use TypeScript for invalid API shapes, lint for analyzable usage, and tests for runtime behavior. Extend an existing check before adding a competing validator.

Write a failing case and a valid control case. Diagnostics need a stable identifier, useful location when available, explanation, and repair guidance. Offer an automatic fix only when it preserves intent; ambiguous changes need review.

Keep the checking function independent of the editor, CLI parser, MCP session, and model. Given the same inputs and contract version, adapters should return equivalent findings.

### 3. Human CLI

Expose the core operation through a CLI that a contributor can run without an agent. Make help text, argument validation, success and failure behavior, and machine-readable output testable.

Use structured results instead of requiring callers to parse colored prose. Separate an inspection operation from a mutating operation; a dry run describes changes without applying them. Document file scope, side effects, prerequisites, and exit behavior.

A CLI is not a new policy authority. It calls the shared operation and formats its result. If the operation is useful only inside a particular editor or model conversation, reconsider whether the boundary is correct.

### 4. Skills

Write a Skill when the task needs a reusable workflow: choosing an operation, gathering prerequisites, applying results, and knowing when to stop. Link to authoritative references and tested commands.

Keep Skills short enough to route work rather than restating generated facts. A prompt reminder can cover judgment that cannot be checked mechanically, but should name the evidence needed and the human decision boundary.

For maintainer guidance, edit `.ai/` sources and use the repository's synchronization checks. Consumer guidance belongs in the consumer skill sources under `gen2/packages/ai/skills/`, not in private maintainer lessons.

### 5. MCP and MCP Apps

Add a Model Context Protocol (MCP) adapter only when structured remote discovery or invocation provides value beyond the CLI and Skill. Reuse the operation registry, schemas, validation, and result model rather than spawning a shell and parsing its human output or implementing policy twice.

An MCP App can add an interactive view for results that benefit from inspection or a human decision. The view and tool share the same request identity and result contract. An interactive card is not permission to perform an operation.

Validate inputs at the boundary, declare whether an operation reads or mutates, limit the returned data, and respect host permission enforcement. Untrusted tool content must never become executable instructions. Errors must preserve actionable information without exposing credentials, private paths, or unnecessary source content.

## Decision checklist

Complete this checklist before adding an AI-facing tool, MCP surface, Skill, or prompt instruction. Record the answers in the change description so reviewers can assess the boundary.

- [ ] **Need:** What user task or observed failure does this address? What concrete acceptance case shows improvement?
- [ ] **Existing capability:** Can an existing metadata query, lint rule, test, CLI operation, or Skill already solve it?
- [ ] **Authority:** Which source owns the fact or policy? How are its version, generation, and provenance preserved?
- [ ] **Lowest layer:** Can types, metadata, lint, or a test enforce the rule instead of adding another prompt instruction?
- [ ] **Shared contract:** Do humans, Skills, CLI, and MCP use the same implementation and schemas?
- [ ] **Determinism:** Which decisions are mechanical, and which remain an explicit human review obligation?
- [ ] **Inputs:** Are required fields, invalid values, unknown facts, stale metadata, and unsupported versions handled explicitly?
- [ ] **Scope:** What files, resources, network destinations, and data can the operation access? Is the scope no broader than the task requires?
- [ ] **Permission:** Who authorizes a mutation? Is an allow decision tied to the exact request, resource, arguments, and session rather than reusable UI state?
- [ ] **Safety:** Can users inspect proposed changes first? Are duplicate requests, denial, cancellation, and partial failure handled without accidental repeated side effects?
- [ ] **Privacy:** Is output limited to necessary data, with secrets redacted and untrusted text treated as data?
- [ ] **Evidence:** Do focused tests cover the success case, failure case, permission denial where applicable, and equivalence across adapters?
- [ ] **Ownership:** Who maintains the operation, metadata, documentation, and evaluation cases when the underlying API changes?
- [ ] **Cost:** Does another tool improve discovery enough to justify its schema, context, latency, and maintenance cost?
- [ ] **Removal:** If this is a temporary instruction or adapter, what condition lets us remove it?

If a deterministic rule exists only in a prompt, move it inward. If an adapter requires another copy of domain logic, fix the shared operation first. If a new tool only renames an existing operation, improve discovery rather than adding another surface.

## Example: permission-aware file changes

Start with metadata describing the supported operation and resource schema. Implement a shared planner and validator that can inspect a proposed file change without applying it. Test invalid paths, stale inputs, denied requests, and duplicate execution using the existing execution infrastructure.

Expose the plan and validated operation to a human through the CLI. A Skill explains how to inspect the diff and gather one-request consent. An MCP adapter uses the same contracts; an optional MCP App can present a permission card. The host still checks request identity, current arguments, permissions, and replay protection before applying the change.

Do not solve a missing execution guard by writing “always ask first” in a prompt. Keep the human-facing explanation, but enforce the boundary where the mutation occurs.

## Validation and review

Run the narrow tests for the changed contract, then the relevant type and lint checks. Include exact commands and pass/fail results in the change description. When adapter parity or a manual review is not verified, say so instead of treating absent evidence as success.

For changes to maintainer instructions, run `yarn lint:ai`; use `yarn ai:sync` when canonical `.ai/` sources change. For component APIs, regenerate the CEM and check the resulting declarations. Generated interfaces must not conceal unsupported capabilities or stale data.

Next, apply the decision checklist to the proposed change before selecting an outer interface.
