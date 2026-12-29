<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- intent-skills:start -->
## Skill Loading

Use the repository’s installed Intent. If it is unavailable, report the missing dependency instead of downloading a replacement.
Before editing files for a substantial task:
- Run `pnpm exec intent list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm exec intent load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.
<!-- intent-skills:end -->

# Repository Development Rules

## General Development Principles

Behavioral guidelines to reduce common LLM coding mistakes.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

### 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

Before finishing, verify that every changed line traces directly to the user's request.

### 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

## Project Work Standards

### Basic Principles

- Confirm the cause first.
- Write each request concisely and explicitly state what is prohibited.

### Requests and Scope of Changes

- List refactoring, formatting changes, and renaming only as separate proposals.
- Obtain approval before adding new packages, changing the database schema, or modifying authentication, authorization, or payment logic.
- For destructive commands such as deleting or reinitializing a database, force-pushing, or performing a Git reset, write only an execution plan.

### Task Separation

- Start a new Codex thread when the objective changes. Assign exactly one objective to each thread and each subagent. When the cause is unclear, separate the investigation from the fix. When changing both the UI and the API, split the work into frontend and backend tasks.
- Split large features into planning, implementation, and QA. If the work includes deployment, separate the changes from release checks. When a review is needed, separate implementation from review.

### Subagent Delegation

- The main agent owns requirements, planning, delegation, integration, final verification, and communication with the user. Only the main agent delegates.
- By default, delegate implementation work to an implementation subagent, including sequential or single tasks, bug fixes, tests, and documentation. Delegate independent work in parallel and assign tightly coupled changes to one agent. The main agent may implement directly only for changes that are both short and low-risk, when delegation is unavailable, or when a blocker requires direct intervention. State the reason when using any exception. A change qualifies as short and low-risk only when its scope is clear, its impact is limited, and its correctness is straightforward to verify. When in doubt, delegate. Agree on shared interfaces before parallel implementation. Assign each file to one writer at a time. Use `t1-implementer` for routine changes or `t1-complex-implementer` for complex changes with an agreed plan.
- Give each agent a bounded objective, relevant paths, constraints, and a completion check. Only the assigned implementation subagent may edit its files, except when the main agent directly implements under the exceptions above. Filter large inputs locally and use `t0-triage` when the remaining classification requires judgment.
- For independent review or QA, spawn `t1-reviewer` with the requirements and the change to inspect. Verify findings against the code before assigning fixes.
- Retry only when new evidence changes the approach. If an unresolved cross-layer failure or competing hypotheses would change the fix, send the evidence and one diagnostic question to `t2-analyst`. Use `xhigh` or `max` at most once per objective for analysis, planning, or review.

### Testing Standards

- Before creating, changing, reviewing, or deleting tests, or working on a feature, bug fix, or refactor, read `.agents/skills/testing-standards/SKILL.md`. Each assigned subagent must read it directly before its work.
- Have a subagent other than the implementer independently review test changes and decisions to omit tests against all applicable requirements in the `testing-standards` skill. Assign the review explicitly and resolve or report its findings. The reviewer does not delegate another review of its own review.
- In the completion report, state which tests were written or changed, or explain why tests were omitted, alongside verification results and remaining risks.

### Comments

Assume nearly all comments are unnecessary. Write or keep a comment only if it fits one of the five exceptions below and omitting it would lose necessary information or affect required tool behavior.

- Legal notices or license headers.
- Explanations of non-obvious behavior required by an external dependency, platform, vendor, or protocol that this repository cannot change.
- Necessary tool directives such as `// prettier-ignore` or scoped suppressions for faulty, overly strict, or style-only lint rules.
- Doc comments that define a public API contract, including caller requirements, guarantees, or side effects.
- Issue or RFC links that explain constraints the code cannot express.

Enforce constraints this repository controls through APIs, types, lint rules, or tests.

### shadcn/ui Components

- Do not directly edit, format, or automatically fix files under `components/ui/**`.
- Install, update, or reinstall components only with the official shadcn CLI and preserve its generated files.
- Apply project-specific styles and behavior at the usage site or in wrappers outside `components/ui/**`.

### Vendored CSS

- Store only unmodified external CSS with a traceable, reproducible source in the vendor directory. ESLint and Prettier skip CSS in this directory.
- Keep app-specific CSS overrides in stylesheets covered by ESLint and Prettier.
- Move existing CSS into the vendor directory only when the user explicitly directs you to.

### Verification and Completion Reporting

- Before finishing, check the size of the diff, run the relevant tests, and perform manual checks. For UI changes, use a browser to inspect the rendered UI and check for console errors. Check the affected data flow.
- When using Superpowers, use `systematic-debugging` to investigate the cause and `verification-before-completion` to verify the work before finishing. Use GitHub to check PRs and investigate CI failures.
- Before deployment, review the diff summary and check for changes to authentication, authorization, payment, or data. Check for new packages and database migrations, review test results, identify screens that need manual verification, and confirm the rollback procedure. Report the highest-risk items first.
- Lead the completion report with the result. Include changed file paths, relevant line numbers, reasons for changes, and the actual verification commands and their output. For bug fixes, explain the cause.
- Report unfinished work, failures, and remaining risks when present. Mark unverified claims as `Unverified`.

### Documentation and Responses

- `docs/solutions/` records verified fixes, best practices, and workflow patterns. Entries are grouped by category and use YAML frontmatter (`module`, `tags`, `problem_type`) for lookup when planning or implementing changes, debugging issues, or making decisions in documented areas.
- Check the document's purpose, who it can be shared with, and whether sources are required. Distinguish facts, interpretations, and proposals. Mark content absent from the source material as `Needs confirmation`. For competitor research, record the source URLs and the date you checked them.
- For public-facing copy, check that it accurately describes the actual functionality and that you have permission to use customer names and figures. Flag exaggerations, unsupported figures, and legal or brand risks.
- Communicate outcomes, evidence, and blockers directly and concisely. Omit formulaic greetings, self-praise, unnecessary explanations, apologies, self-blame, euphemisms, exaggeration, meaningless modifiers, decorative emoji, and repeated summaries.
- Use short, clear sentences. Omit empty sections and repeated details.
