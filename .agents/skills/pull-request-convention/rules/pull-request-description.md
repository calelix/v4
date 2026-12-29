# Explain the change and its context

Reviewers need the final outcome and its motivation to assess the change.

Lead with the problem and the resulting behavior. Keep each paragraph or list item focused on one topic. Include implementation details and tradeoffs when they help review the change. Omit work history and commit recaps.

Use the repository's pull request template when present. Otherwise, use these required sections.

- **Summary** explains what changed and why.
- **How did you test this change?** describes the observed behavior and how it was checked.

Apply the [verification rule](verification.md) regardless of the template.

The following example is hypothetical.

```markdown
## Summary

Returning from an image now keeps the selected image in view. Previously, the gallery returned to the first image.

## How did you test this change?

Selected the third image, opened its detail view, and returned to the gallery. The third image remained selected.
```
