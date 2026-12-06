STUDIO TYCOON — ECONOMY ARCHITECTURE AND BALANCING

Task 001 — Economic Systems Audit and Design Foundation

Repository: "ashiuo/Tycoon-Soft-"
Branch: "main" only
Primary document: "docs/latest-prompt.md"
Task owner: ChatGPT — Lead Architect
Implementation agent: Google AI Studio (G.AI)

---

1. OBJECTIVE

Prepare Studio Tycoon for a realistic, historically grounded economic simulation.

The game starts in 1980 or later. A player may begin with a small independent game studio and eventually build a large technology company.

The economy must remain coherent throughout this progression.

We need to balance:

- Furniture and office equipment.
- Room construction and renovation.
- Decoration and materials.
- Salaries and employee productivity.
- Programming and project development.
- Rent and recurring operating expenses.
- Equipment maintenance and depreciation.
- Research and technology development.
- Revenue, publishing, and distribution.
- Insurance and unexpected events.

Do not make arbitrary price adjustments.

First understand the existing simulation, document the current economic rules, and propose a unified model.

2. CRITICAL EXECUTION RULES

1. Inspect the current repository and Git status before editing.
2. Work on "main" only.
3. Preserve existing saves and backward compatibility.
4. Do not reset, force-push, or rewrite Git history.
5. Do not overwrite unrelated work.
6. Preserve existing game functionality.
7. Keep simulation logic separate from UI.
8. Keep historical availability separate from economic pricing.
9. All financial transactions must use the existing ledger architecture.
10. Do not invent test results.
11. Do not change existing prices during the initial audit and design stage.
12. Do not implement insurance claims or random damage events in this task.
13. Do not implement every future economic system at once.

If a critical issue risks save integrity or financial consistency, stop that specific change and report it.

3. CURRENT ECONOMY AUDIT

Inspect the actual implementation.

At minimum, examine:

- "src/data/pricingConfig.ts"
- "src/data/furniture.ts"
- "src/data/eras.ts"
- "src/data/technologies.ts"
- "src/simulation/economy/financeSystem.ts"
- "src/simulation/employees/employeeSystem.ts"
- "src/simulation/projects/projectSystem.ts"
- "src/simulation/market/marketSystem.ts"
- "src/simulation/engine/gameEngine.ts"
- Relevant types, UI panels, save code, and tests.

Find every relevant economic value and calculation.

Identify:

- Hard-coded prices.
- Centralized prices.
- Salary calculations.
- Rent calculations.
- Construction costs.
- Furniture resale rules.
- Equipment upkeep.
- Research costs.
- Development costs.
- Marketing expenses.
- Revenue calculations.
- Monthly financial processing.
- Historical price adjustments, if any.

Produce an inventory of the existing economic model.

Do not assume documentation accurately reflects the current code.

4. PROPOSED ECONOMIC MODEL

Design the economy around the following principles.

A. Historical economy

The simulation must support different economic conditions from 1980 through modern times.

Consider:

- Historical purchasing power.
- Inflation.
- Wage evolution.
- Equipment prices.
- Technological obsolescence.
- Software industry growth.
- Changing business operating costs.
- Different levels of market opportunity.

Do not simply multiply every price by an inflation factor without considering the economic meaning of the item.

Separate:

1. Historical base price.
2. Era or year adjustment.
3. Quality and specification adjustment.
4. Final purchase price.

Use a consistent internal monetary model.

Document how historical prices will be represented and displayed.

B. Office construction

Construction costs must reflect:

- Floor area.
- Wall area.
- Material type.
- Material quality.
- Doors and windows.
- Room complexity.
- Renovation and replacement.
- Demolition and expansion.

Materials should have different costs and characteristics.

Examples:

- Basic wood.
- Concrete.
- Carpet.
- Tile.
- Glass.
- Metal.
- Premium finishes.

Room quality should have meaningful effects on employee comfort and productivity where supported by the simulation.

C. Furniture and decoration

Create a consistent economic classification for:

- Desks.
- Chairs.
- Computers.
- Monitors.
- Cabinets.
- Shelves.
- Sofas.
- Reception furniture.
- Plants.
- Lamps.
- Office decorations.
- Specialized equipment.

Each item should support appropriate economic properties:

- Purchase price.
- Quality.
- Historical availability.
- Condition.
- Depreciation.
- Resale value.
- Maintenance requirements.
- Possible recurring expenses.

Do not assume every decorative item needs monthly upkeep.

D. Recurring operating expenses

Design a monthly expense model that can account for:

- Rent.
- Electricity.
- Water.
- Internet.
- Employee salaries.
- Equipment maintenance.
- Software licenses.
- Infrastructure.
- Insurance, when introduced.

Expenses should scale sensibly with company size, office capacity, equipment, technology, and historical era.

Distinguish capital expenditure from recurring operating expenditure.

Avoid charging the same expense through multiple systems.

E. Employee productivity and programming progression

This is a major gameplay balancing requirement.

Programming progress must depend on meaningful factors.

Consider:

- Employee skill.
- Experience.
- Specialization.
- Morale.
- Fatigue.
- Team composition.
- Team size.
- Project complexity.
- Available equipment.
- Office conditions.
- Research and technology.
- Development stage.

Avoid unrealistic linear scaling.

Adding ten employees should not automatically make a project ten times faster.

Consider diminishing returns, coordination overhead, specialization bonuses, and appropriate team sizes.

Project progression must create meaningful choices:

- Small team, lower costs, longer development.
- Large team, higher costs, potentially faster development.
- Rushing, with possible quality and bug penalties.
- Additional testing, improving quality but increasing time and expenses.

Keep the existing seven-stage project lifecycle unless inspection demonstrates a necessary change.

F. Equipment condition and depreciation

Design how equipment loses value and condition over time.

Consider:

- Age.
- Quality.
- Usage.
- Maintenance.
- Historical obsolescence.
- Replacement cost.
- Resale value.

Equipment should not become worthless immediately, nor remain at full value indefinitely.

Do not introduce complicated durability mechanics without a clear gameplay benefit.

G. Insurance and unexpected events

Prepare the architecture for a later insurance system.

Potential events:

- Theft.
- Fire.
- Water damage.
- Vandalism.
- Equipment failure.
- Accidental damage.

Insurance should eventually support:

- Insured assets.
- Coverage limits.
- Premiums.
- Deductibles.
- Exclusions.
- Claims.
- Reimbursement.
- Risk levels.
- Optional self-insurance.

Insurance must be optional.

A player who does not purchase insurance should be able to accept the financial risk.

Do not implement random loss events or insurance claims in this task.

5. BALANCING SCENARIOS

Design three reference scenarios.

Scenario A — Small independent studio, 1985

- A small office.
- A few employees.
- Basic computers.
- Limited starting capital.
- A first game project.
- Significant financial pressure.

Scenario B — Growing studio, 2000

- Multiple employees and teams.
- Better equipment.
- Larger office.
- Several possible projects.
- Marketing and publishing expenses.
- Meaningful growth opportunities.

Scenario C — Established technology company, 2025

- Multiple teams.
- Specialized departments.
- Modern equipment.
- High operating expenses.
- Larger development budgets.
- More substantial revenue opportunities.

For each scenario, propose:

- Starting capital assumptions.
- Typical salaries.
- Office and equipment costs.
- Monthly operating expenses.
- Project development costs.
- Expected project duration.
- Financial risks.
- Plausible revenue ranges.

These are design assumptions, not final game prices.

Explain how the scenarios can be tested through the existing simulation and Developer God Mode.

6. ARCHITECTURE REQUIREMENTS

Recommend a unified structure for economic data.

The design should support:

- Historical price data.
- Item purchase prices.
- Construction pricing.
- Monthly operating expenses.
- Salary models.
- Equipment maintenance.
- Depreciation.
- Research costs.
- Project development costs.
- Insurance in a future phase.

Avoid creating multiple competing pricing systems.

Keep catalogs and formulas maintainable.

Do not introduce a large framework or unnecessary dependencies.

Preserve the existing financial ledger and transaction model.

7. IMPLEMENTATION ORDER

After completing the audit and design, propose small implementation stages.

Recommended order:

1. Economic model and historical price foundation.
2. Furniture, equipment, and construction balancing.
3. Salary and monthly operating expenses.
4. Employee productivity and project progression balancing.
5. Equipment condition, depreciation, and resale.
6. Insurance and random events.
7. Scenario testing and final balancing.

You may recommend a different order if the existing architecture requires it.

Do not implement all seven stages in this task.

8. TESTING AND FINANCIAL INTEGRITY

Identify the tests required to protect:

- Transaction accuracy.
- Monthly expense processing.
- Historical pricing.
- Construction costs.
- Furniture purchases and sales.
- Salary processing.
- Project progression.
- Save/load compatibility.
- Old save migrations.
- Numerical edge cases.

Every financial change must be recorded exactly once.

Failed actions must not charge the company.

Undo/redo must not duplicate financial transactions.

9. REQUIRED OUTPUT

Complete the repository audit and write the findings in this file:

"docs/latest-prompt.md"

Preserve this original task.

Append a new section:

"## G.AI — AUDIT AND ARCHITECTURAL RESPONSE"

Include:

1. Current Git branch and commit.
2. Working-tree status.
3. Files inspected.
4. Existing economic systems.
5. Hard-coded and centralized prices.
6. Existing formulas and financial processing.
7. Architectural weaknesses and risks.
8. Proposed economic model.
9. Historical economy approach.
10. Three reference balancing scenarios.
11. Recommended implementation sequence.
12. Required tests.
13. Exact files that would need changes.
14. Questions or decisions that genuinely require architectural approval.

Clearly distinguish verified implementation from assumptions and proposals.

Do not replace this task with a summary.

10. GIT AND COMPLETION

For this first task, prioritize the audit and architectural response.

Do not make broad economic changes.

If documentation needs updating, preserve existing content and make only justified additions.

Commit the completed audit document to "main" if the repository is clean and the work is verified.

Report the exact commit hash.

Run the relevant repository checks if implementation or documentation changes affect them. Report actual results.

If GitHub or the workspace is unavailable, explain the limitation. Do not claim that a file was written or committed when it was not.

Final objective: Establish a realistic, scalable economic architecture before changing the game's prices or progression balance.
