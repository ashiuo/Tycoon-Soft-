# Studio Tycoon — Product Vision and Phased Roadmap

## Long-Term Product Vision

Studio Tycoon is an open-ended business and technology-industry management simulation starting in 1980 or later. Companies begin as small independent game studios and expand without arbitrary size or technological ceilings across decades of industry evolution—from 8-bit microcomputers to 3D consoles, broadband online worlds, mobile marketplaces, proprietary hardware ecosystems, and interconnected technology divisions.

## Implementation Status Overview

| Area | Status | Notes |
| --- | --- | --- |
| Historical sandbox (1980–2025+) | Implemented | Data-driven eras, platforms, tech tree, features, marketing |
| Responsive UI & camera navigation | Implemented | Verified at Desktop `1920x1080`, Laptop `1366x768`, Tablet `768x1024`, Mobile `390x844`, `360x800` |
| Multi-team & specializations | Implemented | Concurrent teams, incompatible task prevention, 17 specializations |
| Room synergies & penalties | Implemented | All 10 room types, overcrowding, mismatch penalties |
| IndexedDB saves & v1/v2->v3 migration | Implemented | Non-destructive validation, ID counter synchronization across active & stored items |
| Furniture inventory (Store/Retrieve) | Implemented | Store without refund/upkeep, free Retrieve preserving IDs, 60% resale |
| Drag room drawing & undo/redo | Implemented | Drag room zones & walled rooms, room editing/resizing, 40-step Undo/Redo, 5 wall & 10 floor materials |
| Expanded animations & particles | Implemented | Role-specific poses, lighting indicators, capped reduced-motion pixel particles |
| Developer God Mode & sandbox | Implemented | Opt-in dev panel, isolated `__dev_test_sandbox__`, real diagnostics |
| Economy price architecture | Implemented | Centralized `pricingConfig.ts` without changing baseline economic values |
| Hardware R&D & manufacturing | Planned (Phase 5) | Long-term modular BOM & prototyping system |
| Servers & online live services | Planned (Phase 6) | Server rental/ownership, outages, MMO/live-ops |
| Multi-division enterprise | Planned (Phase 7) | Cross-division economics & external publishing |

## Staged Development Roadmap

### Phase 0 — Foundation and Reliability (Completed)
- Codebase audit, autosave & ID sequence bug fixes, documentation baseline (`README.md`, `ARCHITECTURE.md`, vision/agent guides), save-format review, and reliability test gates.

### Phase 1 — Responsive Usability (Completed)
- Mobile portrait and tablet first-class layouts, accessible forms with keyboard scroll-into-view, non-clipping drawers and horizontal tab bars, responsive camera centering/pan clamping.

### Phase 2 — Office Construction (Completed)
- **Furniture Inventory**: Separate `Store` (keeps ownership, waives upkeep, clears employee desk cleanly), `Retrieve` (zero repurchase cost, preserves ID), and `Sell` actions persisted in save state (`SAVE_SCHEMA_VERSION = 3`).
- **Room Drawing & Editing**: Drag-to-draw rectangular preview for room zones and walled rooms, room resizing/editing, wall/door validation, stable room identity, safe furniture/staff checks.
- **Construction History (Undo / Redo)**: Bounded 40-step session history reversing/reapplying both world tiles/furniture and exact financial ledger entries without duplicating transactions or orphaning assignments.
- **Expanded Materials & Decor**: Additional historical floors (10 interior materials), 5 wall finishes, and 10 new era-gated furniture/decor items.

### Phase 3 — Visual Upgrade + Developer God Mode (Completed)
- **Pixel-Art UI & Expanded Furniture**: `Silkscreen` pixel display accent + tactile stepped pixel panels, 8 new era-gated furniture pieces (31 total), and era-aware sprite/material previewer.
- **Activity-Driven Employee Animations & Particles**: Pure visual pose/facing derivation (`employeeAnimator.ts`), ambient lamp/monitor/server LED glow, and capped reduced-motion-safe pixel particles (`particleSystem.ts`).
- **Developer God Mode & Save Isolation**: Disabled-by-default developer testing console isolated onto `__dev_test_sandbox__`, live save auto-save protection, and real state/FPS diagnostics.
- **Pricing Centralization**: `src/data/pricingConfig.ts` centralizing construction, salary/staff, operating, research, and engine build pricing formulas for future balancing.

### Phase 4 — Deeper Studio Operations & Price Balancing (Next)
- Contract gigs, richer publisher/distribution negotiations, competitor studio counter-programming, and milestone industry events.

### Phase 5 — Hardware Development and Manufacturing
- Modular product definitions and bills of materials (consoles, handhelds, PCs, CPUs, GPUs, controllers, VR) with technical tradeoffs, prototypes, revisions, manufacturing runs, inventory, and after-sales support.

### Phase 6 — Servers, Online Infrastructure, and Live Services
- Owned/rented server clusters modeling regional capacity, latency, bandwidth, uptime, outages, and ongoing live-ops costs for multiplayer, MMO, and mobile titles.

### Phase 7 — Multi-Division Company
- Interconnected game, hardware, publishing, online infrastructure, and R&D divisions sharing internal licensing, hosting, and manufacturing economics.
