---
name: pull-request-convention
description: Write or review pull request titles and descriptions for this repository.
---

# Pull request conventions

## When to Apply

Use this skill when drafting or reviewing a pull request. Write the title, headings, and body in English. Keep each pull request focused on one objective. Exclude unrelated refactoring, formatting, and renaming.

Draft and review using read-only operations. Perform remote changes only when authorized by the user's request. Authorization to create a pull request does not authorize merging it or deleting a branch.

## Quick Reference

- [Pull request title](rules/pull-request-title.md) covers the English title format and permitted types.
- [Pull request description](rules/pull-request-description.md) uses the repository template when present. Otherwise, include **Summary** and **How did you test this change?**
- [Verification](rules/verification.md) covers observed outcomes, evidence, and material risks.

## Inspect the change

For an actual pull request, identify its base and head refs, then inspect the merge-base diff and commits. Substitute the refs in these examples.

```text
git diff <base>...<head>
git log <base>..<head>
```

Inspect the complete change, including earlier commits on the branch. Summarize its effects for reviewers. Flag unrelated work for review. If the refs or changes are unavailable, state what could not be checked and limit claims to available evidence.

For a local draft before committing, inspect the relevant staged, unstaged, and untracked changes as well as existing branch commits. Identify the draft as provisional and distinguish local changes from the actual pull request diff.

## Review

Check the title against the title rule and the description against the inspected change. Compare the reported test results with the available evidence. Report important discrepancies without asserting that unverified checks passed. When the change evolves, update the description to reflect the final diff and verification results, subject to the user's authorization.
