---
name: pr-convention
description: Draft, review, create, or update pull requests using this repository's conventions.
---

# Pull request conventions

Use read-only operations when drafting or reviewing a pull request. Create or update a pull request only when requested. Do not stage, commit, push, merge, or change branches unless separately authorized.

## Inspect the change

- For a draft or wording review explicitly limited to a commit or revision range, inspect that range. Otherwise identify the intended base and head branches. For an existing pull request, use its actual base and head. Otherwise use the requested base or the repository's default branch.
- For branch PRs, inspect the full merge-base-to-head diff and relevant commits, not just the latest commit. Check the working tree and distinguish uncommitted changes from the committed PR candidate.
- Keep each PR focused on one objective. If unrelated changes merit separate review or rollback, propose a split without changing branches or commits.
- Read and follow the applicable repository PR template when one exists. If the base, head, or candidate cannot be established, report the limitation rather than guessing.

## Title

- Write the title in English as `<type>: <change summary>`, without a scope or trailing period.
- Choose a type and a concrete summary that describe the main outcome of the full PR.

### Types

- `feat` for new features
- `fix` for bug fixes
- `docs` for documentation additions or edits
- `style` for formatting changes that preserve code behavior
- `refactor` for structural improvements that preserve behavior
- `perf` for performance improvements
- `test` for additions or changes to tests
- `build` for changes to build configuration or dependencies
- `ci` for changes to CI configuration or scripts
- `chore` for other maintenance
- `revert` for reverting a previous commit

## Description

- Open with the problem and resulting behavior in a short paragraph. If the reason is unknown, describe the observed change without guessing at motives or benefits.
- Group related changes by outcome. Add detail only when it explains a distinct impact, root cause, or tradeoff that matters to reviewers.
- Scale the structure to the change. A small change can use a short paragraph. Add headings when they improve readability or a template requires them.
- Select verification evidence relevant to the change and its risks. Omit irrelevant routine checks, but report material failures and unverified risks. Provide reproducible manual steps when useful. Never claim a check was performed without evidence.
- Include compatibility, migration, deployment or rollback considerations when relevant. For UI changes, include available visual evidence and what reviewers should check.
- Keep the description focused on the final change. Avoid commit logs, file-by-file inventories, raw CI logs, placeholders, and internal agent process details.

## Create or update

- Before creating, check whether the head branch already has a PR. If it does, identify it and avoid creating a duplicate. Update it only when requested.
- Before creating or updating, verify the remote head contains the intended committed changes. Report any missing push or uncommitted work and do not publish a misleading description.
- Create new PRs as drafts unless the user requests otherwise. Preserve an existing PR's draft or ready state unless asked to change it.
- When updating, revise only the requested fields around the current full diff. Preserve any fields the user did not ask to change. Report the resulting PR URL and any verification limitations.
