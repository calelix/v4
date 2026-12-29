# Report verification evidence

Accurate evidence helps reviewers judge what was checked and what remains uncertain.

Lead with the observed behavior and how it was checked. Include relevant failures, material gaps, and remaining risks. Give steps or commands when they help reproduce the result. Avoid repeating routine CI results. Never make unsupported claims. These rules apply whether or not a repository template is present.

The following outputs are hypothetical examples, not results from this repository.

**Incorrect (the log does not explain the behavior checked)**

```text
Tests: 42 passed.
```

**Correct (the observed outcome and check are clear)**

```markdown
Selected the third image, opened its detail view, and returned to the gallery. The third image remained selected.
```
