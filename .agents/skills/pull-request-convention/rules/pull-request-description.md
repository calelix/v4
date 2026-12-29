# Explain the change and its context

Reviewers need the final outcome and its motivation to assess the change.

Use exactly two level-two headings in this order, matching the repository template.

- **Summary** contains one short paragraph stating the problem followed by the resulting behavior. Link a relevant issue or discussion when it helps explain the change. Add a second short paragraph only when secondary changes have an impact relevant to review, such as compatibility, workflows, or risks.
- **How did you test this change?** contains a flat unordered list of checks in the format defined by the [verification rule](verification.md). Use a list even for one check and keep all verification details inside its items.

Give enough context for someone unfamiliar with the work to understand it. Omit work history and commit recaps.

The following example is hypothetical.

```markdown
## Summary

The gallery returned to the first image when the viewer closed. It now keeps the last viewed photo on screen.

## How did you test this change?

- **Navigation.** Opened the third photo and closed the viewer. The third photo remained visible in the gallery.
- **Cross-browser testing.** The gallery scenarios passed in Chromium and WebKit. The WebKit swipe used synthetic pointer events.
```
