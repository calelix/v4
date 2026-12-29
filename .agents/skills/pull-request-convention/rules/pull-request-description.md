# Explain the change and its context

Reviewers need the final outcome and its motivation to assess the change.

Use the repository's pull request template when present. Otherwise, use these required sections.

- **Summary** explains what changed and why, links related issues inline, and notes relevant non-goals.
- **Verification** describes the observed behavior and how it was checked.

Add sections only when relevant.

- **Implementation** explains decisions or tradeoffs reviewers need to understand.
- **Screenshots** shows visual changes.
- **Breaking Changes** describes compatibility impacts and migration requirements.
- **Before Merge** lists unresolved merge blockers.
- **Deployment Notes** covers prerequisites, migrations, deployment order, and rollback steps.
- **Notes for Reviewers** asks concrete questions or identifies decisions needing review.

Keep merge blockers distinct from rollout prerequisites. Apply the [verification rule](verification.md) regardless of the template. Remove unused optional sections and template prompts.

**Incorrect (a commit recap omits the purpose and outcome)**

```text
Updated the gallery. Fixed navigation.
```

**Correct (the change, motivation, and evidence are clear)**

The following example and verification results are hypothetical.

```markdown
## Summary

Gallery navigation retains the selected image when returning from its detail view. Previously, returning reset the selection to the first image.

## Verification

Selected the third image, opened its detail view, and returned to the gallery. The third image remained selected.
```
