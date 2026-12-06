# Studio Tycoon — Task 002 Stage 1 Implementation Handoff

**Date:** 2026-12-06  
**Scope Completed:** Stage 1 only (`Task 002 — Stage 1 Implementation (Approved)`)  
**Target Branch / Git Status:** No `.git` metadata is present in `/app/applet` (`git status` exits with `not a git repository`); all changes remain uncommitted in the local workspace (no commit SHA / push performed).

---

## 1. What Was Implemented

1. **Economy Indices & Valuation (`2A`):**
   - Added `Year 2000 = 1.00` benchmark tables (`1980..2025` in 5-year steps) and post-2025 extrapolation rules across 7 independent domains (`labor`, `property`, `hardware`, `publishing`, `utilities`, `software`, `internet`), plus the blended maintenance index (`0.60 * property + 0.40 * hardware`).
   - Added deterministic valuation helpers (`getValuationIndex`, `cleanRoundPrice`, `calculateNominalPrice`, `backProjectBaseCost2000`, `getHistoricalEconomySnapshot`) kept strictly separate from catalog item prices and era availability gating.

2. **Monthly Financial Accumulation (`2B`):**
   - Added `CurrentMonthAccumulator` (`FinancialState.currentMonthAccumulator`) with `processedTxIds` duplicate-prevention so each ledger transaction contributes exactly once—even when monthly volume exceeds the 400-entry `ledger` display cap.
   - Reordered `tickSimulationDay` so month-end close runs cleanly before Day-1 weekly sales post in the new month, and preserved/rolled over accumulators cleanly in `processMonthEndFinances`.

3. **Financial Transaction Classification (`2C`):**
   - Separated transaction classifications into `operating_revenue`, `operating_expense` (`salaries`, `rent`, `utilities`, `maintenance`, `licenses`, `marketing`, `development`, `research`, `hiring`, `training`), `financing_expense` (`interest`), `capex` (`construction`, `furniture`), `asset_disposal` (`furniture_sale`), `capital_or_financing` (`initial_capital`, `loan`, `loan_repayment`, `publisher_advance`), and `non_operating_income` (`advance_write_off`).
   - Updated `recordTransaction`, `summarizeMonthFromAccumulator`, `processMonthEndFinances`, and `FinancePanel` so CapEx (`construction`, `furniture`) and `furniture_sale` proceeds no longer distort operating expenses/revenue, and monthly interest posts as `'interest'` separate from rent/upkeep.

4. **Facility Asset (`2D`):**
   - Added `FinancialState.facilityAsset` (`{ costBasis, accumulatedDepreciation, netBookValue }`), initialized at `$0` with zero synthetic building value.
   - Actual `'construction'` spending increases `facilityAsset` (and construction undo/redo reverses/reapplies it). Furniture CapEx and routine `'maintenance'`/`'rent'`/`'utilities'` never capitalize into `facilityAsset`.

5. **Construction History Safeguards (`2E`):**
   - Updated `undoConstructionAction` and `redoConstructionAction` in `constructionHistory.ts` so `canAfford` and `isBankrupt` honor `devOverrides.unlimitedMoney`, preventing bogus charges, refunds, or false bankruptcy when `unlimitedMoney` is toggled, while keeping `facilityAsset` and `currentMonthAccumulator` synchronized.

6. **Binding Decision — Publisher Advance Write-Off (`3`):**
   - Kickoff publisher advances now record under `'publisher_advance'` (increasing cash and `FinancialState.publisherAdvanceLiability`, and initializing `ReleasedGame.publisherAdvanceRemaining`) without inflating operating revenue.
   - When a game's sales window ends (`activeWeeksRemaining` reaches `0`) with an unrecouped advance, `stepMarketWeekly` clears `publisherAdvanceRemaining` to `0` and emits a write-off processed by `recordPublisherAdvanceWriteOff`, clearing `publisherAdvanceLiability` and adding a visible `"Advance Write-off"` ledger entry (`category: 'advance_write_off'`, `amount: 0`, `nonCashAmount: forgiven`).

---

## 2. Exact Files Created or Modified

**Created:**
- `src/data/economyIndex.ts`
- `src/simulation/economy/valuationSystem.ts`
- `src/simulation/__tests__/stage1Economy.test.ts`

**Modified:**
- `src/types/economy.ts`
- `src/types/project.ts`
- `src/simulation/economy/financeSystem.ts`
- `src/simulation/office/constructionHistory.ts`
- `src/simulation/projects/projectSystem.ts`
- `src/simulation/market/marketSystem.ts`
- `src/simulation/dev/godModeActions.ts`
- `src/simulation/engine/gameEngine.ts`
- `src/save/indexedDb.ts`
- `src/components/panels/FinancePanel.tsx`
- `src/simulation/__tests__/phase2.test.ts` *(updated furniture-resale assertions from pre-Stage-1 `'furniture'`/`totalRevenue` behavior to `'furniture_sale'` non-operating disposal behavior)*
- `docs/latest-answer.md`

---

## 3. Important Accounting Behavior

- **Cash vs. OpEx vs. CapEx:** CapEx transactions (`'construction'`, `'furniture'`) reduce `cash` and increment `capexConstruction` / `capexFurniture`, while leaving `totalExpenses`, `operatingExpenses`, and `ebitda` unaffected. `'furniture_sale'` increases `cash` and `assetDisposalProceeds` without inflating operating `totalRevenue`.
- **Month-End Charges:** `processMonthEndFinances` now posts separate `'rent'`, `'maintenance'`, and `'interest'` ledger entries instead of lumping them into `'rent_utilities'`.
- **Non-Cash Advance Write-off:** `recordPublisherAdvanceWriteOff` writes `amount: 0` with `nonCashAmount: forgiven` so `cash` and `operatingRevenue` (`totalRevenue`) remain unchanged, while `currentMonthAccumulator.nonOperatingIncome` adds the forgiven amount into `MonthlyFinancialSummary.netProfit` (`operatingProfit - interest + nonOperatingIncome`) **exactly once**.
- **Duplicate Prevention:** `CurrentMonthAccumulator.processedTxIds` guarantees every transaction ID is applied or reversed at most once, even beyond the 400-entry `ledger` slice.

---

## 4. Verification Results

- **`npm test` (`vitest run`):** Passed (`7` test files, `49/49` tests passed):
  - `src/simulation/__tests__/stage1Economy.test.ts`: 8 passed (covers economy index anchors & interpolation, valuation & Year-2000 back-projection, OpEx/interest/CapEx separation, 400-tx accumulator exactness & deduplication, `$0` initial/migrated `facilityAsset`, construction capitalization vs non-capitalized maintenance, `unlimitedMoney` undo/redo safeguards, and non-cash publisher advance write-off & IndexedDB persistence).
  - `src/simulation/__tests__/phase3.test.ts`: 11 passed.
  - `src/simulation/__tests__/simulation.test.ts`: 7 passed.
  - `src/simulation/__tests__/phase2.test.ts`: 9 passed.
  - `src/simulation/__tests__/phase0.test.ts`: 4 passed.
  - `src/simulation/__tests__/milestone2.test.ts`: 7 passed.
  - `src/canvas/__tests__/cameraAndResponsive.test.ts`: 3 passed.
- **`npm run lint` (`tsc --noEmit`):** Passed (exit code `0`).
- **`npm run build` (`vite build`):** Passed (exit code `0`, `dist/` built cleanly in `783ms`).

---

## 5. Save Compatibility Status

- **`SAVE_SCHEMA_VERSION` remains `3`** (unchanged; no breaking schema migration).
- `migrateSaveState` in `src/save/indexedDb.ts` non-destructively backfills legacy v1–v3 saves with `facilityAsset` defaulting to `$0` (`{ costBasis: 0, accumulatedDepreciation: 0, netBookValue: 0 }`), `currentMonthAccumulator` reconstructed cleanly from existing current-month ledger entries via `buildMonthAccumulatorFromLedger`, `publisherAdvanceLiability ?? 0`, and `ReleasedGame.publisherAdvanceRemaining ?? 0`.

---

## 6. Deferred / Blocked Items

- **Deferred by Scope (Stages 2–6 & Insurance):** Catalog Year-2000 price calibration, utilities/software/gradual salary curves, daily `spentBudget` & weekly publisher advance recoupment waterfall (note: `publisherAdvanceRemaining` is tracked from kickoff/release and cleared at window end, while weekly royalty recoupment itself belongs to Stage 4), depreciation / condition decay / refurbishment, scenario calibration, and insurance remain unimplemented per Stage 1 scope boundaries.
- **Git Commit / Push:** Could not be executed from this workspace because `/app/applet` has no `.git` directory.
