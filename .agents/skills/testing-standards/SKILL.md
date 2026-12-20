---
name: testing-standards
description: Choose, write, review, or remove tests for this repository when implementing features, fixing bugs, or refactoring.
---

# Testing Standards

Protect observable behavior and make regressions easy to diagnose. Choose tests based on the change and its risks, not a target test count or coverage percentage.

## Choose coverage

Identify the behavior, who relies on it, likely failures, and the impact and likelihood of each failure. Prioritize important paths, boundaries, error handling, and known regressions. Check existing coverage before adding a test. Weigh the confidence gained against duplication, runtime, setup, maintenance, and flakiness. Explain omitted tests using existing coverage, low risk, cost, or constraints, and state the residual risk.

Use the least expensive layer that can reliably expose the failure. Combine layers only when each catches a distinct risk.

- **Unit** exercises logic through its public interface with controlled inputs, including meaningful boundaries.
- **Integration** checks the interaction between real modules or with a representative dependency when their contract is the risk.
- **Component** checks rendered behavior and user interaction. Prefer accessible roles and names.
- **Browser E2E** checks important journeys, navigation, and browser or server integration through the running application. Keep journeys focused and run against the production build when practical.
- **Visual** checks appearance where a visual regression matters and can be reviewed reliably. Control viewport and other sources of variation.
- **Smoke** checks that a critical entry point or deployment starts and responds. It does not establish full behavior.

## Write useful tests

- Assert externally observable results and contracts. Avoid testing private implementation details, snapshots without a specific purpose, or expectations that repeat the implementation.
- Give each test one clear purpose and a name describing the behavior and relevant condition. Include enough context in assertions and data to diagnose failures.
- Make tests deterministic and independent of execution order, shared mutable state, wall-clock time, network availability, and arbitrary delays. Await observable conditions and clean up resources and state.
- Use small, explicit, representative data with relevant boundary and invalid cases. Avoid real personal data and secrets. Keep fixtures local unless sharing them makes the intent clearer.
- Mock only dependencies that must be controlled or are impractical to use. Keep mocks faithful to the contract and do not mock away the behavior under test. Prefer real collaborators where practical.
- Keep setup and abstractions minimal. A reader should understand the scenario and expected result without tracing unrelated helpers. Confirm that a test fails for the regression it claims to cover and provides an actionable failure.

## Repository conventions

- Use Vitest for unit, integration, and component tests. Place `*.test.ts` or `*.test.tsx` near the code under test.
- Choose filenames that, together with their directory, identify the subject and scope of verification.
- Use Playwright for browser journeys in `e2e/*.e2e.ts`, matching `playwright.config.ts`. Avoid repeating lower-level cases in a browser journey when existing tests cover the logic.
- Run `pnpm test:run` for Vitest and `pnpm test:e2e` for browser journeys. Each Playwright run builds the app once into `.next-e2e` using `tsconfig.build.json` and blog content from `e2e/fixtures/content`, then starts the production server on port 3100. The ordinary development server can keep running on port 3000. Install the configured browser with `pnpm exec playwright install chromium` when needed.
- Run `pnpm typecheck` and `pnpm test:e2e` sequentially in the same checkout because both regenerate `next-env.d.ts`.

## Playwright practices

- Prefer locators based on roles, accessible names, labels, or text. Scope or filter locators to identify the intended element. Avoid CSS, XPath, and DOM structure where user-facing locators are available. Use positional locators when ordering is part of the behavior under test.
- Use auto-retrying web-first assertions for observable conditions. Use `expect.poll` when built-in assertions cannot express the condition. Await Playwright operations and assertions.
- Control test data and assert specific expected outcomes. When testing changing data, verify that the selected item matches the destination and its content.
- Avoid testing third-party services. Intercept external requests when they affect determinism, keeping any mock faithful to the external contract.
- Run browser journeys in CI and retain failure reports. Configure a trace on the first retry to help diagnose CI failures.

## Workflows

- **Feature**: identify the user-visible contract and failure risks, inspect existing coverage, choose the appropriate layers, and add tests for behavior that merits protection.
- **Bug fix**: confirm the cause and write a focused regression test that fails for the reported defect before the fix, then verify it passes after the fix. If a failing test cannot be demonstrated, report why and provide the strongest available verification.
- **Refactor**: identify the behavior to preserve, establish relevant passing coverage before changes, and run it again afterward. Add missing coverage when needed to make the refactor safe.
- **Test change or deletion**: retain coverage for supported behavior, remove obsolete or redundant tests only after confirming their purpose and replacement where needed, and explain the reason and residual risk.

## Completion report

List tests added, changed, or deleted and why. If none were added or changed, state why and identify existing coverage or other evidence. Include relevant verification commands and results, independent review findings, any failures or unverified work, and remaining risks.
