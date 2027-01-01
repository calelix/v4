---
name: branch-convention
description: Apply naming conventions when creating, renaming, or reviewing Git branches and worktrees in this repository.
---

# Branch and worktree conventions

## When to Apply

Use this skill when naming, creating, renaming, or reviewing a branch or worktree.

## Quick Reference

- Use the following format for [branch names](rules/branch-naming.md). Choose the type that matches the main purpose of the change and write the English summary in lowercase, with words separated by hyphens.

  ```text
  <type>/<change-summary>
  ```

- Set the [worktree display name](rules/worktree-naming.md) to the actual branch name, including the slash.

After creation or renaming, verify the actual branch name against these rules. If a worktree exists and supports a display name, verify that it matches the actual branch name.

## Types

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
