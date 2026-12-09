<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../README.md) / [Style guide](../README.md) / [gen2 TypeScript](README.md) / Composition patterns

<!-- Document title (editable) -->

# Composition patterns

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Overview](#overview)
- [When to use each pattern](#when-to-use-each-pattern)
    - [Mixin](#mixin)
    - [Controller](#controller)
    - [Directive](#directive)
    - [Interface](#interface)
- [Decision guide](#decision-guide)
- [Detailed guides](#detailed-guides)

</details>

<!-- Document content (editable) -->

This guide explains when to use each composition pattern in gen2. There are four ways to share behavior between components: **mixins**, **controllers**, **directives**, and **interfaces**.

## Overview

| Pattern | What it does | Adds to class hierarchy? | Example in gen2 |
|---------|-------------|--------------------------|---------------------|
| **Mixin** | Adds properties, methods, and lifecycle to a class | Yes | `SizedMixin`, `PendingMixin`, `LabellingMixin` |
| **Controller** | Attaches optional behavior to a host element | No | `SlotPresenceController`, `SlotTextController`, `LanguageResolutionController` |
| **Directive** | Encapsulates rendering logic used in templates | No | `classMap`, `when`, `renderFieldLabel`, `renderPendingSpinner` |
| **Interface** | Defines a structural contract (shape of an object) | No | `SizedElementInterface`, `PendingInterface` |

## When to use each pattern

### Mixin

Use a mixin when the shared behavior needs to **become part of the class**. Mixins add properties, methods, and lifecycle callbacks directly to the component. They appear in the `extends` clause of the class declaration.

**Good for:**

- Properties that many components share (e.g. `size`)
- Lifecycle behavior that runs automatically (e.g. observing slot text changes)
- Behavior that subclasses may need to override

**Examples in gen2:**

- `SizedMixin` — adds a `size` property with validation and default values
- `PendingMixin`: adds the `pending` state and its accessible busy label
- `LabellingMixin`: adds the label and accessible-name properties shared by form fields

### Controller

Use a controller when the behavior is **optional and self-contained**. Controllers are attached to a host element but do not modify the class hierarchy. They have their own lifecycle that runs alongside the component.

**Good for:**

- Behavior that only some components need
- External service integration (e.g. language/locale resolution)
- Behavior that should not affect the class's type signature

**Examples in gen2:**

- `SlotPresenceController`: reports whether elements matching a selector are slotted
- `SlotTextController`: reports whether a slot has meaningful text content
- `LanguageResolutionController` — resolves the component's language from `<html lang>`, browser settings, or a provider

### Directive

Use a directive when the shared logic is **template rendering logic**. Directives and render helpers transform values or return templates in `html`. Lit provides many built-in directives. gen2's own render helpers live in `core/directives/`, the only place in core that renders templates; see [Directive composition](15_directive-composition.md).

**Good for:**

- Conditional rendering (`when`)
- Dynamic class names (`classMap`)
- Dynamic styles (`styleMap`)
- Handling undefined attribute values (`ifDefined`)

**Examples in gen2:**

- `classMap`: builds a class string from an object (Lit)
- `when`: conditionally renders content (Lit)
- `ifDefined`: only sets an attribute if the value is defined (Lit)
- `renderFieldLabel`, `renderFieldDescription`, `renderPendingSpinner`: gen2 render helpers in `core/directives/`

### Interface

Use an interface when you need to define the **shape** of an object without adding behavior. Interfaces describe what properties and methods an object has, but they do not provide implementations.

**Good for:**

- Describing the public API added by a mixin
- Defining callback signatures and config objects
- Augmenting global types (e.g. `HTMLElementTagNameMap`)

**Examples in gen2:**

- `SizedElementInterface` — describes the public API of `SizedMixin`
- `PendingInterface`: describes the public API of `PendingMixin`
- `HTMLElementTagNameMap` augmentation — declares custom element tag types

## Decision guide

**Mixin depth limit:**

Components should have a maximum mixin depth of 2. If more behavior is needed, use controllers instead of additional mixins. See [Mixin composition](13_mixin-composition.md#mixin-depth-limit) for the rationale.

Use this flowchart to choose the right pattern:

```text
Does the behavior add properties or lifecycle to the component?
├── Yes → Does every component using it need these properties?
│         ├── Yes → MIXIN
│         └── No  → CONTROLLER
└── No  → Is the behavior about rendering in a template?
          ├── Yes → DIRECTIVE
          └── No  → Is it about defining a structural contract?
                    ├── Yes → INTERFACE
                    └── No  → Probably a utility function (no pattern needed)
```

| Question | Answer |
|----------|--------|
| Many components need a `size` property | **Mixin** (`SizedMixin`) |
| One component needs locale-aware formatting | **Controller** (`LanguageResolutionController`) |
| A template needs conditional class names | **Directive** (`classMap`) |
| A mixin needs to describe its public API | **Interface** (`SizedElementInterface`) |

## Detailed guides

Each composition pattern has its own detailed guide:

- **[Mixin composition](13_mixin-composition.md)** — How to compose mixins, ordering, options, and patterns
- **[Controller composition](14_controller-composition.md)** — How to create and attach controllers
- **[Directive composition](15_directive-composition.md)** — How to use built-in directives and author custom ones
- **[Interface composition](16_interface-composition.md)** — When to use interfaces and how to define them
