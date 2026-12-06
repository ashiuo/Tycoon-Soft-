# Studio Tycoon — Economy Architecture and Balancing
## Task 002 — Historical Economy & Pricing Foundation Proposal

**Date:** 2026-12-06  
**Repository:** `ashiuo/Tycoon-Soft-` (`main` only)  
**Scope:** Proposal only — zero game code, prices, progression formulas, or save schemas were altered.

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

## 2. Historical Economic Indices & Year-Based Price Calculations (1980–2025+)

### 2.1 Four-Index Model (Constant Year-2000 Anchor)

All catalog base prices (`baseCost2000`) are authored in **Year-2000 constant USD**. Runtime nominal prices multiply by a domain-specific index interpolated smoothly by year (`1980–2025+`) using piecewise-linear interpolation over anchor benchmarks (no abrupt decade cliffs).

**Source & Modeling Assumptions (Configurable Estimates):**
Because a game simulation needs playable balance across 45+ years rather than strict unadjusted Bureau of Labor Statistics spreadsheets, these benchmarks are **proposed game-economic model estimates** inspired by US macro CPI (property/services), US tech wage inflation (steeper 2000–2025 senior engineering salaries), computing hardware commoditization (high early 1980s scarcity dropping in real compute-per-dollar before modern dual-display/GPU workstation costs stabilize), and global video-game software market expansion. Exact anchor values live in a single tunable table (`ECONOMY_BENCHMARKS`) and carry uncertainty until Stage 7 scenario calibration.

| Year | `labor` (Salaries, Hiring, Training, Scouting) | `property` (Rent, Utilities, Floors, Walls, Construction, General Furniture) | `hardware` (Workstations, Servers, Mocap, Audio Consoles) | `publishing` (Devkits, Market Demand, Marketing Media, Engine R&D, Advances) |
| --- | --- | --- | --- | --- |
| **1980** | `0.58` | `0.55` | `1.35` | `0.38` |
| **1985** | `0.68` | `0.68` | `1.22` | `0.52` |
| **1990** | `0.80` | `0.80` | `1.12` | `0.72` |
| **1995** | `0.90` | `0.90` | `1.04` | `0.88` |
| **2000** | `1.00` | `1.00` | `1.00` | `1.00` |
| **2005** | `1.14` | `1.12` | `0.94` | `1.35` |
| **2010** | `1.32` | `1.25` | `0.88` | `1.85` |
| **2015** | `1.54` | `1.38` | `0.90` | `2.35` |
| **2020** | `1.80` | `1.56` | `0.94` | `2.90` |
| **2025** | `2.05` | `1.78` | `0.98` | `3.40` |
| **>2025** | `+2.2%/yr` gentle extrapolation | `+2.2%/yr` gentle extrapolation | Flat `0.98` (or `+0.5%/yr`) | `+2.0%/yr` gentle extrapolation |

*Uncertain / Tunable Points:* `hardware` post-2010 (`0.88 -> 0.98`) and `publishing` growth (`0.38 -> 3.40`) will be calibrated against Scenario A/B/C cash-flow targets in Stage 7; retail game price sensitivity (`idealStandardRetailPrice`, `idealMobileRetailPrice`) also needs mild CPI scaling (e.g., `$35` in 1985, `$50` in 2000, `$60–$70` in 2025 for flagship PC/console; `$5–$10` for mobile) so `publishing` revenue scales cleanly without forcing unrealistic unit counts.

### 2.2 Year-Based Calculation Pipeline

```text
finalNominalPrice = cleanRound(
  baseCost2000 * getDomainIndex(domain, currentYear) * specMultiplier * contextModifier
)
```

1. **Historical Base Price (`baseCost2000`):** Constant Year-2000 value stored in catalogs / `pricingConfig.ts`.
2. **Era / Year Index (`getDomainIndex`):** Interpolated linearly between the two bounding anchor years.
3. **Quality / Spec Multiplier (`specMultiplier`):** Encodes quality tier, employee level, or room tier independently from calendar year.
4. **Rounding (`cleanRound`):** Rounds to clean monetary increments (`nearest $5` under `$250`, `nearest $10` under `$2,500`, `nearest $50` under `$25,000`, `nearest $100` above `$25,000`).

**Strict Invariant:** `availableYear` (gated in `eraSystem.ts`, bypassed only when `devOverrides.bypassEraUnlocks === true`) remains **100% separate** from pricing. An item unlocked early via God Mode still computes its nominal price using `currentDate.year`.

---

## 3. Domain Cost Models & Lifecycle Rules

### 3.1 Salaries, Hiring & Gradual Annual Progression
- **Initial Candidate Salary Formula:**
  `Math.round(meta.baseSalary2000 * laborIndex(year) * (0.85 + level * 0.16) * specSalaryMod)`
- **Hiring Fee:** `Math.round(salary * 0.40)` (`PRICING_CONFIG.staff.hiringFeeRate`, centralized instead of hard-coded in `employeeSystem.ts:142`).
- **Scouting & Training:** `candidateSearchCost2000 * laborIndex(year)` and `trainingWorkshopCost2000 * laborIndex(year) * (1 + Math.max(0, skill - 40) * 0.005)`.
- **Gradual Existing-Employee Salary Adjustments (Decision #2):**
  - Store `lastSalaryReviewYear: number` (defaulted to `date.year` on migration) on `Employee`.
  - **On Level-Up (`level -> level + 1`):** Apply an explicit promotion raise (`* 1.075`, rounded to `$10`), reflecting higher seniority immediately.
  - **On Year Change (`isNewYear`):** Compare current market target salary (`meta.baseSalary2000 * laborIndex(newYear) * (0.85 + emp.level * 0.16)`) against `emp.monthlySalary`. Apply at most a **bounded annual catch-up raise** (e.g., `clamp(marketTarget / currentSalary, 1.00, 1.07)`)—guaranteeing zero downward shocks and capping annual COLA jumps at `+7%/yr` across era transitions.

### 3.2 Property, Rent, Utilities, Maintenance, Software & Interest (Decision #5)
Monthly OpEx is calculated deterministically by `calculateMonthlyOperatingBreakdown(...)` and summed into `MonthlyFinancialSummary`:

1. **Payroll (`salaries`):** Sum of `emp.monthlySalary` (`0` if `waiveSalaries`).
2. **Facility Rent (`rent`):**
   `Math.round(ownedTileCount * baseRentPerTile2000 * propertyIndex(year) * footprintTierMod)` (`0` if `waiveRent`), where `footprintTierMod` scales gently (`1.0` starter, `+0.08` per expansion tier if desired).
3. **Utilities (`utilities`):** Sum of three sub-components (all `0` if `waiveRent` or dedicated `waiveUtilities` option):
   - *Electricity:* `(baseUtilityWatts2000 + sum(placedFurniture.powerDrawWatts)) * electricityRatePerWatt2000 * propertyIndex(year)` (stored `inventory` draws `0`).
   - *Water:* `(baseWater2000 + employees.length * waterPerStaff2000 + plumbingApplianceCount * waterPerAppliance2000) * propertyIndex(year)`.
   - *Internet & Cloud:* `year >= 1995 ? (baseNet2000 + employees.length * netPerStaff2000 + serverClusterCount * bandwidthPerServer2000) * propertyIndex(year) : 0`.
4. **Equipment Maintenance (`maintenance`):**
   Sum over placed `office.furniture` (`0` for stored `inventory`, `0` if `waiveUpkeep`):
   `item.monthlyMaintenance2000 * propertyIndex(year) * (1 + (1 - item.condition / 100) * 0.55)`.
   Static decor (`game_poster`, `bookshelf`, `filing_cabinet`, `trophy_case`, `studio_banner`) has `monthlyMaintenance2000 = 0` and `powerDrawWatts = 0`.
5. **Software Licenses (`licenses`):**
   `year >= 1990 ? workstationCount * softwareSeatFee2000 * publishingOrPropertyMod : 0` (`0` if `waiveUpkeep`), representing OS/IDE/toolchain seats without double-charging project-specific engine runtime licenses.
6. **Financing Interest (`interest`):**
   `debt > 0 ? Math.max(round(minInterestFloor2000 * propertyIndex(year)), Math.round(debt * monthlyInterestRate)) : 0` (currently `0.015/mo`, centralized in `PRICING_CONFIG.finance`), recorded under its own category (`'interest'`), **not** `'rent_utilities'`.

### 3.3 Furniture, Construction Materials, Renovation, Expansion, Demolition & Depreciation
- **Furniture Catalog Economic Classification (`FURNITURE_CATALOG`):**
  - `economicClass`: `'workstation_compute' | 'office_furniture' | 'appliance_facility' | 'infrastructure_hardware' | 'decor'`
  - `pricingDomain`: `'hardware' | 'property'`
  - `usefulLifeMonths`: e.g. `48` (`workstation_compute`, `infrastructure_hardware`), `96` (`appliance_facility`), `144` (`office_furniture`), `180` (`decor`)
  - `monthlyMaintenance2000` & `powerDrawWatts` (replacing single `monthlyUpkeep` at source)
- **Construction & Renovation:**
  - `wallBuildCost = (wallFrameLabor2000 + wallMaterial.baseCost2000) * propertyIndex(year)` — fixing the existing bug where `buildWalledRoomFromRect` ignores selected `wallMaterial` cost.
  - `floorPaint` & `wallPaint`: `newCost = round(catalog.baseCost2000 * propertyIndex(year))`; when overwriting an existing non-outside surface of a different material, apply a **30% salvage credit** from the replaced material (`charge = max(round(newCost * 0.5), newCost - round(oldCost * 0.3))`).
  - `demolition` (`structure = 'none'` on wall/door/window): charge modest demolition/cleanup labor (`round(wallFrameLabor2000 * propertyIndex(year) * 0.15)`), eliminating `$0` instant structural churn.
  - `expansion`: `round(expansionTileBase2000 * propertyIndex(year) * (1 + expansionStepFactor))`.
- **Depreciation, Wear & Resale (Decision #6):**
  - Placed items age monthly and lose condition: `monthlyDecay = baseWearRate * (paidMaintenance ? 0.45 : 1.0)`, floored at `condition = 25` (equipment slows productivity cleanly rather than breaking permanently). Stored `inventory` decays at `0.05/mo` (`>= 25`).
  - **Resale Formula:**
    `resaleValue = Math.max(scrapFloor, Math.round(referencePurchasePrice * baseResaleRate * ageFactor * conditionFactor * obsolescenceFactor))`
    where `referencePurchasePrice = item.purchasePrice ?? currentCatalogPrice`, `baseResaleRate = 0.65`, `ageFactor = max(0.25, 1 - ageMonths / usefulLifeMonths)`, `conditionFactor = 0.40 + 0.60 * (condition / 100)`, `obsolescenceFactor` applies gradually to `compute`/`infrastructure` (`>= 10` years past `availableYear`, floored at `0.50`), and `scrapFloor = Math.round(referencePurchasePrice * 0.10)`.
  - **Player Controls:**
    - Manual `actionRefurbishFurniture(furnitureId)`: restores `condition -> 100` for `round(currentReplacementPrice * (1 - condition / 100) * 0.45)`.
    - Optional Studio Policy `autoMaintainEquipment: boolean` (toggled in Finance/Staff/Build UI): at month-end, automatically services any placed item with `condition < 65` (only if `canAfford` or `unlimitedMoney`), recording one consolidated `'maintenance'` ledger transaction.

---

## 4. CapEx vs OpEx Separation, Finance Ledger & Publisher/Project Compatibility

### 4.1 Explicit CapEx vs OpEx Classification

| Bucket | Transaction Categories | Financial Meaning |
| --- | --- | --- |
| **CapEx (Capital & Asset Outlays)** | `'construction'`, `'furniture'`, `'research'` (IP/Engine R&D), `'equipment_refurbish'` | Long-lived studio tiles, rooms, equipment assets, proprietary tech/engines |
| **OpEx (Operating Expenses)** | `'salaries'`, `'rent'`, `'utilities'`, `'maintenance'`, `'licenses'`, `'hiring'`, `'training'`, `'project_dev'`, `'marketing'` | Recurring burn & project production spending |
| **Financing & Liabilities (Excluded from Operating Revenue/Expense)** | `'initial_capital'`, `'loan'`, `'loan_repayment'`, `'publisher_advance'` | Cash liquidity inflows/outflows tracked on balance sheet (`debt`, `publisherAdvanceRemaining`) |
| **Operating Revenue** | `'game_sales'`, *(future contract revenue)* | Earned sales net of storefront cut & publisher recoupment/royalties |

### 4.2 Running Monthly Accumulator (Decision #7)
Today, `summarizeMonthFromLedger` scans `finance.ledger` (capped at `400` entries), risking silent data loss in busy studios.

- Add `currentMonthAccumulator: CurrentMonthAccumulator` on `FinancialState` initialized to zeros for `(date.year, date.month)`.
- Inside `recordTransaction(...)`, **every accepted non-zero transaction** updates `currentMonthAccumulator` immediately by exact `category` (in parallel with appending to `ledger.slice(0, 400)`).
- At month-end rollover (`processMonthEndFinances`), `currentMonthAccumulator` is finalized directly into `MonthlyFinancialSummary` (`monthlyHistory.slice(-60)`) and reset for `(nextDate.year, nextDate.month)`.
- **Undo/Redo safety (`constructionHistory.ts`):** `reverseLedgerEntry` subtracts the reversed transaction from `currentMonthAccumulator` *only if* `entry.year === currentDate.year && entry.month === currentDate.month`; `reapplyLedgerEntry` adds it back. Closed months remain immutable unless audited explicitly.

### 4.3 Recoupable Publisher Advances (Decision #3)
- Signing a publisher (`PUBLISHER_OFFERS`) advances cash at kickoff via category `'publisher_advance'` (does **not** increment `finance.totalRevenue`).
- Project & released game store `publisherAdvanceTotal` and `publisherAdvanceRemaining` (initialized to `advanceAmount`).
- During `stepMarketWeekly`:
  - Compute `afterStore = gross * max(0.20, 1 - platformRoyalty - distCut)`.
  - Compute publisher contractual share `pubShareDollars = afterStore * pubOffer.royaltyShare`.
  - If `publisherAdvanceRemaining > 0`:
    - Determine recoupment deduction `recoupPool = afterStore` *(or `afterStore * recoupRate` — see Question 1; default recommended: publisher recoups from `afterStore` up to `publisherAdvanceRemaining`, or splits 50% studio / 50% advance recoupment so studio isn't cash-starved)*, reduce `publisherAdvanceRemaining = max(0, publisherAdvanceRemaining - recouped)`, and pay `afterStore - recouped` to the studio as `'game_sales'` revenue.
    - Once `publisherAdvanceRemaining === 0`, apply normal `afterStore * (1 - pubOffer.royaltyShare)`.

### 4.4 Production Budgets Impacting Quality, Scope & Outcomes (Decision #4)
- `project.budget` represents **discretionary production budget** (tools, playtesting, localization, QA contractors, art outsourcing) scaled against an era-and-tier benchmark (`recommendedBudget = baseBudget2000 * tierScale * publishingIndex(year)`).
- **Daily Consumption (`spentBudget`):** Each active development day burns `dailyBudgetDraw = min(remainingBudget, totalBudget / estimatedDurationDays)`, tracking `project.spentBudget` transparently in UI.
- **Simulation Effects (Bounded & Non-Deterministic):**
  - **Budget Ratio (`budgetRatio = clamp(budget / recommendedBudget, 0.35, 2.0)`):**
    - Underfunding (`< 0.85`): `-3 to -8` quality penalty (`underfunded scope friction`) and slightly slower asset/polish rate (`0.88x–0.96x`).
    - Adequate-to-Strong funding (`1.0–1.5`): logarithmic upside `min(8, Math.log2(budgetRatio) * 7)` quality headroom bonus + up to `12%` bug mitigation during testing/polishing.
    - Overspending (`> 1.5`): steep diminishing returns (capped at `+8` quality points), **cannot offset** low employee skill, missing genre specializations, engine mismatch, crunch bugs, or poor market fit—so spending more never guarantees a hit.

---

## 5. Exact Proposed Files, Interfaces & Data Structures

### 5.1 New Files
1. `src/data/economyIndex.ts` — `ECONOMY_BENCHMARKS` (`1980–2025`), `PricingDomain` (`'labor' | 'property' | 'hardware' | 'publishing'`), and `EraPricingAnchor` types.
2. `src/simulation/economy/valuationSystem.ts` — pure deterministic pricing functions:
   - `getEconomyIndex(domain: PricingDomain, year: number): number`
   - `getNominalPrice(baseCost2000: number, domain: PricingDomain, year: number, specMult?: number): number`
   - `getCatalogFurniturePrice(item: FurnitureCatalogItem, year: number): number`
   - `calculateEquipmentResale(item: { purchasePrice?: number; purchaseDay?: number; condition?: number }, def: FurnitureCatalogItem, currentDay: number, year: number): number`
   - `calculateRefurbishCost(def: FurnitureCatalogItem, condition: number, year: number): number`
   - `calculateConstructionActionCost(...)` (wall, door, window, floor paint w/ salvage, wall paint w/ salvage, walled-room w/ material, demolition, expansion)
   - `calculateRecommendedProjectBudget(techTier: number, featureCount: number, year: number): number`

### 5.2 Proposed Type Additions (`src/types/*`)

```ts
// src/types/economy.ts
export type TransactionCategory =
  | 'initial_capital'
  | 'game_sales'
  | 'publisher_advance'
  | 'salaries'
  | 'rent_utilities'     // retained for legacy v1-v3 ledger entry parsing
  | 'rent'
  | 'utilities'
  | 'maintenance'
  | 'licenses'
  | 'interest'
  | 'construction'
  | 'furniture'
  | 'hiring'
  | 'project_dev'
  | 'marketing'
  | 'research'
  | 'training'
  | 'loan'
  | 'loan_repayment';

export interface MonthlyExpenseBreakdown {
  salaries: number;
  rent: number;
  utilities: number;       // electricity + water + internet
  maintenance: number;     // routine upkeep + auto-refurbish
  licenses: number;        // workstation software seats
  interest: number;
  total: number;
}

export interface MonthlyFinancialSummary {
  year: number;
  month: number;
  revenue: number;
  salaries: number;
  rent: number;
  utilities: number;
  maintenance: number;
  licenses: number;
  interest: number;
  rentAndUpkeep: number;   // legacy convenience total = rent + utilities + maintenance + licenses + interest
  development: number;
  marketing: number;
  construction: number;
  researchAndTraining: number;
  other: number;
  netProfit: number;
}

export interface CurrentMonthAccumulator {
  year: number;
  month: number;
  revenue: number;
  salaries: number;
  rent: number;
  utilities: number;
  maintenance: number;
  licenses: number;
  interest: number;
  development: number;
  marketing: number;
  construction: number;
  researchAndTraining: number;
  other: number;
}

export interface FinancialState {
  cash: number;
  debt: number;
  totalRevenue: number;
  totalExpenses: number;
  ledger: LedgerEntry[];
  monthlyHistory: MonthlyFinancialSummary[];
  currentMonthAccumulator?: CurrentMonthAccumulator; // populated during runtime & migration
  autoMaintainEquipment?: boolean;
  creditLimit: number;
  isBankrupt: boolean;
}
```

```ts
// src/types/office.ts additions
export type FurnitureEconomicClass =
  | 'workstation_compute'
  | 'office_furniture'
  | 'appliance_facility'
  | 'infrastructure_hardware'
  | 'decor';

export type PricingDomain = 'labor' | 'property' | 'hardware' | 'publishing';

// Added to FurnitureCatalogItem:
// economicClass: FurnitureEconomicClass;
// pricingDomain: PricingDomain;
// baseCost2000: number;             (cost kept or derived for legacy callers)
// monthlyMaintenance2000: number;
// powerDrawWatts: number;
// usefulLifeMonths: number;

// Added as optional on PlacedFurniture & StoredFurnitureItem (for seamless save migration):
// purchaseDay?: number;
// purchasePrice?: number;
// condition?: number; // 25..100
```

```ts
// src/types/project.ts & src/types/employee.ts additions
// GameProject & ReleasedGame:
// publisherAdvanceRemaining?: number;
//
// Employee:
// lastSalaryReviewYear?: number;
```

### 5.3 Existing Files Modified (Across Future Stages Only)
- `src/data/pricingConfig.ts`, `src/data/furniture.ts`, `src/data/names.ts`, `src/data/technologies.ts`, `src/data/platforms.ts`, `src/data/genres.ts`, `src/data/eras.ts`
- `src/simulation/economy/financeSystem.ts`, `src/simulation/employees/employeeSystem.ts`, `src/simulation/projects/projectSystem.ts`, `src/simulation/market/marketSystem.ts`, `src/simulation/office/gridSystem.ts`, `src/simulation/office/constructionHistory.ts`, `src/simulation/engine/gameEngine.ts`
- `src/save/indexedDb.ts`
- Read-only UI price display wiring (zero business logic in UI): `TitleScreen.tsx`, `BuildPanel.tsx`, `FinancePanel.tsx`, `ProjectsPanel.tsx`, `StaffPanel.tsx`, `ResearchPanel.tsx`, `InspectorCard.tsx`, `ReleaseModal.tsx`

---

## 6. Save Compatibility & Future Schema Migration

- **Current State (Task 002):** `SAVE_SCHEMA_VERSION` remains **`3`**; zero schema edits are made now.
- **Future Schema Plan (`SAVE_SCHEMA_VERSION: 3 -> 4` when Stages 1–5 land):**
  - `validateSaveRecord` continues accepting versions `1..SAVE_SCHEMA_VERSION`.
  - `migrateSaveState(rawState)` cleanly backfills new fields with zero data loss:
    1. `MonthlyFinancialSummary` rows from v1–v3 keep `rentAndUpkeep` and backfill `rent: row.rentAndUpkeep`, `utilities: 0`, `maintenance: 0`, `licenses: 0`, `interest: 0` when absent.
    2. `finance.currentMonthAccumulator`: if missing, reconstruct from `finance.ledger` entries matching `(state.date.year, state.date.month)`.
    3. Placed & stored furniture: missing `condition` defaults to `100`, `purchasePrice` defaults to catalog `cost`, `purchaseDay` defaults to `state.date.totalDays`.
    4. Active projects / released games: missing `publisherAdvanceRemaining` defaults to `0` (already settled under legacy logic, preventing retroactive royalty clawback on old saves).
    5. Employees: missing `lastSalaryReviewYear` defaults to `state.date.year`.
    6. Sandbox isolation (`__dev_sandbox__`) and `syncAllIdCountersFromState` remain untouched.

---

## 7. Deterministic Tests & Historical Scenario Tests (1985, 2000, 2025)

### 7.1 Deterministic Unit & Financial Integrity Tests
- **Single-Record & Zero-Failure Invariants:** Every paid engine action appends exactly one `LedgerEntry` (`sum(entries) + initial === cash`), while failed actions (insufficient funds, occupied tile, busy staff, max credit) leave `cash`, `ledger.length`, and `currentMonthAccumulator` bit-identical.
- **Undo/Redo Financial Parity:** Multi-step build -> undo -> redo -> undo restores exact `cash`, `currentMonthAccumulator`, `ledger` IDs, and honors `devOverrides.unlimitedMoney`.
- **High-Volume Accumulator Exactness:** Inject 450+ ledger transactions inside a single 30-day month so `ledger` truncates to 400; verify `monthlyHistory` at month-end still equals the exact total of all 450+ transactions.
- **Historical Index Continuity:** Verify `getEconomyIndex` monotonically interpolates between anchors and `bypassEraUnlocks` unlocks availability without shifting `getNominalPrice(year)` values.
- **Gradual Salary Growth:** Advance an employee across 1989 -> 1995 -> 2005 and verify annual catch-up stays bounded (`<= +7%/yr`) plus explicit level-up raise, with zero sudden step cliffs.
- **Recoupable Publisher Advances:** Verify kickoff advance records `'publisher_advance'` (no `totalRevenue` inflation), weekly revenue repays `publisherAdvanceRemaining` before standard royalty payouts, and net cash sums reconcile.
- **Project Budget Effects:** Compare two identical teams with `$2,000` vs recommended budget vs excessive budget: verify underfunded project scores lower and overspending hits diminishing returns without overriding poor skills/bugs.
- **Depreciation & Refurbishment:** Verify condition decays slowly, stored `inventory` pays `$0` upkeep/power and minimal wear, `actionRefurbishFurniture` restores `condition = 100` once per charge, `autoMaintainEquipment` triggers cleanly at month-end when enabled, and `resaleValue >= 10%` floor.
- **Legacy Migration Tests:** Load serialized `version: 1`, `version: 2`, and `version: 3` fixtures through `migrateSaveState` and run 60 simulated days without errors.

### 7.2 Historical Scenario Harnesses (`tickSimulationDay` + Dev God Mode)
- **Scenario A (1985 Small Indie):** `startYear: 1985`, `startingCapital: $45,000`, 2–3 devs, 96 tiles, DeskPC/ByteMaster game. Simulate 180 days: verify monthly OpEx `~$4,000–$5,500`, 3.5–5 month delivery, survivable runway on `7.0+` review, financial squeeze on `< 5.0` review.
- **Scenario B (2000 Growing Studio):** `startYear: 2000`, 9–11 staff, 160–200 tiles, server rack + 2 projects/teams. Simulate 360 days: verify itemized utilities/licenses/maintenance scale sensibly, coordination overhead prevents linear speedup, and publisher recoupment works over 10 sales weeks.
- **Scenario C (2025 Tech Company):** `startYear: 2025`, 25+ staff, 300+ tiles, build clusters/mocap, Tier-5 engine & cross-platform AAA scope. Simulate 360 days: verify high payroll/utilities burn creates real delay risk, equipment refurbishment/auto-maintenance controls condition cleanly, and accumulator P&L matches ledger totals.
- **God Mode QA Workflow:** Clone/create `__dev_sandbox__`, use `devJumpToHistoricalYear(1985 | 2000 | 2025)`, `devSetCash`, `devExpandStudioRing`, `devSpawnFurnitureOnGrid`, `devHireInstantEmployee`, and `devAdvanceDays` to inspect live P&L breakdown panels without affecting normal save slots.

---

## 8. Staged Implementation Order & Rollback / Baseline Compatibility

1. **Stage 1 — Foundation & Ledger Accumulator:** Add `economyIndex.ts`, `valuationSystem.ts`, `CurrentMonthAccumulator`, separated OpEx transaction categories (`rent`, `utilities`, `maintenance`, `licenses`, `interest`, `publisher_advance`), and fix `constructionHistory.ts` `unlimitedMoney` guards. *(UI can still show unified summary while new accumulator collects exact data).*
2. **Stage 2 — Catalog, Construction & Renovation:** Classify `FURNITURE_CATALOG`, zero out unnecessary decor upkeep, wire `wallMaterial` into `buildWalledRoomFromRect`, add renovation salvage credits & demolition fees, and replace hard-coded `0.6` UI math in `BuildPanel.tsx`.
3. **Stage 3 — Salaries, Utilities & Credit Scaling:** Enable gradual annual/level-up salary raises, itemized utilities (power/water/internet) & software seats in `processMonthEndFinances`, and expandable monthly OpEx UI in `FinancePanel.tsx`.
4. **Stage 4 — Production Budgets & Recoupable Publishing:** Wire `project.budget` (`spentBudget` burn + bounded quality/scope curves) and recoupable `publisherAdvanceRemaining` into `gameEngine.ts`, `projectSystem.ts`, and `marketSystem.ts`.
5. **Stage 5 — Equipment Condition, Depreciation & Maintenance Controls:** Bump `SAVE_SCHEMA_VERSION` `3 -> 4` with migration defaults; enable monthly condition wear, age/condition/obsolescence resale formula, manual `actionRefurbishFurniture`, and `autoMaintainEquipment` toggle.
6. **Stage 6 — Scenario Calibration (1985, 2000, 2025):** Run automated & God Mode scenario passes and tune anchor indices/retail price elasticity benchmarks. *(Insurance remains deferred until its dedicated Phase).*

**Rollback / Baseline Strategy:** Every stage keeps pure calculation logic isolated behind `valuationSystem.ts` / `financeSystem.ts`, preserves v1–v3 save compatibility via additive optional fields, and passes existing Vitest regression suites before advancing to the next stage.

---

## 9. Remaining Design Decisions Requiring Approval

1. **Publisher Advance Recoupment Split:** Should 100% of post-storefront net sales (`afterStore`) go toward recouping `publisherAdvanceRemaining` until paid off (meaning studio sees `$0` sales cash until break-even, standard industry "100% recoupment"), OR should only a partial share (e.g., `50%` of `afterStore`, or `pubOffer.royaltyShare * 2`) go to recoupment so players aren't cash-starved during weeks 1–3?
2. **Annual Existing-Staff Salary Cap & Trigger:** Approve `+7%` max annual catch-up cap toward market rate on `isNewYear` plus `+7.5%` on level-up? (Should `frugal` trait reduce raise demand slightly, e.g., `0.85x`?)
3. **Project Budget Spending Timing:** Should `project.budget` continue to be deducted upfront (escrowed at project kickoff and released into `spentBudget` milestone tracking) to preserve current `canAfford` upfront guardrails, OR deduct incrementally day-by-day/week-by-week (which introduces mid-project cashflow risk if studio runs dry)?
4. **Auto-Maintenance Threshold:** Approve automatic month-end servicing when an active placed equipment item drops below `condition < 65` (restoring to `100` at standard refurbishment fee)?
5. **Era-Scaled Credit Limit & Starting Capital:** Should `TitleScreen` capital presets and `finance.creditLimit` scale by `propertyIndex(startYear)` / company size (e.g., `$35k` indie in 1985 vs `$120k` indie in 2025), or keep nominal preset options selectable regardless of year?

---

## 10. Task 002 Compliance Report

1. **Files read:**
   - `docs/latest-prompt.md`, `docs/PROJECT_VISION_AND_ROADMAP.md`
   - `src/data/pricingConfig.ts`, `src/data/furniture.ts`, `src/data/eras.ts`, `src/data/technologies.ts`, `src/data/platforms.ts`, `src/data/genres.ts`, `src/data/names.ts`
   - `src/simulation/economy/financeSystem.ts`, `src/simulation/employees/employeeSystem.ts`, `src/simulation/projects/projectSystem.ts`, `src/simulation/market/marketSystem.ts`, `src/simulation/office/gridSystem.ts`, `src/simulation/office/constructionHistory.ts`, `src/simulation/history/eraSystem.ts`, `src/simulation/time/clock.ts`, `src/simulation/engine/gameEngine.ts`, `src/simulation/dev/godModeActions.ts`
   - `src/save/indexedDb.ts`, `src/screens/TitleScreen.tsx`, `src/components/panels/BuildPanel.tsx`, `src/components/panels/FinancePanel.tsx`, `src/components/panels/ProjectsPanel.tsx`
   - `src/types/economy.ts`, `src/types/office.ts`, `src/types/employee.ts`, `src/types/project.ts`, `src/types/history.ts`, `src/types/save.ts`
   - *(Note: `docs/latest-answer.md` did not exist prior to creating it for this deliverable.)*
2. **Files changed:**
   - Created/overwritten `docs/latest-answer.md` (and overwritten `docs/last-answer.md` with the final summary per user instruction).
   - Zero modifications to any source file, price config, schema, or `docs/latest-prompt.md` / `docs/PROJECT_VISION_AND_ROADMAP.md`.
3. **Confirmation:** Confirmed — **no game code, prices, progression formulas, save schemas, or insurance mechanics were changed or implemented**.
4. **Commit hash:** **No commit created.** Running `git status && git branch -a` in `/app/applet` exits with code `128` (`fatal: not a git repository (or any of the parent directories): .git`); Git metadata and remote GitHub access are unavailable in this runtime workspace.
5. **Unresolved questions:** Listed in Section 9 above (`#1` publisher recoupment split, `#2` annual salary cap/trait mod, `#3` upfront escrow vs incremental project budget burn, `#4` auto-maintenance threshold, `#5` era-scaled credit limit/starting capital presets).
