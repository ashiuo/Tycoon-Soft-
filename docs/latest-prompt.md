Task 002 — Final Accounting Reconciliation

Revise "docs/latest-answer.md" only.

Resolve the remaining accounting ambiguities before implementation:

1. Publisher advances
   
   - Treat the advance as cash received and a publisher-advance liability.
   - Recoup it exclusively from the publisher's agreed royalty share.
   - The publisher retains the recouped share until the advance is recovered.
   - The studio receives its normal net share during recoupment.
   - Reduce the liability by the amount recouped.
   - Recognize the corresponding sales revenue without counting the original advance as revenue twice.
   - Include a numerical example covering the advance, weekly sales, publisher share, studio cash receipt, and remaining liability.

2. Research and development
   
   - Default technology research and proprietary engine development to R&D expenses when paid.
   - Do not classify research automatically as CapEx.
   - Define a separate capitalization rule only if a clearly identifiable asset is created.
   - Keep project production spending distinct from research spending.

3. Project spending
   
   - Deduct actual daily production spending from cash on the simulation day it occurs.
   - Update the monthly accumulator on that same day.
   - Permit compact weekly or monthly ledger presentation without delaying accounting updates.
   - Preserve exact cancellation and completion accounting.

4. Asset register
   
   - Define separate asset treatment for construction improvements, furniture, and equipment.
   - Specify useful-life assumptions, depreciation, disposal, resale, and refurbishment.
   - Do not depreciate ordinary expenses or assets that the game does not actually track.

5. Financial classification
   
   - Classify loan interest as a financing expense, separate from operating expenses.
   - Define operating profit, depreciation, interest, and net profit consistently.
   - Ensure every transaction category has one unambiguous effect on cash, profit, assets, liabilities, or equity.

6. Historical calibration
   
   - Clearly label economic index values as configurable game estimates, not verified historical statistics.
   - Document the assumptions and identify which values require later calibration.

Preserve the seven approved architectural decisions and the existing staged rollout.

Do not modify source code, prices, formulas, progression, save schemas, or game behavior. Do not begin implementation. Update "docs/latest-answer.md" and provide a concise report of the exact changes.
