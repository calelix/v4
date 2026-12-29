---
name: web-performance
description: Use when asked to measure, diagnose, optimize, or verify web performance and Core Web Vitals.
---

# Web performance

## When to Apply

Use this skill for web performance and Core Web Vitals requests. Identify the requested scope and stages. A `full` request or `$web-performance` with a URL alone runs all four stages. Explicit narrower natural language takes precedence. Stages can run independently or in combination. If invoked as bare `$web-performance` with no other request or arguments, present the numbered Quick Reference options in the user’s language before inferring a target and wait for a selection. Accept a number or mode, optionally with a URL. Clarify invalid selections.

## Quick Reference

1. `measure` collects Core Web Vitals and analyzes results without editing code.
2. `diagnose` investigates causes and reports evidence without editing code.
3. `optimize` implements only requested, scoped fixes in the repository that owns the affected site.
4. `verify` remeasures and compares with the baseline without editing code.
5. `full` runs the four stages in order, with at most three improvement cycles.

## Select the target

Use the supplied URL or infer affected routes from changed code. If neither establishes a target, ask for one. Use relevant prior evidence from context for independent stages. If it is missing, ask for it or remeasure where appropriate. Never invent a baseline or comparison. If verification lacks prior evidence and a reproducible previous revision, report only the current measurement and mark the comparison unavailable.

## Diagnose performance

Use Chrome DevTools MCP to navigate to the target, record a reload trace, and inspect performance insights and network requests. Examine LCP subparts, elements associated with layout shifts, and representative interactions.

When relevant and available, use the official skills by name.

- `chrome-devtools` for browser debugging
- `chrome-devtools-cli` for CLI use
- `debug-optimize-lcp` for LCP
- `a11y-debugging` for accessibility
- `cookie-debugging` for cookies
- `memory-leak-debugging` for memory
- `inspect-in-devtools` for inspection
- `troubleshooting` for tool failures

If MCP is unavailable, use the official CLI when feasible. Do not install tools globally.

```sh
npx --yes --package=chrome-devtools-mcp@1.17.0 chrome-devtools
```

## Measure and verify

Use a production build where practical. A standalone measurement uses three runs each for mobile and desktop. A full workflow uses five runs per device before edits and five after. When a Lighthouse score is needed, use the following commands.

```sh
npx --yes lighthouse@13.9.1 "<URL>"
npx --yes lighthouse@13.9.1 "<URL>" --preset=desktop
```

Report medians and before, after and signed delta per device, matching URL, versions and conditions. Explain variance and treat noisy or incomparable results as inconclusive. Inspect available field p75 data by URL or origin separately from lab data. Reproduce representative interactions to investigate INP and do not report TBT as INP.

## Complete the workflow

For a full workflow, establish a baseline, diagnose, make scoped improvements, then verify behavior and performance. Stop sooner when no meaningful improvement is demonstrated or further work is blocked. Report changes, evidence, tests, remaining risks and missing data. Follow repository rules and existing authorization. Do not automatically create PRs, schedules, or persistent history. Keep measurement artifacts temporary.
