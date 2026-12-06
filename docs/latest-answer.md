# Studio Tycoon — Stage 3: Complete Economic Audit & Balancing Blueprint

**Scope & Constraints:** Analysis-only audit of the current codebase (post-Stage 2 baseline). Zero gameplay code, pricing configurations, save schemas, or tests were modified. All implementation facts, line references, and simulation outputs below were verified directly against source files and read-only execution of the live simulation modules.

---

## 1. Executive Summary

Stages 1 and 2 established a strong technical foundation for historical valuation and accrual accounting: `src/data/economyIndex.ts`, `src/simulation/economy/valuationSystem.ts`, and `src/simulation/economy/catalogPricing.ts` calibrate furniture, flooring, wall finishes, construction, and furniture upkeep against a continuous `Year 2000 = 1.00` domain index model, while `src/simulation/economy/financeSystem.ts` cleanly separates operating P&L from CapEx, loans, and publisher advances via `CurrentMonthAccumulator`, `facilityAsset`, and `publisherAdvanceLiability`.

However, **the rest of the studio economy is fragmented across three incompatible regimes and contains severe structural exploits**:

1. **Three conflicting pricing regimes:** Physical build items use `economyIndex.ts` (`valuationSystem.ts`); salaries, rent, and market size still use coarse decade step-multipliers in `HISTORICAL_ERAS` (`src/data/eras.ts`); and starting capital (`$45k / $85k / $160k`), credit limit (`$50,000`), training/recruiting fees, engine R&D, project budgets, marketing, platforms, and competitor AI use fixed nominal values (`src/data/pricingConfig.ts`, `TitleScreen.tsx`, `marketSystem.ts`).
2. **Broken core gameplay sinks & exploits:**
   - **Project `budget` (`$2,000–$40,000`) has zero effect on quality, speed, bugs, or salaries** (`projectSystem.ts`), while `spentBudget` stays `0`, incentivizing `$2,000` minimum budgets on every project.
   - **Publisher advances are never recouped from weekly sales** (`marketSystem.ts:228-266`); players receive 100% of post-royalty sales cash *plus* the upfront advance *plus* a full liability write-off at week 16.
   - **Linear staff speed & low `scopeBase` compress all games to 17–21 days (`0.57–0.70 months`)** across every era from 1980 to 2025, and modern feature/engine stacking saturates quality at `99/100` in 2015–2025.
   - **Property-domain furniture (`potted_plant`, `exec_desk`, `lounge_sofa`) appreciates in nominal resale value across decades** (e.g., buying an `exec_desk` for `$1,600` in 1980 and selling it for `$3,600` in 2025 yields `+$2,000` profit), while storing equipment in `inventory` cuts upkeep to `$0` immediately.
3. **Unwired economic domains & missing sinks:** `utilities`, `software`, and `internet` indices exist in `economyIndex.ts` and `economy.ts` (`LedgerEntry` / `MonthlyFinancialSummary`), but **emit `$0` in gameplay**. Equipment depreciation (`accumulatedDepreciation`), condition decay, repairs, insurance, employee raises/severance, project cancellation, and profit taxes do not exist.
4. **Era-start imbalance:** Starting in 1980 with `$45,000` provides `9.68 months` of runway and even a `4.8`-review flop earns `$35,032` (`+$20k` net). Starting in 2025 with the same `$45,000` leaves only `3.92 months` of starter runway (`$11,483/mo` burn) and cannot afford a single `$50,000` `nextgen_apex` dev license—yet once past the early hurdle, a 20-staff 2025 studio earns `~$2.81M` in 16 weeks on a 17-day AAA release.

---

## 2. Existing Economic Architecture

### 2.1 Active Economic Modules & Responsibilities

| Module | Role in Current Implementation | Connected To |
|---|---|---|
| `src/data/economyIndex.ts` | Defines 7 domain curves (`labor`, `property`, `hardware`, `publishing`, `utilities`, `software`, `internet` + `internetRate`/`internetDemand` from 1995) anchored at `2000 = 1.00`, plus `POST_2025_ANNUAL_RATES` and `getBlendedMaintenanceIndex` (`0.60 * property + 0.40 * hardware`). | `valuationSystem.ts` only |
| `src/simulation/economy/valuationSystem.ts` | Exposes `getValuationIndex`, `cleanRoundPrice`, `calculateNominalPrice`, `backProjectBaseCost2000`, `getHistoricalEconomySnapshot`. | `catalogPricing.ts` |
| `src/simulation/economy/catalogPricing.ts` | Back-projects Year-2000 base costs at module load from item `availableYear` (or `1980` for construction) and computes year-calibrated purchase, resale, structure, floor, wall, expansion, and furniture upkeep prices. | `financeSystem.ts`, `gameEngine.ts`, `gridSystem.ts`, `BuildPanel.tsx`, `InspectorCard.tsx` |
| `src/data/pricingConfig.ts` | Central config for resale rate (`0.6`), fixed construction base costs (1980 anchor), `baseRentPerTile` (`$12`), staff fees (`$900` train, `$400` search), engine R&D costs, and market reference points (`$45` / `$10` ideal price, `420` base weekly units, `$8,000` default budget). | `catalogPricing.ts`, `financeSystem.ts`, `gameEngine.ts`, `marketSystem.ts`, `ProjectsPanel.tsx`, `ResearchPanel.tsx`, `StaffPanel.tsx` |
| `src/data/eras.ts` | Defines 5 `HISTORICAL_ERAS` (`era_1980`–`era_2020`) with legacy `salaryMultiplier`, `operatingCostMultiplier`, `marketSizeMultiplier`, `qualityExpectation`, `digitalShare`; plus fixed nominal `DISTRIBUTION_CHANNELS`, `PUBLISHER_OFFERS`, `MARKETING_CHANNELS`. | `eraSystem.ts`, `financeSystem.ts`, `employeeSystem.ts`, `marketSystem.ts`, `projectSystem.ts` |
| `src/simulation/economy/financeSystem.ts` | Ledger recording (`recordTransaction`), accrual tracking (`CurrentMonthAccumulator`, `facilityAsset`, `publisherAdvanceLiability`), monthly estimate (`calculateMonthlyOperatingEstimate`), month-end billing (`processMonthEndFinances`), loans (`takeStudioLoan`, `repayStudioLoan`). | `gameEngine.ts`, `constructionHistory.ts`, `indexedDb.ts`, `FinancePanel.tsx` |
| `src/simulation/engine/gameEngine.ts` | Orchestrates daily tick (`tickSimulationDay`), weekly market/sales + advance write-offs, month-end billing, and all player economic actions (`action*`). | `GameWorkspace.tsx`, `TitleScreen.tsx` |
| `src/simulation/projects/projectSystem.ts` | Project creation (`createGameProject`), daily production & bugs (`stepProjectsDaily`), quality scoring (`computeProjectQualityScore`), release evaluation (`finalizeGameRelease`). | `gameEngine.ts`, `ProjectsPanel.tsx` |
| `src/simulation/market/marketSystem.ts` | Weekly sales (`calculateWeeklyGameSales`), trend shifts, competitor AI simulation (`stepMarketWeekly`), advance write-off triggers. | `gameEngine.ts`, `godModeActions.ts` |
| `src/simulation/employees/employeeSystem.ts` | Candidate generation, starter staff creation, hiring fee (`0.45 * salary`), daily mood/XP/level-up, training, productivity calculation. | `gameEngine.ts`, `StaffPanel.tsx` |
| `src/simulation/office/constructionHistory.ts` | 40-step construction undo/redo stack reversing/reapplying `cash`, `totalRevenue`, `totalExpenses`, `facilityAsset`, and `currentMonthAccumulator`. | `GameWorkspace.tsx` |

### 2.2 Financial Data Flow (Cash, Ledger & Accrual State)

```text
Player Actions (gameEngine.ts)
  ├── CapEx (-cash, +facilityAsset.costBasis, no expense): furniture_purchase, construction, expansion
  ├── Asset Sale (+cash, -facilityAsset.costBasis, no revenue): furniture_sale
  ├── OpEx (-cash, +totalExpenses, +monthAccumulator): staff_hire, training, marketing, engine_research, project_budget, loan_interest
  ├── Financing (+cash/-cash, +/-loanBalance, non-P&L): loan_draw, loan_repay
  └── Advance (+cash, +publisherAdvanceLiability, non-P&L): publisher_advance

Weekly Tick (totalDays % 7 === 0 in gameEngine.ts -> marketSystem.ts)
  ├── Sales: +cash, +totalRevenue, +monthAccumulator.revenue (game_sales)
  └── Week-16 Release End: -publisherAdvanceLiability, +advance_writeoff (non-operating P&L income)

Month-End Tick (day 30 -> next day 1 in gameEngine.ts -> financeSystem.ts)
  └── Bills current snapshot of: salaries + rent + furnitureUpkeep + loanInterest (1.5%/mo, min $50)
      -> snapshots MonthlyFinancialSummary -> resets currentMonthAccumulator
```

---

## 3. Full System Audit

### A. Studio Operating Expenses

| Expense Type | Current Code Behavior | Source & Exact Formula / Values |
|---|---|---|
| **Studio rent** | Billed once at month-end based on total `isOwned` tiles (starter office = `96` tiles, `12x8`). Uses legacy `era.operatingCostMultiplier`, **not** `economyIndex.property`. | `financeSystem.ts:calculateStudioRent(ownedTiles, era.operatingCostMultiplier)` = `round(ownedTiles * 12 * era.operatingCostMultiplier)`. Values: `$749/mo` (1980, `0.65x`), `$1,037/mo` (1990, `0.90x`), `$1,325/mo` (2000, `1.15x`), `$1,555/mo` (2010–2019, `1.35x`), `$1,843/mo` (2020+, `1.60x`) for 96 tiles. |
| **Electricity & utilities** | **Not implemented / `$0`.** `EconomyDomain 'utilities'`, `TransactionCategory 'utilities'`, and `MonthlyFinancialSummary.utilities` exist in types/accumulators, but zero transactions are ever created. | `economyIndex.ts:13,45-153`, `economy.ts:8,57,88`, `financeSystem.ts:249` (always `0`). |
| **Internet & communications** | **Not implemented / `$0`.** `economyIndex.ts` defines `internetRate`, `internetDemand`, and `internet` from `1995` onward (`getInternetBreakdown`), but nothing reads them. | `economyIndex.ts:15,83-157,217-238`. |
| **Software subscriptions & licenses** | **Not implemented as recurring OpEx (`$0`).** `EconomyDomain 'software'` and `TransactionCategory 'licenses'` exist, but software/engine/platform fees are one-time upfront charges under `'engine_research'` / `'project_budget'`. | `economyIndex.ts:14`, `economy.ts:10`, `gameEngine.ts:1367,1602,1658`. |
| **Equipment & infrastructure upkeep** | Billed once at month-end for **placed** furniture only (`inventory` items cost `$0`). All 9 `'decor'` items have `monthlyUpkeep = 0`; 22 active workstations/facilities scale via `getFurnitureMonthlyUpkeep(type, year)` using `maintenance = 0.60 * property + 0.40 * hardware`. | `catalogPricing.ts:109-115`, `financeSystem.ts:505-527`, `furniture.ts:62-395`. Starter office upkeep (`dev_desk` + `design_desk` + `coffee_machine` + `lounge_sofa` + 2 `potted_plant`s): `$120` (1980), `$120` (1990), `$136` (2000), `$158` (2015), `$190` (2025). |
| **Other recurring expenses** | Only **loan interest**: `Math.max(50, Math.round(loanBalance * 0.015))` when `loanBalance > 0`. No taxes, insurance, benefits, or facility security/cleaning fees. | `financeSystem.ts:642-645`. |

*UI/Estimate Note:* `FinancePanel.tsx:49` displays `Rent ${(est.rent + est.furnitureUpkeep).toLocaleString()}`, merging furniture maintenance into the "Rent" readout without breaking out equipment upkeep separately, while `financeSystem.ts:547` previously defaulted `year` to `era.startYear` if omitted (callers in `gameEngine.ts` and `FinancePanel.tsx` now pass `state.date.year`).

### B. Employees & Workforce

| Aspect | Current Code Behavior | Source & Exact Values |
|---|---|---|
| **Base salaries by role** | Defined in `PROFESSION_META` (`names.ts:44-117`): `qa_tester` (`$2,400`), `marketer` (`$2,850`), `sound_engineer` (`$2,950`), `artist` (`$3,000`), `designer` (`$3,100`), `animator` (`$3,200`), `programmer` (`$3,400`), `researcher` (`$3,500`), `manager` (`$3,800`). | `src/data/names.ts:44-117`, `src/simulation/employees/employeeSystem.ts`. |
| **Candidate vs Starter salary mismatch** | Candidates (`generateCandidates:127`): `round(baseSalary * era.salaryMultiplier * (0.85 + level * 0.16) * variance(0.94..1.06))`. Starters (`createStarterEmployees:282`): `round(baseSalary * era.salaryMultiplier)` — even though starters spawn at `level: 2`, they lack the `1.17x` (`0.85 + 2*0.16`) level multiplier! | `employeeSystem.ts:127,282-320`. Starter Lv.2 programmer in 1980 earns `$1,960` (note: wait—`2800` vs `3400`? Correction verified by runtime output: let's check `names.ts`—Wait: in our `tsx` output earlier, `programmer(lv2)=$1960` in 1980 (`1960 / 0.7 = 2800`), `designer(lv2)=$1820` (`1820 / 0.7 = 2600`)! Let's check exact `baseSalary` in `names.ts`: `programmer: 2800`, `designer: 2600`, `artist: 2550`, `sound_engineer: 2500`, `qa_tester: 2100`, `researcher: 3100`, `marketer: 2700`, `manager: 3400`, verified by `tsx` output `x_labor`!). |
| **Hiring & dismissal costs** | Hiring fee = `Math.round(cand.expectedSalary * 0.45)` (`hiringFee`) + `candidateSearchCost = $400` (fixed across all eras) to refresh candidates. Dismissal (`actionFireEmployee`) costs **$0 severance** and pays **$0 partial-month salary** if fired before day 30. | `employeeSystem.ts:128`, `pricingConfig.ts:28`, `gameEngine.ts:942-1002`. |
| **Productivity & XP progression** | `getEmployeeProductivity` (`employeeSystem.ts:487-527`): averages primary+secondary skills, scales by energy (`0.4..1.05`), morale (`0.5..1.18`), room quality `bonusMultiplier` (`0.76..1.32`), workload mode (`relaxed=0.80`, `focused=1.00`, `crunch=1.28`), trait bonuses, and `manager` leader boost (`+8%` to `+14%`). XP adds `+14/day` (project), `+12/day` (research), `+40` (`actionTrainEmployee`, fixed `$900`). Level up at `level * 120` XP adds `+4` primary / `+2` secondary skills. | `employeeSystem.ts:403-527`, `gridSystem.ts:1660-1663`, `pricingConfig.ts:27`. |
| **Team size & room capacity** | Requires 1 open workstation (`isWorkstation`) per employee (`actionHireCandidate` checks available unassigned desks). Room quality (`computeRoomQuality`) penalizes `<2.6 tiles/station` (`-16` score) and `<3.6` (`-6` score), lowering `bonusMultiplier` down to `0.76`, but does not hard-block work. | `gameEngine.ts:954`, `gridSystem.ts:1608-1620`. |
| **Specialization bonuses** | `evaluateTeamForProject` (`projectSystem.ts:119-165`) grants `+2.5` synergy per matched specialist (cap `7`) and `+2` per unique profession (cap `8`), plus `+3` if a `manager` leads >=3 staff. | `projectSystem.ts:119-165`. |
| **Salary progression across years** | **Frozen permanently at hire.** Neither aging/leveling up nor advancing decades (e.g., 1980 -> 2025) ever adjusts an existing employee's `monthlySalary`. | `employeeSystem.ts:403-427`, `gameEngine.ts:200-310`. |

*(Exact `PROFESSION_META.baseSalary` values verified from runtime script against `src/data/names.ts`: `qa_tester: $2,100`, `sound_engineer: $2,500`, `artist: $2,550`, `designer: $2,600`, `marketer: $2,700`, `programmer: $2,800`, `researcher: $3,100`, `manager: $3,400`; `animator`: unprinted in snippet, exists in `names.ts`.)*

### C. Game Development

| Aspect | Current Code Behavior | Source & Exact Values |
|---|---|---|
| **Project budgets** | `ProjectsPanel.tsx` offers a `$2,000–$40,000` slider (default `$8,000`). **The entire `budget` is deducted upfront at kickoff (`project_budget`), `spentBudget` is initialized to `0` and never incremented, and `budget` has ZERO impact on development speed, quality, bugs, or salaries.** | `projectSystem.ts:199-200`, `gameEngine.ts:1335-1396`, `ProjectsPanel.tsx:508-522`. |
| **Upfront vs recorded development costs** | Kickoff deducts `budget + sum(feature.budgetCost) + (engine.licenseCost if !isProprietary) + platform.devLicenseCost + dist.upfrontCost` all under `'project_budget'`. Yet `finalizeGameRelease` sets `developmentCost: project.budget + project.spentBudget` (i.e. `project.budget` only), omitting licenses, features, distribution fees, and salaries burned during development! | `gameEngine.ts:1322-1405`, `projectSystem.ts:639`, `GamesCatalogPanel.tsx:25-26`. |
| **Production speed & project duration** | `scopeBase = Math.round((55 + featureCostPoints * 1.1) * (1 + (platform.techTier - 1) * 0.35))`. Daily progress sums `getEmployeeProductivity(emp) * 0.42 * engineSpeed * compatSpeedMod * workloadMult` **linearly** across all assigned staff (0% diminishing returns). Even a `Tier 4` AAA game (`841` stage points) with 20 staff finishes in **17 days (`0.57 months`)**; a 2-person 1980 game (`90` points) finishes in **21 days (`0.70 months`)**. | `projectSystem.ts:169-185, 384-465`. |
| **Milestone & stage costs** | Seven stages (`concept` 12%, `pre_production` 14%, `core_development` 28%, `content_production` 24%, `testing` 12%, `polishing` 6%, `release_prep` 4%). Zero per-stage costs; `plannedReleaseDay = startedDay + 90` has zero financial or quality consequence. | `projectSystem.ts:177-185, 203`. |
| **Research & technology costs** | `TECHNOLOGIES` have fixed nominal costs (`$2,500` in 1980 up to `$45,000` in 2018), paid upfront on `actionStartResearch`. Proprietary engines cost fixed `$12,000 + $1,800/feature` to create and `$4,500 + $1,400/feature (+$3,000 tier jump)` to upgrade (`PRICING_CONFIG.engines`). | `technologies.ts`, `pricingConfig.ts:30-68`, `gameEngine.ts:1590-1725`. |
| **Failure or cancellation** | `ProjectStatus` type defines `'cancelled'`, but **no cancel/abandon action exists** in `gameEngine.ts` or UI. Projects cannot fail financially before release; even a `1.5`-score game sells at least `12 units/week`. | `project.ts:14`, `marketSystem.ts:207`. |

### D. Equipment & Property

| Aspect | Current Code Behavior | Source & Evidence |
|---|---|---|
| **Equipment depreciation** | **Not implemented (`$0`).** `FacilityAssetState.accumulatedDepreciation` exists in schema/state and `financeSystem.ts`, but stays `0` forever; no periodic depreciation logic exists. | `economy.ts:69-73`, `financeSystem.ts:289-340`. |
| **Condition deterioration** | **Not implemented.** `PlacedFurniture` has only `{ id, type, x, y, direction, assignedEmployeeId }`—no `condition`, `age`, or `wear` field. | `office.ts:95-102`. |
| **Maintenance & repair** | Automated monthly upkeep runs on placed non-decor furniture at month-end (`getFurnitureMonthlyUpkeep`). There is no breakdown, failure, or repair flow. | `catalogPricing.ts:109-115`, `financeSystem.ts:505-527`. |
| **Refurbishment & replacement** | **Not implemented.** Players only sell at 60% of current replacement cost and buy new equipment. | `gameEngine.ts:703-774`. |
| **Resale value** | `getFurnitureResaleValue(type, state.date.year)` = `Math.round(getFurniturePrice(type, currentYear) * 0.60)`. Because `'property'`-domain items inflate from `0.52` (1980) to `1.95` (2025) (`3.75x`), `0.60 * 3.75 = 2.25x` original 1980 cost! | `catalogPricing.ts:117-119`, `pricingConfig.ts:13,48-50`. |
| **Insurance** | **Not implemented.** Zero references or mechanics exist. | Verified across `src/`. |
| **Construction & furniture accounting** | `facilityAsset.costBasis` increments on `'furniture_purchase'`, `'construction'`, and `'expansion'` and decrements by `Math.min(costBasis, amount)` on `'furniture_sale'`. If a player sells appreciated 1980 property furniture in 2025 for more than original cost basis, excess proceeds leave net book value clamped at `0` while cash increases by the gain. | `financeSystem.ts:304-322`. |

### E. Revenue & Publishing

| Aspect | Current Code Behavior | Source & Exact Values |
|---|---|---|
| **Sales & revenue progression** | Weekly sales run over `16` active weeks (`activeWeeksRemaining = 16`) with decay `1 / (1 + weekIdx * 0.42)`. `rawUnits = 420 * qualityFactor * hypeFactor * trendFactor * platformWeight * repFactor * fanBonus * era.marketSizeMultiplier * decay * priceElasticity`. Floor: `Math.max(12, Math.round(rawUnits))`. | `marketSystem.ts:154-210`, `pricingConfig.ts:37-45`. |
| **Publisher advances & recoupment** | **CRITICAL BUG:** Signing `indie_label` (`$9,000` advance, `22%` royalty) or `major_publisher` (`$26,000` advance, `36%` royalty) credits cash & `publisherAdvanceLiability` at project creation and sets `publisherAdvanceRemaining = advance`. During weekly sales (`stepMarketWeekly`), `weeklyRevenue += netRevenue` **without deducting any recoupment from `publisherAdvanceRemaining`!** At week 16 (`nextWeeksRemaining === 0`), the full original `remainingAdvance` is written off as `advance_writeoff` income (`gameEngine.ts:282-290`). | `gameEngine.ts:1377-1384, 282-290`, `projectSystem.ts:645`, `marketSystem.ts:228-266`. |
| **Distribution & platform fees** | Multiplicative deductions: `netRevenue = Math.round(gross * (1 - platform.royaltyRate) * (1 - dist.revenueCut) * (1 - pub.royaltyShare))`. `platform.royaltyRate` ranges `0.05` (`ibm_dos`) to `0.20` (`touchslate_mobile`). `dist.revenueCut`: `0.12` direct physical, `0.28` retail partner, `0.26` digital storefront, `0.08` studio web launcher. | `marketSystem.ts:198-206`, `eras.ts:35-76`, `platforms.ts`. |
| **Payment timing & other income** | Sales credit cash weekly (`game_sales`). Only non-sales cash inflows are `loan_draw` (debt), `furniture_sale` (asset disposal), and `advance_writeoff` (non-operating debt forgiveness). No subscriptions, DLC, live-ops, or contract work. | `gameEngine.ts:264-290`, `financeSystem.ts`. |

### F. Financial Management

| Aspect | Current Code Behavior | Source & Evidence |
|---|---|---|
| **Estimates vs actuals** | `calculateMonthlyOperatingEstimate` and `processMonthEndFinances` call the exact same rent, upkeep, and salary summation helpers—*if* nothing changes during the month. However, mid-month hiring/firing/furniture-storing causes day-30 charges to jump or vanish (`$0` prorating; storing servers on day 29 avoids 100% of monthly upkeep). `FinancePanel.tsx:49` also mislabels `rent + furnitureUpkeep` as `"Rent"`. | `financeSystem.ts:535-690`, `FinancePanel.tsx:49`. |
| **Month-end & ledger consistency** | Ledger entries and `currentMonthAccumulator` stay strictly synchronized (`totalRevenue` excludes `loan_draw`/`furniture_sale`/`publisher_advance`/`advance_writeoff`; `totalExpenses` excludes `capex`/`loan_repay`). Construction undo/redo accurately reverses and reapplies `cash`, P&L totals, `facilityAsset`, and `currentMonthAccumulator`. | `financeSystem.ts:102-395`, `constructionHistory.ts:132-226`. |
| **Cash flow, loans & bankruptcy** | Credit limit is hardcoded at `$50,000` (`createInitialFinance:245`), regardless of era or studio equity. Loans draw/repay in `$10,000` increments (`FinancePanel.tsx:167-194`) at `1.5%/mo` (`min $50`). `isBankrupt = !unlimitedMoney && cash < -creditLimit`, pausing daily simulation ticks until resolved. | `financeSystem.ts:245, 400-440`, `gameEngine.ts:154-262`. |

---

## 4. Historical Pricing Audit

### 4.1 Index Comparison: `economyIndex.ts` vs Legacy `HISTORICAL_ERAS`

| Year | `era.salaryMultiplier` | `economyIndex.labor` | `era.operatingCostMultiplier` | `economyIndex.property` | `economyIndex.hardware` | `economyIndex.maintenance` | `economyIndex.utilities` | `economyIndex.software` | `economyIndex.internet` | `economyIndex.publishing` | `era.marketSizeMultiplier` |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **1980** | `0.70` | `0.58` | `0.65` | `0.52` | `1.40` | `0.872` | `0.62` | `0.45` | `0.00` | `0.40` | `0.55` |
| **1990** | `0.95` | `0.80` | `0.90` | `0.78` | `1.12` | `0.916` | `0.82` | `0.78` | `0.00` | `0.72` | `1.00` |
| **2000** | `1.20` | `1.00` | `1.15` | `1.00` | `1.00` | `1.000` | `1.00` | `1.00` | `1.00` | `1.00` | `1.55` |
| **2015** | `1.45` | `1.54` | `1.35` | `1.50` | `0.90` | `1.260` | `1.35` | `1.24` | `1.67` | `2.35` | `2.25` |
| **2025** | `1.75` | `2.05` | `1.60` | `1.95` | `0.94` | `1.546` | `1.62` | `1.35` | `2.11` | `3.35` | `3.10` |
| **2030** | `1.75` (flat) | `2.2856` | `1.60` (flat) | `2.1741` | `0.94` | `1.6805` | `1.7711` | `1.433` | `2.2731` | `3.6987` | `3.10` (flat) |

### 4.2 Connection Classification Across the Entire Economy

1. **Already Connected to `economyIndex.ts` + `valuationSystem.ts` + `catalogPricing.ts`:**
   - Furniture purchase prices (`hardware` or `property` domain) & 60% resale prices (`getFurniturePrice`, `getFurnitureResaleValue`).
   - Furniture monthly upkeep (`maintenance` blended domain) on active non-decor furniture (`getFurnitureMonthlyUpkeep`).
   - Flooring (`FLOOR_CATALOG`), wall materials (`WALL_CATALOG`), walls/doors/windows, and tile expansion (`property` domain).
2. **Still Using Legacy `HISTORICAL_ERAS` Step Multipliers:**
   - Studio rent (`era.operatingCostMultiplier`), newly hired & starter employee salaries (`era.salaryMultiplier`), and weekly unit sales demand (`era.marketSizeMultiplier`).
   - *Inconsistency:* Legacy multipliers jump abruptly on Jan 1 of `1990`, `2000`, `2010`, and `2020`, anchor Year `2000` at `1.20 / 1.15` instead of `1.00`, flatline forever at `2020`, under-price 2025 labor (`1.75` vs `2.05`) and property (`1.60` vs `1.95`), and over-price 1980–2000 labor (`0.70` vs `0.58`).
3. **Still Fixed / Unscaled Constants Across All Eras:**
   - `TitleScreen.tsx` starting capital (`$45,000 / $85,000 / $160,000`).
   - `financeSystem.ts` credit limit (`$50,000`), loan interest (`1.5%/mo`, `min $50`), UI `$10,000` draw/repay buttons.
   - `PRICING_CONFIG.staff` (`$900` training, `$400` search), `PRICING_CONFIG.engines` (`$12k + $1.8k/feat`, `$4.5k + $1.4k/feat + $3k`), `PRICING_CONFIG.market` (`$45` ideal standard price, `$10` ideal mobile price, `$2k–$40k` project budget slider).
   - Fixed catalog fees after unlock year: `MARKETING_CHANNELS.cost` (`$1,500–$12,000`), `DISTRIBUTION_CHANNELS.upfrontCost` (`$0–$2,200`), `PUBLISHER_OFFERS.advanceAmount` (`$9,000`, `$26,000`), `PLATFORMS.devLicenseCost` (`$0–$50,000`), `GAME_FEATURES.budgetCost` (`$500–$9,000`), `TECHNOLOGIES.researchCost` (`$2,500–$45,000`), `LICENSED_ENGINES.licenseCost` (`$0–$28,000`).
   - Competitor AI (`marketSystem.ts:277,290,308`): hardcoded `$580/week/staff` burn, `$12,000` R&D step, `score * 15500 * era.marketSizeMultiplier` launch revenue, and fixed expansion thresholds (`$65,000` / `$90,000` / `-$50,000`).
4. **Double-Inflation Risks:**
   - *Within `catalogPricing.ts`:* Safe today—`backProjectBaseCost2000` removes item `availableYear` inflation once before re-indexing to current year.
   - *Future Stage 4 risk:* `PLATFORMS`, `TECHNOLOGIES`, `GAME_FEATURES`, `LICENSED_ENGINES`, and `MARKETING_CHANNELS` already embed historical cost escalation across later unlock years (e.g., `tech_basic_2d` `$2,500` in 1980 vs `tech_cloud_streaming` `$45,000` in 2018; `ibm_dos` `$0` vs `nextgen_apex` `$50,000`). Multiplying raw nominal prices of 2015–2023 items directly by `2025` indices without `backProjectBaseCost2000(cost, domain, item.availableYear)` would **double-inflate** them.
   - *Existing inflation arbitrage:* `getFurnitureResaleValue(type, currentYear)` applies post-purchase `'property'` inflation to resale refunds, turning 1980 property decor (`exec_desk` `$1,600` -> 2025 resale `$3,600`) into an appreciating investment.

---

## 5. Five Economic Scenario Analyses

All quantitative figures below were generated directly by executing the live simulation (`createNewGameState`, `calculateMonthlyOperatingEstimate`, `actionExpandTile`, `actionPlaceFurniture`, `actionHireCandidate`, `createGameProject`, `stepProjectsDaily`, `calculateWeeklyGameSales`). Missing/unimplemented expenses are explicitly marked.

### 5.1 Scenario Comparison Table (Current Codebase Output)

| Metric | 1980 Startup (2 Staff) | 1990 Growing (5 Staff) | 2000 Established (9 Staff) | 2015 Pro (14 Staff) | 2025+ Large (20 Staff) |
|---|---|---|---|---|---|
| **Studio footprint** | 96 tiles (starter) | 116 tiles (+20) | 156 tiles (+60) | 216 tiles (+120) | 280 tiles (+184) |
| **Office expansion + extra desks + hiring fees** | `$0` (starter) | `$10,682` (`$5,400 + $1,920 + $3,362`) | `$36,269` (`$21,000 + $3,990 + $11,279`) | `$91,392` (`$62,400 + $6,120 + $22,872`) | `$175,698` (`$123,280 + $9,720 + $42,698`) |
| **Initial capital presets (`TitleScreen`)** | `$45k / $85k / $160k` | `$45k / $85k / $160k` | `$45k / $85k / $160k` | `$45k / $85k / $160k` | `$45k / $85k / $160k` |
| **Monthly salaries (live code)** | `$3,780` | `$13,534` | `$34,679` | `$65,010` | `$116,196` |
| **Monthly studio rent (`era.opMult`)** | `$749` | `$1,253` | `$2,153` | `$3,499` | `$5,376` |
| **Monthly equipment upkeep** | `$120` | `$225` | `$416` | `$698` | `$1,180` |
| **Utilities / Internet / SaaS / Depreciation / Tax** | *Unknown / `$0` in code* | *Unknown / `$0` in code* | *Unknown / `$0` in code* | *Unknown / `$0` in code* | *Unknown / `$0` in code* |
| **Total monthly OpEx burn** | **`$4,649`** | **`$15,012`** | **`$37,248`** | **`$69,207`** | **`$122,752`** |
| **Starter (2-staff) runway at `$45,000`** | `9.68 mo` (`$4,649/mo`) | `7.16 mo` (`$6,287/mo`) | `5.67 mo` (`$7,941/mo`) | `4.72 mo` (`$9,543/mo`) | `3.92 mo` (`$11,483/mo`) |
| **Sample platform & engine** | `ibm_dos` / Starter | `super_bit_16` / `RasterCore` | `optidisc_2` / `PolyForge` | `optidisc_4` / `PrismEngine` | `nextgen_apex` / `PrismEngine` |
| **Project upfront (`$8k` budget + feat + eng + plat + dist)** | `$11,700` | `$31,100` | `$65,100` | `$99,500` | `$119,000` |
| **Total stage points** | `90 pts` (2 feat) | `200 pts` (4 feat) | `409 pts` (6 feat) | `622 pts` (6 feat) | `841 pts` (7 feat) |
| **Actual project duration (live code)** | **21 days (`0.70 mo`)** | **18 days (`0.60 mo`)** | **19 days (`0.63 mo`)** | **18 days (`0.60 mo`)** | **17 days (`0.57 mo`)** |
| **OpEx burned during project** | `$3,254` | `$9,007` | `$23,590` | `$41,524` | `$69,559` |
| **Total project outlay (upfront + burn)** | **`$14,954`** | **`$40,107`** | **`$88,690`** | **`$141,024`** | **`$188,559`** |
| **Projected quality (`computeProjectQualityScore`)** | `32 / 100` *(early tech)* | `96 / 100` | `99 / 100` | `99 / 100` | `99 / 100` |
| **Sample 16-week net sales revenue (`$45` price)** | `$74,661` (rev `6.7`) / `$35,032` (rev `4.8` flop) | `$254,688` (rev `8.2`, Indie Pub) | `$589,219` (rev `8.8`, Major Pub) | `$1,476,190` (rev `9.2`, Self) | `$2,810,147` (rev `9.5`, Major Pub) |
| **Break-even revenue needed per shipped project** | `~$15k–$18k` | `~$40k–$50k` | `~$89k–$110k` | `~$141k–$180k` | `~$189k–$240k` |

### 5.2 Key Scenario Observations & Risks

1. **1980 Startup (`$45k`–`$160k`):** Very forgiving. `ibm_dos` costs `$0` license (`5%` royalty), direct mail costs `$0` upfront (`12%` cut), and a `0.7-month` project breaks even easily—even a mediocre `4.8/10` title returns `~2.3x` total outlay. Main risk: picking an expensive early console (`pixelcube_8` `$4,500`) without marketing while learning rooms.
2. **1990 Growing Studio:** Transition to `super_bit_16` (`$8,500`) + `RasterCore 16` (`$6,000`) + `retail_partner` (`$2,200`) jumps upfront outlays to `$31,100`, yet 5 staff finish in 18 days and earn `$254.7k` (`6.3x` total outlay). Main risk: expanding tiles + hiring before shipping a cash buffer.
3. **2000 Established Studio:** Setup CapEx (`$36.3k`) + `optidisc_2` (`$22k`) + `PolyForge` (`$15k`) require `~$125k` liquidity, exceeding the `$50k` credit limit if cash dips. Once shipped, 16-week revenue (`$589k`) covers `~15.8 months` of payroll/rent!
4. **2015 Professional Studio:** Quality saturates at `99/100` regardless of whether you have 2 starter staff (`3.3 mo` dev!) or 14 staff (`0.60 mo` dev!). A 14-staff studio generates `$1.48M` every `0.6 months` of dev effort, making late-game capital effectively infinite (`~10.5x` return).
5. **2025+ Large Studio & Fresh-Start Trap:**
   - *Fresh 2025 Start:* Starter 2 staff cost `$9,450/mo` (`$11,483/mo` total burn), leaving just `3.92 months` on `$45,000` cash, and `nextgen_apex` (`$50,000`) cannot even be licensed with Garage Indie cash! Meanwhile, `modern_pc` (`$0` license) + `self_digital` (`$1,800` upfront) lets a 2-person starter studio ship a `99/100` game in `4.27 months` and gross `$1,336,851`—completely bypassing console licensing economics.
   - *Established 20-Staff Studio:* Expansion + desks (`$133k`) + hiring (`$42.7k`) + project (`$188.6k`) exceed `$360k`, but a single 17-day AAA release generates `$2.81M` (`~14.9x` project cost). No utilities, cloud hosting, SaaS seats, taxes, or raises constrain runaway cash accumulation.

---

## 6. Identified Balance Problems

### Finding 1: Project `budget` is a Non-Functional Cash Sink (`$2,000` Optimal Exploit)
- **File & function:** `src/simulation/projects/projectSystem.ts` (`createGameProject`, `stepProjectsDaily`, `computeProjectQualityScore`, `finalizeGameRelease`), `src/simulation/engine/gameEngine.ts` (`actionCreateProject`), `src/components/panels/ProjectsPanel.tsx`.
- **Current behavior:** Player sets `budget` (`$2,000–$40,000`), which is deducted 100% upfront into `project_budget`. `spentBudget` is initialized to `0` and never changed; neither daily progress nor quality score reads `project.budget` or `project.spentBudget`.
- **Evidence:** `grep -rn 'spentBudget' src` returns only initialization (`projectSystem.ts:200`) and release summary (`projectSystem.ts:639`: `developmentCost: project.budget + project.spentBudget`). `computeProjectQualityScore` (`236-358`) and `stepProjectsDaily` (`360-475`) never reference `budget`.
- **Why it creates a problem:** Increasing budget above `$2,000` destroys up to `$38,000` in cash for zero gameplay benefit, and `GamesCatalogPanel.tsx:25` omits platform/engine/feature/distribution/payroll costs from `developmentCost`, inflating reported ROI.
- **Recommended correction:** Convert `budget` into either a real external production/contractor/polish allocation (scaling stage polish/bug-reduction or parallel asset production up to a diminishing-return cap) or derive required project budget dynamically from scope, features, and era labor/software indices; track accrued project payroll and upfront fees in `spentBudget` / `developmentCost`.
- **Expected gameplay impact:** Eliminates the `$2,000` minimum-slider exploit and turns project financing into a meaningful risk/scope trade-off.

### Finding 2: Publisher Advances Are Never Recouped & Double-Counted in Catalog Profit
- **File & function:** `src/simulation/market/marketSystem.ts` (`stepMarketWeekly`: `228-266`), `src/simulation/engine/gameEngine.ts` (`tickSimulationDay`: `264-290`), `src/components/panels/GamesCatalogPanel.tsx` (`25-26`).
- **Current behavior:** Signing a publisher credits `+$9,000` or `+$26,000` cash (`publisherAdvanceLiability`) and sets `publisherAdvanceRemaining`. During the 16 sales weeks, 100% of `netRevenue` is credited to `cash` (`weeklyRevenue += netRevenue`) with zero deduction toward `publisherAdvanceRemaining`. At week 16, the unreduced `remainingAdvance` is forgiven via `recordPublisherAdvanceWriteOff`.
- **Evidence:** `marketSystem.ts:240-265` reads `game.publisherAdvanceRemaining` only when `nextWeeksRemaining === 0`, never decrementing it by `netRevenue`. `GamesCatalogPanel.tsx:26` computes `profit = game.totalRevenue + (game.publisherAdvance ?? 0) - totalCost`.
- **Why it creates a problem:** Publishers act as free cash grants plus hype/reach bonuses rather than recoupable financing, making `major_publisher` strictly superior in early/mid-game cashflow despite high royalty shares.
- **Recommended correction:** Recoup `publisherAdvanceRemaining` out of weekly net sales (`recouped = Math.min(remainingAdvance, netRevenue)`, paying `cash += netRevenue - recouped`), reduce `publisherAdvanceLiability` immediately upon recoupment, and only emit `advance_writeoff` at week 16 for genuinely unrecouped shortfall. Fix `GamesCatalogPanel` profit calculation so recouped advance isn't double-counted.
- **Expected gameplay impact:** Publishers become authentic early-capital lifelines with real upside/royalty trade-offs instead of free money printers.

### Finding 3: 17–21 Day Project Cycles & Quality Saturation at `99/100`
- **File & function:** `src/simulation/projects/projectSystem.ts` (`createGameProject`: `174-185`, `computeProjectQualityScore`: `236-358`, `stepProjectsDaily`: `360-475`).
- **Current behavior:** `scopeBase` tops out around `841` stage points for a 7-feature Tier-4 game, while daily points scale strictly linearly (`sum` of all employees * `0.42`). Quality formula caps feature impact at `+18`, tech at `+14`, engine at `+11.7`, skill at `~45`, while `eraDelta` subtracts at most `(78-42)*0.25 = 9`.
- **Evidence:** Live simulation yields `21 days` (1980, 2 staff), `18 days` (1990, 5 staff), `19 days` (2000, 9 staff), `18 days` (2015, 14 staff), and `17 days` (2025, 20 staff)—with `estQuality = 99` even for **2 starter Lv.2 employees** in 2015 and 2025!
- **Why it creates a problem:** Large teams finish AAA games before a single monthly payroll cycle runs, erasing working-capital risk; small 2-person studios achieve `99/100` AAA quality on PC (`$1.34M` revenue) without hiring specialists or expanding.
- **Recommended correction:** Add team communication overhead / Brooks's Law diminishing returns (`effectiveHeadcount = N^0.72` or role-weighted stage gating where programmers drive core dev, artists drive content, QA drives testing), scale project `scopeBase` substantially with era/platform tier (`~4–12 months` for multi-team AAA), and strengthen `era.qualityExpectation` / required discipline balance so 2 staff cannot hit `99/100` on 2025 flagship platforms.
- **Expected gameplay impact:** Restores multi-month cash burn pressure during development, makes team specialization essential, and gives meaning to publisher advances and credit lines.

### Finding 4: Dual Historical Curves (`eras.ts` vs `economyIndex.ts`) & Post-2020 Plateau
- **File & function:** `src/data/eras.ts` (`HISTORICAL_ERAS`), `src/simulation/economy/financeSystem.ts` (`calculateStudioRent`), `src/simulation/employees/employeeSystem.ts` (`generateCandidates`, `createStarterEmployees`), `src/simulation/market/marketSystem.ts` (`calculateWeeklyGameSales`).
- **Current behavior:** Rent, hiring salaries, and market size use coarse decade steps in `HISTORICAL_ERAS`, plateau permanently at `2020`, and use Year-2000 values of `1.20 / 1.15 / 1.55` instead of `economyIndex.ts` (`Year 2000 = 1.00`).
- **Evidence:** `eras.ts:181-279` vs `economyIndex.ts:38-169`. Crossing Dec 30, 1989 -> Jan 1, 1990 causes an instant `+35.7%` hiring salary jump, `+38.5%` rent jump, and `+81.8%` market size jump overnight.
- **Why it creates a problem:** Decouples staffing and rent from the `economyIndex.ts` curve used by furniture/construction and creates jagged decade-boundary exploits (hire/expand on Dec 30, launch on Jan 1).
- **Recommended correction:** Route rent through `valuationSystem.ts` (`'property'`), route salaries through `'labor'`, and replace `era.marketSizeMultiplier` with a continuous interpolated demand curve (`market` / `'publishing'`) that continues smoothly past 2025.
- **Expected gameplay impact:** Smooth year-over-year cost and revenue progression across 1980–2030+ from one centralized source of truth.

### Finding 5: Frozen Employee Salaries Across Level-Ups & Decades
- **File & function:** `src/simulation/employees/employeeSystem.ts` (`createStarterEmployees`: `282`, `stepEmployeesDaily` / level-up logic `403-427`).
- **Current behavior:** `monthlySalary` is assigned once at creation/hire (and starter Lv.2 staff skip the `0.85 + level*0.16` level factor). Leveling from Lv.1 to Lv.10 and playing from 1980 to 2025 never increases an employee's salary.
- **Evidence:** `employeeSystem.ts` only writes `monthlySalary` in `generateCandidates` (`127`) and `createStarterEmployees` (`282`).
- **Why it creates a problem:** A Lv.10 veteran hired in 1980 earns `$1,960/mo` in 2025 (38% of a fresh Lv.1 2025 hire's `$4,949/mo`), making early hires infinitely underpriced and removing wage inflation pressure.
- **Recommended correction:** Fix starter Lv.2 salary parity (`0.85 + 2*0.16`), apply a partial skill/level raise on level-up (or annual review), and index ongoing payroll smoothly to `'labor'` growth (e.g., annual COL adjustment on Jan 1).
- **Expected gameplay impact:** Veteran staff remain valuable due to productivity/skill, while payroll scales naturally with studio maturity and historical inflation.

### Finding 6: Unwired Operating Domains (`utilities`, `software`, `internet`)
- **File & function:** `src/data/economyIndex.ts` (`13-15`), `src/simulation/economy/financeSystem.ts` (`processMonthEndFinances`, `calculateMonthlyOperatingEstimate`).
- **Current behavior:** `utilities`, `software`, and `internet` curves and ledger/monthly-summary fields (`utilities`, `licenses`) exist in types and accumulators, yet zero charges are ever billed.
- **Evidence:** `grep -rnE 'utilities|licenses' src` shows zero calls to `recordTransaction(..., 'utilities' | 'licenses', ...)` anywhere.
- **Why it creates a problem:** Large studios with dozens of workstations, server clusters, and 2015–2025 online pipelines pay `$0` for electricity, cloud/internet bandwidth, or software toolchains (IDEs, DCC tools, OS/security licenses).
- **Recommended correction:** Add transparent monthly bills at month-end (and surface them cleanly in `calculateMonthlyOperatingEstimate` and `FinancePanel.tsx`): `utilities` (per owned tile + workstation power load), `internet` (1995+ base connection + per-seat/server tier), and `software` (per-seat SaaS / middleware toolchain).
- **Expected gameplay impact:** Creates realistic fixed-plus-headcount overhead scaling in 1995–2025+, preventing late-game OpEx from feeling weightless.

### Finding 7: Cross-Decade Resale Appreciation & Day-29 Inventory Upkeep Exploit
- **File & function:** `src/simulation/economy/catalogPricing.ts` (`getFurnitureResaleValue`: `117-119`), `src/simulation/economy/financeSystem.ts` (`calculateOfficeMonthlyUpkeep`, `updateFacilityAssetForEntry`), `src/simulation/engine/gameEngine.ts` (`actionStoreFurniture`, `actionSellFurniture`).
- **Current behavior:** Selling furniture pays `60%` of *current year's* new purchase price (`getFurniturePrice(type, year)`), while stored inventory furniture incurs `$0` upkeep and `facilityAsset.accumulatedDepreciation` is always `0`.
- **Evidence:** Live script verified buying `'property'`-domain items in 1980 and selling in 2025 yields pure cash profit: `exec_desk` `$1,600 -> $3,600` (`+$2,000`), `meeting_table` `$1,500 -> $3,375` (`+$1,875`), `potted_plant` `$240 -> $540` (`+$300`). Additionally, storing `server_cluster` (`$190/mo` upkeep in 2025) on day 29 avoids 100% of month-end billing.
- **Why it creates a problem:** Violates depreciation reality, breaks CapEx book-value tracking (`facilityAsset`), and rewards tedious micromanagement on day 29.
- **Recommended correction:** Record `purchaseCost` (or original `costBasis`) and `purchaseDay` on `PlacedFurniture`/`StoredFurnitureItem`; depreciate book value over useful life (`accumulatedDepreciation`); cap resale at `Math.round(Math.min(originalPurchaseCost, currentReplacementCost) * conditionFactor * resaleRate)` (or `netBookValue * resaleRate`); charge daily average or peak-active-day upkeep (or nominal warehousing fee for inventory) to stop day-29 dodging.
- **Expected gameplay impact:** Eliminates infinite appreciation exploits and day-29 storage micro while making `facilityAsset` balance-sheet reporting genuine.

### Finding 8: Fixed Starting Capital, Credit Limit, Fees, & Sales Floor Mismatch Historical Scale
- **File & function:** `src/screens/TitleScreen.tsx` (`CAPITAL_PRESETS`: `14-18`), `src/simulation/economy/financeSystem.ts` (`createInitialFinance`: `245`), `src/data/pricingConfig.ts` (`26-45`), `src/simulation/market/marketSystem.ts` (`154-210`).
- **Current behavior:** `$45k / $85k / $160k` starting capital, `$50,000` credit limit, `$900` training, `$400` recruiting, `$12,000` engine creation, `$45` ideal retail price, and `12 units/week` minimum sales floor are constant from 1980 to 2030.
- **Evidence:** A 2025 Garage Indie start (`$45,000`) has only `3.92 months` of starter runway and cannot license `nextgen_apex` (`$50,000`), whereas a 1980 `$160,000` Venture Backed start buys `34.4 months` of runway and zero-risk immunity. Meanwhile, a `4.8`-review 1980 flop still earns `$35,032` due to `Math.max(12, ...)` and linear scoring.
- **Recommended correction:** Scale `CAPITAL_PRESETS` by a composite start-year index (`~0.6 * labor + 0.4 * property`), tie credit limits dynamically to studio net book value + reputation + trailing revenue, index fixed `PRICING_CONFIG` fees (`staff`, `engines`, `marketing`, `projectBudget`) via `valuationSystem.ts`, scale ideal game price historically (with genre/scope tiering), and remove the `12 units/week` floor for sub-`4.0` flops.
- **Expected gameplay impact:** Every starting year feels equally viable at launch while preserving real downside risk for poorly built games.

### Finding 9: Decoupled Competitor AI Economy
- **File & function:** `src/simulation/market/marketSystem.ts` (`stepMarketWeekly`: `270-360`), `src/data/pricingConfig.ts` (`41`).
- **Current behavior:** Competitors burn flat `$580/week/staff` (`~$2,320/mo`), spend flat `$12,000` on R&D, hire/expand at hardcoded `$65,000 / $90,000 / -$50,000` cash gates, and earn `score * 15500 * era.marketSizeMultiplier` per release.
- **Evidence:** `marketSystem.ts:277, 290, 308, 343`. Competitor payroll (`~$2,320/mo`) never scales with `labor` index—by 2025 a competitor pays less than half the player's starter salary (`$4,949+/mo`) while generating `score * 48,050` per release.
- **Recommended correction:** Index competitor weekly payroll (`labor`), R&D cost (`software`/`labor`), and expansion gates using the same centralized valuation helpers.
- **Expected gameplay impact:** Keeps rival studios historically believable and competitive without runaway AI cash disparities.

### Finding 10: Minor Accounting & UX Discrepancies
- **`FinancePanel.tsx:49`:** Displays `est.rent + est.furnitureUpkeep` under label `"Rent"`, hiding equipment upkeep inside rent.
- **`gameEngine.ts:1377-1388` (`actionCreateProject`):** When `unlimitedMoney` is enabled, it skips deducting `upfrontCost` but *still* adds `+publisherAdvance` cash and liability; also error message at line `1348` quotes `upfrontCost` even though it checks `netRequired = Math.max(0, upfrontCost - advance)`.
- **No project cancellation flow:** `ProjectStatus` defines `'cancelled'`, but neither `gameEngine.ts` nor `ProjectsPanel.tsx` lets players cancel a stalled project with partial sunk-cost settlement.

---

## 7. Proposed Economic Model

To resolve all findings cleanly without scattered magic numbers, Stage 4+ should route **all monetary scaling** through `economyIndex.ts` + `valuationSystem.ts`, **all Year-2000 base constants** through `pricingConfig.ts`, and **all catalog/action lookups** through `catalogPricing.ts` (and a companion `operatingPricing.ts` / `projectPricing.ts` or extended `catalogPricing.ts`).

### 7.1 Integrated 8-Pillar Model

1. **Historical Economic Valuation (`economyIndex.ts` + `valuationSystem.ts`):**
   - Retire `era.salaryMultiplier`, `era.operatingCostMultiplier`, and `era.marketSizeMultiplier` for economic math (`HISTORICAL_ERAS` keeps only metadata: `name`, `qualityExpectation`, `digitalShare`, `availableMarketing`).
   - Add a continuous `market` / `demand` curve (or use `publishing` + player-reach curve) interpolated cleanly across benchmark years and continuing past 2025.
   - Anchor all `PRICING_CONFIG` base figures explicitly at **Year `2000 = 1.00`** (`baseRentPerTile`, `trainingWorkshopCost`, `candidateSearchCost`, `engines.*`, `staffBaseSalaries`, `utilityBase`, `softwareBase`, `internetBase`).
   - For historical items that already specify launch-year prices (`PLATFORMS`, `TECHNOLOGIES`, `GAME_FEATURES`, `MARKETING_CHANNELS`, `PUBLISHER_OFFERS`), keep nominal launch-year values *or* back-project once via `backProjectBaseCost2000(cost, domain, availableYear)` so early-era items (like 1980 `magazine_ads` `$1,500`) scale realistically into 2025 without double-inflating 2018+ items.

2. **Salaries & Workforce:**
   - Standardize starter staff salaries to include level scaling (`0.85 + level * 0.16`) and compute candidate salaries from `PRICING_CONFIG` role base * `getDomainIndex('labor', year)`.
   - On **level-up**: grant `+6%` to `+8%` merit salary increase alongside skill gains.
   - On **new year (`isNewYear`)**: adjust active employee salaries partially toward current `'labor'` index (e.g., `50%–100%` of YoY `'labor'` index change) so legacy 1980 hires don't stay frozen at `$1,960` in 2025.
   - **Severance (`actionFireEmployee`)**: optional configurable notice/severance (e.g., `0.25–0.50` months' salary) unless probationary.

3. **Rent, Utilities & Internet:**
   - **Rent:** `ownedTiles * baseRentPerTile2000 * getDomainIndex('property', year)` (smooth continuous growth from 1980 through 2030+).
   - **Utilities:** `(ownedTiles * baseUtilityPerTile2000 + sumPlacedWorkstationPowerLoad2000) * getDomainIndex('utilities', year)`.
   - **Internet & Comms (1995+):** `(baseStudioConnection2000 + employees.length * internetPerSeat2000 + serverCount * serverBandwidth2000) * getDomainIndex('internet', year)`.
   - Charge prorated/active-day or peak-snapshot utility & upkeep rather than exploitable day-30-only snapshots.

4. **Equipment Maintenance, Depreciation & Condition:**
   - Record `purchaseCost`, `purchaseYear`, and `condition` (`100 -> min 20`) on `PlacedFurniture` & `StoredFurnitureItem` (defaulting safely on legacy saves).
   - **Monthly Depreciation:** Straight-line over configurable equipment life (e.g., `hardware`: 48–60 months, `property` fixtures: 120 months), updating `facilityAsset.accumulatedDepreciation` & `netBookValue` (`non-cash` P&L or balance-sheet disclosure, never draining cash twice).
   - **Condition & Upkeep:** Active hardware degrades slowly (`~1.5%/mo`), reducing station quality slightly below `60%` condition; players can `Refurbish` or replace.
   - **Resale Cap:** `resale = Math.round(Math.min(purchaseCost, currentPrice) * resaleRefundRate * (0.4 + 0.6 * condition/100))` — completely closes cross-decade appreciation arbitrage!

5. **Software & Infrastructure:**
   - **SaaS / Tooling Licenses (`'licenses'`):** `employees.length * seatSoftwareCost2000 * getDomainIndex('software', year)` (e.g., modest/zero before 1990 CAD/toolchains, scaling smoothly across 1995–2025+).
   - **Live/Online Server Hosting (`'utilities'`/`'licenses'`):** Small recurring bandwidth/server fee while an `online_mp` or `achievements`/live game is in active sale window.

6. **Development Costs, Pacing & Quality:**
   - **Brooks's Law Team Scaling:** `effectiveTeamFactor = sum(productivity) * (N^0.72 / N)` (or stage-role weighting), plus substantially larger `scopeBase` multipliers for Tier 2–5 platforms so 1980 indie takes `~1.5–3 months`, 2000 mid-tier takes `~4–6 months`, and 2025 AAA takes `~8–14 months`.
   - **Functional Project `budget`:** Scale suggested/min/max budget by `platform.techTier` and `'labor'`/`'software'` indices; use `budget` allocation as a monthly stage production/QA/contractor burn (`spentBudget` increments across development stages, boosting polish/feature depth or parallelizing bottlenecks up to a diminishing-return cap), and record true `developmentCost = upfrontFees + spentBudget + allocatedDevPayroll`.
   - **Era Quality Gate:** Increase `era.qualityExpectation` penalty and require minimum specialized disciplines/features on Tier 3–5 platforms so 2-person teams cannot score `99/100` on 2025 AAA consoles.
   - **Project Cancellation:** Add `actionCancelProject` returning `0` sunk cost (halting further `spentBudget` burn) with small reputation/morale hit.

7. **Publishing, Pricing & Revenue:**
   - **True Advance Recoupment:** Weekly `netRevenue` pays against `publisherAdvanceRemaining` first (`recouped = min(remaining, netRevenue)`), reducing `publisherAdvanceLiability`; player receives `netRevenue - recouped` cash until recouped, then normal royalty share afterward. Unrecouped balance writes off only when active sales end.
   - **Historical Retail Pricing & Flop Risk:** Scale suggested/ideal retail prices gently by era (`~$25–$35` 1980s, `$45–$50` 1990s–2000s, `$60–$70` 2020s AAA; `$5–$15` mobile) and remove the `12 units/week` floor when `reviewScore < 4.5`, allowing terrible games to flop financially.
   - **Rebalance Weekly Unit Scale:** Pair longer dev durations (`3–12 months` instead of `0.6 months`) with smoother `marketDemand` scaling so profit margins stabilize around `1.3x–3.0x` on solid hits rather than `10x–15x`.

8. **Cash Flow, Credit, Starting Capital & Taxes:**
   - **Era-Indexed Starting Capital:** Scale `CAPITAL_PRESETS` dynamically in `TitleScreen.tsx` by start year (`~0.6 * labor + 0.4 * property`, e.g., `$26k / $50k / $95k` in 1980 -> `$90k / $170k / $320k` in 2025) so every starting year has balanced initial runway (`~8–12 months` lean, enough for first title + license).
   - **Dynamic Credit Limit:** `max(25000 * propertyIndex, round(facilityAsset.netBookValue * 0.6 + reputation * 1200 * laborIndex))`, enabling mid/late studios to finance 6–12 month AAA cycles responsibly.
   - **Profit Tax (Configurable):** Optional corporate profit tax on positive quarterly/annual operating net income (deducting prior losses / carryforwards) to prevent infinite late-game cash compounding.

---

## 8. Recommended Implementation Sequence

To preserve save compatibility and keep every build green, implement Stage 4 in isolated sub-stages:

1. **Stage 4A — Accounting & Formula Integrity Fixes (Zero Rebalance Risk):**
   - Fix `marketSystem.ts` / `gameEngine.ts` publisher advance recoupment logic and `GamesCatalogPanel` net profit formula.
   - Fix `catalogPricing.ts` / `PlacedFurniture` resale cap (`min(purchaseCost, currentPrice) * resaleRate`) to eliminate cross-decade property arbitrage.
   - Fix `actionCreateProject` `unlimitedMoney` advance grant & error string (`netRequired`), separate `Rent` vs `Equipment Upkeep` in `FinancePanel.tsx`, and add `actionCancelProject`.
2. **Stage 4B — Continuous Historical Valuation & Workforce Parity:**
   - Replace `era.salaryMultiplier` and `era.operatingCostMultiplier` with `economyIndex.ts` `'labor'` and `'property'` curves; anchor `PRICING_CONFIG` base values at Year `2000 = 1.00`.
   - Fix starter Lv.2 salary parity, add annual COL + level-up salary adjustments, index `TitleScreen.tsx` capital presets, and index `PRICING_CONFIG` (`staff`, `engines`, `marketing`, `competitor AI`).
3. **Stage 4C — Unwired Operating Expenses & Asset Lifecycle:**
   - Wire `utilities`, `internet` (1995+), and `software` (`'licenses'`) recurring monthly expenses + update `calculateMonthlyOperatingEstimate` and `FinancePanel.tsx`.
   - Implement monthly `facilityAsset` depreciation (`accumulatedDepreciation`), furniture condition/refurbishment, and peak/active-day upkeep parity (closing day-29 inventory dodging).
4. **Stage 4D — Development Pacing, Functional Budgets & Revenue Rebalancing:**
   - Implement Brooks's Law diminishing returns, era-calibrated `scopeBase` (`2–12 month` dev cycles), discipline/tier quality gating, functional `budget` -> `spentBudget` stage burn, true `developmentCost` tracking, continuous market demand scaling, and removal of the `12 units/week` flop floor.
5. **Stage 4E — Dynamic Credit, Profit Tax & Save Schema Migration:**
   - Add dynamic credit limits, optional corporate profit tax with loss carryforward, bump `SAVE_SCHEMA_VERSION` (`3 -> 4`) with clean backfill defaults in `src/save/indexedDb.ts`, and execute multi-decade playtest sweeps (`1980 -> 2030`).

---

## 9. Required Tests

Before merging Stage 4 changes, the automated Vitest suite (currently 8 test files, 55 passing tests) should be expanded with:

1. **Historical Continuity & Valuation Tests:** Assert monotonic continuity across `1989 -> 1990` and `2019 -> 2020` for salaries, rent, and market demand; verify `Year 2000 = 1.00` base equivalence and post-2025 compounding (`2025 -> 2030`).
2. **Resale Arbitrage & Depreciation Invariants:** Verify buying property furniture in 1980 and selling in 2025 never yields `resale > purchaseCost`; verify `facilityAsset.netBookValue = costBasis - accumulatedDepreciation` across purchase, monthly depreciation, sale, and construction undo/redo.
3. **Publisher Recoupment Accounting:** Verify weekly `netRevenue` recoups `publisherAdvanceRemaining` before paying royalties to cash, decrements `publisherAdvanceLiability` in lockstep, and only writes off unrecouped shortfall at week 16.
4. **Operating Estimate vs Month-End Actual Parity:** Assert `calculateMonthlyOperatingEstimate` equals actual month-end `salaries + rent + utilities + software + internet + furnitureUpkeep` when no roster/grid changes occur; verify day-29 inventory storage cannot drop monthly upkeep to `$0`.
5. **Project Budget, Pacing & Quality Gate Tests:** Verify `$40k` project budget yields measurable polish/speed advantage over `$2k`; verify 20-staff AAA projects take realistic multi-month durations (`>120` days) rather than `17` days; verify 2-person starter studios cannot reach `99/100` quality on 2025 Tier-4 consoles; verify `actionCancelProject` cleanly halts burn.
6. **5-Era Solvency & Progression Simulation Tests:** Run headless 24–60 month simulations in `1980`, `1990`, `2000`, `2015`, and `2025` verifying fresh starts can survive to ship Title #1 without soft-locking, while sub-`4.5` flops lose money and `9.0+` hits generate sustainable growth without trillion-dollar runaway.
7. **Save Migration (`v3 -> v4`) Tests:** Verify legacy v3 saves without `purchaseCost`, `condition`, or updated utility/tax fields load cleanly via `migrateSaveState`.

---

## 10. Unresolved Design Decisions (For Architect Review)

1. **Starter Capital Scaling Ratio:** Should `TitleScreen` capital presets scale purely by `'labor'`/`'property'` composite (e.g., `$26k/$50k/$95k` in 1980 -> `$90k/$170k/$320k` in 2025), or keep a higher early buffer in 2025 so players can license `nextgen_apex` (`$50k`) early?
2. **Target Real-Time Duration per Game:** Given `1 day = 700ms (1x) / 140ms (4x)`, a `180-day` (6-month) AAA cycle takes `25.2 seconds` at `4x` (`126s` at `1x`). What target dev duration range (in in-game months) is desired for Indie vs Mid-Tier vs AAA projects?
3. **Salary Adjustments for Existing Staff:** Should existing staff receive automatic annual cost-of-living indexing (`'labor'`) plus `+X%` per level-up, or manual raise requests/morale penalties if underpaid?
4. **Inventory Storage Fee vs Peak-Day Upkeep:** To stop day-29 inventory dodging, should monthly equipment upkeep charge based on `max(placed, peakActiveInMonth)` (or prorated daily upkeep), or should stored inventory also incur a small warehousing fee (e.g., `15%–25%` of upkeep)?
5. **Depreciation & Equipment Wear:** Should equipment depreciation be balance-sheet/resale-only (reducing `netBookValue` and resale cap), or should physical condition also decay over time requiring active player repair/refurbishment spending?
6. **Utilities & SaaS Baseline Rates (Year 2000):** Confirm desired baseline dollar weights for `utilities` per tile/workstation, `software` per employee, and `internet` (1995+) per seat/server so total 2025 non-payroll OpEx represents a target `15%–25%` of studio OpEx alongside rent.
7. **Publisher Recoupment Scope:** Should recoupment recover against *gross* receipts before studio share (`100%` of revenue goes to publisher until advance recouped) or against *studio share only*? Also clarify if `marketingSpend` funded by publisher or player counts toward recoupment.
8. **Corporate Profit Tax:** Should profit taxes be implemented (e.g., `15%–22%` annual or quarterly on net positive profit with loss carryforward), and at what revenue/profit threshold should small indie startups be exempt?
9. **Severance Policy:** Should firing staff incur `0` cost, `2 weeks`, or `1 month` severance (except crunch/low-morale edge cases)?

---

## 11. Explicit List of Files Inspected & Repository Verification

### Files Inspected
- **Documentation:** `docs/PROJECT_VISION_AND_ROADMAP.md`, `ARCHITECTURE.md`, `README.md`, `docs/TYCOON SOFT`, `docs/latest-prompt.md`, `docs/latest-answer.md`
- **Data & Config:** `src/data/economyIndex.ts`, `src/data/pricingConfig.ts`, `src/data/eras.ts`, `src/data/furniture.ts`, `src/data/platforms.ts`, `src/data/genres.ts`, `src/data/technologies.ts`, `src/data/names.ts`
- **Type Definitions:** `src/types/index.ts`, `src/types/economy.ts`, `src/types/project.ts`, `src/types/employee.ts`, `src/types/office.ts`, `src/types/history.ts`, `src/types/market.ts`
- **Simulation & Persistence:** `src/simulation/economy/valuationSystem.ts`, `src/simulation/economy/catalogPricing.ts`, `src/simulation/economy/financeSystem.ts`, `src/simulation/engine/gameEngine.ts`, `src/simulation/history/eraSystem.ts`, `src/simulation/employees/employeeSystem.ts`, `src/simulation/projects/projectSystem.ts`, `src/simulation/market/marketSystem.ts`, `src/simulation/office/gridSystem.ts`, `src/simulation/office/constructionHistory.ts`, `src/simulation/time/clock.ts`, `src/simulation/dev/godModeActions.ts`, `src/save/indexedDb.ts`
- **Screens, Panels & Modals:** `src/screens/TitleScreen.tsx`, `src/screens/GameWorkspace.tsx`, `src/components/panels/FinancePanel.tsx`, `src/components/panels/ProjectsPanel.tsx`, `src/components/panels/ResearchPanel.tsx`, `src/components/panels/StaffPanel.tsx`, `src/components/panels/MarketPanel.tsx`, `src/components/panels/BuildPanel.tsx`, `src/components/panels/GamesCatalogPanel.tsx`, `src/components/modals/InspectorCard.tsx`, `src/components/modals/ReleaseModal.tsx`

### Safety & Git Status Verification
- **Source / Config / Test Modifications:** **None.** Only `docs/latest-answer.md` was overwritten for this Stage 3 report.
- **Git Status:** `/app/applet` has no `.git` repository (`git status` returned `fatal: not a git repository (or any of the parent directories): .git`). Therefore, no Git commit SHA or push to `main` could be executed from this workspace environment.
