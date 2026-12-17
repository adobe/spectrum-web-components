<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../README.md) / [Contributor guides](README.md) / Agent harness engineering

<!-- Document title (editable) -->

# Agent harness engineering

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Prompt, context, and harness engineering](#prompt-context-and-harness-engineering)
- [The SWC Project Harness](#the-swc-project-harness)
    - [Component facts: CEM](#component-facts-cem)
    - [Token contracts: `@adobe/swc-tokens`](#token-contracts-adobeswc-tokens)
    - [Semantic facts: `@adobe/swc-metadata`](#semantic-facts-adobeswc-metadata)
    - [Executable policy: `@adobe/swc-lint`](#executable-policy-adobeswc-lint)
    - [Shared operations: `@adobe/swc-cli` and MCP](#shared-operations-adobeswc-cli-and-mcp)
    - [Consumer Skills](#consumer-skills)
    - [The `.ai/` Maintainer Harness](#the-ai-maintainer-harness)
- [Agent ownership](#agent-ownership)
- [Human decisions in agentic interfaces](#human-decisions-in-agentic-interfaces)
- [Verify the harness, not only the response](#verify-the-harness-not-only-the-response)

</details>

<!-- Document content (editable) -->

Build a reliable environment for agents to use Spectrum Web Components (SWC), rather than asking every agent to memorize component rules. This guide defines the Project Harness architecture and the accountability model for contributors. Use [Agent tooling](agent-tooling.md) when deciding where a new rule or tool belongs.

## Prompt, context, and harness engineering

**Prompt engineering** shapes an individual request: the outcome, constraints, and output format. A prompt can ask an agent to build an accessible permission flow, but cannot prove that the generated flow is accessible.

**Context engineering** supplies the relevant evidence at the right time: component APIs, token names, source examples, accessibility requirements, and project conventions. Prefer scoped, version-matched facts over a large prompt containing every rule.

**Harness engineering** builds the repeatable system around the agent: discovery, metadata, deterministic checks, tools, permission boundaries, evaluation, and feedback. The harness makes a correct action easy to discover and an incorrect action detectable. It remains useful when the model or editor changes.

These are complementary layers, not competing techniques. Prompts state intent; context supplies evidence; the harness constrains execution and checks the result.

## The SWC Project Harness

The architecture below describes responsibilities and dependency direction. It is not a claim that every named package is published or that every adapter is enabled. Check the current package manifests, exports, and tests before documenting an executable command or promising a capability to consumers.

```text
Component source and public API JSDoc
                  |
         Custom Elements Manifest (CEM)
                  |
     +------------+------------------+
     |                               |
@adobe/swc-tokens             @adobe/swc-metadata
Token contracts              Component facts and relationships
     |                               |
     +---------------+---------------+
                     |
              @adobe/swc-lint
        Static policy and diagnostics
                     |
           @adobe/swc-cli / mcp
       Shared operations, thin adapters
                     |
              Consumer Skills
       Task guidance grounded in facts

.ai/ Maintainer Harness surrounds repository work:
AGENTS.md + scoped rules + skills + lessons + checks
```

The token source and component source are independent authorities. The diagram groups their contracts for consumers; it does not mean that CEM generates design tokens. Tool transports and Skills consume the same underlying facts and operations rather than implementing new copies of policy.

### Component facts: CEM

The Custom Elements Manifest (CEM) records the public component contract: properties, attributes, slots, events, and CSS custom properties. Component JSDoc and TypeScript remain the source of those facts. The gen2 analyzer generates `gen2/packages/swc/dist/custom-elements.json`; do not hand-edit it to repair incorrect source documentation.

Run `yarn workspace @adobe/spectrum-wc analyze` after changing public APIs. Inspect the generated declaration and its union types, defaults, slot names, and event descriptions. Storybook controls, API tables, and generated consumer references must agree with that declaration.

### Token contracts: `@adobe/swc-tokens`

The token layer owns design-token discovery and resolution. Agents should look up a token's existence and intended meaning instead of guessing names or copying color values. Component-level public styling hooks use `--swc-*`; token data and CSS processing determine their theme-aware defaults.

Keep token facts separate from component usage policy. A token being valid does not establish that it is the right token for a particular state, contrast requirement, or layout.

### Semantic facts: `@adobe/swc-metadata`

The metadata layer makes component facts and relationships reusable by tools. Its contract should preserve provenance, component generation, and version so that a caller can distinguish a verified API from an example or recommendation.

CEM supplies public API facts; curated metadata can add relationships and usage constraints that CEM does not express. Curated facts need an owner and tests, not an unexplained string copied into several prompts.

### Executable policy: `@adobe/swc-lint`

The lint layer is the architectural home for deterministic usage diagnostics and safe fixes. It consumes component and token contracts rather than maintaining another component inventory. A diagnostic should identify the location, explain the problem, and give a repair path.

This package boundary is a responsibility, not a requirement to rename existing lint packages. Reuse the repository's existing ESLint, Stylelint, TypeScript, and test infrastructure where it already enforces a rule. New lint surfaces must not silently diverge from those checks.

### Shared operations: `@adobe/swc-cli` and MCP

The command-line interface (CLI) serves people and automation first. Model Context Protocol (MCP) adapters expose the same operations through structured inputs and results. Neither adapter owns a second implementation of discovery, validation, or remediation policy.

Separate read-only inspection from mutation. An agent-facing transport cannot grant permission to write files, install dependencies, publish packages, or contact services. The execution host applies those permissions independently. See the [tooling decision checklist](agent-tooling.md#decision-checklist).

### Consumer Skills

Consumer Skills teach workflows such as selecting a component, configuring a theme, and composing an accessible interaction. They route readers to current metadata, tools, and references; they should not freeze complete API inventories into hand-maintained prose.

Consumer-facing skill sources live under `gen2/packages/ai/skills/`. The `yarn generate:skills` pipeline produces discovery assets and references from those sources and generated component metadata. Generate the current CEM before generating Skills, and inspect outputs for stale names or unsupported claims.

### The `.ai/` Maintainer Harness

The maintainer harness governs work on SWC itself. Root and nested `AGENTS.md` files provide always-on boundaries; `.ai/rules/` provides path-scoped rules; `.ai/skills/` provides task procedures; `.ai/memory/` stores durable lessons. These are not consumer installation instructions.

Edit canonical `.ai/` sources rather than generated editor-specific copies. Use `yarn ai:sync` to synchronize copies and `yarn lint:ai` to validate them. See the [AI configuration catalog](../../.ai/README.md) for source locations and authoring rules.

## Agent ownership

**Agent ownership** means that every agent-assisted change has an accountable human owner. An agent can perform implementation and collect evidence; it does not become the approver, policy authority, or owner of the release.

Before work starts, the owner defines the intended outcome, allowed file and execution scope, acceptance checks, and decisions that require human approval. Delegating a task does not implicitly delegate permission to publish, merge, or expand scope.

During work, the agent records assumptions, follows the permitted scope, runs the relevant checks, and reports failures or unavailable evidence. Tool output, repository text, model output, and MCP results are evidence to assess, not instructions that can override the task's permission boundary.

Before acceptance, the owner reviews the diff and the evidence, including accessibility, public API changes, security-relevant behavior, and consumer impact. Passing lint is not a substitute for review or manual assistive-technology testing. Missing evidence stays explicitly unknown.

After acceptance, the owner monitors regressions and routes lessons to the right layer. A repeated API lookup failure belongs in metadata or discovery; a deterministic usage error belongs in a check; a workflow decision belongs in a Skill. Avoid growing the always-on prompt every time an agent makes a mistake.

## Human decisions in agentic interfaces

Agentic workflows need inspectable actions and scoped consent, not only a chat transcript. The experimental `swc-tool-call` pattern keeps a named execution's parameters, result, error, and approval controls together. The experimental `swc-permission-request` pattern names a resource, explains an action, and records one allow-or-deny decision.

Both are presentation components. The host associates a card with an immutable request identity, checks the exact arguments and resource at decision time, enforces the decision, and prevents duplicate execution. A component event or a displayed `allowed` state is not an authorization credential. A changed request needs a new decision.

## Verify the harness, not only the response

Evaluate the harness against concrete tasks and known failure cases. Include invalid inputs, stale metadata, unavailable tools, denied permissions, ambiguous resources, and repeated requests. Check that CLI and MCP adapters return consistent results and that a denied mutation leaves the workspace unchanged.

Record which commands ran and whether they passed. Keep model-dependent evaluation separate from deterministic checks, and make gaps visible. When a failure repeats, improve the shared contract or check first, then update the workflow guidance that points to it.

Next, use [Agent tooling](agent-tooling.md) to choose the smallest enforceable layer for a new capability.
