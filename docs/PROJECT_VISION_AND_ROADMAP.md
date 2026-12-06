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
| IndexedDB saves & v1->v2 migration | Implemented | Non-destructive validation, ID counter synchronization on load |
| Furniture inventory (Store/Retrieve) | Planned (Phase 2) | Currently purchase, move, rotate, sell |
| Drag room drawing & undo/redo | Planned (Phase 2) | Currently tile-by-tile room painting |
| Expanded animations & particles | Planned (Phase 3) | Basic walking/working/resting sprites & bubbles implemented |
| Hardware R&D & manufacturing | Planned (Phase 5) | Long-term modular BOM & prototyping system |
| Servers & online live services | Planned (Phase 6) | Server rental/ownership, outages, MMO/live-ops |
| Multi-division enterprise | Planned (Phase 7) | Cross-division economics & external publishing |

## Staged Development Roadmap

### Phase 0 — Foundation and Reliability (Current)
- Codebase audit, autosave & ID sequence bug fixes, documentation baseline (`README.md`, `ARCHITECTURE.md`, vision/agent guides), save-format review, and reliability test gates.

### Phase 1 — Responsive Usability (Completed Baseline, Ongoing Verification)
- Mobile portrait and tablet first-class layouts, accessible forms with keyboard scroll-into-view, non-clipping drawers and horizontal tab bars, responsive camera centering/pan clamping.

### Phase 2 — Office Construction
- **Furniture Inventory**: Separate `Store` (keeps ownership, waives upkeep, clears employee desk cleanly), `Retrieve` (zero repurchase cost), and `Sell` actions persisted in save state.
- **Room Drawing & Editing**: Drag-to-draw rectangular preview, room resizing/editing, wall/door validation, stable room identity, safe furniture/staff checks.
- **Construction History (Undo / Redo)**: Bounded command history reversing/reapplying both world tiles/furniture and exact financial ledger entries without corrupting cash or orphaned assignments.
- **Expanded Materials & Decor**: Additional historical floors, walls, finishes, and era-gated props.

### Phase 3 — Visual Refinement
- Crisp pixel-art asset expansion, richer activity-driven employee animations (typing, drawing, sound mixing, testing, conversations, celebrations, fatigue), and restrained, performance-conscious, reduced-motion-safe pixel particles decoupled from simulation logic.

### Phase 4 — Deeper Studio Operations
- Contract gigs, richer publisher/distribution negotiations, competitor studio counter-programming, and milestone industry events.

### Phase 5 — Hardware Development and Manufacturing
- Modular product definitions and bills of materials (consoles, handhelds, PCs, CPUs, GPUs, controllers, VR) with technical tradeoffs, prototypes, revisions, manufacturing runs, inventory, and after-sales support.

### Phase 6 — Servers, Online Infrastructure, and Live Services
- Owned/rented server clusters modeling regional capacity, latency, bandwidth, uptime, outages, and ongoing live-ops costs for multiplayer, MMO, and mobile titles.

### Phase 7 — Multi-Division Company
- Interconnected game, hardware, publishing, online infrastructure, and R&D divisions sharing internal licensing, hosting, and manufacturing economics.
