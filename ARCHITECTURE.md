# Studio Tycoon — Architecture & Development Notes

## Module Separation

- `src/types/`: Pure TypeScript domain contracts (time, historical data, office grid, employees, projects, economy, market, versioned saves).
- `src/data/`: Data-driven catalogs for historical eras (`eras.ts`), platforms (`platforms.ts`), research technologies (`technologies.ts`), genres & features (`genres.ts`), furniture & rooms (`furniture.ts`), and procedural names/competitors (`names.ts`).
- `src/simulation/`: Headless, framework-agnostic simulation engine (`time/clock.ts`, `history/eraSystem.ts`, `office/gridSystem.ts`, `employees/employeeSystem.ts`, `projects/projectSystem.ts`, `market/marketSystem.ts`, `economy/financeSystem.ts`, `engine/gameEngine.ts`).
- `src/save/`: Versioned IndexedDB persistence (`indexedDb.ts`) with schema validation and automatic v1 → v2 save migration.
- `src/canvas/`: Crisp nearest-neighbor Canvas 2D pixel-art renderer (`sprites/pixelSprites.ts`), pure camera pan/zoom helpers (`camera.ts`), and responsive touch/mouse/keyboard viewport (`OfficeCanvas.tsx`).
- `src/screens/` & `src/components/`: Contrasting high-contrast management panels, modals, and mobile-first responsive HUD.

## Milestone 2 Status (Implemented & Verified)

- **Responsive Interface & Camera Navigation**: Mobile-first portrait and landscape layouts (`360px` through desktop `1920px+`), scrollable company creation with keyboard-aware `scrollIntoView`, horizontal scroll bars for dense tables/tabs, non-overlapping inspector/toasts, and responsive zoom/pan clamping (`ResizeObserver`, pinch-zoom, pointer drag, Arrow/WASD pan).
- **Multiple Teams & Specializations**: Dedicated development teams (`DevTeam`) with leaders, pace modes (`sustainable`, `focused`, `crunch`), incompatible task assignment guards, 17 `EmployeeSpecialization` tracks, and `evaluateTeamForProject` skill-gap & synergy evaluation.
- **Room & Equipment Synergies**: Multi-factor equipment/flooring/window synergies across all 10 room types plus overcrowding (`<2.6` tiles/desk) and department mismatch penalties.
- **Competitor AI, Research & Publishing**: Active competitor projects, R&D progression, hiring/restructuring, rivalry sales pressure, all 9 tech categories with proprietary engine upgrades, distribution channels, and publisher advance/royalty agreements.
- **IndexedDB Schema v2**: Backward-compatible v1 → v2 migration (`migrateSaveState`) preserving legacy companies, staff, projects, and markets.

## Planned Next Milestones

- **Milestone 3**: Scripted industry milestone events, genre hybrid mastery unlocks, and expanded studio milestones.
- **Milestone 4**: Multiple studio floors/offices, franchises & sequels, remasters, and hardware manufacturing.
