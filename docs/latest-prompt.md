Task 002 — Stage 1 Implementation (Approved)

Repository: "ashiuo/Tycoon-Soft-"
Target branch: "main"
Architecture reference: "docs/latest-answer.md"
Scope: Stage 1 only

You are implementing the approved financial architecture. Do not redesign it. Do not expand the scope.

1. First: inspect the repository

Before modifying anything:

1. Confirm the current branch is "main".
2. Inspect the worktree for existing changes.
3. Read "docs/latest-answer.md" completely.
4. Inspect the current financial state, transaction flow, economy calculations, construction history, save system, and relevant tests.
5. Identify the smallest set of files required for Stage 1.

Do not overwrite unrelated work. Do not discard existing changes.

2. Implement Stage 1

A. Economy indices and valuation

Create:

- "src/data/economyIndex.ts"
- "src/simulation/economy/valuationSystem.ts"

Implement the approved Year-2000 anchor and domain-specific economic curves described in "docs/latest-answer.md".

Requirements:

- Keep the economic index separate from individual item prices.
- Make the valuation logic deterministic and testable.
- Avoid arbitrary price adjustments or gameplay balancing in this task.
- Use the existing project conventions and types.

B. Monthly financial accumulation

Implement "CurrentMonthAccumulator".

Requirements:

- Accumulate financial activity through the existing transaction flow.
- Ensure each transaction contributes exactly once.
- Preserve the distinction between operating activity, financing activity, and capital expenditure.
- Avoid recalculating monthly totals from incomplete or duplicated data.
- Add focused tests for accumulation accuracy.

C. Financial transaction classification

Separate these categories:

- Operating expenses (OpEx)
- Financing expenses
- Capital expenditure (CapEx)

Update the existing financial calculations and reporting so that capital expenditure is not incorrectly treated as an ordinary operating expense.

Preserve existing report behavior where it remains compatible with the approved accounting model.

D. Facility asset

Add aggregate "facilityAsset" to the financial state.

Requirements:

- Initial value: zero.
- Actual construction spending increases the facility asset.
- Do not capitalize ordinary maintenance or condition-only refurbishment.
- Do not invent an initial building value.
- Keep the implementation compatible with the existing construction system.

E. Construction history safeguards

Preserve the existing "unlimitedMoney" behavior in construction undo/redo.

Verify that undo and redo do not incorrectly charge or refund money when unlimited money is enabled.

3. Binding architectural decisions

These decisions are final. Do not ask the user to reconsider them.

Publisher advance write-off

When a publisher sales window ends with an outstanding non-recourse advance:

- Clear the remaining advance liability.
- Record a visible "Advance Write-off".
- Classify it as non-operating income.
- Do not record new cash.
- Do not record operating revenue.
- Include the forgiven amount in net profit exactly once.

The original cash was received when the advance was issued. The write-off must not create another cash receipt.

Refurbishment

Stage 5 will cover:

- Routine maintenance as OpEx.
- Condition-only refurbishment as OpEx.
- Automatic maintenance behavior.

Capital overhauls that extend equipment life or increase capacity are deferred to a later hardware-progression phase.

Do not add a Tier Overhaul button or capital overhaul system in Stage 1.

4. Strict scope boundaries

Implement Stage 1 only.

Do not implement:

- Stage 2 catalog calibration.
- Stage 3 utilities, software, or salary progression.
- Stage 4 daily project-budget spending or publisher waterfall.
- Stage 5 depreciation, condition decay, or refurbishment.
- Stage 6 scenario calibration.
- Insurance.

Do not tune furniture prices, construction prices, salaries, progression speed, or gameplay balance in this task.

Do not make unrelated UI redesigns.

5. Save compatibility

Preserve existing save compatibility.

Do not increment "SAVE_SCHEMA_VERSION" unless absolutely necessary.

If a schema migration is required, stop and report:

- Why it is necessary.
- Which saved data is affected.
- The proposed migration.
- Why compatibility cannot be preserved without it.

Do not silently introduce a destructive migration.

6. Tests and verification

Add or update focused tests covering:

1. Economy index anchor values and deterministic calculations.
2. Valuation system behavior.
3. Correct transaction classification.
4. Monthly accumulator exactness and duplicate prevention.
5. "facilityAsset" starts at zero.
6. Actual construction spending increases "facilityAsset".
7. Maintenance is not capitalized.
8. Construction undo/redo respects "unlimitedMoney".
9. Publisher advance write-off clears the liability.
10. Publisher advance write-off does not change cash or operating revenue and contributes to net profit exactly once.

Run the relevant test suite and production build.

Do not claim success for checks that were not run.

If an unrelated existing failure prevents verification, identify it clearly. Do not modify unrelated code to hide it.

7. Git workflow

- Work on "main" only.
- Do not create another branch.
- Do not force-push.
- Do not reset or discard unrelated changes.
- Keep the implementation focused.
- Review the complete diff before committing.
- Commit and push only if the implementation and required checks pass.
- If blocked, leave the work uncommitted and report the exact blocker.

8. Update the project handoff

After implementation, update "docs/latest-answer.md".

Report:

- What was implemented.
- Exact files created or modified.
- Important accounting behavior.
- Tests executed and their results.
- Production build result.
- Save compatibility status.
- Commit SHA, if committed and pushed.
- Anything deferred or blocked.

Keep the report factual and concise.

9. Stop conditions

Stop without expanding scope if:

- The repository architecture conflicts with the approved design.
- A required schema migration risks existing saves.
- An invariant cannot be implemented without introducing later-stage features.
- Existing unrelated changes make safe implementation impossible.
- Required checks reveal a serious regression that cannot be fixed within Stage 1.

Explain the blocker in "docs/latest-answer.md".

Final instruction: Implement the approved Stage 1 architecture. Do not reopen settled decisions, invent new requirements, or proceed to later stages.
