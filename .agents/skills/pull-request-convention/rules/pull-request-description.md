# Explain the change and its context

Reviewers need the final outcome and its motivation to assess the change.

Use the repository's pull request template when present. Otherwise, use these required sections.

- **What** describes the change.
- **Why** explains the problem or motivation.
- **How** summarizes the approach and relevant decisions.
- **Verification** describes the observed behavior and how it was checked.

Add these sections when relevant.

- **Related Issues** links relevant issues.
- **Screenshots** shows visual changes.
- **Breaking Changes** describes compatibility impacts and required migration.
- **Notes for Reviewers** highlights decisions or areas needing attention.

Apply the [verification rule](verification.md) regardless of the template. Remove unused optional sections and template prompts.

**Incorrect (a commit recap omits the purpose and outcome)**

```text
Updated the gallery. Fixed navigation.
```

**Correct (the change, motivation, and approach are clear)**

The following example and verification results are hypothetical.

```markdown
## What

Gallery navigation retains the selected image when returning from its detail view.

## Why

Returning previously reset the selection to the first image.

## How

Store the selected image in the navigation state.

## Verification

Selected the third image, opened its detail view, and returned to the gallery. The third image remained selected.
```
