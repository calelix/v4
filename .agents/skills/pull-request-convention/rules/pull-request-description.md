# Explain the change and its context

Reviewers need the final outcome and its motivation to assess the change.

Lead with the problem and the resulting behavior. Give enough context for someone unfamiliar with the work to understand it. Link a relevant issue or discussion when it helps explain the change.

Keep each paragraph or list item focused on one topic. Include secondary changes, implementation details, and tradeoffs when they affect review, such as compatibility, workflows, or risks. Omit work history and commit recaps.

Use the repository's pull request template when present. Otherwise, use these required sections.

- **Summary** explains what changed and why.
- **How did you test this change?** describes the observed behavior and how it was checked.

Apply the [verification rule](verification.md) regardless of the template.

The following example is hypothetical.

```markdown
## Summary

The gallery now keeps the last viewed photo on screen when the viewer closes. Previously, the gallery returned to the first image.

## How did you test this change?

Opened the third photo and closed the viewer. The third photo remained visible in the gallery.
```
