# Explain the change and its context

Reviewers need the final outcome and its motivation to assess the change.

Use the repository's pull request template when present. Otherwise, use these required sections.

- **Summary** explains what changed and why.
- **How did you test this change?** describes the observed behavior and how it was checked.

Apply the [verification rule](verification.md) regardless of the template.

**Incorrect (a commit recap omits the purpose and outcome)**

```text
Updated the gallery. Fixed navigation.
```

**Correct (the change, motivation, and evidence are clear)**

The following example and verification results are hypothetical.

```markdown
## Summary

Gallery navigation retains the selected image when returning from its detail view. Previously, returning reset the selection to the first image.

## How did you test this change?

Selected the third image, opened its detail view, and returned to the gallery. The third image remained selected.
```
