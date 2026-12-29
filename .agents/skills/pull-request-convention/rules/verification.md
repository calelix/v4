# Report verification evidence

Accurate evidence helps reviewers judge what was checked and what remains uncertain.

Describe the observed behavior and how it was checked. Include the commands and results needed to assess the change without repeating logs. Report important failures or risks and include screenshots when helpful. Never invent evidence. These rules apply whether or not a repository template is present.

For performance changes, report before and after measurements under comparable conditions when available. Describe the metric and test conditions. If a comparison is unavailable, state what was measured and identify the limitation.

The following outputs are hypothetical examples, not results from this repository.

**Incorrect (the log does not explain the behavior checked)**

```text
Tests: 42 passed.
```

**Correct (the observed outcome and check are clear)**

```markdown
Selected the third image, opened its detail view, and returned to the gallery. The third image remained selected.
```
