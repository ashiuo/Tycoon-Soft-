STUDIO TYCOON — ECONOMY ARCHITECTURE AND BALANCING

Task 001 — Economic Systems Audit and Design Foundation

Repository: "ashiuo/Tycoon-Soft-"
Branch: "main" only
Primary document: "docs/latest-prompt.md"
Task owner: ChatGPT — Lead Architect
Implementation agent: Google AI Studio (G.AI)

---

1. OBJECTIVE

Prepare Studio Tycoon for a realistic, historically grounded economic simulation.

The game starts in 1980 or later. A player may begin with a small independent game studio and eventually build a large technology company.

The economy must remain coherent throughout this progression.

We need to balance:

- Furniture and office equipment.
- Room construction and renovation.
- Decoration and materials.
- Salaries and employee productivity.
- Programming and project development.
- Rent and recurring operating expenses.
- Equipment maintenance and depreciation.
- Research and technology development.
- Revenue, publishing, and distribution.
- Insurance and unexpected events.

Do not make arbitrary price adjustments.

First understand the existing simulation, document the current economic rules, and propose a unified model.

2. CRITICAL EXECUTION RULES

1. Inspect the current repository and Git status before editing.
2. Work on "main" only.
3. Preserve existing saves and backward compatibility.
4. Do not reset, force-push, or rewrite Git history.
5. Do not overwrite unrelated work.
6. Preserve existing game functionality.
7. Keep simulation logic separate from UI.
8. Keep historical availability separate from economic pricing.
9. All financial transactions must use the existing ledger architecture.
10. Do not invent test results.
11. Do not change existing prices during the initial audit and design stage.
12. Do not implement insurance claims or random damage events in this task.
13. Do not implement every future economic system at once.

If a critical issue risks save integrity or financial consistency, stop that specific change and report it.

3. CURRENT ECONOMY AUDIT

Inspect the actual implementation.

At minimum, examine:

- "src/data/pricingConfig.ts"
- "src/data/furniture.ts"
- "src/data/eras.ts"
- "src/data/technologies.ts"
- "src/simulation/economy/financeSystem.ts"
- "src/simulation/employees/employeeSystem.ts"
- "src/simulation/projects/projectSystem.ts"
- "src/simulation/market/marketSystem.ts"
- "src/simulation/engine/gameEngine.ts"
- Relevant types, UI panels, save code, and tests.

Find every relevant economic value and calculation.

Identify:

- Hard-coded prices.
- Centralized prices.
- Salary calculations.
- Rent calculations.
- Construction costs.
- Furniture resale rules.
- Equipment upkeep.
- Research costs.
- Development costs.
- Marketing expenses.
- Revenue calculations.
- Monthly financial processing.
- Historical price adjustments, if any.

Produce an inventory of the existing economic model.

Do not assume documentation accurately reflects the current code.

4. PROPOSED ECONOMIC MODEL

Design the economy around the following principles.

A. Historical economy

The simulation must support different economic conditions from 1980 through modern times.

Consider:

- Historical purchasing power.
- Inflation.
- Wage evolution.
- Equipment prices.
- Technological obsolescence.
- Software industry growth.
- Changing business operating costs.
- Different levels of market opportunity.

Do not simply multiply every price by an inflation factor without considering the economic meaning of the item.

Separate:

1. Historical base price.
2. Era or year adjustment.
3. Quality and specification adjustment.
4. Final purchase price.

Use a consistent internal monetary model.

Document how historical prices will be represented and displayed.

B. Office construction

Construction costs must reflect:

- Floor area.
- Wall area.
- Material type.
- Material quality.
- Doors and windows.
- Room complexity.
- Renovation and replacement.
- Demolition and expansion.

Materials should have different costs and characteristics.

Examples:

- Basic wood.
- Concrete.
- Carpet.
- Tile.
- Glass.
- Metal.
- Premium finishes.

Room quality should have meaningful effects on employee comfort and productivity where supported by the simulation.

C. Furniture and decoration

Create a consistent economic classification for:

- Desks.
- Chairs.
- Computers.
- Monitors.
- Cabinets.
- Shelves.
- Sofas.
- Reception furniture.
- Plants.
- Lamps.
- Office decorations.
- Specialized equipment.

Each item should support appropriate economic properties:

- Purchase price.
- Quality.
- Historical availability.
- Condition.
- Depreciation.
- Resale value.
- Maintenance requirements.
- Possible recurring expenses.

Do not assume every decorative item needs monthly upkeep.

D. Recurring operating expenses

Design a monthly expense model that can account for:

- Rent.
- Electricity.
- Water.
- Internet.
- Employee salaries.
- Equipment maintenance.
- Software licenses.
- Infrastructure.
- Insurance, when introduced.

Expenses should scale sensibly with company size, office capacity, equipment, technology, and historical era.

Distinguish capital expenditure from recurring operating expenditure.

Avoid charging the same expense through multiple systems.

E. Employee productivity and programming progression

This is a major gameplay balancing requirement.

Programming progress must depend on meaningful factors.

Consider:

- Employee skill.
- Experience.
- Specialization.
- Morale.
- Fatigue.
- Team composition.
- Team size.
- Project complexity.
- Available equipment.
- Office conditions.
- Research and technology.
- Development stage.

Avoid unrealistic linear scaling.

Adding ten employees should not automatically make a project ten times faster.

Consider diminishing returns, coordination overhead, specialization bonuses, and appropriate team sizes.

Project progression must create meaningful choices:

- Small team, lower costs, longer development.
- Large team, higher costs, potentially faster development.
- Rushing, with possible quality and bug penalties.
- Additional testing, improving quality but increasing time and expenses.

Keep the existing seven-stage project lifecycle unless inspection demonstrates a necessary change.

F. Equipment condition and depreciation

Design how equipment loses value and condition over time.

Consider:

- Age.
- Quality.
- Usage.
- Maintenance.
- Historical obsolescence.
- Replacement cost.
- Resale value.

Equipment should not become worthless immediately, nor remain at full value indefinitely.

Do not introduce complicated durability mechanics without a clear gameplay benefit.

G. Insurance and unexpected events

Prepare the architecture for a later insurance system.

Potential events:

- Theft.
- Fire.
- Water damage.
- Vandalism.
- Equipment failure.
- Accidental damage.

Insurance should eventually support:

- Insured assets.
- Coverage limits.
- Premiums.
- Deductibles.
- Exclusions.
- Claims.
- Reimbursement.
- Risk levels.
- Optional self-insurance.

Insurance must be optional.

A player who does not purchase insurance should be able to accept the financial risk.

Do not implement random loss events or insurance claims in this task.

5. BALANCING SCENARIOS

Design three reference scenarios.

Scenario A — Small independent studio, 1985

- A small office.
- A few employees.
- Basic computers.
- Limited starting capital.
- A first game project.
- Significant financial pressure.

Scenario B — Growing studio, 2000

- Multiple employees and teams.
- Better equipment.
- Larger office.
- Several possible projects.
- Marketing and publishing expenses.
- Meaningful growth opportunities.

Scenario C — Established technology company, 2025

- Multiple teams.
- Specialized departments.
- Modern equipment.
- High operating expenses.
- Larger development budgets.
- More substantial revenue opportunities.

For each scenario, propose:

- Starting capital assumptions.
- Typical salaries.
- Office and equipment costs.
- Monthly operating expenses.
- Project development costs.
- Expected project duration.
- Financial risks.
- Plausible revenue ranges.

These are design assumptions, not final game prices.

Explain how the scenarios can be tested through the existing simulation and Developer God Mode.

6. ARCHITECTURE REQUIREMENTS

Recommend a unified structure for economic data.

The design should support:

- Historical price data.
- Item purchase prices.
- Construction pricing.
- Monthly operating expenses.
- Salary models.
- Equipment maintenance.
- Depreciation.
- Research costs.
- Project development costs.
- Insurance in a future phase.

Avoid creating multiple competing pricing systems.

Keep catalogs and formulas maintainable.

Do not introduce a large framework or unnecessary dependencies.

Preserve the existing financial ledger and transaction model.

7. IMPLEMENTATION ORDER

After completing the audit and design, propose small implementation stages.

Recommended order:

1. Economic model and historical price foundation.
2. Furniture, equipment, and construction balancing.
3. Salary and monthly operating expenses.
4. Employee productivity and project progression balancing.
5. Equipment condition, depreciation, and resale.
6. Insurance and random events.
7. Scenario testing and final balancing.

You may recommend a different order if the existing architecture requires it.

Do not implement all seven stages in this task.

8. TESTING AND FINANCIAL INTEGRITY

Identify the tests required to protect:

- Transaction accuracy.
- Monthly expense processing.
- Historical pricing.
- Construction costs.
- Furniture purchases and sales.
- Salary processing.
- Project progression.
- Save/load compatibility.
- Old save migrations.
- Numerical edge cases.

Every financial change must be recorded exactly once.

Failed actions must not charge the company.

Undo/redo must not duplicate financial transactions.

9. REQUIRED OUTPUT

Complete the repository audit and write the findings in this file:

"docs/latest-prompt.md"

Preserve this original task.

Append a new section:

"## G.AI — AUDIT AND ARCHITECTURAL RESPONSE"

Include:

1. Current Git branch and commit.
2. Working-tree status.
3. Files inspected.
4. Existing economic systems.
5. Hard-coded and centralized prices.
6. Existing formulas and financial processing.
7. Architectural weaknesses and risks.
8. Proposed economic model.
9. Historical economy approach.
10. Three reference balancing scenarios.
11. Recommended implementation sequence.
12. Required tests.
13. Exact files that would need changes.
14. Questions or decisions that genuinely require architectural approval.

Clearly distinguish verified implementation from assumptions and proposals.

Do not replace this task with a summary.

10. GIT AND COMPLETION

For this first task, prioritize the audit and architectural response.

Do not make broad economic changes.

If documentation needs updating, preserve existing content and make only justified additions.

Commit the completed audit document to "main" if the repository is clean and the work is verified.

Report the exact commit hash.

Run the relevant repository checks if implementation or documentation changes affect them. Report actual results.

If GitHub or the workspace is unavailable, explain the limitation. Do not claim that a file was written or committed when it was not.

Final objective: Establish a realistic, scalable economic architecture before changing the game's prices or progression balance.

---

## G.AI — AUDIT AND ARCHITECTURAL RESPONSE

> **Verification & Epistemic Note:** All findings in Sections 1–7 reflect **verified current implementation** read directly from source files in the workspace. Sections 8–14 present **architectural proposals and design assumptions** (no prices, formulas, or simulation code were altered in Task 001).

---

### 1. Current Git Branch and Commit

- **Environment Limitation (Verified):** Running `git status && git branch -a && git log -n 1 --oneline` inside `/app/applet` exits with **code `128`**:
  `fatal: not a git repository (or any of the parent directories): .git`
- Because the AI Studio runtime workspace snapshot does not include `.git` metadata or remote GitHub connectivity, the current branch name, commit hash, and commit history cannot be verified or committed from this container. No commit was created.

---

### 2. Working-Tree Status

- `git status` is unavailable due to the missing `.git` directory (`exit 128`).
- At the start of Task 001, the workspace reflects the state following the prior Phase 3 Verification fixes (which touched `src/simulation/economy/financeSystem.ts`, `src/simulation/engine/gameEngine.ts`, `src/save/indexedDb.ts`, `src/screens/GameWorkspace.tsx`, `src/components/modals/SaveLoadModal.tsx`, `src/components/panels/DevGodModePanel.tsx`, and `src/simulation/__tests__/phase3.test.ts`).
- During Task 001 itself, **zero source code or pricing files were edited**; only `docs/latest-prompt.md` (this appended response) and `docs/last-answer.md` (final summary) are modified.

---

### 3. Files Inspected

All files below were read directly in `/app/applet`:

- **Task & Docs:** `docs/latest-prompt.md`
- **Pricing & Data Catalogs:** `src/data/pricingConfig.ts`, `src/data/furniture.ts`, `src/data/eras.ts`, `src/data/technologies.ts`, `src/data/platforms.ts`, `src/data/genres.ts`, `src/data/names.ts`
- **Simulation Modules:**
  - `src/simulation/economy/financeSystem.ts`
  - `src/simulation/employees/employeeSystem.ts`
  - `src/simulation/projects/projectSystem.ts`
  - `src/simulation/market/marketSystem.ts`
  - `src/simulation/engine/gameEngine.ts`
  - `src/simulation/office/gridSystem.ts`
  - `src/simulation/office/constructionHistory.ts`
  - `src/simulation/history/eraSystem.ts`
  - `src/simulation/time/clock.ts`
  - `src/simulation/dev/godModeActions.ts`
- **Persistence & UI:** `src/save/indexedDb.ts`, `src/screens/TitleScreen.tsx`, `src/components/panels/BuildPanel.tsx`, `src/components/panels/FinancePanel.tsx`, `src/components/panels/ProjectsPanel.tsx`, `src/components/panels/StaffPanel.tsx`, `src/components/panels/ResearchPanel.tsx`, `src/components/panels/DevGodModePanel.tsx`, `src/components/modals/InspectorCard.tsx`
- **Types:** `src/types/economy.ts`, `src/types/office.ts`, `src/types/employee.ts`, `src/types/project.ts`, `src/types/history.ts`, `src/types/save.ts`, `src/types/dev.ts`, `src/types/market.ts`, `src/types/time.ts`, `src/types/index.ts`

---

### 4. Existing Economic Systems

Studio Tycoon currently runs nine interconnected economic touchpoints routed through a centralized ledger (`FinancialState` in `src/simulation/economy/financeSystem.ts`):

1. **Company Founding & Credit Line (`TitleScreen.tsx`, `gameEngine.ts`, `financeSystem.ts`):**
   - Players pick one of three preset starting capitals (`$45,000`, `$85,000`, `$160,000`), independent of start year.
   - `creditLimit` is initialized to `$50,000`; bankruptcy triggers when `cash < -creditLimit` (unless `unlimitedMoney` dev override is active). Credit draws/repayments adjust `debt` and `cash` without affecting `totalRevenue`/`totalExpenses`.
2. **Financial Ledger & Monthly Accounting (`financeSystem.ts`):**
   - Calendar is fixed at `30` days/month, `12` months/year (`360` days/year in `clock.ts`).
   - All cash mutations flow through `recordTransaction(...)`, rounding to integer, updating `cash`, `totalRevenue` (excluding `initial_capital` and `loan`), `totalExpenses` (excluding `loan_repayment`), and prepending to `ledger` (capped at `400` entries).
   - Every 30 days (`isNewMonth`), `processMonthEndFinances` charges payroll (`salaries`), rent + equipment upkeep (`rent_utilities`), and loan interest (`rent_utilities`), summarizes that month's ledger entries into `monthlyHistory` (capped at `60` months), and checks bankruptcy.
3. **Office Expansion, Construction & Renovation (`gridSystem.ts`, `gameEngine.ts`, `constructionHistory.ts`):**
   - Grid is `22x16` (`352` max tiles), starting with `12x8` (`96`) owned tiles.
   - Supports tile-by-tile expansion, wall/door/window placement or clearing, floor painting (single-tile or room-wide), wall material painting (single-tile or room-wide), walled-room drag construction (`buildWalledRoomFromRect`), room zoning, and 40-step construction undo/redo (`constructionHistory.ts`).
4. **Furniture & Inventory Lifecycle (`furniture.ts`, `gridSystem.ts`, `gameEngine.ts`):**
   - 31 catalog items across `workstation` (9 items), `facility` (14 items), and `decor` (8 items).
   - Purchased items can be placed directly, stored in `office.inventory` (`$0` monthly upkeep, `$0` re-placement), retrieved, or sold (from grid or inventory) at `60%` of purchase cost.
5. **Staffing, Salaries & Training (`names.ts`, `employeeSystem.ts`, `gameEngine.ts`):**
   - 9 professions (`baseSalary` `$2,100–$3,400`), 17 specializations, 8 personality traits.
   - Hiring charges an upfront `hiringFee` (`40%` of candidate salary); monthly payroll deducts `emp.monthlySalary`; scouting charges a flat candidate search fee; individual training charges a flat workshop fee.
6. **Technology Research & Proprietary Engines (`technologies.ts`, `genres.ts`, `pricingConfig.ts`, `gameEngine.ts`):**
   - 29 technologies across 8 categories (`researchCost` `$1,200–$26,000`, `researchPoints` `30–200`).
   - Starting in later years auto-unlocks technologies where `availableYear <= startYear - 4` at `$0` (`getInitialUnlockedTechs`).
   - 4 built-in/licensed engines (`$0` starter + 3 licensed `$6,000–$28,000`), plus custom proprietary engine creation and upgrades.
7. **Project Kickoff, Development & Marketing (`projectSystem.ts`, `eras.ts`, `platforms.ts`, `genres.ts`, `gameEngine.ts`):**
   - 7-stage lifecycle (`concept`, `pre_production`, `core_development`, `content_production`, `testing`, `polishing`, `release_prep`).
   - Upfront deduction at creation covers slider `budget`, selected `GAME_FEATURES`, `platform.devLicenseCost`, third-party `engine.licenseCost`, and `distributionChannel.upfrontCost`, offset immediately by `publisherOffer.advanceAmount`.
   - Separate marketing campaigns (`MARKETING_CHANNELS`) can be purchased per project during development (`hypeGain`).
8. **Release, Sales, Market Trends & Competitors (`marketSystem.ts`, `projectSystem.ts`, `eras.ts`):**
   - Released games sell for `10` active weeks with exponential weekly decay, modified by era market size, review score, genre hot/cold trends, competitor release overlap, retail price elasticity, hype/reputation/fans, and distributor/publisher reach.
   - Net revenue deducts platform royalty and distributor cut, then publisher royalty share.
   - Competitor AI studios simulate weekly payroll burn (`staffCount * 580`), periodic `$12,000` R&D jumps, project releases, hiring/layoffs, and restructuring (`cashEstimate < -50000`).
9. **Developer Sandbox & God Mode (`godModeActions.ts`, `types/dev.ts`):**
   - Isolated slot (`__dev_sandbox__`), excluded from normal save listings, with runtime toggles (`unlimitedMoney`, `waiveSalaries`, `waiveRent`, `waiveUpkeep`, `bypassEraUnlocks`).

---

### 5. Hard-Coded and Centralized Prices

#### A. Centralized Prices (`src/data/pricingConfig.ts`)

| Key Path | Current Value | Used In | Era-Scaled? |
| --- | --- | --- | --- |
| `PRICING_CONFIG.furniture.resaleRefundRate` | `0.6` (`60%`) | `calculateFurnitureResaleValue` -> `gameEngine.ts`, `InspectorCard.tsx` | No |
| `PRICING_CONFIG.construction.wallBuildCost` | `$120` | `furniture.ts` (`WALL_BUILD_COST`) -> `gameEngine.ts`, `gridSystem.ts`, `BuildPanel.tsx` | No |
| `PRICING_CONFIG.construction.doorBuildCost` | `$220` | `furniture.ts` (`DOOR_BUILD_COST`) -> `gameEngine.ts`, `gridSystem.ts`, `BuildPanel.tsx` | No |
| `PRICING_CONFIG.construction.windowBuildCost` | `$260` | `furniture.ts` (`WINDOW_BUILD_COST`) -> `gameEngine.ts`, `BuildPanel.tsx` | No |
| `PRICING_CONFIG.construction.expansionTileCost` | `$180` | `furniture.ts` (`EXPANSION_TILE_COST`) -> `gameEngine.ts`, `BuildPanel.tsx` | No |
| `PRICING_CONFIG.construction.defaultFloorCost` | `$40` | Fallback in `gameEngine.ts` (`actionPaintFloor`, `actionApplyFloorToRoom`) | No |
| `PRICING_CONFIG.construction.defaultWallMaterialCost` | `$20` | Fallback in `gameEngine.ts` (`actionPaintWallMaterial`, `actionApplyWallMaterialToRoom`) | No |
| `PRICING_CONFIG.operating.baseRentPerTile` | `$12` | `calculateStudioRent` -> `financeSystem.ts` | Yes (`era.operatingCostMultiplier`) |
| `PRICING_CONFIG.staff.trainingWorkshopCost` | `$900` | `gameEngine.ts`, `StaffPanel.tsx`, `InspectorCard.tsx` | No |
| `PRICING_CONFIG.staff.candidateSearchCost` | `$400` | `gameEngine.ts`, `StaffPanel.tsx` | No |
| `PRICING_CONFIG.engines.createBaseCost` | `$12,000` | `calculateProprietaryEngineCost` -> `gameEngine.ts`, `ResearchPanel.tsx` | No |
| `PRICING_CONFIG.engines.createFeatureCost` | `$1,800` | `calculateProprietaryEngineCost` | No |
| `PRICING_CONFIG.engines.upgradeBaseCost` | `$4,500` | `calculateEngineUpgradeCost` -> `gameEngine.ts`, `ResearchPanel.tsx` | No |
| `PRICING_CONFIG.engines.upgradeFeatureCost` | `$1,400` | `calculateEngineUpgradeCost` | No |
| `PRICING_CONFIG.engines.upgradeTierJumpCost` | `$3,000` | `calculateEngineUpgradeCost` | No |
| `PRICING_CONFIG.market.idealMobileRetailPrice` | `$10` | `marketSystem.ts` | Partial (branch at `>= 2010` + mobile) |
| `PRICING_CONFIG.market.idealStandardRetailPrice` | `$45` | `marketSystem.ts` | No |
| `PRICING_CONFIG.market.baseWeeklyUnits` | `420` | `marketSystem.ts` | Yes (`era.marketSizeMultiplier`) |
| `PRICING_CONFIG.market.competitorMarketingPerPower` | `$180` | `marketSystem.ts` | No |
| `PRICING_CONFIG.market.defaultProjectBudget` | `$8,000` | **Unused** (duplicated in `ProjectsPanel.tsx`) | No |
| `PRICING_CONFIG.market.defaultModernMobileSuggestedPrice` | `$25` | **Unused** (duplicated in `ProjectsPanel.tsx`) | No |
| `PRICING_CONFIG.market.defaultStandardSuggestedPrice` | `$40` | **Unused** (duplicated in `ProjectsPanel.tsx`) | No |

#### B. Hard-Coded Catalog, Simulation, and UI Values (Outside `pricingConfig.ts`)

| Location | Monetary / Economic Value | Notes |
| --- | --- | --- |
| `src/screens/TitleScreen.tsx:15-17` | Starting capital presets `$45,000` / `$85,000` / `$160,000`; default `$85,000` | Hard-coded in UI; not era-aware |
| `src/simulation/economy/financeSystem.ts:50` | `creditLimit = 50000` | Fixed across all eras and company sizes |
| `src/simulation/economy/financeSystem.ts:262` | Monthly loan interest `Math.max(50, Math.round(debt * 0.015))` | `1.5%/mo` rate and `$50` floor hard-coded |
| `src/components/panels/FinancePanel.tsx:74,82-97` | `"1.5% / mo interest"`, `$10,000` Borrow/Repay button steps | Hard-coded UI text and step size |
| `src/data/furniture.ts:8-99` | `FLOOR_CATALOG` (`10` floors): `$30`–`$150`/tile | Static purchase costs; `$0` replacement credit |
| `src/data/furniture.ts:101-147` | `WALL_CATALOG` (`5` wall materials): `$15`–`$75`/wall tile | Ignored by `buildWalledRoomFromRect` |
| `src/data/furniture.ts:235-758` | `FURNITURE_CATALOG` (`31` items): purchase `$240`–`$3,600`; upkeep `$4`–`$130`/mo | Upkeep scaled by era at runtime; purchase prices unscaled |
| `src/components/panels/BuildPanel.tsx:272` | `Math.round(def.cost * 0.6)` | Hard-coded `0.6` instead of `calculateFurnitureResaleValue` |
| `src/data/names.ts:30-103` | `PROFESSION_META.baseSalary`: `$2,100` (QA) to `$3,400` (Manager) | Scaled only at candidate generation/hire |
| `src/simulation/employees/employeeSystem.ts:142` | `hiringFee = Math.round(salary * 0.4)` | Hard-coded `40%` |
| `src/data/technologies.ts:3-359` | `TECHNOLOGIES` (`29` techs): `researchCost` `$1,200`–`$26,000` | Unscaled flat costs |
| `src/data/platforms.ts:3-258` | `PLATFORMS` (`14` platforms): `devLicenseCost` `$0`–`$50,000`; `royaltyRate` `5%`–`20%` | Static per platform |
| `src/data/genres.ts:83-244` | `GAME_FEATURES` (`10`): `budgetCost` `$500`–`$9,000`; `LICENSED_ENGINES` (`4`): `$0`–`$28,000` | Unscaled flat costs |
| `src/data/eras.ts:35-179` | `DISTRIBUTION_CHANNELS` upfront `$0`–`$2,200` & cut `8%`–`28%`; `PUBLISHER_OFFERS` advance `$0` / `$9,000` / `$26,000` & royalty `0%` / `22%` / `36%`; `MARKETING_CHANNELS` `$1,500`–`$12,000` | Unscaled nominal costs; no advance recoupment |
| `src/data/eras.ts:181-279` | `HISTORICAL_ERAS` multipliers (`salary`, `operatingCost`, `marketSize`): `0.70/0.65/0.55` (1980s) up to `1.75/1.60/3.10` (2020+) | Applied only to select systems |
| `src/components/panels/ProjectsPanel.tsx:74-75` + `ReleaseModal`/range | Budget slider default `$8,000` (`$2,000–$40,000` step `$500` in UI); suggested retail `$25` / `$40` | Duplicates `PRICING_CONFIG.market` defaults |
| `src/simulation/market/marketSystem.ts:256,267-269,287,305` | Competitor weekly burn `staffCount * 580`, R&D `$12,000` (if cash > `$65,000`), revenue `score * 15500 * marketSizeMult * ...`, collapse `< -50000` | Unscaled payroll/R&D for competitors |
| `src/simulation/dev/godModeActions.ts:74,496-499,685,688` | Sandbox default capital `$250,000`, cash buttons `±$10k/$100k/$1M`, test project budget `$15,000` / price `$40` | Dev tools only (acceptable) |

---

### 6. Existing Formulas and Financial Processing

1. **Monthly Payroll & Operating Estimate (`financeSystem.ts:98-144`):**
   - `salaries = sum(emp.monthlySalary)` (frozen per employee at hire/start; `0` if `waiveSalaries`).
   - `rent = Math.round(ownedTileCount * 12 * era.operatingCostMultiplier)` (`0` if `waiveRent`). Starter `96` tiles = `$749/mo` (1980s) to `$1,843/mo` (2020+).
   - `upkeep = Math.round(sum(def.monthlyUpkeep * era.operatingCostMultiplier))` across placed `office.furniture` (`0` for stored `office.inventory`; `0` if `waiveUpkeep`).
   - `loanInterest = debt > 0 ? Math.max(50, Math.round(debt * 0.015)) : 0` (currently charged even when other waivers are active, and booked under category `'rent_utilities'`).
2. **Ledger & Month-End Processing (`financeSystem.ts:64-96, 146-274`):**
   - Every transaction appends via `recordTransaction` (skips `0`, rounds amount, sets `balanceAfter`, keeps max `400` most recent `LedgerEntry` items).
   - `processMonthEndFinances` runs at `30 -> 1` day rollover, stamps transactions on closing day `30`, then calls `summarizeMonthFromLedger(next.ledger, closingYear, closingMonth)` and keeps max `60` `MonthlyFinancialSummary` rows.
3. **Candidate Salary & Hiring Fee (`employeeSystem.ts:127, 142, 221, 282`):**
   - Candidate: `requestedSalary = Math.round(meta.baseSalary * era.salaryMultiplier * (0.85 + level * 0.16))`; `hiringFee = Math.round(salary * 0.4)`.
   - Starters / instant dev hires: `Math.round(meta.baseSalary * era.salaryMultiplier)` (`hiringFee = 0`).
4. **Employee Productivity (`employeeSystem.ts:307-348`):**
   - `fatigueFactor = fatigue <= 55 ? 1.0 : Math.max(0.36, 1 - (fatigue - 55) / 82)`
   - `moraleFactor = 0.65 + (morale / 100) * 0.5` (`0.725–1.15`)
   - `deskFactor = assignedDeskId ? 1.0 : 0.45`
   - `roomBonus = unassigned ? 1.0 : summary.bonusMultiplier` (`0.76 + (qualityScore / 100) * 0.56`, range `0.84–1.32`), multiplied by `0.86` if workstation room != `preferredRoom`.
   - `workloadSpeed`: `0.94` (`sustainable`), `1.05` (`focused`), `1.18` (`crunch`).
   - `productivity = fatigueFactor * moraleFactor * deskFactor * traitSpeed * roomBonus * workloadSpeed`.
5. **Room Quality (`gridSystem.ts:1380-1672`):**
   - `rawQuality = 36 + min(28, equipmentBonus * 1.3) + min(20, decorBonus * 1.4) + synergyPoints + spaceScore + materialFinishBonus + min(6, windowCount * 1.5)` clamped to `15..100`.
   - `materialFinishBonus = min(6, round(floorComfortTotal / tileCount + wallPrestigeTotal / max(2, wallCount)))`.
6. **Project Creation, Daily Progression & Quality (`projectSystem.ts`, `gameEngine.ts:1316-1391`):**
   - `upfrontCost = budget + sum(feature.budgetCost) + platform.devLicenseCost + (nonProprietary ? engine.licenseCost : 0) + distChannel.upfrontCost`.
   - `netRequired = max(0, upfrontCost - publisherAdvance)`.
   - `scopeBase = Math.round((55 + featureCostPoints * 1.1) * (1 + ((platform.techTier - 1) * 0.35)))`; split into `12% / 14% / 28% / 24% / 12% / 6% / 4%` across the 7 stages.
   - `dailyStagePoints = sum_over_non_resting_assigned_staff((1.2 + avgRelevantSkill / 28) * prod * stageWeight * engineSpeed * compatSpeedMod * specSpeed)`.
   - `computeProjectQualityScore`: combines `0.65 * max(skill) + 0.35 * avg(skill)` weighted by genre (`* 0.46`), `productionDepth = min(20, totalPoints / 14)`, feature/tech/engine/equipment/team-synergy/meeting bonuses, minus skill gaps, engine-platform tier gap (`3.5` per tier), crunch (`-4`), `eraDelta = max(0, (era.qualityExpectation - 42) * 0.25)`, scaled by `genreCombo * platformAffinity`, minus `min(35, openBugs * 2.2)`.
   - `developmentCost` at release = `project.budget + project.spentBudget` (`spentBudget` is initialized to `0` and never modified anywhere).
7. **Sales & Revenue (`marketSystem.ts:142-203`):**
   - Runs weekly for `10` active weeks:
     - `reviewFactor = (max(0.2, reviewScore / 6.5)) ^ 1.9`
     - `genreDemand`: `1.38` (hot), `0.72` (cold), `1.0` (neutral)
     - `competitionMod`: `0.82` or `0.92` per recent competitor hit (`<= 70` days), floor `0.65`
     - `priceElasticity`: under ideal price `1 + (1 - ratio) * 0.35`; over ideal `max(0.25, ratio ^ -1.4)`
     - `reach = (1 + hype/55 + rep/70 + min(1.5, fans/40000)) * distReach * pubReach`
     - `decay = exp(-0.34 * weekIdx)`
     - `units = max(12, round(420 * marketSizeMult * (0.65 + platformShare * 1.4) * reviewFactor * genreDemand * competitionMod * priceElasticity * reach * decay))`
     - `netRevenue = round(units * retailPrice * max(0.2, 1 - platformRoyalty - distCut) * (1 - pubRoyalty))`.

---

### 7. Architectural Weaknesses and Risks

1. **Unused Project Budget (`projectSystem.ts`, `gameEngine.ts`):**
   - Players pay `$2,000–$40,000` upfront via the `budget` slider (`ProjectsPanel.tsx`), and `finalizeGameRelease` records `budget + spentBudget` as `developmentCost`, yet **neither `project.budget` nor `project.spentBudget` affects `stepProjectsDaily`, `computeProjectQualityScore`, bug generation, or sales**. Spending `$40,000` produces zero simulation advantage over `$2,000`.
2. **Purely Linear Team Size Scaling (`projectSystem.ts:414-492`):**
   - `dailyStagePoints` is an unweighted sum across all non-resting assigned staff. Adding 10 programmers produces ~10× the daily points with zero diminishing returns, zero communication overhead, and even extra `productionDepth` if stages aren't capped cleanly—invalidating small-indie vs large-studio tradeoffs.
3. **Unrecouped Publisher Advance & Distorted Revenue Accounting (`gameEngine.ts:1364-1372`, `marketSystem.ts:200`):**
   - Publisher advances (`$9,000` / `$26,000`) are booked immediately as `'game_sales'` revenue at project start (even if the game is never released), and weekly sales deduct `pubRoyalty` without recouping the advance—meaning signing a publisher in early eras gives free immediate profit with no recoupment threshold.
4. **Snapshot-Frozen Employee Salaries (`employeeSystem.ts:127, 221`, `gameEngine.ts`):**
   - An employee hired in 1980 keeps their 1980 nominal salary in 2020 even after crossing 4 era inflation boundaries and leveling up from Level 1 to Level 10.
5. **Partial / Flat Historical Pricing Across Catalogs:**
   - Salaries, rent, furniture upkeep, and market volume scale by era multipliers, whereas **furniture purchase prices, construction, research, training (`$900`), scouting (`$400`), marketing (`$1,500–$12,000`), platform devkits, and engine creation/upgrades (`$12,000+`) remain flat nominal dollars from 1980 to 2025+**. Consequently, 1980s studios pay 2020-level equipment/engine fees while earning 1980s market volume (`0.55x`), and 2020s studios treat `$900` training or `$400` scouting as trivial.
6. **Decorative Upkeep & Zero Equipment Lifecycle (`furniture.ts`, `financeSystem.ts`, `pricingConfig.ts`):**
   - Purely decorative items (`potted_plant: $8/mo`, `game_poster: $4/mo`, `bookshelf: $5/mo`, `trophy_case: $10/mo`, `studio_banner: $8/mo`) charge ongoing monthly upkeep every month forever.
   - Equipment has no `age`, `condition`, `usage`, `obsolescence`, or `depreciation`: a 1980 desk sold in 2020 always refunds `60%` of purchase cost.
7. **Construction Pricing & Demolition Asymmetries (`gameEngine.ts`, `gridSystem.ts`):**
   - `buildWalledRoomFromRect` prices walls using `WALL_BUILD_COST` (`$120`) regardless of selected `wallMaterial` (`$15` drywall vs `$75` glass partition).
   - Clearing a wall/door/window (`structure = 'none'`) costs `$0` with no demolition fee or salvage refund; repainting floors/walls charges full new material price with zero salvage credit.
8. **Construction Undo/Redo Bypassing `unlimitedMoney` (`constructionHistory.ts:243, 258, 294, 309`):**
   - `undoConstructionAction` and `redoConstructionAction` call `canAfford(...)` *without* passing `unlimitedMoney`, and `reverseLedgerEntry`/`reapplyLedgerEntry` recompute `isBankrupt: nextCash < -finance.creditLimit` *without* checking `state.devOverrides?.unlimitedMoney`.
9. **Ledger Truncation Risk & Miscategorized Interest (`financeSystem.ts:94, 151, 263`):**
   - `ledger` is hard-capped to `400` entries; if a busy large studio exceeds 400 ledger entries in one month (e.g., frequent micro-builds + weekly sales), `summarizeMonthFromLedger` drops truncated transactions from `monthlyHistory`.
   - Loan interest (`1.5%/mo`) uses category `'rent_utilities'`, distorting studio rent/upkeep reporting in `MonthlyFinancialSummary`, and `processMonthEndFinances` charges interest even if all dev expense waivers are enabled.
10. **Duplicated UI Pricing Constants:**
    - `BuildPanel.tsx:272` hard-codes `Math.round(def.cost * 0.6)` instead of `calculateFurnitureResaleValue`; `FinancePanel.tsx` hard-codes `1.5% / mo` and `$10,000`; `ProjectsPanel.tsx:74-75` duplicates `PRICING_CONFIG.market` defaults (`8000`, `25`, `40`) which sit unused in `pricingConfig.ts`.

---

### 8. Proposed Economic Model

To unify all costs cleanly without adding heavyweight dependencies or breaking `FinancialState.ledger`, all economic rules should move behind pure TypeScript **Economic Data + Valuation Calculators** (`src/data/economyIndex.ts` + `src/simulation/economy/valuationSystem.ts`), while `gameEngine.ts` remains the sole transaction dispatcher into `recordTransaction`.

#### 4.A. Historical Economy Foundation
- Introduce a continuous/annual **Macro Economic Index (`HistoricalEconomyProfile`)** keyed by year (`1980–2030+`, linearly interpolated between benchmark years) replacing coarse 5-step era jumps with smooth annual curves, while keeping `HISTORICAL_ERAS` intact for era identity and availability unlocks.
- Separate **four distinct cost drivers** instead of a single inflation multiplier:
  1. `cpiIndex` (general consumer & rent/service inflation: `1980 = 0.55`, `1990 = 0.85`, `2000 = 1.00`, `2010 = 1.28`, `2020 = 1.58`, `2025 = 1.85`).
  2. `techWageIndex` (software engineering & creative labor escalation, steeper in 2000–2025: `1980 = 0.60`, `2000 = 1.00`, `2025 = 2.05`).
  3. `computeHardwareIndex` (computers/servers get *much cheaper per unit of performance* over time, whereas specialized studio/ergonomic furniture rises with CPI: e.g., basic 1980 workstation hardware carries high early hardware scarcity `1.35`, dropping in real terms for standardized PCs `0.85–0.95`, while high-end pro equipment reflects tier quality).
  4. `industryMarketIndex` (addressable player spending pool: `1980 = 0.35`, `1995 = 1.00`, `2010 = 2.15`, `2025 = 3.60`).

#### 4.B. Office Construction & Renovation
- **Wall Structure vs Material Finish:** Decompose wall construction into `structuralCost` (framing/labor scaled by `cpiIndex`) + `wallMaterial.baseCost * qualityFactor`, rather than ignoring `wallMaterial` inside `buildWalledRoomFromRect`.
- **Flooring & Surface Finishes:** Floor/wall painting scales base unit cost by `cpiIndex`; renovating over an existing finished surface applies a **30% salvage/prep offset** or small strip fee so upgrading isn't penalized 100% double-cost; demolishing walls charges a modest **demolition labor fee** (`~15%` of base wall build cost) instead of `$0`.
- **Doors, Windows & Expansions:** Keep base structural fees in centralized config, scaled by `cpiIndex`, with optional **zone complexity surcharge** (e.g., sound-isolated studios or research clean-rooms carry a one-time outfitting surcharge reflected in room quality bonus).
- **Gameplay Feedback:** Preserve `computeRoomQuality` (`qualityScore` → `bonusMultiplier`) as the bridge into employee productivity, and allow `floorComfort` / `wallPrestige` (especially glass, acoustic mats, steel) to have slightly larger room quality differentiation (`materialFinishBonus` cap raised from `6` to `10` in later balancing).

#### 4.C. Furniture, Equipment & Decoration Classification
- Group every item in `FURNITURE_CATALOG` under an explicit `economicClass`:
  - `workstation_compute` (dev desks, art stations, sound consoles, QA rigs, research terminals, standing desks — tech depreciation + power + software license footprint)
  - `office_furniture` (drafting tables, exec desks, reception counters, conference tables, sofas, ergo chairs — long lifespan, low depreciation, zero/minimal upkeep)
  - `appliance_facility` (coffee station, espresso bar, water cooler, vending machine, arcade cabinets — consumables/utilities upkeep)
  - `infrastructure_hardware` (server racks, build clusters, mocap rigs, vocal booths — high capex, high electricity/maintenance, high obsolescence)
  - `decor` (plants, lamps, posters, shelves, filing cabinets, whiteboard, trophy case, banners — zero monthly upkeep except small consumables like plants/lamps if desired, or explicitly `monthlyUpkeep: 0` for static decor like posters, shelves, cabinets, trophy cases, banners).
- **Required Economic Properties per Catalog Item:**
  - `basePurchasePrice` (anchored to Year 2000 reference USD)
  - `pricingCategory` (`compute_hardware` | `furniture_fixture` | `facility_appliance` | `decor_art` — determines which historical index applies)
  - `qualityTier` (`1..5`)
  - `availableYear` (historical gate — strictly separate from price)
  - `usefulLifeMonths` (e.g., `48` mo for compute/servers, `120` mo for desks/sofas, `180` mo for static fixtures)
  - `monthlyMaintenanceBase` & `powerDrawWatts` (explicitly `0` for passive decor)

#### 4.D. Recurring Operating Expenses (CapEx vs OpEx Separation)
- **Monthly Operating Expense Breakdown** (`MonthlyOperatingEstimate` & P&L) separates recurring OpEx cleanly:
  1. **Payroll (`salaries`):** Current staff `monthlySalary` (with annual/era cost-of-living + promotion adjustments).
  2. **Facility Rent (`rent`):** Owned tiles × era base rent/tile (plus optional tier multiplier for expanded studio footprint).
  3. **Utilities (`utilities`):**
     - *Electricity:* base facility load + sum of active placed equipment `powerDrawWatts` (computers, servers, espresso bars, mocap). Stored `inventory` draws `0`.
     - *Water:* proportional to active headcount + breakroom plumbing appliances (coffee/espresso/water cooler).
     - *Internet & Cloud:* era-gated (`availableYear >= 1995`), scales by tier/headcount + active server racks.
  4. **Equipment Maintenance & Software Licenses (`maintenance_licenses`):**
     - *Maintenance:* `monthlyMaintenanceBase` for active equipment, increasing gently as equipment condition degrades (`1 + (1 - condition) * 0.5`).
     - *Software Licenses:* per active workstation/seat once commercial OS/middleware era arrives (exempting in-house starter toolkits if desired), avoiding double-charging per-project engine fees for routine OS/IDE licenses.
  5. **Financing Interest (`financing`):** Dedicated transaction category (separate from `rent_utilities`!) so P&L clearly distinguishes studio operations from debt service.
  6. **Insurance Premiums (`insurance`, optional future slot):** Reserved `0` in initial stages until Stage 6.
- **No Double Charging:** Project upfront development budgets pay *project-specific* devkits, middleware runtime licenses, and external contractors/QA milestones; monthly OpEx pays *studio-wide* seats, utilities, rent, and hardware maintenance.

#### 4.E. Employee Productivity & Programming Progression
- Retain the **7-stage lifecycle** (`concept` → `release_prep`).
- Replace linear team summation with a **Coordination-Adjusted Output Model**:
  1. **Individual Effective Contribution:**
     `unitOutput = baseSkillOutput(skill, stage) * productivity * specializationMatch * workstationConditionFactor * equipmentTierFactor * techMultiplier`
     (where degraded/obsolete hardware reduces workstation speed multiplier gently, e.g., `0.78x–1.05x`).
  2. **Diminishing Returns & Brooks's Law Coordination Overhead:**
     - Define optimal headcount `idealTeamSize` per project tier (derived from `platform.techTier` + selected feature complexity, e.g., Tier 1 = `1–3`, Tier 3 = `3–6`, Tier 5 = `6–12`).
     - Effective team output applies a coordination efficiency curve:
       `teamEfficiency(n, hasManager, hasMeetingRoom)`:
       - For `n <= idealTeamSize`: gentle sub-linear curve `n ^ 0.90` (1→1.00, 2→1.87, 4→3.48).
       - Above `idealTeamSize`: steeper coordination drag `ideal^0.90 + (n - ideal) * 0.55 * managerMitigation`, where a `Producer / Manager` + `Meeting Room` reduces coordination drag by `~35%`.
       - Adding 10 programmers to a 1985 8-bit project yields roughly **3.8×–4.8×** progress—not 10×—while blowing up monthly payroll.
  3. **Meaningful Project Choices (Budget, Speed vs Quality, Testing):**
     - Connect **`project.budget`** directly to production: acts as discretionary production funding (contract polish, assets, outsourcing/playtest budget) consumed linearly over active development (`spentBudget` increments toward `budget`—or acts as a production scale multiplier `0.85x` underfunded vs `1.20x` well-funded that trades upfront CapEx for scope/quality ceiling and bug mitigation).
     - Keep `workloadMode` (`sustainable`, `focused`, `crunch`): `crunch` speeds daily points (`1.18x`) at heavy cost to `bugGen` (`1.35x+`), `fatigue`, and `qualityPenalty`; `sustainable` + dedicated `qa_tester` during `testing`/`polishing` meaningfully boosts final `reviewScore` at the cost of extra days and payroll burn.

#### 4.F. Equipment Condition, Maintenance, Obsolescence & Resale
- Add optional persisted fields on `PlacedFurniture` and `StoredFurnitureItem` (defaulted safely on old saves):
  - `purchaseDay: number`
  - `purchasePrice: number` (actual historical nominal amount paid—critical for fair inflation-consistent accounting)
  - `condition: number` (`0..100`, default `100` for existing/legacy items)
  - `lastMaintainedDay?: number`
- **Simple, Readable Lifecycle (Zero Micromanagement Overhead):**
  - **Condition decay:** Active placed workstations/facilities decay slowly per month (e.g., `~1.0–1.8` pts/mo depending on tier and maintenance), floored at `25%` (never spontaneously deleted or locked). Paying normal monthly maintenance holds decay to `~0.4–0.6` pts/mo; optional one-click "Refurbish / Service" restores condition to `100%` for a fraction of replacement price. Stored `inventory` items have near-zero wear (`0.1` pts/mo).
  - **Age & Obsolescence:** Compute `ageFactor = max(0.25, 1 - ageMonths / usefulLifeMonths)` and `obsolescenceFactor` when `currentYear - catalog.availableYear` exceeds hardware generation span (e.g., `compute_hardware` loses 10%/era lag after 10 years, capped at `0.5x`).
  - **Resale Value Formula:**
    `resaleValue = Math.round(originalOrCurrentRefPrice * baseResaleRate(0.65) * ageFactor * (0.4 + 0.6 * condition / 100) * obsolescenceFactor)`
    (capped at `>= 10%` scrap floor so equipment never drops abruptly to `$0`).
  - Existing items migrated from v1–v3 saves receive default `purchasePrice = catalog.cost`, `condition = 100`, `purchaseDay = currentDate.totalDays` so legacy saves see **no sudden asset wipeout**.

#### 4.G. Insurance & Unexpected Events (Architecture Prep Only)
- **Design Interfaces Now, Implement Zero Claims/Random Damage Yet:**
  - Reserve optional `insurance?: InsuranceState` on `GameState` (`types/economy.ts`) containing:
    - `policyActive: boolean`
    - `tier: 'none' | 'basic' | 'comprehensive' | 'self_insured'`
    - `coveredAssetClasses: Array<'hardware' | 'facility' | 'liability'>`
    - `coverageLimit: number`, `deductible: number`, `monthlyPremium: number`, `riskMultiplier: number`, `claimHistoryCount: number`
  - Reserve event taxonomy enum: `'theft' | 'fire' | 'water_damage' | 'vandalism' | 'equipment_failure' | 'accidental_damage'`.
  - Monthly premium helper returns `0` whenever `policyActive === false` or `'none'`/`'self_insured'`. Players opting out pay `$0` and retain full self-insured risk exposure when Phase 6 is later activated.

---

### 9. Historical Economy Approach

To eliminate arbitrary inflation bugs where 1980s studios pay 2025 tool prices or 2025 staff charge 1980s fees:

1. **Four-Stage Valuation Pipeline (`getHistoricalPrice(...)`):**
   - **Step 1 — Historical Base Price (`baseCost`):** Stored in catalog/config in **Year-2000 Constant Studio Dollars** (neutral mid-point of the 1980–2025 timeline).
   - **Step 2 — Era / Year Index (`getEconomyIndexForYear(year)`):** Selects the domain-appropriate index for the item's economic class:
     - `labor`: `techWageIndex` (salaries, hiring fees, training workshops, contractor/project budgets)
     - `facility_cpi`: `cpiIndex` (rent, floors, walls, doors, expansions, general office furniture, marketing media)
     - `compute_hardware`: `computeHardwareIndex` (computers/devkits/servers stay relatively expensive in early scarcity and level off in real capability-per-dollar)
     - `publishing_market`: `industryMarketIndex` (publisher advances, platform devkits, consumer unit demand)
   - **Step 3 — Quality / Specification Adjustment (`specMultiplier`):** Derived from item `qualityTier`, `techTier`, or room/project scope (explicitly separated from year so upgrading from a Budget Desk to a Standing Desk always preserves relative quality value within *every* era).
   - **Step 4 — Final Purchase Price:**
     `finalPrice = roundToCleanStep(baseCost * yearDomainIndex * specMultiplier)` (rounded to clean UI increments, e.g., nearest `$10` under `$1,000`, nearest `$50` or `$100` above).
2. **Historical Availability vs Pricing Rule (Invariant):**
   - `availableYear` strictly controls *whether* an item/tech/platform exists in the catalog (and is bypassed by `devOverrides.bypassEraUnlocks`).
   - `getEconomyIndexForYear(currentDate.year)` strictly controls *what it costs today*. Bypassing historical unlocks in God Mode still calculates consistent prices.
3. **UI Representation & Transparency:**
   - Every catalog card and modal displays the **current nominal purchase price** via shared helper functions (never raw `def.cost` or duplicated math), plus a concise breakdown tooltip/sublabel where helpful (e.g., *Current Price (`+24% 2012 Era Index`) · Base $1,200 · Upkeep $42/mo*), and shows exact calculated **Resale Value (Condition %)** when inspecting owned equipment.
4. **Wage Progression Protection:**
   - Existing employees track a `salaryScaleFactor` (or receive annual/level-up salary expectation updates on year rollover and level-up, clamped smoothly so players aren't blindsided by instant 2× jumps across a decade boundary).

---

### 10. Three Reference Balancing Scenarios

> **Status:** All figures below are **proposed design targets / balancing assumptions** for Stage 7 validation, not current code values.

#### Scenario A — Small Independent Studio (1985)
- **Setup:** 2–3 staff (founder/programmer + designer or part-time artist), starter 96-tile garage/loft office, basic 8-bit microcomputers (`dev_desk`, `design_desk`, minimal break area), first game on DeskPC DOS or ByteMaster 64.
- **Starting Capital Assumptions:** `$25,000` (Lean Indie) / `$45,000` (Standard) / `$85,000` (Funded).
- **Typical Monthly Salaries:** `$1,500–$2,100` per junior/mid dev (~`$3,500–$5,200/mo` total for 2–3 staff).
- **Office & Equipment Costs:** 3 workstations (`~$1,800–$2,400` total), basic drywall/carpet renovation (`~$800–$1,500`), zero server clusters.
- **Monthly Operating Expenses:** Rent `~$700–$800` + Utilities/Maintenance `~$150–$250` + Payroll `~$4,000` = **`~$4,900–$5,300/mo`**.
- **Project Development Costs:** Scope budget `$1,500–$4,000` + `$0–$1,200` computer dev license + optional `$1,000–$1,500` print mag ad = **`~$2,500–$6,700` upfront**.
- **Expected Project Duration:** **3.5–5 months** (105–150 sim days) with 2–3 staff.
- **Financial Risks:** Total 5-month burn + kickoff = `~$27,000–$32,000`; one poorly reviewed `4.5/10` release (`~$8,000–$14,000` net revenue) forces reliance on the studio credit line or a boutique publisher advance to fund Title #2.
- **Plausible Revenue Ranges (10 weeks):** Poor (`5.0`): `$6,000–$12,000`; Solid (`7.2`): `$22,000–$38,000`; Breakout hit (`8.6+`): `$55,000–$95,000`.

#### Scenario B — Growing Studio (2000)
- **Setup:** 8–12 staff split across 2 teams (e.g., 1 active mid-tier 3D/PC/Console title + 1 small R&D/support project), expanded 160–200 tile office with dedicated Programming, Design, Art, QA, and Rest rooms, upgraded hardware & optional `server_rack`.
- **Starting Capital / Mid-Career Baseline:** `$120,000–$220,000` (or organic progression reserve).
- **Typical Monthly Salaries:** `$2,900–$4,600` per employee (~`$28,000–$45,000/mo` for 9–11 staff).
- **Office & Equipment Costs:** Room partitions & flooring upgrades (`~$8,000–$18,000`), upgraded desks + server rack + audio booth (`~$15,000–$28,000`).
- **Monthly Operating Expenses:** Rent `~$2,200–$2,800` + Utilities/Internet/Maintenance/Software Seats `~$1,400–$2,200` + Payroll `~$35,000` = **`~$38,500–$40,000/mo`**.
- **Project Development Costs:** Mid-tier console/PC project (`$12,000–$25,000` dev budget + `$15,000` licensed engine or proprietary Tier-3 R&D + `$0–$22,000` console devkit + `$10,000–$18,000` press/web/trade show marketing) = **`~$37,000–$75,000` upfront**.
- **Expected Project Duration:** **5–8 months** (150–240 sim days) with 5–7 assigned staff (coordination drag prevents instant completion).
- **Financial Risks:** Extended 7-month burn (`~$280,000` OpEx + `$55,000` dev) requires either strong back-catalog momentum, dual staggered teams, or publisher co-financing (with advance recoupment); crunching to hit release dates spikes bug penalties and drops `reviewScore`.
- **Plausible Revenue Ranges (10 weeks):** Mediocre (`5.5`): `$60,000–$110,000` (net loss); Good (`7.5`): `$240,000–$420,000`; Hit (`8.8+`): `$600,000–$1,100,000`.

#### Scenario C — Established Technology Company (2025)
- **Setup:** 22–35+ staff across 3–4 specialized departments/teams (Programming, Design, Art/Mocap, Spatial Audio, Automated QA, R&D Lab, Management, PR), full 300+ tile studio campus, high-tier workstations, mocap rig, liquid-cooled build clusters, proprietary Tier-5 engine, digital + cross-platform console launches.
- **Starting Capital / Company Scale Baseline:** `$800,000–$2,000,000` cash reserve (with scaled credit capacity).
- **Typical Monthly Salaries:** `$5,200–$8,800` per specialist (`~$140,000–$240,000/mo` for 25–30 staff).
- **Office & Equipment Costs:** Full campus expansion & acoustic/glass partitions (`~$45,000–$90,000`), high-end rigs (`server_cluster`, `mocap_rig`, `sound_booth`, dual-screen desks: `~$60,000–$120,000`).
- **Monthly Operating Expenses:** Rent `~$6,000–$7,500` + High-Draw Power/Cloud/Software Seats/Equipment Maintenance `~$6,500–$11,000` + Payroll `~$185,000` = **`~$198,000–$205,000/mo`**.
- **Project Development Costs:** AA/AAA project (`$60,000–$180,000` budget + `$50,000` Tier-5 console devkits + `$25,000–$45,000` creator/showcase marketing campaigns) = **`~$135,000–$275,000` upfront**.
- **Expected Project Duration:** **8–12 months** (240–360 sim days) with 12–16 assigned specialists per flagship title.
- **Financial Risks:** `$200,000/mo` burn rate means a 3-month delay adds `$600,000` in payroll risk; aging workstations/clusters degrade team throughput and resale equity; over-staffing a single project triggers coordination losses rather than linear speedup.
- **Plausible Revenue Ranges (10 weeks):** Underperformer (`5.8`): `$450,000–$850,000` (heavy loss); Successful (`7.8`): `$1,800,000–$3,200,000`; Blockbuster (`9.0+`): `$4,500,000–$9,000,000+`.

#### Testing Scenarios via Existing Simulation & Developer God Mode
1. **Deterministic Headless Simulation Harness (Vitest):**
   - Run automated multi-year simulation tests (`tickSimulationDay` loops over 180–540 days) for Scenario A (1985), B (2000), and C (2025) asserting cash runway, monthly OpEx proportions, completion day ranges, break-even review thresholds, and zero bankruptcy under reasonable play.
2. **Interactive QA via `DevGodModePanel` & `godModeActions.ts`:**
   - Open an isolated `__dev_sandbox__` slot (`createFreshDevSandbox` / `cloneStateForDevSandbox`), set exact founding year (`devJumpToHistoricalYear(1985 | 2000 | 2025)`), seed starting cash (`devSetCash`), expand studio ring (`devExpandStudioRing`), spawn era-appropriate furniture & staff (`devSpawnFurnitureOnGrid`, `devHireInstantEmployee`), kick off projects (`devCreateTestProject` or UI creation), then advance 30/90/180/360 days (`devAdvanceDays`) while auditing `monthlyHistory` P&L and ledger integrity without polluting any normal player save.

---

### 11. Recommended Implementation Sequence

Keep each stage small, independently testable, and save-compatible:

1. **Stage 1 — Economic Model & Historical Price Foundation:**
   - Create `HistoricalEconomyProfile` index data + pure price-calculator module; route `calculateStudioRent`, `training`, `scouting`, `engines`, `research`, `marketing`, `construction`, and `catalog` display/charges through unified selectors (while calibrating Scenario A–C initial indices cleanly); split `'financing'` out of `'rent_utilities'` in ledger summaries; fix `summarizeMonthFromLedger` truncation risk and `constructionHistory.ts` `unlimitedMoney` guards.
2. **Stage 2 — Furniture, Equipment & Construction Balancing:**
   - Classify all 31 `FURNITURE_CATALOG` items (`economicClass`, `basePurchasePrice`, `usefulLifeMonths`, `powerDrawWatts`, `monthlyMaintenanceBase`), zero out unnecessary decor monthly upkeep, wire real `wallMaterial` costs into `buildWalledRoomFromRect`, add material salvage offset on floor/wall renovation and explicit demolition labor cost, and remove UI-hardcoded resale math (`BuildPanel.tsx`).
3. **Stage 3 — Salaries, Credit Scaling & Monthly Operating Expenses:**
   - Separate monthly OpEx breakdown into Payroll, Rent, Utilities (Electricity/Water/Internet), Maintenance/Software Licenses, and Loan Interest; introduce gradual annual/level-up salary progression; scale starting capital & studio credit limits sensibly with studio size/era.
4. **Stage 4 — Employee Productivity, Coordination & Project Progression:**
   - Wire `project.budget` (`spentBudget` tracking + quality/scope impact) into `stepProjectsDaily` & `computeProjectQualityScore`; implement sub-linear team efficiency + Brooks's Law coordination drag (mitigated by Managers + Meeting Rooms); implement proper publisher advance recoupment and clean `'publisher_advance'` accounting.
5. **Stage 5 — Equipment Condition, Depreciation & Resale:**
   - Add persisted `purchaseDay`, `purchasePrice`, `condition` fields (`SAVE_SCHEMA_VERSION` bump `3 -> 4` with safe legacy defaults); implement gentle condition wear, equipment tier/condition productivity coupling, refurbishment action, and age + condition + obsolescence resale calculation.
6. **Stage 6 — Insurance & Unexpected Events:**
   - Add optional `InsuranceState` policies, premiums in monthly OpEx, self-insured opt-out, and event/claim resolution hooks with ledger auditability.
7. **Stage 7 — Scenario Tuning & Final Balancing:**
   - Execute full multi-year Scenario A (1985), B (2000), and C (2025) simulations + manual God Mode playthroughs; tune constants and revenue elasticity curves against target P&L bands.

---

### 12. Required Tests

Future implementation stages must expand the Vitest suite (`src/simulation/__tests__/`) with deterministic tests protecting:

1. **Transaction Accuracy & Single-Record Guarantee:** Every paid action (build, paint, hire, train, scout, tech, engine, project kickoff, marketing, loan, sales, month-end) changes `finance.cash` by the exact transaction amount and appends **exactly one** matching `LedgerEntry` (`sum(ledger deltas) + initial` invariants).
2. **Failed Actions Never Charge:** Attempting any action with insufficient funds, invalid coordinates, occupied tiles, busy team, duplicate campaign, or exceeded credit limit returns an error with **identical `finance.cash`, `ledger.length`, and state**.
3. **Undo/Redo Never Duplicates Transactions:** Multi-step build/paint/furniture sequences followed by `undoConstructionAction` -> `redoConstructionAction` -> `undoConstructionAction` restore exact `cash`, `totalExpenses`, `totalRevenue`, `ledger` IDs, and respect `unlimitedMoney` without spurious bankruptcy.
4. **Monthly Operating Expenses:** Verify exact split between payroll, rent, utilities, maintenance/licenses, and loan interest; verify dev waivers only suppress intended categories; verify high-volume months (>400 daily events) do not lose month-end P&L totals due to ledger slice truncation.
5. **Historical Pricing vs Availability Isolation:** Verify 1985 vs 2000 vs 2025 prices return deterministic expected values through `getHistoricalPrice`, and toggling `devOverrides.bypassEraUnlocks` unlocks availability without breaking price calculation.
6. **Construction Costs:** Verify `buildWalledRoomFromRect` includes actual `wallMaterial` cost, skips already-built edges accurately, renovation credits old material cleanly, and demolition applies exact documented fee/refund rules.
7. **Furniture Purchase, Storage, Condition & Resale:** Verify stored `inventory` items incur `$0` upkeep and `$0` re-placement cost; verify resale decays with age/condition/obsolescence and respects the minimum scrap floor (`> 0`).
8. **Salary & Hiring Fee Processing:** Verify era-indexed hiring fees, promotion/era salary adjustments stay bounded, and firing immediately stops subsequent month payroll.
9. **Project Progression & Team Scaling:** Verify 10 assigned programmers are meaningfully sub-linear vs 2 programmers (coordination overhead), `project.budget` measurably impacts outcomes (`spentBudget` tracks cleanly), publisher advances recoup properly against royalties before net payout, and all 7 stages complete cleanly.
10. **Save/Load & Legacy Migrations:** Verify v1, v2, v3 legacy saves load cleanly into v4+ with valid defaulted equipment condition, prices, room IDs, entity ID counter sync (`syncAllIdCountersFromState`), and sandbox isolation (`__dev_sandbox__`).
11. **Numerical Edge Cases:** Zero/negative cash, `$0` transactions (must not emit empty ledger entries), `NaN`/fractional rounding (`Math.round` consistency), maxed credit line, `0` staff, `0` rooms, `unlimitedMoney` combined with loans and undo/redo.

---

### 13. Exact Files That Would Need Changes (In Subsequent Stages)

- **Types & Schemas:**
  - `src/types/economy.ts`, `src/types/office.ts`, `src/types/project.ts`, `src/types/employee.ts`, `src/types/history.ts`, `src/types/save.ts`
- **Data & Configuration:**
  - `src/data/pricingConfig.ts`, *(new)* `src/data/economyIndex.ts`, `src/data/furniture.ts`, `src/data/eras.ts`, `src/data/platforms.ts`, `src/data/genres.ts`, `src/data/technologies.ts`, `src/data/names.ts`
- **Simulation Core:**
  - *(new)* `src/simulation/economy/valuationSystem.ts`
  - `src/simulation/economy/financeSystem.ts`
  - `src/simulation/office/gridSystem.ts`
  - `src/simulation/office/constructionHistory.ts`
  - `src/simulation/employees/employeeSystem.ts`
  - `src/simulation/projects/projectSystem.ts`
  - `src/simulation/market/marketSystem.ts`
  - `src/simulation/history/eraSystem.ts`
  - `src/simulation/engine/gameEngine.ts`
  - `src/simulation/dev/godModeActions.ts`
- **Save / Migration:**
  - `src/save/indexedDb.ts`
- **UI Presentation (Read-Only Display Wiring — Zero Simulation Logic):**
  - `src/screens/TitleScreen.tsx`, `src/components/panels/BuildPanel.tsx`, `src/components/panels/FinancePanel.tsx`, `src/components/panels/ProjectsPanel.tsx`, `src/components/panels/StaffPanel.tsx`, `src/components/panels/ResearchPanel.tsx`, `src/components/modals/InspectorCard.tsx`, `src/components/modals/ReleaseModal.tsx`
- **Tests:**
  - `src/simulation/__tests__/phase3.test.ts` and new dedicated economic/progression unit & scenario tests under `src/simulation/__tests__/`

---

### 14. Questions or Decisions Requiring Architectural Approval

1. **Nominal Historical Scaling vs Year-2000 Constant Purchasing Power for UI Display:**
   - Should prices displayed to the player escalate in **historical nominal USD** across decades (`1980 -> 2025`, e.g., starter programmer `$1,680/mo` in 1980 vs `$5,700/mo` in 2025) so playing from 1980 to 2025 visibly feels like economic growth and inflation—or should prices remain partially normalized? *(Recommendation: Authentic nominal historical USD driven by domain indices, paired with gradual wage/credit-limit growth).*
2. **Existing Employee Salary Growth Across Eras:**
   - When a studio transitions from 1989 into 1995 and 2010, should existing employees receive automatic annual/era **cost-of-living raises** (e.g., capped at `+5%–8%/year` plus `+8%` on level-up), or negotiate raises only on level-up/morale checks?
3. **Publisher Advance Accounting & Recoupment Rule:**
   - Should publisher advances be tracked as a recoupable `advanceRemaining` liability (booked under a dedicated `'publisher_advance'` category, where net sales first pay back the advance before player royalties start, or split 50/50 until recouped), rather than counting immediately as `'game_sales'` revenue at kickoff?
4. **Role of `project.budget` Slider (`$2,000–$40,000`):**
   - Should `project.budget` represent discretionary **production quality / contractor & asset allocation** (increasing quality ceiling and daily polish/content output up to diminishing returns, while drawing down `spentBudget` over development or upfront), or be converted into explicit project scope tiers (Indie / Mid-Tier / AA / AAA)?
5. **Monthly Operating Expense Granularity in P&L UI:**
   - Does `MonthlyFinancialSummary` want separate visible columns/rows for **Utilities** (power/water/internet) and **Maintenance / Licenses**, or keep a clean 3–4 bucket UI summary with an expandable monthly OpEx breakdown tooltip/drawer in `FinancePanel.tsx`?
6. **Equipment Refurbishment UX vs Automatic Replacement:**
   - When equipment condition drops (`< 60%`), should players have a manual **"Service / Refurbish"** action (plus optional **"Auto-Maintain Studio"** policy toggle) so large late-game studios don't face tedious one-by-one desk clicking?
7. **Ledger Retention vs Monthly Accumulation:**
   - Because capping `finance.ledger` at `400` entries can drop older transactions within a single busy month before `summarizeMonthFromLedger` runs, do you approve tracking an **in-month running accumulator** (or expanding/archiving closed-month entries separately) so P&L summaries are mathematically exact regardless of transaction volume?

