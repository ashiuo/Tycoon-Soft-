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

### Currently Implemented (Phases 0–2)
- Company creation & multi-slot IndexedDB persistence (`SAVE_SCHEMA_VERSION = 3`, `DB_VERSION = 1`)
- Responsive desktop, tablet portrait, and mobile portrait interfaces + office camera pan/zoom
- Persistent company furniture inventory (`Store` without refund/upkeep, free `Retrieve` preserving IDs, and `Sell` at 60% resale)
- Drag-to-draw room zones and walled room construction with live preview, room resizing/renaming/retyping, non-rectangular tile edits, and expanded historical flooring, wall finishes, and decor
- Session-bounded construction Undo/Redo (`Ctrl+Z` / `Ctrl+Y`) reversing/reapplying layout and exact financial ledger entries without duplicate transactions
- 10 room types with equipment/layout/daylight synergies & penalties, BFS employee pathfinding
- Multi-team production, employee specializations, incompatible task guards, research tree (9 categories), proprietary engine building/upgrading
- Publishing models, distribution channels, active competitor R&D/launches, and monthly financial P&L ledger

### Planned Phases
- **Phase 3 (Visual Refinement)**: Expanded pixel-art furniture/material sprites, activity-driven employee animations, and optional reduced-motion-aware contextual pixel particles.
- **Phase 4 (Deeper Studio Operations)**: Contract work, genre/feature mastery depth, expanded publishing contracts, and industry milestone events.
- **Phase 5 (Hardware)**: Modular console, handheld, PC, CPU/GPU, and peripheral R&D, component bills of materials, prototyping, and manufacturing.
- **Phase 6 (Online Infrastructure)**: Server ownership/rental, bandwidth/latency/uptime simulation, multiplayer/MMO operations, and live services.
- **Phase 7 (Multi-Division Company)**: Interconnected game, hardware, publishing, and server divisions.
