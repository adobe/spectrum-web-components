<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../README.md) / [Contributor guides](README.md) / Making a pull request

<!-- Document title (editable) -->

# Making a pull request

<!-- Generated TOC - DO NOT EDIT -->

<details open>
<summary><strong>In this doc</strong></summary>

- [Scoping and planning your PR](#scoping-and-planning-your-pr)
    - [Testing](#testing)
    - [Documentation](#documentation)
    - [Code formatting](#code-formatting)
    - [Accessibility](#accessibility)
- [Developing your PR](#developing-your-pr)
    - [Branch naming](#branch-naming)
    - [Changeset requirements](#changeset-requirements)
    - [Conventional commits](#conventional-commits)
- [Submitting your PR](#submitting-your-pr)
    - [Pull request template](#pull-request-template)
    - [Labels for PR authors](#labels-for-pr-authors)
- [Specific requirements by element type](#specific-requirements-by-element-type)
    - [New components](#new-components)

</details>

<!-- Document content (editable) -->

This document outlines our team's expectations and best practices for creating and submitting pull requests for Spectrum Web Components.

## Scoping and planning your PR

### Testing

Quality and stability are important. We require writing tests for any fixes or features you introduce. This helps ensure:

- Bugs don't resurface later.
- New features work as intended for all users.
- Overall library reliability remains high.

For 1st-gen testing guidance, see the [1st-gen README.md](../../1st-gen/README.md). Testing guidance for gen2 is forthcoming.

If you're unsure how to write tests for certain parts of the library, don't hesitate to ask maintainers for guidance. We appreciate every effort to keep the code solid!

### Documentation

In addition to well-tested code, documentation is crucial. Whenever you add or change a feature, include documentation for it in the relevant areas:

- **README.md**: Each component has a README within its directory. Ensure your changes are included here. This file is used in our generated documentation site.
- **Comment annotations**: We use comment-based documentation ([JSDocs](https://jsdoc.app/)) so that references are generated automatically where possible.

Accessible, helpful docs are a huge win for everyone, especially newcomers.

### Code formatting

We rely on automated tools like Prettier, ESLint, and Stylelint to enforce style preferences. Setting up these tools in your editor saves time and prevents minor style conflicts from slowing down reviews.

### Accessibility

Since this project is used by a diverse audience, the accessibility of our product is of utmost importance. Features will be evaluated for inclusivity by:

- The use of semantic markup.
- The appropriate [ARIA roles, properties, and states](https://www.w3.org/WAI/ARIA/apg/example-index/) to indicate affordances that are not already indicated via semantic HTML.
- Applying [descriptive labels](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/).
- The use of the expected [keyboard navigation](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/).
- Sufficient color contrast as recommended in the [Web Content Accessibility Guidelines (WCAG)](https://www.w3.org/WAI/standards-guidelines/wcag/).

For every PR that affects interactive components, you **must** complete the **Accessibility testing checklist** in the pull request template. This includes **documenting your keyboard testing steps** and **documenting your screen reader testing steps** (what you did, where you tested, and the expected result). Automated tools cannot catch all accessibility issues; manual testing with keyboard and screen reader is required. See [Accessibility testing](09_accessibility-testing.md#manual-testing-required-for-prs) for a keyboard testing guide and screen reader testing guidance.

If you're unsure about an accessibility detail, the [Web Accessibility Initiative (WAI) ARIA Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/patterns/) is a good place to start. You can also open a discussion or ask in your PR.

---

## Developing your PR

### Branch naming

Name branches `<username>/<type>-<description>[-swc-<issue>]`, where `<type>` is a conventional commit type:

- `alex/fix-dropdown-bug`
- `alex/fix-dropdown-bug-swc-123` when the work references a Jira issue

Use lowercase letters, numbers, and dashes. This is a recommendation, not an enforced rule. Coding agents follow the same guidance from the [`branch-naming` skill](https://github.com/adobe/spectrum-web-components/blob/main/.ai/skills/branch-naming/SKILL.md). Branches that the GitHub Copilot app creates for its own sessions are exempt.

### Changeset requirements

For PRs that add or update a component, you must include a changeset to trigger the release train and update the CHANGELOG.

#### What are changesets?

Each changeset represents changes that have enough significance to warrant a new version. A changelog represents a single release. A changelog may contain several changesets.

There are three levels of releases that a changeset can describe, which are described by semantic versioning:

- **Patch** (1.0.0 → 1.0.1): Bug fixes and non-breaking changes
- **Minor** (1.0.0 → 1.1.0): New features, backwards-compatible
- **Major** (1.0.0 → 2.0.0): Breaking changes requiring user update

Each change should be categorized under one of these types:

- **Added**: New features or capabilities
- **Changed**: Changes in existing functionality
- **Deprecated**: Soon-to-be removed features
- **Removed**: Features that have been removed
- **Fixed**: Bug fixes

#### Writing changesets

Changesets are different from commit messages. **Commit messages** are used to document the changes for _contributors_. **Changesets** are used to communicate the changes to the _consumers_ of the design system.

When writing changesets:

- **Be specific and component-focused**: Reference components by their tag names, include links to the PR, and specify what changed, why, and how users should update their code (if applicable)
- **Document breaking changes**: Clearly mark breaking changes with migration guidance, listing each change on its own line
- **Focus on user impact**: Describe changes from the user's perspective, not implementation details
- **Use past tense**: Write changes in past tense to describe what has been modified

For detailed examples and best practices, see the [Writing Changesets guide](https://opensource.adobe.com/spectrum-web-components/guides/writing-changesets/#writing-changesets).

For the gen2 changelog format and changeset template, see the [Changelog strategy](15_changelog-strategy.md).


### Conventional commits

We follow the [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) specification to make change tracking predictable:

Format: `type(component?): subject`

The component is optional but should reference the package you are updating.

The allowed types are the ones [`@commitlint/config-conventional`](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional) defines, and the `commit-msg` hook rejects anything else. The subject must start with a lowercase letter. The most common types are:

- `feat`: New features or enhancements
- `fix`: Bug fixes
- `docs`: Documentation changes
- `style`: Formatting, linting (not CSS changes)
- `refactor`: Code changes that neither fix a bug nor add a feature
- `perf`: Performance improvements
- `test`: Adding or updating tests
- `chore`: Build tooling, repo management, dependency updates

`build`, `ci`, and `revert` are also allowed. The [`conventional-commits` skill](https://github.com/adobe/spectrum-web-components/blob/main/.ai/skills/conventional-commits/SKILL.md) has the full list, which `yarn lint:ai` keeps in sync with commitlint.

Examples:

- `feat(sp-card): add shadow styles for theme consistency`
- `fix(sp-action-menu): correct arrow key navigation in nested menus`
- `docs: clarify how to submit bug reports`

For breaking changes, add a `!` after the type/scope:

- `feat(sp-button)!: change API for icon placement`

---

## Submitting your PR

### Pull request template

When creating a pull request, you'll be presented with our template. Complete all sections to the best of your ability, including:

- Description of the changes
- Related issues (using proper [GitHub keywords](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/using-keywords-in-issues-and-pull-requests#linking-a-pull-request-to-an-issue) to auto-close issues i.e. `fixes`, `resolves`, or `closes`)
- Type of change in the PR title (bug fix, feature, breaking change)
- Steps you took to test your changes that reviewers can follow to also test them
- **Accessibility testing checklist** completed, including **documented keyboard and screen reader testing steps** (required for PRs that affect interactive components)
- Checklist of items completed
- Screenshots/videos for visual changes

Incomplete templates may delay the review process.

### Labels for PR authors

As a PR author, you can use these labels to communicate the status of your pull request:

- `Status: Ready for review`: PR is ready for maintainer review or re-review
- `Status: WIP`: PR is still being worked on, not ready for review
- `Status: Addressing feedback`: PR owner is addressing review comments. 
- `Component: [Name]`: PR affects this component

#### Visual regression labels

Chromatic visual regression tests don't run on a pull request until it has one of these labels:

- `run_vrt`: run Chromatic. Add it to every gen2 PR that can change how something looks: component CSS, `render()` templates, tokens, stories, or VRT stories.
- `skip_vrt`: mark the Chromatic checks as passed without building. Use it only for PRs with no visual change, such as docs-only or tooling-only PRs. If a PR has both labels, `run_vrt` wins.

Without either label the Chromatic job doesn't run, so the PR gets no visual review. See [Visual regression testing](../02_style-guide/04_testing/04_visual-regresssion-testing.md#chromatic-labels).

For a complete list of labels and their meanings, including reviewer-specific labels, see [Participating in PR reviews](05_participating-in-pr-reviews.md#labels-and-their-meanings).

---

## Specific requirements by element type

### New components

When creating or reviewing new components, ensure:

#### Documentation

- README contains a clear description and minimal example
- Inline documentation for all public APIs
- Accessibility documentation that aligns with WCAG patterns

See [Documenting a component](https://opensource.adobe.com/spectrum-web-components/guides/adding-component/#documenting-the-component) for more information on our documentation standards and structure.

#### API documentation utilizing JSDocs

- **Slots**: All slots documented in the element class docblock
- **Events**: All dispatched events documented with `@fires` docblock
- **Class fields**: All public/protected fields have proper docblocks
- **Methods**: All public/protected methods have docblocks with parameters and return types
- **CSS custom properties**: All public CSS custom properties documented
- **CSS shadow parts**: All shadow parts documented

#### Technical requirements

- Component follows established patterns and conventions
- Accessibility is thoroughly considered
- Responsive design best practices are followed
- Supported cross-browser compatibility is verified
