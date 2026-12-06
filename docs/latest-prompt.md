
Continue the Studio Tycoon architecture work.

Read first:

- "docs/latest-prompt.md" — Task 001 economic audit.
- "docs/latest-answer.md" — if it exists.
- Relevant sections of "docs/PROJECT_VISION_AND_ROADMAP.md".

Approved architectural decisions

Record these decisions exactly:

1. Historical prices use nominal historical USD, with separate economic indices for labor, property, hardware, and publishing.
2. Salaries adjust gradually each year. Include level-up raises and avoid sudden era-transition jumps.
3. Publisher advances are recoupable. Track outstanding advances as liabilities and recover them from the agreed publisher revenue share before normal royalty payouts.
4. Project budgets are production budgets. They must influence quality, scope, and outcomes; spending more must not guarantee success.
5. Track monthly expenses separately (payroll, rent, utilities, maintenance, licenses, interest), while keeping the UI summary clean and expandable.
6. Equipment supports manual refurbishment and optional automatic maintenance, controlled by the player.
7. Monthly financial summaries use running accumulators and remain exact regardless of transaction volume.

Task 002 — Proposal only

Prepare a technical proposal for the historical economy and pricing foundation.

Cover:

- Historical economic indices and year-based price calculations, 1980–2025.
- Salaries, property/rent, hardware, software, publishing and operating costs.
- Furniture, construction materials, renovation, expansion, demolition, depreciation and maintenance.
- Clear separation of capital expenditure and operating expenditure.
- Compatibility with existing project budgets, finance ledger and publisher accounting.
- Exact proposed files, interfaces, formulas and data structures.
- Save compatibility and whether a future schema migration is necessary.
- Deterministic tests and historical scenario tests for 1985, 2000 and 2025.
- Staged implementation order and rollback/baseline compatibility.
- Remaining design decisions requiring approval.

Do not invent historical figures without explaining their source or modeling assumptions. Identify uncertain values and propose configurable estimates.

Strict limits

- Do not implement anything.
- Do not change existing prices, formulas, progression or gameplay.
- Do not modify save data or schema.
- Do not implement insurance.
- Do not start Phase 4.
- Do not overwrite existing documentation.

Output

Append the approved decisions and complete Task 002 proposal to "docs/latest-answer.md". Create the file if missing; preserve existing content if present.

Commit documentation changes to "main" only if Git access is available and the repository state is safe. Otherwise, report the limitation clearly. Never claim a commit that did not happen.

Report:

1. Files read.
2. Files changed.
3. Confirmation that no game code or prices changed.
4. Commit hash, if actually committed.
5. Any unresolved questions.

Keep the proposal focused and technically precise. ChatGPT will review it before implementation.
