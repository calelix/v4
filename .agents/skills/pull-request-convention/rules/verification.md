# Report verification evidence

Accurate evidence helps reviewers judge what was checked and what remains uncertain.

Write each check as `- **Topic.** Action and observed result.` Include material failures and limitations in the same item as the check they affect. Include commands or screenshots when they help assess the result. Omit routine CI output unless it explains a failure or supports a specific claim. Never invent evidence.

List applicable items in this order and omit the rest.

1. Checks in the order of changes in the summary.
2. **Automated tests.** for broader suite results when useful, without repeating counts.
3. **Not tested.** for unverified scope and the reason it was not tested.
4. **Cross-browser testing.** Report results across browsers together. Describe differences in coverage, such as simulated input, when they affect the claim. This item is always last when applicable.

Keep all verification details in the list without trailing prose.

For performance changes, report before and after measurements under comparable conditions when available. Describe the metric and test conditions. If a comparison is unavailable, state what was measured and identify the limitation.

The [description example](pull-request-description.md) shows a concrete action and its observed result.
