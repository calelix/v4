# Group commits by objective

Grouping changes by objective makes each commit easier to review, verify, and revert. A bug fix and its regression test belong together.

**Incorrect (unrelated changes share a commit and the regression test is separate)**

```text
fix: prevent duplicate submissions and update installation documentation
test: cover duplicate submissions
```

**Correct (the fix and regression test share a commit, and the documentation edit is separate)**

```text
fix: prevent duplicate form submissions
docs: update installation documentation
```

The first commit includes the fix and its regression test. Each commit should work and be verifiable on its own.
