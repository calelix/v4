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

Choose checks that address the change and its risks. The following evidence may be useful depending on the work.

- `feat` — the new behavior under relevant conditions.
- `fix` — reproduce the bug where practical and check the scenario after the fix.
- `docs` — accuracy against the implementation and working links.
- `style` — formatting checks and confirmation that behavior is preserved.
- `refactor` — relevant behavior before and after the change.
- `perf` — comparable before and after measurements of the affected path.
- `test` — the scenario covered and a demonstrated failure for the regression where practical.
- `build` — the affected build output and compatibility.
- `ci` — workflow triggers and relevant success and failure paths.
- `chore` — the affected maintenance outcome.
- `revert` — the restored behavior and any remaining impact.

When a material check is unverified, state the gap, why it remains unverified, and a concrete next check. The following example is hypothetical.

```text
Mobile layout is unverified because no mobile browser was available. Open the gallery on a mobile viewport and check image selection and navigation.
```
