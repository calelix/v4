# Report verification evidence

Accurate evidence helps reviewers judge what was checked and what remains uncertain.

Record commands and checks actually performed with their results. Distinguish failed checks from checks not run, explain omitted tests, and report remaining risks. Do not claim success without evidence. These rules apply whether or not a repository template is present.

The following outputs are hypothetical examples, not results from this repository.

**Incorrect (the claim has no evidence)**

```text
All tests passed.
```

**Correct (the checks and gaps are explicit)**

```markdown
- `pnpm test:run` — passed, 42 tests.
- `pnpm test:e2e` — not run because browser dependencies were unavailable.
- No new tests were added because existing gallery navigation tests cover the changed behavior.
- Remaining risk — browser navigation has not been verified end to end.
```
