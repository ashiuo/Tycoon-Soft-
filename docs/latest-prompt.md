Studio Tycoon — Stage 3: Complete Economic Audit & Balancing Blueprint

You are the implementation agent for "ashiuo/Tycoon-Soft-", working on "main".

ChatGPT is the project architect. Your task is to investigate the existing economic systems and produce a complete, evidence-based economic balancing blueprint.

This is an analysis-only task. Do not modify gameplay code, prices, formulas, save data, or progression.

1. Read the project documentation

Before investigating, read:

- "docs/PROJECT_VISION_AND_ROADMAP.md"
- "ARCHITECTURE.md"
- "README.md"
- "docs/latest-answer.md"
- Existing economy documentation and relevant implementation files.

Inspect the actual code. Do not rely only on documentation or previous reports.

2. Audit all economic systems

Investigate the existing implementation of:

A. Studio operating expenses

- Studio rent.
- Electricity and other utilities.
- Internet and communications.
- Software subscriptions and licenses.
- Equipment and infrastructure operating costs.
- Other recurring expenses.

B. Employees and workforce

- Salaries by role and specialization.
- Hiring and dismissal costs, if applicable.
- Productivity and experience progression.
- Team size and room capacity effects.
- Employee specialization bonuses.
- Salary progression across historical years.

C. Game development

- Project budgets.
- Development costs.
- Programming and production speed.
- Team assignment and specialization effects.
- Project duration and milestone costs.
- Research and technology costs.
- Financial consequences of project failure or cancellation.

D. Equipment and property

- Equipment depreciation.
- Condition deterioration.
- Maintenance and repair.
- Refurbishment and replacement.
- Resale value.
- Insurance, if implemented.
- Construction and furniture accounting.

E. Revenue and publishing

- Game sales and revenue progression.
- Publisher advances and revenue sharing.
- Distribution fees and deductions.
- Royalties and payment timing.
- Other income sources.

F. Financial management

- Monthly financial estimates versus actual charges.
- Month-end processing.
- Ledger consistency.
- Operating expenses versus capital expenditure.
- Cash flow and debt.
- Loan interactions.
- Bankruptcy or financial failure conditions.

3. Historical economic balancing

The game begins in 1980 and progresses through later decades.

Investigate whether economic values scale realistically across historical periods.

Use the existing:

- "src/data/economyIndex.ts"
- "src/data/pricingConfig.ts"
- "src/simulation/economy/valuationSystem.ts"
- "src/simulation/economy/catalogPricing.ts"

Trace how these systems interact with the rest of the game.

Identify:

- Which costs already use historical valuation.
- Which costs still use fixed values.
- Which systems use inconsistent inflation assumptions.
- Which calculations risk double inflation.
- Which systems are not connected to the centralized pricing architecture.

Do not replace or duplicate existing pricing helpers.

Do not present invented historical figures as verified facts. Clearly distinguish historical references, estimates, and proposed game-balancing assumptions.

4. Economic scenarios

Evaluate the current economy through representative studio scenarios.

At minimum, analyze:

1. 1980 startup: A small independent studio with limited equipment and a small team.
2. 1990 growing studio: More employees, better equipment and larger projects.
3. 2000 established studio: Multiple development teams and significant operating costs.
4. 2015 professional studio: Larger projects, modern equipment and higher production expectations.
5. 2025+ large studio: Multiple teams, substantial infrastructure and expensive development.

For each scenario, estimate:

- Initial capital requirements.
- Monthly salaries.
- Monthly operating expenses.
- Equipment and office costs.
- Typical project development costs.
- Expected project duration.
- Revenue required to remain financially sustainable.
- Main financial risks.

Use existing game values wherever possible. Mark missing values as unknown rather than inventing current implementation details.

5. Identify balance problems

Find problems such as:

- Costs that are too low or too high.
- Salaries that do not match studio income.
- Projects that are too cheap or too expensive.
- Progression that is too fast or too slow.
- Economic exploits.
- Unprofitable or excessively profitable strategies.
- Financial systems that do not interact correctly.
- UI estimates that differ from actual charges.
- Historical pricing inconsistencies.

For each finding, provide:

- File and function.
- Current behavior.
- Evidence from the implementation.
- Why it creates a problem.
- Recommended correction.
- Expected gameplay impact.

Do not make code changes.

6. Produce the proposed economic model

Design a coherent economic model for the game.

The model must explain how these systems interact:

- Historical economic valuation.
- Salaries.
- Rent and utilities.
- Equipment maintenance and depreciation.
- Software and infrastructure.
- Development costs and progress.
- Publishing and revenue.
- Cash flow and financial risk.

Centralize proposed assumptions. Avoid unrelated formulas scattered throughout the codebase.

The model must support a believable progression from a small 1980 studio to a large modern company without making later decades trivial or early decades impossible.

7. Required deliverable

Write the complete report to:

"docs/latest-answer.md"

Include these sections:

1. Executive summary.
2. Existing economic architecture.
3. Full system audit.
4. Historical pricing audit.
5. Five economic scenario analyses.
6. Identified balance problems.
7. Proposed economic model.
8. Recommended implementation sequence.
9. Required tests.
10. Unresolved design decisions.
11. Explicit list of files inspected.

Use tables where useful. Reference exact source files, functions and existing values.

8. Strict safety rules

- Analysis only. Do not modify source code.
- Do not modify pricing configuration.
- Do not modify tests.
- Do not change save schema.
- Do not implement proposed formulas.
- Do not create new economic systems.
- Do not alter existing gameplay behavior.
- Do not silently make design decisions.
- Do not invent implementation results or historical data.
- If an important system cannot be traced, explain why.

Only "docs/latest-answer.md" may be changed for this task.

9. Git and verification

Before finishing:

- Confirm that no source files were modified.
- Confirm that only "docs/latest-answer.md" changed.
- Commit and push the report to "main" if the repository is available.
- Do not overwrite unrelated changes.

No gameplay tests are required because this task must not change gameplay code.

Report the actual Git status and commit SHA. If you cannot push, state that clearly.

Final objective: Give ChatGPT enough accurate information to approve, correct or reject the proposed economic model before Stage 4 implementation begins.
