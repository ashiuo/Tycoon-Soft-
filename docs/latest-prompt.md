Revise the existing Task 002 proposal in "docs/latest-answer.md".

Read the current proposal and the existing finance, pricing, market, and save architecture before editing.

Correct these five issues

1. Publisher accounting
Define the exact revenue waterfall:

- Gross customer sales.
- Store/platform share.
- Distribution share.
- Publisher share.
- Publisher advance recoupment.
- Studio cash receipts and royalty payouts.

Track outstanding advances as liabilities. Prevent double counting. Specify how negative or exhausted balances are handled.

2. Financial accounting
Separate:

- Cash flow.
- Operating revenue and expenses.
- Capital expenditure.
- Assets and depreciation.
- Debt and liabilities.

Furniture and construction purchases must not automatically become monthly operating expenses. Define how these transactions affect cash and profit.

3. Monthly financial accumulator
Specify a reliable running monthly accumulator independent of the 400-entry display ledger limit.

Define how every transaction category affects:

- Cash.
- Revenue.
- Expenses.
- Capital expenditure.
- Liabilities.
- Monthly profit and loss.

Loans, initial capital and publisher advances must not be misclassified as sales revenue.

4. Project budget accounting
Define the distinction between:

- Approved production budget.
- Reserved funds.
- Actual expenditure.
- Daily production spending.
- Remaining budget.

Explain how the project budget affects development and quality without charging the same money twice. Specify cancellation and completion treatment.

5. Historical price calibration
Define how current catalog prices map to a documented reference year, preferably 2000, before applying historical indices.

Do not assume existing prices are already year-2000 prices. Explain the calibration process, assumptions, and treatment of unknown historical prices.

Additional correction

Do not automatically use the property index for utilities and software licenses. Define separate indices or explicit relationships for utilities, software, internet and other operating costs.

Requirements

- Preserve the seven approved architectural decisions.
- Keep the historical economy foundation modular and deterministic.
- Identify exact proposed files, interfaces, formulas and migration implications.
- Preserve existing saves and baseline gameplay during staged rollout.
- Include tests for 1985, 2000 and 2025, plus accounting invariants.
- Clearly list unresolved decisions requiring approval.

Strict limits

- Documentation only.
- Do not modify game code, prices, formulas, progression or save schema.
- Do not implement insurance.
- Do not begin Phase 4.
- Preserve unrelated documentation.

Update "docs/latest-answer.md". Commit the documentation change to "main" only if Git access and repository state permit it.

Report the changed files, exact commit hash if committed, and confirmation that no game code or prices changed.

Keep the revision precise. Do not repeat the entire Task 001 audit.
