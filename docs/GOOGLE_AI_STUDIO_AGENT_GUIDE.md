# Google AI Studio Agent Guide — Studio Tycoon

Permanent engineering rules for implementing changes safely in Studio Tycoon.

## Core Engineering Principles

1. **Inspect Before Editing**: Read existing modules (`src/types/`, `src/data/`, `src/simulation/`, `src/save/`, `src/components/`, `src/canvas/`) and check `git status` / branch (`main`) before touching code.
2. **Respect Existing Architecture**: Keep headless simulation pure in `src/simulation/`, static catalogs in `src/data/`, rendering in `src/canvas/`, persistence in `src/save/`, and UI in `src/components/` & `src/screens/`.
3. **Prefer Small, Targeted Changes**: Implement one coherent phase/task at a time; never rewrite working systems unnecessarily.
4. **Protect Save Compatibility**:
   - Never delete or reset user saves.
   - Keep `DB_VERSION` (IndexedDB store structure) separate from `SAVE_SCHEMA_VERSION` (application JSON format).
   - Provide backward-compatible `migrateSaveState` upgrades and test against disposable legacy save fixtures.
   - Synchronize simulation ID sequence counters (`syncAllIdCountersFromState`) whenever loading saves so IDs never collide after browser reloads.
5. **Keep Financial Transactions Consistent**: Every cash change must flow through `recordTransaction` once. Future construction undo/redo must reverse and reapply transactions cleanly without duplicating revenue/expense totals or orphaning desk/employee assignments.
6. **Separate Simulation from Presentation**: Animations, particles, and camera transforms must remain purely visual and never mutate simulation outcomes.
7. **Use Data-Driven Historical Catalogs**: Add new eras, platforms, technologies, furniture, or hardware specs to `src/data/` rather than hardcoding year checks inside UI components.
8. **Verify Before Reporting or Committing**:
   - Run `npm run lint` (`tsc --noEmit`)
   - Run `npm test` (`vitest run`)
   - Run `npm run build` (`vite build`)
   - Only report browser testing if an actual browser verification run was performed.
9. **Safe Stop Conditions**:
   - Stop Git operations immediately if the workspace is not on `main` (or `.git` is absent/misconfigured), if unexpected external edits exist, or if history/remote could be harmed.
   - Stop persistence changes if save compatibility or non-destructive migration cannot be guaranteed.

## Task Completion Report Template

```markdown
1. Stage and task completed:
2. What was actually implemented:
3. Exact files changed:
4. Tests and build commands executed:
5. Results (including any failures):
6. Commit hash (or Git safe-stop note):
7. Remaining blockers / next safe step:
```
