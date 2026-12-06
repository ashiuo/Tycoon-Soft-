Task 002 — Stage 2: Catalog & Construction Price Calibration

Repository: "ashiuo/Tycoon-Soft-"
Target branch: "main"
Architecture: "docs/latest-answer.md"
Previous implementation: Stage 1, commit "e2faffa"
Scope: Stage 2 only

1. Objective

Connect the approved historical economy and valuation system to the actual furniture, decor, floor, wall, and construction catalogs.

The objective is to make prices economically coherent across the game's historical timeline, starting in 1980 and continuing beyond 2025.

Do not redesign the economy. Do not invent arbitrary price multipliers. Use the existing Stage 1 valuation system.

2. Inspect before modifying

First:

1. Confirm branch "main".
2. Inspect the complete worktree.
3. Read "docs/latest-answer.md" and the Stage 1 implementation.
4. Inspect:
   - "src/data/furniture.ts"
   - "src/data/pricingConfig.ts"
   - "src/data/economyIndex.ts"
   - "src/simulation/economy/valuationSystem.ts"
   - "src/simulation/office/gridSystem.ts"
   - Construction and demolition logic.
   - Furniture purchasing, placement, storage, retrieval, and resale.
   - Floor and wall material purchasing.
   - Construction UI price previews and confirmation calculations.
   - Existing tests.
5. Identify every place where catalog prices or construction prices are calculated, displayed, or charged.

Do not modify files until the existing price flow is understood.

3. Historical catalog price calibration

Use the existing Year-2000 economic anchor and valuation functions.

Requirements

- Furniture prices must use the hardware or appropriate economic domain.
- Floor, wall, and property-related construction materials must use the property domain.
- Maintenance costs must use the approved maintenance index.
- Do not use one universal inflation multiplier for every category.
- Preserve historical availability years. Price calibration must not change unlock dates.
- Preserve item specifications, footprints, bonuses, room compatibility, and visual identity.

For each catalog item:

1. Treat its existing "cost" as its nominal launch-year price unless inspection reveals a different documented convention.
2. Back-project its Year-2000 base cost using "backProjectBaseCost2000".
3. Calculate its nominal price for the current simulation year using "calculateNominalPrice".
4. Apply deterministic clean rounding.
5. Keep catalog base values separate from the calculated current-year price.

Do not repeatedly inflate an already-inflated price.

Important

The same item must have consistent pricing regardless of which UI or simulation system requests its price.

Create or reuse centralized price helpers. Avoid duplicated formulas in UI components and simulation systems.

Do not mutate shared catalog objects when calculating prices.

4. Static decor and furniture upkeep

Static decorative items must have zero monthly upkeep.

Examples include:

- Potted plants.
- Bookshelves.
- Filing cabinets.
- Floor lamps.
- Posters.
- Trophies.
- Studio banners.
- Whiteboards.
- Other decorative objects without powered or service-dependent operation.

Requirements:

- Set static decor upkeep to zero.
- Preserve purchase prices.
- Preserve resale behavior.
- Preserve furniture inventory behavior.
- Do not remove upkeep from powered or operational equipment merely because it belongs to the facility category.
- Workstations and equipment must retain appropriate operating or maintenance costs.

Review the entire furniture catalog. Do not rely only on the examples above.

Add tests that verify static decor does not generate monthly maintenance charges.

5. Construction material pricing

Calibrate:

- Floor materials.
- Wall materials.
- Doors.
- Windows.
- Expansion tiles.
- Other construction-related purchases found during inspection.

Use the appropriate historical economic domain and centralized pricing helpers.

Requirements:

- A material's price must remain consistent between the displayed preview and the amount actually charged.
- Changing the simulation year must update the calculated price.
- Historical availability restrictions must remain intact.
- Existing construction undo/redo behavior must remain correct.
- Preserve "unlimitedMoney" behavior.
- Do not capitalize ordinary maintenance or decorative furniture into "facilityAsset".

6. Demolition and salvage

Inspect the current demolition implementation and the approved accounting rules.

Implement the documented demolition and salvage behavior.

Requirements:

- Demolition must correctly remove the relevant structure or material.
- Financial refunds must be calculated once.
- Undo and redo must reverse and reapply the exact financial effect.
- Do not create money through repeated demolition, undo, or redo.
- Salvage proceeds must be classified correctly in the financial system.
- Do not treat salvage proceeds as operating revenue.
- Preserve the facility asset accounting established in Stage 1.

If the approved documentation does not specify a salvage rate or accounting treatment, do not invent one. Complete the other Stage 2 work and report the missing decision clearly.

7. Construction UI price consistency

Review every construction price preview and confirmation screen.

Requirements:

- Displayed price equals the actual transaction amount.
- Show the final rounded price.
- Recalculate when the simulation year changes.
- Do not show a base Year-2000 value as though it were the current price.
- Do not duplicate valuation formulas in UI code.
- Preserve existing UI layout and interaction behavior unless a correction is required for price accuracy.

8. Financial and gameplay safeguards

Preserve all Stage 1 behavior:

- OpEx / CapEx separation.
- Facility asset accounting.
- Monthly transaction accumulator.
- Duplicate transaction prevention.
- Furniture resale classification.
- Publisher advance write-off treatment.
- Save compatibility.
- Construction undo/redo safeguards.

Do not implement Stage 3 or later features.

Do not change salaries, utilities, software, internet costs, project budgets, publisher recoupment, depreciation, condition decay, refurbishment, or insurance.

Do not rebalance employee productivity, furniture bonuses, or room effects.

9. Tests

Add focused tests for:

1. Historical catalog price calculation.
2. Year-2000 anchor behavior.
3. Price changes across different simulation years.
4. Deterministic rounding.
5. No repeated inflation of catalog prices.
6. Static decor has zero monthly upkeep.
7. Powered equipment retains appropriate upkeep.
8. Floor and wall material price consistency.
9. Construction preview matches the actual charge.
10. Demolition and salvage accounting, if documented behavior is available.
11. Undo/redo does not duplicate refunds or charges.
12. Existing Stage 1 financial tests continue to pass.

Run:

- "npm test"
- "npm run lint"
- "npm run build"

Report actual results. Do not claim checks passed unless they were executed.

10. Git workflow

- Work on "main" only.
- Do not create another branch.
- Do not force-push.
- Do not discard unrelated changes.
- Review the full diff.
- Commit and push only after the implementation and required checks pass.
- If the workspace has no Git metadata or cannot push, report this clearly. Do not claim the work is on GitHub.

11. Update the handoff

Update "docs/latest-answer.md" with:

- Stage 2 implementation summary.
- Exact files created or modified.
- Price-calibration method.
- Examples of calibrated prices at different years.
- Static decor upkeep changes.
- Construction and demolition accounting behavior.
- Tests, lint, and build results.
- Save compatibility status.
- Commit SHA if pushed.
- Any deferred decisions.

Keep the report factual and concise.

12. Stop conditions

Stop and report rather than guessing if:

- An existing price has no clear launch-year meaning.
- The documented economic domain conflicts with actual item behavior.
- A demolition or salvage rule is not defined.
- A price change would break existing save data or financial history.
- A required change needs Stage 3 or later functionality.
- Existing unrelated work prevents safe implementation.

Final instruction: Complete Stage 2 only. The goal is consistent, historically plausible prices across catalogs and construction, not arbitrary difficulty changes.
