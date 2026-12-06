# Task 002 — Stage 2: Catalog & Construction Price Calibration (Summary)

## 1. Stage 2 Implementation Summary
Connected Stage 1's Year-2000 economic indices (`src/data/economyIndex.ts`) and valuation helpers (`src/simulation/economy/valuationSystem.ts`) to all furniture, static decor, floor materials, wall materials, structure construction, and studio floor expansion tiles across simulation actions, month-end operating upkeep, walled-room previews, and construction/inspector UI.

All Stage 1 invariants (`CurrentMonthAccumulator`, OpEx/CapEx separation, `facilityAsset` accounting, publisher advance write-offs, `SAVE_SCHEMA_VERSION = 3`, and `unlimitedMoney` undo/redo safeguards) remain intact.

## 2. Exact Files Created or Modified
### Created
- `src/simulation/economy/catalogPricing.ts`
- `src/simulation/__tests__/stage2CatalogPricing.test.ts`

### Modified
- `src/types/office.ts` (added `priceDomain: 'hardware' | 'property'` to `FurnitureCatalogItem`)
- `src/data/furniture.ts` (assigned `priceDomain` per item and set `monthlyUpkeep: 0` on all 9 static decor items)
- `src/simulation/economy/financeSystem.ts` (switched furniture upkeep calculation to `getFurnitureMonthlyUpkeep(type, year)` and passed `closingYear` in `processMonthEndFinances`)
- `src/simulation/office/gridSystem.ts` (calibrated `previewWalledRoom` and `buildWalledRoomFromRect` using `getStructureBuildPrice(..., year)`)
- `src/simulation/engine/gameEngine.ts` (routed structure, floor, wall finish, expansion tile, furniture purchase, furniture resale, and room-wide flooring/wall actions through centralized `catalogPricing` helpers)
- `src/components/panels/BuildPanel.tsx` (displayed year-calibrated furniture, inventory resale, floor, wall, structure, and expansion prices using `catalogPricing` helpers)
- `src/components/modals/InspectorCard.tsx` (displayed year-calibrated furniture upkeep and resale refund)
- `src/canvas/OfficeCanvas.tsx` (passed `gs.date.year` / `gameState.date.year` into `previewWalledRoom`)
- `src/components/panels/FinancePanel.tsx` (passed `gameState.date.year` into `calculateMonthlyOperatingEstimate`)
- `src/simulation/__tests__/phase2.test.ts` (updated expected upkeep and resale assertions to Stage 2 calibrated values)
- `src/simulation/__tests__/stage1Economy.test.ts` (updated expected construction costBasis assertions to Stage 2 calibrated values)

## 3. Price-Calibration Method
- Each catalog item's existing nominal `cost` (and `PRICING_CONFIG.construction.*` 1980 base values for walls, doors, windows, and expansion tiles) is treated as its launch-year (`availableYear`) price.
- On module initialization in `src/simulation/economy/catalogPricing.ts`, immutable lookup maps precompute Year-2000 base anchors via `backProjectBaseCost2000` without mutating `FURNITURE_CATALOG`, `FLOOR_CATALOG`, or `WALL_CATALOG` or altering `availableYear` unlock dates.
- Runtime queries compute nominal USD prices for the current simulation year via `calculateNominalPrice` with `cleanRoundPrice`, ensuring idempotent calculations without compounding inflation:
  - `'hardware'` domain: powered workstations and operational equipment (17 items).
  - `'property'` domain: non-electronic furnishings/fixtures (`exec_desk`, `reception_desk`, `lounge_sofa`, `meeting_table`, `drafting_table`), all 9 `'decor'` items, `FLOOR_CATALOG`, `WALL_CATALOG`, `wall`, `door`, `window`, and `expansion` tiles.
  - `'maintenance'` domain (`0.60 * property + 0.40 * hardware`): monthly furniture upkeep for powered workstations and operational equipment, replacing `era.operatingCostMultiplier` for furniture upkeep.

## 4. Calibrated Price Examples Across Years (USD)
| Item / Action | Domain | 1980 | 2000 | 2015 | 2025 | 2030 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `dev_desk` purchase | `hardware` | $800 | $570 | $510 | $540 | $540 |
| `dev_desk` monthly upkeep | `maintenance` | $35 | $40 | $50 | $60 | $65 |
| `exec_desk` purchase | `property` | $1,600 | $3,075 | $4,625 | $6,000 | $6,700 |
| `potted_plant` purchase | `property` | $240 | $460 | $690 | $900 | $1,000 |
| `potted_plant` monthly upkeep | `maintenance` | $0 | $0 | $0 | $0 | $0 |
| `server_rack` purchase *(1990 launch)* | `hardware` | $2,750 | $1,975 | $1,775 | $1,850 | $1,850 |
| `server_rack` monthly upkeep | `maintenance` | $85 | $100 | $120 | $150 | $160 |
| `carpet` floor tile | `property` | $40 | $75 | $120 | $150 | $170 |
| `drywall` finish | `property` | $15 | $30 | $45 | $55 | $65 |
| Build Wall (`wall`) | `property` | $120 | $230 | $350 | $450 | $500 |
| Place Door (`door`) | `property` | $220 | $420 | $630 | $820 | $920 |
| Place Window (`window`) | `property` | $260 | $500 | $750 | $980 | $1,075 |
| Expand Floor Tile (`expansion`) | `property` | $180 | $350 | $520 | $670 | $750 |

## 5. Static Decor Upkeep Changes
All 9 non-powered `'decor'` items in `src/data/furniture.ts` now have `monthlyUpkeep: 0` (and `getFurnitureMonthlyUpkeep` enforces `$0` across all years):
- `filing_cabinet` (was `$5`)
- `bookshelf` (was `$5`)
- `floor_lamp` (was `$8`)
- `game_poster` (was `$4`)
- `whiteboard_wall` (was `$8`)
- `ergo_chair` (was `$10`)
- `potted_plant` (was `$8`)
- `trophy_case` (was `$6`)
- `studio_banner` (was `$5`)

Purchase pricing, 60% resale refunds, furniture inventory storage/retrieval, and room/comfort/morale bonuses are preserved. All 22 powered `'workstation'` (9) and operational `'facility'` (13) items retain `'maintenance'`-indexed upkeep.

## 6. Construction & Demolition Accounting Behavior
- **Construction & Materials**: `actionBuildStructure`, `actionPaintFloor`, `actionExpandTile`, `actionSetWallMaterial`, `actionBuildWalledRoom`, `actionApplyFloorToRoom`, and `actionApplyWallMaterialToRoom` charge exact year-calibrated `'property'` prices matching `BuildPanel` and `OfficeCanvas` (`previewWalledRoom`) previews. Construction spending continues to record `-cost` under `'construction'` (CapEx) and update `facilityAsset.costBasis` / `netBookValue` when not in `unlimitedMoney` mode.
- **Demolition & Missing Salvage Rule**: `Clear Structure` (`structure === 'none'`) removes wall/door/window tiles cleanly at `$0` cost and `$0` refund, producing zero cash, revenue, or `facilityAsset` mutation and remaining money-neutral across repeated demolish/undo/redo cycles.
- **Missing Decision Reported**: Neither `docs/last-answer.md`, `docs/PROJECT_VISION_AND_ROADMAP.md`, `docs/TYCOON SOFT`, `README.md`, nor `ARCHITECTURE.md` defines a construction demolition salvage rate or salvage accounting rule. Per Stage 2 stop/guardrail instructions, no salvage rate or refund accounting was invented.

## 7. Verification Results
- `npm test` (`vitest run`): **Passed** (`8` test files, `55/55` tests passed, including `stage2CatalogPricing.test.ts` `6/6` and `stage1Economy.test.ts` `8/8`).
- `npm run lint` (`tsc --noEmit`): **Passed** (exit `0`).
- `npm run build` (`vite build`): **Passed** (exit `0`, `dist/` bundle generated cleanly).

## 8. Save Compatibility & Git Status
- **Save Compatibility**: `SAVE_SCHEMA_VERSION` remains `3`; existing saves load cleanly without migration breaks because catalog base prices are non-mutating and nominal prices are derived from `state.date.year`.
- **Git Status / Commit SHA**: `/app/applet` has no `.git` directory (`fatal: not a git repository`), so no branch commit or push to GitHub was performed from this workspace; all changes remain local to `/app/applet`.

## 9. Deferred Decisions / Out of Scope
- Demolition salvage refund rate and disposal/write-down accounting rule (awaiting explicit design decision before adding any salvage refund).
- Stage 3+ features remain untouched: studio rent (`calculateStudioRent` / `era.operatingCostMultiplier`), salaries, utilities, software, internet costs, project budgets, publisher waterfall, depreciation, condition decay, refurbishment, insurance, and productivity/bonus balancing.
