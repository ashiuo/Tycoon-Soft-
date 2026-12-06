# Studio Tycoon — Architecture Reference

This document reflects the actual implemented codebase architecture.

## Directory & Layer Separation

- `src/types/`: Pure TypeScript domain contracts (`time.ts`, `history.ts`, `office.ts`, `employee.ts`, `project.ts`, `economy.ts`, `market.ts`, `save.ts`, `dev.ts`, barrel `index.ts`).
- `src/data/`: Historical & gameplay catalogs:
  - `pricingConfig.ts`: Centralized economic pricing constants and formula helpers (`PRICING_CONFIG`, `calculateFurnitureResaleValue`, `getProprietaryEngineBuildCost`, `calculateStudioMonthlyRent`, etc.) separated from historical availability dates.
  - `eras.ts`: `HISTORICAL_ERAS`, `MARKETING_CHANNELS`, `DISTRIBUTION_CHANNELS`, `PUBLISHER_OFFERS`.
  - `platforms.ts`: Historical computers, consoles, handhelds, and mobile platforms (`techTier`, `releaseYear`, `retireYear`, `genreAffinities`).
  - `technologies.ts`: 28 technologies across all 9 `TechCategory` disciplines with `techTier` and prerequisites.
  - `genres.ts`: `GENRES`, `TARGET_AUDIENCES`, `GAME_FEATURES`, `LICENSED_ENGINES`.
  - `furniture.ts`: `FURNITURE_CATALOG` (31 era-gated items), `FLOOR_CATALOG` (10 interior floor finishes), `WALL_CATALOG` (5 wall finishes), `ROOM_TYPES_CLEAN`, construction tile costs linked to `PRICING_CONFIG`.
  - `names.ts`: Procedural employee names, `PROFESSION_META`, `SPECIALIZATION_META` (17 tracks), `TRAIT_META`, `COMPETITOR_SEEDS`.
- `src/simulation/`: Headless, deterministic simulation modules:
  - `time/clock.ts`: 30-day months, 12-month years, week/month/year boundary flags.
  - `history/eraSystem.ts`: Year-, reputation-, and optional `bypassEra`-filtered queries for platforms, techs, features, furniture, floors, wall finishes, engines, distribution channels, and publisher offers.
  - `office/gridSystem.ts`: 22×16 `OfficeGrid`, structure/floor/wall-finish/room/furniture placement, persistent furniture `inventory` (`Store` / `Retrieve` / `Sell`), explicit `OfficeRoom` creation/validation/resizing/editing, BFS pathfinding (`findWalkablePath`), multi-factor `computeRoomQuality` across 10 room types, and `syncFurnitureIdCounter`/`syncRoomIdCounter`.
  - `office/constructionHistory.ts`: Bounded session-only construction Undo/Redo (`MAX_CONSTRUCTION_HISTORY = 40`) reversing/reapplying layout snapshots, employee desk assignments, and exact financial `LedgerEntry` records without duplicating transactions.
  - `employees/employeeSystem.ts`: Candidate generation, hiring/desk matching, `calculateEmployeeProductivity`, daily fatigue/morale/XP/specialization stepping, meeting-table syncs, smooth animation interpolation, and `syncEmployeeIdCounter`.
  - `projects/projectSystem.ts`: 7-stage `GameProject` lifecycle, `evaluateTeamForProject`, quality/bug computation, critic reviews, and `syncProjectIdCounter`.
  - `market/marketSystem.ts`: Weekly unit sales (review curve, trend demand, price elasticity, distribution/publisher reach & cuts, `getCompetitorPressureMultiplier`), active competitor project & R&D simulation, and `syncMarketEventIdCounter`.
  - `economy/financeSystem.ts`: Immutable ledger transactions (`recordTransaction`), monthly operating cost estimates, P&L closing (`processMonthEndFinances`), studio credit line, and `syncTransactionIdCounter`.
  - `dev/godModeActions.ts`: Pure developer testing actions, overrides (`unlimitedMoney`, `bypassEraUnlocks`, expense waivers), and sandbox cloning (`__dev_test_sandbox__`).
  - `engine/gameEngine.ts`: Top-level state factory (`createNewGameState`), daily tick orchestrator (`tickSimulationDay`), and validated player actions (construction, inventory, room drawing/editing, staff, multi-team task assignment, projects, research, engines, loans).
- `src/save/indexedDb.ts`: Local browser persistence using IndexedDB (`studio_tycoon_db`) with sandbox slot filtering (`__dev_test_sandbox__`) and save sanitization so normal player saves never persist `devOverrides`.
- `src/canvas/`: Nearest-neighbor Canvas 2D sprite renderer (`sprites/pixelSprites.ts`), pure role-driven pose/facing animator (`effects/employeeAnimator.ts`), capped contextual pixel particle & ambient lighting engine (`effects/particleSystem.ts`), pure camera pan/zoom helpers (`camera.ts`), and interactive `OfficeCanvas.tsx`.
- `src/screens/` & `src/components/`: `TitleScreen.tsx`, `GameWorkspace.tsx`, management drawer panels (`BuildPanel`, `StaffPanel`, `ProjectsPanel`, `ResearchPanel`, `MarketPanel`, `FinancePanel`, `GamesCatalogPanel`, isolated `DevGodModePanel`), and modals (`InspectorCard`, `ReleaseModal`, `SaveLoadModal`).

## IndexedDB Persistence & Versioning (`src/save/indexedDb.ts`)

Two distinct version numbers are maintained deliberately:

- **`DB_VERSION` (`1`)**: Physical IndexedDB database/object-store schema version (`studio_tycoon_db`, object store `saves` keyed by `slotId`). Changes only if IndexedDB stores or indexes change.
- **`SAVE_SCHEMA_VERSION` (`3`)**: Application-level `GameState` payload schema version. Changes when gameplay fields are added or restructured (`v3` adds `office.inventory`, explicit `office.rooms`, and per-tile `wallMaterial`/`roomId`). Note: construction Undo/Redo history is intentionally session-only and not persisted across page reloads, and `devOverrides` are stripped automatically from all non-sandbox player save slots.

`loadGameFromSlot` validates saved records (`version >= 1 && version <= SAVE_SCHEMA_VERSION`), upgrades older records non-destructively via `migrateSaveState`, and calls `syncAllIdCountersFromState` so entity IDs generated after reloading from disk never collide with existing placed, stored, or active records.

## Testing & Quality Gates

- `src/simulation/__tests__/simulation.test.ts`: Core historical rules, financial ledger/P&L, employee productivity & breaks, pathfinding, project scoring/sales, and full loop save/load roundtrip.
- `src/simulation/__tests__/milestone2.test.ts`: `v1 -> v3` save migration, concurrent multi-team production & incompatible task guards, specializations/crunch, room synergies & penalties, competitor AI rivalry, 9-category research/engine upgrades, and publishing models.
- `src/canvas/__tests__/cameraAndResponsive.test.ts`: Camera centering/clamping across 5 target viewports and responsive layout anti-regression guards.
- `src/simulation/__tests__/phase0.test.ts`: Post-load ID collision prevention, defensive save normalization, and edge-case financial loan repayment checks.
- `src/simulation/__tests__/phase2.test.ts`: Persistent furniture inventory (`Store` / `Retrieve` / `Sell`), room construction/validation/resizing/editing, era-gated floors & wall materials, `v2 -> v3` save migration, and bounded construction Undo/Redo without ledger duplication.
- `src/simulation/__tests__/phase3.test.ts`: Centralized `PRICING_CONFIG` consistency, expanded era-gated furniture catalog, isolated Developer God Mode & sandbox save protection, pure activity-driven employee pose resolution, and reduced-motion-safe pixel particle caps.
