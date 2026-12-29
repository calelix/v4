# Write a specific pull request title

A specific title tells reviewers what changed and makes the history easier to scan.

Write the title in English as one line without a scope. Describe the change and choose the type that matches its main purpose.

```text
<type>: <change summary>
```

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

**Incorrect (the change is vague)**

```text
fix: update gallery
```

**Correct (the behavior is clear)**

```text
fix: preserve gallery selection during navigation
```
