# Studio Tycoon — Economy Architecture and Balancing
## Task 002 — Historical Economy & Pricing Foundation Proposal (Revised)

**Date:** 2026-12-06  
**Repository:** `ashiuo/Tycoon-Soft-` (`main` only)  
**Scope:** Documentation / proposal only — zero game code, prices, formulas, progression, or save schemas were modified.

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

## 2. Historical Economic Indices & Calibration Foundation (1980–2025+)

### 2.1 Separate Domain Indices (Normalized to `2000 = 1.00`)

Rather than forcing all operating expenses onto the `property` index, the model defines **seven explicit domain series** (the four primary CapEx/market domains from Decision #1 plus distinct operating-cost curves for utilities, software licensing, and internet/cloud bandwidth), using piecewise-linear interpolation between 5-year anchor points (`1980..2025`) and gentle post-2025 extrapolation:

| Year | `labor` | `property` | `hardware` | `publishing` | `utilities` (Power/Water) | `software` (Seats/Tooling) | `internet` (Unit Rate × Studio Demand) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **1980** | `0.58` | `0.52` | `1.40` | `0.40` | `0.62` | `0.45` *(pre-commercial era minimal)* | `0.00` *(unavailable)* |
| **1985** | `0.68` | `0.65` | `1.25` | `0.54` | `0.72` | `0.60` | `0.00` *(unavailable)* |
| **1990** | `0.80` | `0.78` | `1.12` | `0.72` | `0.82` | `0.78` | `0.00` *(unavailable)* |
| **1995** | `0.90` | `0.88` | `1.04` | `0.88` | `0.90` | `0.90` | `1.35` *(unit) × `0.55` (demand) = `0.74`* |
| **2000** | `1.00` | `1.00` | `1.00` | `1.00` | `1.00` | `1.00` | `1.00` *(unit) × `1.00` (demand) = `1.00`* |
| **2005** | `1.14` | `1.16` | `0.94` | `1.35` | `1.12` | `1.08` | `0.82` × `1.45` = `1.19` |
| **2010** | `1.32` | `1.32` | `0.88` | `1.85` | `1.24` | `1.16` | `0.72` × `2.00` = `1.44` |
| **2015** | `1.54` | `1.50` | `0.90` | `2.35` | `1.35` | `1.24` | `0.68` × `2.45` = `1.67` |
| **2020** | `1.80` | `1.72` | `0.92` | `2.90` | `1.46` | `1.30` | `0.65` × `2.90` = `1.89` |
| **2025** | `2.05` | `1.95` | `0.94` | `3.35` | `1.62` | `1.35` | `0.64` × `3.30` = `2.11` |
| **>2025** | `+2.2%/yr` | `+2.2%/yr` | Flat `0.94` | `+2.0%/yr` | `+1.8%/yr` | `+1.2%/yr` | `+1.5%/yr` |

- **Maintenance Blended Index:** Technician labor + replacement parts = `0.60 * propertyIndex(year) + 0.40 * hardwareIndex(year)`.
- **Modeling Sources & Uncertainty:** These figures are **configurable game-economic estimates** grounded in directional macroeconomic behavior (US commercial real estate rising faster than electricity/water; tech wages outpacing CPI post-2000; computing unit cost declining in real terms before dual-screen/GPU rigs stabilize; bandwidth cost-per-Mbps dropping post-1995 while studio data consumption rises). Exact anchor points remain isolated in `ECONOMY_BENCHMARKS` for Stage 6 scenario tuning.

### 2.2 Historical Price Calibration Methodology (Current Catalogs -> Reference Year 2000)

Existing catalog prices in `furniture.ts`, `technologies.ts`, `platforms.ts`, `genres.ts`, `eras.ts`, `names.ts`, and `pricingConfig.ts` are **abstract mixed-era numbers**, not calibrated Year-2000 prices. Therefore, implementation **must not** copy `item.cost` directly into `baseCost2000`.

1. **Step 1 — Explicit Audit & Tier Anchoring:** Map each catalog item into a tier within its `PricingDomain` against documented Year-2000 reference anchors (e.g., Year-2000 standard dev PC workstation `~$1,100`; basic drafting table `~$700`; mid-tier programmer salary `~$3,360/mo`; commercial studio rent `~$14/tile`).
2. **Step 2 — Removing Existing Era Distortion:** For values already multiplied in runtime today (`PROFESSION_META.baseSalary`, `baseRentPerTile`), divide out the legacy `2000s` era factor (`1.20` / `1.15`) or recalibrate directly to the Year-2000 target range so 2000 nominal values stay continuous.
3. **Step 3 — Unknown Historical Prices (`availableYear > 2000`):** Items invented or popularized after 2000 (e.g., `mocap_rig` 2002, `espresso_bar` 2004, `server_cluster` 2006, `glass_tile` 2015, `launch_livestream` 2018) had no real-world Year-2000 studio price. Their `baseCost2000` is derived by **back-projecting from their intended launch-year nominal price**:
   `baseCost2000 = round(targetNominalCostAtLaunch / getDomainIndex(domain, availableYear))`
   so that when the item unlocks in its `availableYear`, multiplying by the runtime index yields the intended launch-year price.
4. **Step 4 — Early-Era Obsolete Items (`availableYear <= 1989`):** Items gated early (e.g., `linoleum`, `magazine_ads`) anchor from their 1980s–1990s nominal tier divided by `getDomainIndex(domain, midEraYear)`.
5. **Step 5 — Runtime Separation Invariant:** `availableYear` strictly controls availability (`eraSystem.ts` / `bypassEraUnlocks`); `getDomainIndex(domain, currentDate.year)` strictly controls nominal purchase price (`cleanRound(baseCost2000 * index * specMultiplier)`).

---

## 3. Financial Accounting Separation (Cash vs P&L vs CapEx vs Assets vs Liabilities)

Current code (`financeSystem.ts:182-211`) mixes `construction` and `furniture` directly into `monthlyHistory.netProfit`, turning every office expansion or desk purchase into an instant monthly profit loss. The revised architecture cleanly separates all five accounting dimensions:

| Dimension | Definition & Tracked Fields | Treatment of Furniture, Construction & Financing |
| --- | --- | --- |
| **1. Cash Flow** | Actual bank balance movement (`finance.cash`), segmented into Operating, Investing (CapEx), and Financing cash flows. | Buying furniture/construction/engines reduces **Cash** immediately. Loans/advances increase **Cash**. Sales receipts increase **Cash**. |
| **2. Operating Revenue & Expenses (P&L)** | `operatingRevenue` (`game_sales`) minus `operatingExpenses` (`salaries`, `rent`, `utilities`, `maintenance`, `licenses`, `hiring`, `training`, `project_dev`, `marketing`), `depreciation`, and `interest`. | **Furniture and construction purchases are NOT operating expenses.** Only monthly depreciation, routine maintenance, and net disposal gain/loss (`resalePrice - netBookValue`) affect profit. |
| **3. Capital Expenditure (CapEx)** | `capexTotal = capexConstruction + capexEquipment + capexResearch`. | Tile expansion, walls/doors/windows, floors/wall finishes, furniture/hardware purchases, refurbishments, and proprietary IP/R&D capital outlays record here. |
| **4. Assets & Depreciation** | Fixed Asset Register derived from `office.furniture` + `office.inventory` (`purchasePrice`, `netBookValue`, `condition`). | Monthly depreciation reduces `netBookValue` (`monthlyDep = round((purchasePrice - scrapValue) / usefulLifeMonths)`) without touching Cash; refurbishments increase `condition` (and optionally adjust remaining depreciable basis). |
| **5. Debt & Liabilities** | `finance.debt` (credit line principal) and `publisherAdvanceRemaining` (across projects/releases). | Borrowing (`loan`), repaying (`loan_repayment`), `initial_capital`, and receiving a `publisher_advance` change Cash and Liabilities **with zero direct Operating Revenue or Expense impact**. |

---

## 4. Publisher Accounting & Exact Revenue Waterfall (Decision #3)

### 4.1 Complete Weekly Sales Waterfall

For each active release (`activeWeeksRemaining > 0`), weekly revenue is computed strictly top-down with **no double counting**:

1. **Gross Customer Sales:**
   `grossSales = Math.round(units * game.retailPrice)` (clamped `>= 0`).
2. **Storefront / Platform Fee (`platformShare`):**
   `platformShare = Math.round(grossSales * clamp(platform.royaltyRate, 0, 0.8))`
3. **Distribution Channel Cut (`distributionShare`):**
   `distributionShare = Math.round(grossSales * clamp(distChannel.revenueCut, 0, 0.8))`
   *(Safeguard preserving current minimum net pool floor: if `platformShare + distributionShare > grossSales * 0.80`, scale both proportionally so combined store/platform fees never exceed 80% of gross).*
4. **Net Sales Proceeds (`netSalesPool`):**
   `netSalesPool = Math.max(0, grossSales - platformShare - distributionShare)`
5. **Agreed Publisher Revenue Share (`publisherAgreedShare`):**
   `publisherAgreedShare = Math.round(netSalesPool * pubOffer.royaltyShare)` (for `self`, `royaltyShare = 0` -> `$0`).
6. **Publisher Advance Recoupment & Royalty Payouts:**
   Let `advanceRemaining = Math.max(0, game.publisherAdvanceRemaining ?? 0)`:
   - **Recoupment Source (per Decision #3 — recovered from agreed publisher revenue share before normal royalty payouts):**
     - `recoupedFromPubShare = Math.min(advanceRemaining, publisherAgreedShare)`
     - `normalPublisherRoyaltyPayout = publisherAgreedShare - recoupedFromPubShare`
     - `nextAdvanceRemaining = Math.max(0, advanceRemaining - recoupedFromPubShare)`
   - **Important Mathematical Note (Economic Calibration Check):**
     If `advanceAmount` is paid as a cash liability at kickoff (`publisher_advance`) and recouped **only** out of `publisherAgreedShare` while the studio *also* keeps `netSalesPool - publisherAgreedShare` in cash during recoupment, then on a hit game the studio keeps `advanceAmount + (netSalesPool - publisherAgreedShare)` (earning the advance *on top of* full non-recouped sales share). Alternatively, if `recoupment` is recovered from the **studio's net payout** up to `advanceRemaining` (or an agreed recoupment fraction of `netSalesPool`) before releasing sales cash—while the publisher also waives or defers profit royalty—then lifetime cash cannot exceed fair net receipts. **See Section 9 Decision #1** for formal Architect confirmation between strict literal `publisherAgreedShare` offset vs net-payout recoupment; the interface supports both via a single `recoupmentPool` rule without double counting!
   - **Recommended Clean Accounting (Zero Double Counting):**
     - At kickoff: Cash `+$A`, Liability `publisherAdvanceRemaining = $A`, Category `'publisher_advance'` (**Operating Revenue = `$0`**).
     - Each week: `studioCashReceipt = Math.max(0, netSalesPool - recoupedCashWithheld - normalPublisherRoyaltyPayout)`.
     - **If advance liability is amortized/settled as `recouped` occurs:** Recognize `operatingRevenue = studioCashReceipt + recouped` (converting the prepaid cash liability into earned sales revenue *only as it is recouped*, never twice!) while `finance.cash` increases strictly by `studioCashReceipt`. If self-published (`advanceRemaining = 0`, `pubRoyalty = 0`), `studioCashReceipt = netSalesPool` and `operatingRevenue = netSalesPool`.

### 4.2 Exhausted, Zero & Negative Balance Handling
- **Zero / Negative Sales Guard:** `units >= 0`, `grossSales >= 0`, and all deductions are clamped to `[0, remainingPool]`, guaranteeing `studioCashReceipt >= 0` and `normalPublisherRoyaltyPayout >= 0`.
- **Exhausted Advance (`publisherAdvanceRemaining === 0`):** Transitions seamlessly on the exact week balance hits `0` (`recouped = oldBalance`, remaining surplus of that week's pool flows into `normalPublisherRoyaltyPayout`).
- **Unrecouped Advance on Delisted / Ended Sales (`activeWeeksRemaining === 0` with `publisherAdvanceRemaining > 0`):** Publisher advances are **non-recourse**; remaining liability stays tracked as unrecouped publisher deficit (no cash clawback from studio bank account, optional future reputation impact on publisher tier offers).

---

## 5. Monthly Financial Accumulator & Complete Category Impact Matrix (Decision #7)

To eliminate dependency on the `400`-entry `finance.ledger` display buffer, `FinancialState` gains a `currentMonthAccumulator: CurrentMonthAccumulator` updated atomically inside `recordTransaction(...)` (and reversed/reapplied cleanly on same-month `constructionHistory.ts` undo/redo). At month-end (`processMonthEndFinances`), the finalized summary pushes to `monthlyHistory` and resets cleanly for `(nextDate.year, nextDate.month)`.

### 5.1 Complete Transaction Category Accounting Matrix

| `TransactionCategory` | Cash (`cash`) | Operating Revenue | Operating Expense | CapEx (`capex`) | Fixed Asset Value | Liability / Debt | Monthly Profit (`netProfit`) Effect |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `'initial_capital'` | `+amount` | `0` | `0` | `0` | `0` | `0` *(Equity)* | `0` (Excluded) |
| `'loan'` | `+amount` | `0` | `0` | `0` | `0` | `+amount` (`debt`) | `0` (Excluded) |
| `'loan_repayment'` | `-abs` | `0` | `0` | `0` | `0` | `-abs` (`debt`) | `0` (Excluded) |
| `'publisher_advance'` | `+amount` | `0` *(until recouped)* | `0` | `0` | `0` | `+amount` (`advRemaining`) | `0` (Excluded at kickoff) |
| `'game_sales'` | `+cashReceipt` | `+earnedSales` | `0` | `0` | `0` | `-recouped` | `+earnedSales` |
| `'salaries'` | `-abs` | `0` | `+abs` | `0` | `0` | `0` | `-abs` |
| `'rent'` | `-abs` | `0` | `+abs` | `0` | `0` | `0` | `-abs` |
| `'utilities'` | `-abs` | `0` | `+abs` | `0` | `0` | `0` | `-abs` |
| `'maintenance'` | `-abs` | `0` | `+abs` | `0` | `0` | `0` | `-abs` |
| `'licenses'` | `-abs` | `0` | `+abs` | `0` | `0` | `0` | `-abs` |
| `'interest'` | `-abs` | `0` | `0` *(Financing)* | `0` | `0` | `0` | `-abs` (after EBIT) |
| `'hiring'` | `-abs` | `0` | `+abs` | `0` | `0` | `0` | `-abs` |
| `'training'` | `-abs` | `0` | `+abs` | `0` | `0` | `0` | `-abs` |
| `'project_dev'` | `-abs` | `0` | `+abs` | `0` | `0` | `0` | `-abs` |
| `'marketing'` | `-abs` | `0` | `+abs` | `0` | `0` | `0` | `-abs` |
| `'construction'` | `-abs` | `0` | **`0`** | `+abs` | `+abs` *(facility)* | `0` | **`0`** *(CapEx only)* |
| `'furniture'` *(buy)* | `-abs` | `0` | **`0`** | `+abs` | `+abs` (`netBookValue`) | `0` | **`0`** *(depreciates monthly)* |
| `'furniture_sale'` | `+resale` | `0` | `0` | `-resale` *(contra-CapEx)* | `-bookValue` | `0` | `+(resale - bookValue)` *(disposal gain/loss)* |
| `'equipment_refurbish'` | `-abs` | `0` | `0` | `+abs` *(restores asset life)* | `+min(abs, capToPurchase)` | `0` | **`0`** *(CapEx restoration)* |
| `'research'` *(tech/engine)* | `-abs` | `0` | `0` *(or R&D OpEx — see §9 #2)* | `+abs` *(IP CapEx)* | `0` | `0` | `0` *(if capitalized) / `-abs` (if expensed)* |
| *Month-End Depreciation (non-cash)* | **`0`** | `0` | `0` | `0` | `-depreciation` | `0` | `-depreciation` |

---

## 6. Project Budget Accounting (Five Distinct Quantities, Decision #4)

To fix the current flaw where `project.budget` is charged upfront and ignored by simulation (while avoiding double charging):

1. **Fixed Kickoff Setup Costs (Charged Once at Day 0, Outside Production Budget):**
   `kickoffFixedCost = sum(feature.budgetCost) + platform.devLicenseCost + (nonProprietary ? engine.licenseCost : 0) + distChannel.upfrontCost`
   Deducted immediately at creation (`'project_dev'`), **separate** from the discretionary production budget.
2. **Approved Production Budget (`approvedBudget`, replacing raw `project.budget`):**
   Player-authorized total discretionary spending limit for production (`$2,000..$180,000+` scaled by era). **Not deducted from cash upfront.**
3. **Reserved Funds (`reservedBudget`):**
   Soft liquidity reservation = `Math.max(0, approvedBudget - spentBudget)` tracked across active projects. At kickoff, affordability checks `availableLiquidCash = cash - sum(activeProjects.reservedBudget) >= kickoffFixedCost + minInitialRunway` (unless `unlimitedMoney`), preventing over-committing the same cash across multiple simultaneous projects without taking cash out of the bank prematurely.
4. **Actual Expenditure (`spentBudget`):**
   Cumulative production dollars actually spent to date (`0 <= spentBudget <= approvedBudget`).
5. **Daily Production Spending (`dailySpend`):**
   On each active development day (`status === 'in_development'` with `>= 1` non-resting assigned staff), compute:
   `targetDailyBurn = approvedBudget / estimatedProjectDays`
   `actualDailySpend = Math.min(remainingBudget, Math.round(targetDailyBurn))`
   If `canAfford(finance, actualDailySpend, unlimitedMoney)`: deduct `actualDailySpend` via `'project_dev'` (updating `cash` & `currentMonthAccumulator`—batched cleanly or recorded daily with a compact display summary) and increment `spentBudget += actualDailySpend`. If cash cannot cover `actualDailySpend` (`debt` maxed), `actualDailySpend = 0` and production suffers a **cash-starved stall penalty** (`0.55x` speed, `-0.03` quality drift) until liquidity returns.
6. **Remaining Budget (`remainingBudget`):**
   Derived strictly as `Math.max(0, approvedBudget - spentBudget)`.

### 6.1 Lifecycle Transitions & Simulation Impact
- **Completion (`ready_to_release` / `actionReleaseProject`):** Daily spending stops immediately. Any unspent `remainingBudget` remains in `finance.cash` (`reservedBudget` drops to `0`). `ReleasedGame.developmentCost = kickoffFixedCost + spentBudget`.
- **Cancellation (`actionCancelProject`):** Stops all future daily spending; unspent `remainingBudget` remains in `finance.cash`; `reservedBudget` releases to `0`; prior `spentBudget` and `kickoffFixedCost` stay recorded as realized expenses; any unrecouped `publisherAdvanceRemaining` cancels as non-recourse (with optional minor publisher reputation penalty).
- **Bounded Quality & Scope Impact:** Effective funding (`fundingRatio = (spentBudget + remainingPlannedWeight) / recommendedEraTierBudget`) scales daily asset/polish throughput (`0.85x` underfunded to `1.15x` well-funded) and adds a logarithmic quality headroom modifier (`-8` when underfunded up to `+8` capped upside). It cannot rescue poor staff skill, engine mismatch, unfixed bugs, or crunch penalties.

---

## 7. Exact Proposed Files, Interfaces, Formulas & Save Migration

### 7.1 Proposed Files
- **New:**
  - `src/data/economyIndex.ts` — `ECONOMY_BENCHMARKS` (7 domain series `1980–2025`), `PricingDomain` (`'labor' | 'property' | 'hardware' | 'publishing' | 'utilities' | 'software' | 'internet'`), anchor interpolation table.
  - `src/simulation/economy/valuationSystem.ts` — pure calculators: `getEconomyIndex`, `getMaintenanceIndex`, `getNominalPrice`, `calculateEquipmentResale`, `calculateEquipmentDepreciation`, `calculateRefurbishCost`, `calculateConstructionCost` (framing + `wallMaterial`, 30% renovation salvage credit, 15% demolition fee), `calculateRecommendedProjectBudget`.
- **Modified (Future Stages Only):**
  - `src/types/{economy,office,employee,project,save}.ts`
  - `src/data/{pricingConfig,furniture,names,technologies,platforms,genres,eras}.ts`
  - `src/simulation/economy/financeSystem.ts`, `src/simulation/employees/employeeSystem.ts`, `src/simulation/projects/projectSystem.ts`, `src/simulation/market/marketSystem.ts`, `src/simulation/office/{gridSystem,constructionHistory}.ts`, `src/simulation/engine/gameEngine.ts`
  - `src/save/indexedDb.ts`
  - UI Display Only: `TitleScreen.tsx`, `BuildPanel.tsx`, `FinancePanel.tsx` (clean summary + expandable OpEx/CapEx breakdown), `ProjectsPanel.tsx`, `StaffPanel.tsx`, `ResearchPanel.tsx`, `InspectorCard.tsx`, `ReleaseModal.tsx`.

### 7.2 Key Formulas & Interfaces Summary
- **Asset Book Value & Depreciation:**
  - Placed furniture stores `purchaseDay`, `purchasePrice`, `netBookValue` (initialized to `purchasePrice`), `condition` (`25..100`, default `100`).
  - `scrapFloor = Math.round(purchasePrice * 0.10)`.
  - Monthly wear: `condition = Math.max(25, condition - baseWearRate * (autoOrPaidMaint ? 0.45 : 1.0))`. Stored inventory wears `0.05/mo` and incurs `$0` power/maintenance/licenses.
  - Monthly depreciation: `monthlyDep = Math.min(netBookValue - scrapFloor, Math.round((purchasePrice - scrapFloor) / usefulLifeMonths))`.
  - Resale: `Math.max(scrapFloor, Math.round(purchasePrice * 0.65 * ageFactor * (0.40 + 0.60 * condition / 100) * obsolescenceFactor))`.
  - Manual refurbish (`actionRefurbishFurniture`): restores `condition = 100` for `round(currentReplacementPrice * (1 - condition / 100) * 0.45)` (CapEx).
  - Optional `autoMaintainEquipment` (`boolean` on `FinancialState`): at month-end, services placed equipment with `condition < 65` automatically when funds permit.
- **Gradual Salaries (`Employee.lastSalaryReviewYear`):**
  - Level-up raise: `salary = Math.round(salary * 1.075)`.
  - Year change (`isNewYear`): `catchUpFactor = clamp(marketTargetSalary / salary, 1.00, 1.07)`; applies smoothly without jumps across era transitions.

### 7.3 Save Compatibility & Migration (`SAVE_SCHEMA_VERSION` Future `3 -> 4`)
- **Task 002 preserves `SAVE_SCHEMA_VERSION = 3` untouched.**
- When future implementation increments `3 -> 4`:
  - `migrateSaveState` preserves versions `1..4`.
  - Missing `currentMonthAccumulator` reconstructs deterministically from open-month `finance.ledger` entries.
  - Legacy `MonthlyFinancialSummary` rows retain `rentAndUpkeep` and backfill `rent`, `utilities`, `maintenance`, `licenses`, `interest`, `capexTotal = construction`, `depreciation = 0`.
  - Legacy placed/stored furniture backfills `condition: 100`, `purchasePrice: catalog.cost`, `netBookValue: catalog.cost`, `purchaseDay: state.date.totalDays`.
  - Legacy projects/releases backfill `approvedBudget = project.budget`, `reservedBudget = 0`, `publisherAdvanceRemaining = 0` (preventing double-charging or retroactive advance clawback on in-flight v1–v3 projects).
  - Existing `__dev_sandbox__` isolation and `syncAllIdCountersFromState` stay intact.

---

## 8. Staged Rollout, Rollback Safety & Required Verification

### 8.1 Staged Implementation Order
1. **Stage 1 — Indices, Calibration & Accumulator:** Add `economyIndex.ts`, `valuationSystem.ts`, `CurrentMonthAccumulator`, separated categories (`rent`, `utilities`, `maintenance`, `licenses`, `interest`, `publisher_advance`, `furniture_sale`, `equipment_refurbish`), CapEx vs OpEx P&L separation, and `constructionHistory.ts` `unlimitedMoney` guards.
2. **Stage 2 — Catalog Calibration, Construction & Renovation:** Calibrate Year-2000 base prices across `FURNITURE_CATALOG`/`FLOOR_CATALOG`/`WALL_CATALOG`, zero out static decor maintenance/power, wire `wallMaterial` into `buildWalledRoomFromRect`, apply 30% renovation salvage credit and demolition fee, remove UI-hardcoded resale math (`BuildPanel.tsx`).
3. **Stage 3 — Operating Expenses & Gradual Salaries:** Enable itemized utilities (`utilities` & `internet` indices), `software` seat fees, blended `maintenance`, annual/level-up salary progression, and clean expandable OpEx/CapEx rows in `FinancePanel.tsx`.
4. **Stage 4 — Project Budget & Recoupable Publisher Waterfall:** Implement `approvedBudget` / `reservedBudget` / `spentBudget` daily burn (eliminating Day-0 double charge), completion/cancellation release, bounded quality/scope curves, and recoupable publisher waterfall.
5. **Stage 5 — Equipment Lifecycle & Maintenance Controls:** Bump `SAVE_SCHEMA_VERSION` `3 -> 4` with migration; enable depreciation, `condition` decay, manual `actionRefurbishFurniture`, and `autoMaintainEquipment` toggle.
6. **Stage 6 — 1985 / 2000 / 2025 Scenario Balancing:** Calibrate benchmark indices and run automated & Dev God Mode verification passes. *(Insurance stays deferred to its future phase).*

**Baseline & Rollback Protection:** Stages 1–4 require zero destructive save changes and maintain fallback defaults on every optional field; each stage gates behind passing existing Vitest suites plus new accounting invariant tests.

### 8.2 Required Tests (Accounting Invariants + 1985 / 2000 / 2025 Scenarios)
- **Accounting Invariants:**
  - Every cash change appends exactly one `LedgerEntry` (`sum(allCashMovements) + startingCash === cash`).
  - Failed actions (insufficient funds/credit, invalid coords, busy staff) cause **zero** change to `cash`, `debt`, `currentMonthAccumulator`, and `ledger`.
  - Furniture & construction CapEx reduces `cash` and increments `capexTotal` & Fixed Assets while keeping monthly `operatingExpenses` unchanged (`0` immediate operating loss).
  - `loan`, `loan_repayment`, `initial_capital`, and kickoff `publisher_advance` never inflate `operatingRevenue` or `operatingExpenses`.
  - Undo/redo reverses/reapplies exact `cash`, `capex`, and `currentMonthAccumulator` without duplicating ledger entries and honors `unlimitedMoney`.
  - High-volume month (`>450` transactions exceeding 400-entry display cap) yields **100% exact** `MonthlyFinancialSummary` totals from `currentMonthAccumulator`.
- **Publisher Waterfall:** Verify gross -> platform -> distribution -> netPool -> publisher share -> advance recoupment -> royalty payout -> cash & earned revenue, plus `0`/exhausted advance transitions and non-recourse delisting.
- **Project Budget Lifecycle:** Verify `approvedBudget` not deducted twice; `spentBudget` stops on completion/cancellation; `remainingBudget` stays in cash; budget quality bonus has diminishing returns and fails to rescue unskilled/buggy builds.
- **1985, 2000 & 2025 Scenarios:** Deterministic `tickSimulationDay` simulations (180–360 days each) verifying distinct domain operating curves (`utilities`, `software`, `internet` unavailable pre-1994, `labor`, `property`, `hardware`, `publishing`), annual salary smoothing, depreciation/refurbishment, and sandbox verification via `DevGodModePanel`.

---

## 9. Unresolved Decisions Requiring Architect Approval

1. **Publisher Recoupment Source Math (Decision #3 Reconciliation):** Confirm whether advance recoupment recovers strictly from `publisherAgreedShare` (where studio still receives `netPool - publisherAgreedShare` cash each week and liability counts down against the publisher's fee) **OR** recovers from `netPool` / studio payout (`50%` split or `100%` recoupment-first) before cash royalties begin so advances are not "free bonus cash" on hit titles.
2. **R&D / Engine Cost Accounting (CapEx vs OpEx):** Should `'research'` (tech unlocks & proprietary engine creation/upgrades) be treated as **R&D Operating Expense** in P&L (`GAAP` standard, reducing monthly `operatingProfit`) or **Capitalized IP CapEx** (reducing `cash` and tracking separately from OpEx)?
3. **Project Budget Cash Deduction Granularity:** With `approvedBudget` no longer charged upfront, confirm whether daily `spentBudget` posts **daily** to `finance.cash` (maximizing real-time cash accuracy) or accrues daily on the project and settles to the display `ledger` **weekly / at stage end** (reducing ledger noise while keeping `reservedBudget` accurate).
4. **Auto-Maintenance Condition Trigger & Legacy Reserve:** Approve `condition < 65` trigger for month-end `autoMaintainEquipment`, and confirm whether `netBookValue` depreciation is displayed as an informational line in `FinancePanel` (`EBIT = EBITDA - Depreciation`) without affecting cash.
5. **Initial Capital & Credit Limit Scaling:** Confirm whether `TitleScreen` capital presets (`$45k/$85k/$160k`) and starting `creditLimit` (`$50k`) should scale dynamically by `startYear` (`property`/`labor` index) or stay player-selectable fixed presets.

---

## 10. Compliance Report

1. **Files changed:** `docs/latest-answer.md` (overwritten cleanly with this revised Task 002 proposal) and `docs/last-answer.md` (overwritten with concise report summary). Zero changes to `docs/latest-prompt.md`, `docs/PROJECT_VISION_AND_ROADMAP.md`, or any code/price/schema file.
2. **Code/price confirmation:** Confirmed — **no game code, prices, formulas, progression, save schemas, or insurance mechanics were modified**.
3. **Commit hash:** **No commit created.** Running `git status && git branch -a` in `/app/applet` exits with code `128` (`fatal: not a git repository (or any of the parent directories): .git`); Git metadata and GitHub remote access are unavailable in this runtime workspace.
