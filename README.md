# Studio Tycoon

An original browser-based, pixel-art video game development company management simulation spanning the history of interactive entertainment from 1980 onward.

## Core Gameplay

- **Historical Sandbox**: Found a studio in any starting year (1980–2025+) with era-specific platforms, technologies, features, marketing channels, salary/rent scaling, and workstation visuals.
- **Pixel-Art Office Simulation**: Construct walls, doors, windows, flooring, and zoned rooms across 10 room types; place, rotate, move, and sell furniture; expand interior floor space; and watch animated employees pathfind between desks, meeting tables, and coffee lounges.
- **Multi-Team & Staff Management**: Recruit specialists across 9 professions and 17 specializations, organize multiple concurrent development teams with custom work paces (`sustainable`, `focused`, `crunch`), train skills, and monitor morale and fatigue.
- **7-Stage Game Production**: Concept, Pre-production, Core Development, Content Production, Testing, Polishing, and Release Preparation with live team synergy/skill-gap analysis, QA bug resolution, marketing campaigns, distribution channels, publisher deals, critic reviews, and weekly sales curves.
- **R&D & Proprietary Engines**: Research technologies across 9 disciplines, assign dedicated research teams, and build or upgrade proprietary multi-tier engines.
- **Finance & Competition**: Double-entry transaction ledger, monthly P&L reports, studio credit lines, and active rival studios shipping titles, advancing R&D, and exerting market pressure.

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4
- **Rendering**: HTML5 Canvas 2D pixel-art sprite engine with nearest-neighbor scaling
- **Build & Tooling**: Vite 8, Vitest, `tsc --noEmit`
- **Persistence**: Client-side IndexedDB (`studio_tycoon_db`) with schema validation and automatic `v1/v2 -> v3` save migration

## Installation & Commands

```bash
npm install
```

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview built production app |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm test` | Run automated Vitest test suite (`vitest run`) |

## Implemented vs Planned Systems

### Currently Implemented (Phases 0–3)
- Company creation & multi-slot IndexedDB persistence (`SAVE_SCHEMA_VERSION = 3`, `DB_VERSION = 1`)
- Responsive desktop, tablet portrait, and mobile portrait interfaces + office camera pan/zoom
- Crisp pixel-art workspace UI (`Silkscreen` + `Plus Jakarta Sans` + `JetBrains Mono`) with tactile stepped pixel borders and reduced-motion-safe player display settings
- Persistent company furniture inventory (`Store` without refund/upkeep, free `Retrieve` preserving IDs, and `Sell` at 60% resale)
- Drag-to-draw room zones and walled room construction with live preview, room resizing/renaming/retyping, non-rectangular tile edits, and 31 era-gated pixel furniture sprites, 10 floor materials, and 5 wall finishes
- Session-bounded construction Undo/Redo (`Ctrl+Z` / `Ctrl+Y`) reversing/reapplying layout and exact financial ledger entries without duplicate transactions
- 10 room types with equipment/layout/daylight synergies & penalties, BFS employee pathfinding, role-specific pixel animations, ambient monitor/lamp/server glow, and scalable pixel particles
- Multi-team production, employee specializations, incompatible task guards, research tree (9 categories), proprietary engine building/upgrading
- Publishing models, distribution channels, active competitor R&D/launches, centralized `pricingConfig.ts`, and monthly financial P&L ledger
- Opt-in **Developer God Mode** isolated onto a disposable sandbox slot (`__dev_test_sandbox__`) with save protection and real state/FPS diagnostics

### Planned Phases
- **Phase 4 (Deeper Studio Operations & Economy Balancing)**: Dedicated price-balancing pass built on `pricingConfig.ts`, contract work, genre/feature mastery depth, expanded publishing contracts, and industry milestone events.
- **Phase 5 (Hardware)**: Modular console, handheld, PC, CPU/GPU, and peripheral R&D, component bills of materials, prototyping, and manufacturing.
- **Phase 6 (Online Infrastructure)**: Server ownership/rental, bandwidth/latency/uptime simulation, multiplayer/MMO operations, and live services.
- **Phase 7 (Multi-Division Company)**: Interconnected game, hardware, publishing, and server divisions.
