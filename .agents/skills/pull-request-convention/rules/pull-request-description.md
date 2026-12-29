# Explain the change and its context

Reviewers need the final outcome and its motivation to assess the change.

Use the repository's pull request template when present. Otherwise, use these required sections.

- **What** describes the change.
- **Why** explains the problem or motivation.
- **How** summarizes the approach and relevant decisions.
- **Verification** records commands and checks performed with their results.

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

- `pnpm test:run` — passed, 42 tests.
- `pnpm test:e2e` — not run because browser dependencies were unavailable.
- No new tests were added because existing gallery navigation tests cover the changed behavior.
- Remaining risk — browser navigation has not been verified end to end.
```
