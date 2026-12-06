# Studio Tycoon — Economy Architecture and Balancing
## Task 002 — Historical Economy & Pricing Foundation Proposal (Reconciled)

**Date:** 2026-12-06  
**Repository:** `ashiuo/Tycoon-Soft-` (`main` only)  
**Scope:** Documentation only — zero source code, prices, formulas, progression, save schemas, or insurance features were modified.

---

## 1. Approved Architectural Decisions (Recorded Verbatim)

1. Historical prices use nominal historical USD, with separate economic indices for labor, property, hardware, and publishing.
2. Salaries adjust gradually each year. Include level-up raises and avoid sudden era-transition jumps.
3. Publisher advances are recoupable. Track outstanding advances as liabilities and recover them from the agreed publisher revenue share before normal royalty payouts.
4. Project budgets are production budgets. They must influence quality, scope, and outcomes; spending more must not guarantee success.
5. Track monthly expenses separately (payroll, rent, utilities, maintenance, licenses, interest), while keeping the UI summary clean and expandable.
6. Equipment supports manual refurbishment and optional automatic maintenance, controlled by the player.
7. Monthly financial summaries use running accumulators and remain exact regardless of transaction volume.

---

## 2. Historical Economic Indices & Calibration Assumptions (1980–2025+)

### 2.1 Configurable Game-Economic Model Estimates (Not Historical Statistics)

All index series below are **configurable game-economic model estimates** anchored at **`Year 2000 = 1.00`**, designed for playable multi-decade progression rather than raw government CPI/BLS statistical tables. Values interpolate piecewise-linearly between 5-year benchmarks (`1980..2025`) with bounded post-2025 extrapolation.

Utilities, software licensing, and internet/cloud bandwidth use **separate curves** from commercial property/rent:

| Year | `labor` | `property` *(Rent/Build)* | `hardware` *(Compute/Rigs)* | `publishing` *(Market/Ad)* | `utilities` *(Power/Water)* | `software` *(Seats/OS)* | `internet` *(Rate × Demand)* |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **1980** | `0.58` | `0.52` | `1.40` | `0.40` | `0.62` | `0.45` | `0.00` *(unavailable)* |
| **1985** | `0.68` | `0.65` | `1.25` | `0.54` | `0.72` | `0.60` | `0.00` *(unavailable)* |
| **1990** | `0.80` | `0.78` | `1.12` | `0.72` | `0.82` | `0.78` | `0.00` *(unavailable)* |
| **1995** | `0.90` | `0.88` | `1.04` | `0.88` | `0.90` | `0.90` | `1.35 × 0.55 = 0.74` |
| **2000** | `1.00` | `1.00` | `1.00` | `1.00` | `1.00` | `1.00` | `1.00 × 1.00 = 1.00` |
| **2005** | `1.14` | `1.16` | `0.94` | `1.35` | `1.12` | `1.08` | `0.82 × 1.45 = 1.19` |
| **2010** | `1.32` | `1.32` | `0.88` | `1.85` | `1.24` | `1.16` | `0.72 × 2.00 = 1.44` |
| **2015** | `1.54` | `1.50` | `0.90` | `2.35` | `1.35` | `1.24` | `0.68 × 2.45 = 1.67` |
| **2020** | `1.80` | `1.72` | `0.92` | `2.90` | `1.46` | `1.30` | `0.65 × 2.90 = 1.89` |
| **2025** | `2.05` | `1.95` | `0.94` | `3.35` | `1.62` | `1.35` | `0.64 × 3.30 = 2.11` |
| **>2025** | `+2.2%/yr` | `+2.2%/yr` | Flat `0.94` | `+2.0%/yr` | `+1.8%/yr` | `+1.2%/yr` | `+1.5%/yr` |

- **Blended Maintenance Index:** `0.60 * propertyIndex(year) + 0.40 * hardwareIndex(year)`.
- **Modeling Assumptions:** Commercial leases (`property`) and tech wages (`labor`) climb faster than electricity/water (`utilities`); computing hardware (`hardware`) drops from early 1980s scarcity toward modern parity; bandwidth unit price (`internet` rate) drops post-1995 while studio bandwidth usage (`demand`) rises; software licensing (`software`) shifts from bundled 1980s tools to commercial seats and modern SaaS.
- **Values Requiring Stage 6 Playtest Calibration:** `publishing` demand slope (`0.40 -> 3.35`), post-2010 `hardware` plateau (`0.88 -> 0.94`), `software` SaaS curve (`1.00 -> 1.35`), `internet` demand weights (`0.55 -> 3.30`), and era ideal retail prices (`idealStandardRetailPrice`, `idealMobileRetailPrice`).

### 2.2 Catalog Price Calibration (Mixed-Era Existing Values -> Year 2000 Anchor)

Existing catalog prices (`furniture.ts`, `technologies.ts`, `platforms.ts`, `genres.ts`, `eras.ts`, `names.ts`) are mixed-era gameplay constants, **not** calibrated Year-2000 prices.

1. **Tier Re-Anchoring:** Assign every item a Year-2000 constant `baseCost2000` normalized to its domain role (e.g., Year-2000 standard dev desk `~$1,100`; programmer salary `~$3,360/mo`), removing existing `HISTORICAL_ERAS` `1.20 / 1.15` 2000s offsets cleanly.
2. **Unknown Post-2000 Items (`availableYear > 2000`):** Derive a virtual Year-2000 anchor by back-projecting from intended launch-year nominal cost: `baseCost2000 = round(targetLaunchCost / getDomainIndex(domain, availableYear))`.
3. **Pre-1990 Items (`availableYear <= 1989`):** Calibrate forward from intended era entry cost divided by `getDomainIndex(domain, availableYear)`.
4. **Pricing Formula & Availability Separation:**
   `nominalPrice = cleanRound(baseCost2000 * getDomainIndex(domain, currentDate.year) * specMultiplier)`
   where `availableYear` (gated by `eraSystem.ts` / `bypassEraUnlocks`) stays strictly separate from `nominalPrice`.

---

## 3. Publisher Advances & Exact Revenue Waterfall (Decision #3)

### 3.1 Exact Accounting Rules

1. **At Project Kickoff (Signing):**
   - Studio receives `advanceAmount` in **Cash (`+A`)** under `'publisher_advance'`.
   - Record equal **Publisher Advance Liability (`publisherAdvanceRemaining += A`)**.
   - **Operating Revenue recognized at kickoff = `$0`** (advance is a liability, never immediate sales revenue).
2. **Weekly Sales Waterfall (Each Active Week):**
   - `grossSales = Math.round(units * game.retailPrice)` (clamped `>= 0`)
   - `platformShare = Math.round(grossSales * platform.royaltyRate)`
   - `distributionShare = Math.round(grossSales * distChannel.revenueCut)` *(combined `platformShare + distributionShare` capped at `<= 80%` of `grossSales`)*
   - `netSalesPool = Math.max(0, grossSales - platformShare - distributionShare)`
   - `publisherAgreedShare = Math.round(netSalesPool * pubOffer.royaltyShare)`
   - `studioCashReceipt = Math.max(0, netSalesPool - publisherAgreedShare)`
   - **Advance Recoupment (exclusively from `publisherAgreedShare`):**
     - `recouped = Math.min(publisherAdvanceRemaining, publisherAgreedShare)`
     - `publisherRoyaltyPayout = publisherAgreedShare - recouped` *(normal royalty payout is `$0` until `publisherAdvanceRemaining === 0`)*
     - `publisherAdvanceRemaining = Math.max(0, publisherAdvanceRemaining - recouped)`
   - **Revenue Recognition Without Double Counting:**
     - **Cash** increases by `studioCashReceipt` (`'game_sales'`).
     - **Liability** decreases by `recouped`.
     - **Earned Sales Revenue recognized (`operatingRevenue`)** = `studioCashReceipt + recouped` (`= netSalesPool - publisherRoyaltyPayout`). Because kickoff recognized `$0` revenue, recognizing `recouped` as liability extinguishment ensures lifetime Cash (`+A + sum(studioCashReceipt)`) and lifetime Earned Revenue + Non-Recourse Write-Off balance identically with **zero double counting**.
3. **Exhausted & Non-Recourse Balances:**
   - Once `publisherAdvanceRemaining === 0`, `recouped = 0` and 100% of `publisherAgreedShare` flows to `publisherRoyaltyPayout`.
   - If `activeWeeksRemaining` hits `0` with `publisherAdvanceRemaining > 0` (flop), the advance is **non-recourse**: no cash clawback occurs; remaining liability is cleared (`advanceWriteOff = remaining`, bringing liability to `$0` and recognizing the unrecovered non-recourse advance as non-operating forgiveness income so equity/cash reconcile to the penny).

### 3.2 Complete Numerical Example (`$9,000` Advance, `22%` Publisher Share)

Suppose `grossSales` yields `netSalesPool` after `16%` platform + `26%` store (`42%` total) deductions:

| Event / Week | `grossSales` | Platform + Store (`42%`) | `netSalesPool` | `pubAgreedShare` (`22%`) | `recouped` (from pub share) | `pubRoyaltyPayout` | Studio Cash Receipt | Remaining Liability | Earned Revenue (`sales + recouped`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Kickoff** | `$0` | `$0` | `$0` | `$0` | `$0` | `$0` | **`+$9,000`** *(advance)* | **`$9,000`** | **`$0`** |
| **Week 1** | `$50,000` | `$21,000` | `$29,000` | `$6,380` | **`$6,380`** | `$0` | **`+$22,620`** | **`$2,620`** | **`$29,000`** (`22,620 + 6,380`) |
| **Week 2** | `$34,483` | `$14,483` | `$20,000` | `$4,400` | **`$2,620`** | **`$1,780`** | **`+$15,600`** | **`$0`** *(paid off)* | **`$18,220`** (`15,600 + 2,620`) |
| **Week 3** | `$17,241` | `$7,241` | `$10,000` | `$2,200` | `$0` | **`$2,200`** | **`+$7,800`** | **`$0`** | **`$7,800`** |
| **Totals** | `$101,724` | `$42,724` | `$59,000` | `$12,980` | **`$9,000`** | **`$3,980`** | **`$55,020`** *(total cash)* | **`$0`** | **`$55,020`** *(`29,000 + 18,220 + 7,800`)* |

**Reconciliation Proof:** Total Cash received by studio (`$9,000 + $22,620 + $15,600 + $7,800 = $55,020`) equals Total Net Sales (`$59,000`) minus Normal Publisher Royalties (`$3,980`) = `$55,020`, and equals Total Earned Revenue (`$55,020`) with `$0` double counting.

---

## 4. Research & Development Accounting

- **Default Rule:** Technology unlocks (`TECHNOLOGIES`) and proprietary engine creation/upgrades default to **R&D Operating Expenses** (`'research'`) when paid: reduces **Cash**, increments **`operatingExpenses`**, and reduces **`operatingProfit`** in that month.
- **No Automatic CapEx:** Research is **not** automatically capitalized as a balance-sheet asset.
- **Separate Capitalization Rule (Future Explicit Asset Only):** R&D would only be capitalized separately if a future phase introduces an individually tracked, salable/licensable IP asset register with cost basis and impairment/amortization rules. Under the current architecture, proprietary engines are internal tools, so all `'research'` spending stays R&D OpEx.
- **Strict Separation from Project Budgets:** Studio R&D (`'research'`) never draws from or mixes with game `approvedBudget` / `'project_dev'` production spending.

---

## 5. Project Spending Accounting (Decision #4)

1. **Fixed Kickoff Fees (Day 0, Outside Production Budget):** Feature fees + platform devkit fee + third-party engine license + distributor upfront fee post immediately once as `'project_dev'`.
2. **Five Distinct Budget Quantities:**
   - `approvedBudget`: Total discretionary production ceiling authorized by player (not deducted at kickoff).
   - `reservedBudget`: Soft liquidity earmark = `Math.max(0, approvedBudget - spentBudget)` checked during new project affordability (`cash - activeReserves`) so multiple concurrent projects don't over-promise cash.
   - `dailySpend`: On each active day (`status === 'in_development'`, `>= 1` non-resting staff), `Math.min(remainingBudget, Math.round(approvedBudget / estimatedProjectDays))`.
   - `spentBudget`: Cumulative production dollars actually deducted from cash to date (`0 <= spentBudget <= approvedBudget`).
   - `remainingBudget`: `Math.max(0, approvedBudget - spentBudget)`.
3. **Same-Day Deduction & Compact Ledger Presentation:**
   - `dailySpend` deducts from `finance.cash` and increments `currentMonthAccumulator.development` **on the exact simulation day it occurs** (`canAfford` checks stay real-time accurate; if cash + credit limit is exhausted mid-project, `dailySpend = 0` and production slows under cash-shortage penalty).
   - To keep the 400-entry UI `ledger` feed readable, daily deductions update a single **rolling current-month (or weekly) `'project_dev'` display entry** per project in `finance.ledger` (updating its `amount` & `balanceAfter` without emitting duplicate daily rows and without touching `currentMonthAccumulator` a second time).
4. **Completion & Cancellation Accounting:**
   - **Completion (`ready_to_release` / Release):** Daily spend stops immediately; `remainingBudget` stays in `cash`; `reservedBudget` becomes `0`; `ReleasedGame.developmentCost = kickoffFixedCost + spentBudget`.
   - **Cancellation:** Stops future daily spend immediately; `remainingBudget` stays in `cash`; `reservedBudget` becomes `0`; sunk `spentBudget` & `kickoffFixedCost` remain realized `'project_dev'` OpEx.
5. **Gameplay Impact:** `budget` scales content/polish throughput (`0.85x–1.15x`) and applies a capped logarithmic quality modifier (`-8` underfunded to `+8` max upside) plus up to `12%` bug mitigation; high budgets cannot overcome weak staff, poor genre fit, engine mismatch, or crunch bugs.

---

## 6. Asset Register, Construction Assets, Refurbishment vs Maintenance & Depreciation (Decision #6)

The game strictly tracks two fixed-asset classes (individually tracked Equipment/Furniture and the aggregate Facility Improvement Asset) and **never** depreciates ordinary operating expenses or creates synthetic asset value without actual capital spending.

### 6.1 Asset Register & Useful-Life Rules

| Asset Group | Tracking Model | Capitalization Rule | Useful Life & Depreciation Policy | Renovation, Demolition, Resale & Disposal |
| --- | --- | --- | --- | --- |
| **Equipment** (`workstation_compute`, `infrastructure_hardware`, `appliance_facility`) | Individually tracked (`id`, `purchaseDay`, `costBasis`, `netBookValue`, `usefulLifeMonths`, `condition`) | Capitalized at `purchasePrice` (`'furniture'` CapEx; `$0` immediate OpEx). | `48–96` months straight-line down to `10%` `scrapFloor` (`monthlyDep = round((costBasis - scrapFloor) / usefulLifeMonths)`). Active wear `0.8–1.5/mo` (`25` min); stored `inventory` wears `0.05/mo` (`$0` power/maint/dep). | Resale = `max(scrapFloor, costBasis * 0.65 * age * cond * obso)`. Disposal Gain/Loss = `resale - netBookValue`. |
| **Furniture & Static Fixtures** (`office_furniture`, `decor`) | Individually tracked (`id`, `purchaseDay`, `costBasis`, `netBookValue`, `usefulLifeMonths`, `condition`) | Capitalized at `purchasePrice` (`'furniture'` CapEx; `$0` immediate OpEx). | `120–180` months straight-line down to `10%` `scrapFloor`. Static decor (`posters`, `banners`, `bookshelves`, `trophies`, `cabinets`) has `$0` monthly maintenance and `$0` power draw. | Resale uses age + `10%` scrap floor; Disposal Gain/Loss = `resale - netBookValue`. |
| **Facility Improvement Asset** (Expansions, walls, doors, windows, flooring, wall finishes) | **Aggregate** `facilityAsset` record on `FinancialState` (`{ costBasis, accumulatedDepreciation, netBookValue }`), tracked **independently of `OfficeTile`** | **Initial value = `$0`** (starter lease has no owned CapEx; **zero synthetic asset value**). Actual `'construction'` spending increases `costBasis` and `netBookValue` by exact spend, represented in both Cash Flow (`capexConstruction`) and the Asset Register. | Structural & leasehold improvements pool depreciates straight-line over **`240` months (20 years)** down to `$0` residual value (`monthlyFacilityDep = min(netBookValue, round(costBasis / 240))`). | **Renovation:** Net spend increases `facilityAsset` and `capexConstruction`; replaced surface retires unrecovered basis (`min(netBookValue, round(oldMaterialCost * 0.70))`) as non-cash disposal write-off. **Demolition:** `15%` framing labor fee is OpEx (`'maintenance'`), not CapEx; demolished structure retires `min(netBookValue, estStructBasis)` from `facilityAsset` as non-cash disposal write-off. |

### 6.2 Refurbishment vs. Routine Maintenance (Strict Single-Classification Rule)

No payment may ever be counted as both an Operating Expense and Capital Expenditure:

| Action / Service | Economic Intent | Accounting Treatment | Effect on `netBookValue`, Depreciation & Resale |
| --- | --- | --- | --- |
| **Routine Maintenance** *(monthly upkeep & `autoMaintainEquipment`)* | Preserves normal operating condition & slows wear | **Operating Expense (`'maintenance'`)** (`cash -abs`, `OpEx +abs`, `CapEx = $0`) | **Zero change** to `costBasis`, `netBookValue`, `usefulLifeMonths`, or monthly depreciation. Maintaining higher `condition` supports higher market `resaleValue` (yielding larger disposal gain if sold above `netBookValue`). |
| **Condition-Only Refurbishment** *(standard `actionRefurbishFurniture` tune-up)* | Restores `condition -> 100` on existing worn hardware/furniture without adding capacity or extending lifespan | **Operating Expense (`'maintenance'`)** (`cash -abs`, `OpEx +abs`, `CapEx = $0`) | **Zero change** to `costBasis`, `netBookValue`, `usefulLifeMonths`, or monthly depreciation. Restored `condition = 100` raises market `resaleValue` (realized as `disposalGain = resale - netBookValue` only if sold). |
| **Capital Overhaul / Spec Upgrade** *(optional future capacity or life-extending rebuild)* | Demonstrably extends `usefulLifeMonths` (e.g. `+24` mo) **and/or** raises tier/`qualityBonus` | **Capital Expenditure (`'equipment_upgrade'`)** (`cash -abs`, `CapEx +abs`, `OpEx = $0`) | Increases `asset.costBasis` and `asset.netBookValue` by exact upgrade spend, adds extended months to remaining useful life, recalculates `monthlyDep = round((netBookValue - scrapFloor) / remainingMonths)`, and raises resale basis. |

---

## 7. Financial Classification, Salaries & Monthly Accumulator (Decisions #2, #5, #7)

### 7.1 Consistent Profit Hierarchy (Monthly & Reporting)
```text
operatingRevenue    = recognizedGameSales                         (excludes loans, capital, kickoff advance)
operatingExpenses   = salaries + rent + utilities + maintenance + licenses + hiring + training + project_dev + marketing + research
EBITDA              = operatingRevenue - operatingExpenses
monthlyDepreciation = trackedEquipmentAndFurnitureDep + facilityImprovementDep
operatingProfit     = EBITDA - monthlyDepreciation                (EBIT)
financingExpense    = loanInterest                                (separate from operatingExpenses)
disposalAndOther    = sum(furnitureResale - netBookValue) - facilityRetirementWriteOffs + nonRecourseAdvanceWriteOff
netProfit           = operatingProfit - financingExpense + disposalAndOther
```
*Note:* Clean UI summary in `FinancePanel.tsx` displays `Revenue`, `Salaries`, `OpEx` (expandable into `Rent`, `Utilities`, `Maintenance` [incl. condition-only refurbish & demo labor], `Licenses`, `R&D`, `Projects`, `Marketing`), `Interest`, `Depreciation / CapEx / Assets`, and `Net Profit`.

### 7.2 Monthly Accumulator & Complete Category Impact Matrix

`currentMonthAccumulator: CurrentMonthAccumulator` on `FinancialState` updates atomically inside `recordTransaction(...)` (independent of the `400`-entry `finance.ledger` UI buffer) and rolls cleanly on month-end. Same-month `constructionHistory.ts` undo/redo reverses/reapplies exact cash, `capex`, `facilityAsset` basis, and `currentMonthAccumulator` without duplicating ledger entries and honors `unlimitedMoney`.

| Category | Cash | Operating Revenue | Operating Expense | CapEx | Asset Register (`Fixed + Facility`) | Liabilities / Debt | `netProfit` Impact |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `'initial_capital'` | `+amt` | `0` | `0` | `0` | `0` | `0` *(Equity `+amt`)* | `0` |
| `'loan'` | `+amt` | `0` | `0` | `0` | `0` | `+amt` (`debt`) | `0` |
| `'loan_repayment'` | `-abs` | `0` | `0` | `0` | `0` | `-abs` (`debt`) | `0` |
| `'publisher_advance'` | `+amt` | `0` | `0` | `0` | `0` | `+amt` (`advRemaining`) | `0` |
| `'game_sales'` | `+cashReceipt` | `+(cashReceipt + recouped)` | `0` | `0` | `0` | `-recouped` | `+(cashReceipt + recouped)` |
| `'salaries'`, `'rent'`, `'utilities'`, `'maintenance'` *(incl. condition refurbish & demo labor)*, `'licenses'`, `'hiring'`, `'training'`, `'project_dev'`, `'marketing'`, `'research'` | `-abs` | `0` | `+abs` | **`0`** | `0` | `0` | `-abs` *(OpEx)* |
| `'interest'` | `-abs` | `0` | **`0`** *(Financing)* | `0` | `0` | `0` | `-abs` *(Financing Expense)* |
| `'construction'` *(builds, expansion, renovation net spend)* | `-abs` | `0` | **`0`** | `+abs` | `+abs` (`facilityAsset`) | `0` | **`0`** *(depreciates/retires separately)* |
| `'furniture'` *(buy)* | `-abs` | `0` | **`0`** | `+abs` | `+abs` (`netBookValue`) | `0` | **`0`** *(depreciates monthly)* |
| `'furniture_sale'` | `+resale` | `0` | `0` | `-resale` | `-bookValue` | `0` | `+(resale - bookValue)` *(Disposal G/L)* |
| `'equipment_upgrade'` *(life/capacity overhaul only)* | `-abs` | `0` | **`0`** | `+abs` | `+abs` (`costBasis` & `netBookValue`) | `0` | **`0`** *(depreciates over extended life)* |
| *Monthly Depreciation (`Equipment + Facility`)* | **`0`** | `0` | `0` | `0` | `-dep` | `0` | `-dep` *(EBIT reduction)* |
| *Facility Demolition / Renovation Basis Retirement* | **`0`** | `0` | `0` | `0` | `-retiredBasis` | `0` | `-retiredBasis` *(Disposal Write-Off)* |

### 7.3 Gradual Salaries (Decision #2)
- Store `lastSalaryReviewYear` on `Employee`.
- **Level-up raise:** `* 1.075` on level gain.
- **Annual rollover (`isNewYear`):** Bounded catch-up `clamp(marketTarget / currentSalary, 1.00, 1.07)` against `laborIndex(newYear)`, preventing sudden decade cliffs.

---

## 8. Proposed Files, Save Migration & Staged Rollout

- **New Modules:** `src/data/economyIndex.ts`, `src/simulation/economy/valuationSystem.ts`.
- **Future Modified Modules:** `src/types/{economy,office,employee,project,save}.ts`, `src/data/{pricingConfig,furniture,names,technologies,platforms,genres,eras}.ts`, `src/simulation/economy/financeSystem.ts`, `src/simulation/employees/employeeSystem.ts`, `src/simulation/projects/projectSystem.ts`, `src/simulation/market/marketSystem.ts`, `src/simulation/office/{gridSystem,constructionHistory}.ts`, `src/simulation/engine/gameEngine.ts`, `src/save/indexedDb.ts`, and read-only UI display wiring (`TitleScreen`, `BuildPanel`, `FinancePanel`, `ProjectsPanel`, `StaffPanel`, `ResearchPanel`, `InspectorCard`, `ReleaseModal`).
- **Save Compatibility & Migration (`SAVE_SCHEMA_VERSION` stays `3` in Task 002; future `3 -> 4`):**
  - Accept v1–v4 saves; backfill `currentMonthAccumulator` from open-month ledger entries, `facilityAsset` initialized to `{ costBasis: 0, accumulatedDepreciation: 0, netBookValue: 0 }` (zero synthetic asset value on legacy saves), `MonthlyFinancialSummary` fields (`rent = rentAndUpkeep`, `utilities/maintenance/licenses/interest/capex/depreciation = 0`), equipment (`condition: 100`, `purchasePrice = netBookValue = catalog.cost`, `purchaseDay = totalDays`), `publisherAdvanceRemaining = 0`, `lastSalaryReviewYear = date.year`, preserving `__dev_sandbox__` and `syncAllIdCountersFromState`.
- **Staged Implementation Order (Preserved):**
  1. **Stage 1:** Indices (`economyIndex.ts`, `valuationSystem.ts`), `CurrentMonthAccumulator`, separated OpEx/Financing/CapEx categories, `facilityAsset` aggregate tracker, CapEx vs OpEx P&L separation, `constructionHistory.ts` `unlimitedMoney` guards.
  2. **Stage 2:** Catalog Year-2000 calibration, static decor `$0` maintenance, `wallMaterial` in `buildWalledRoomFromRect`, 30% salvage / 15% OpEx demo fee + basis retirement, remove hard-coded UI math (`BuildPanel.tsx`).
  3. **Stage 3:** Utilities (`utilities`/`internet`), `software` seats, blended `maintenance`, gradual annual/level-up salaries, expandable `FinancePanel.tsx` breakdown.
  4. **Stage 4:** Daily `spentBudget` with compact rolling ledger display, completion/cancellation budget rules, recoupable publisher waterfall.
  5. **Stage 5:** `SAVE_SCHEMA_VERSION` `3 -> 4` migration, equipment & `facilityAsset` depreciation (`240`-mo pool), `condition` decay, condition-only OpEx refurbish vs optional CapEx upgrade overhaul, `autoMaintainEquipment`.
  6. **Stage 6:** Automated & Dev God Mode scenario calibration for **1985, 2000, and 2025** + full accounting invariant test suite (`sum(cash) === starting + ledger`, CapEx `0` immediate OpEx, zero double-counting of refurbish/maintenance, `facilityAsset` `$0` startup & renovation/demolition basis reductions, 450-tx accumulator exactness, publisher waterfall reconciliation, budget completion/cancel, v1–v3 save migration). *(Insurance remains deferred).*

---

## 9. Unresolved Decisions (Minimal Final Check)

1. **Non-Recourse Flop Write-Off Visibility:** When a game ends its 10-week sales window (`activeWeeksRemaining === 0`) with `publisherAdvanceRemaining > 0`, confirm whether the forgiven advance balance closes silently (`0` impact on operating profit, reducing liability to `0` only) or posts as a visible non-operating `"Advance Write-off"` line item.
2. **Scope of Capital Overhaul Refurbishment in Stage 5:** Confirm whether Stage 5 should ship **condition-only OpEx refurbishment (`'maintenance'`)** first and defer CapEx life/capacity-extending overhauls (`'equipment_upgrade'`) until later hardware progression, or include an explicit "+Tier Overhaul" CapEx button alongside condition tune-ups in Stage 5.
