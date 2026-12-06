import { FURNITURE_CATALOG } from '../../data/furniture';
import { calculateStudioRent } from '../../data/pricingConfig';
import {
  CurrentMonthAccumulator,
  Employee,
  FacilityAssetState,
  FinancialState,
  HistoricalEra,
  LedgerEntry,
  MonthlyFinancialSummary,
  OfficeGrid,
  SimDate,
  TransactionCategory,
  TransactionClassification,
} from '../../types';

let txSeq = 0;

export function syncTransactionIdCounter(ledger: Array<{ id: string }>): void {
  let maxId = txSeq;
  for (const entry of ledger) {
    const parts = entry.id.split('_');
    const last = Number(parts[parts.length - 1]);
    if (Number.isFinite(last) && last > maxId) maxId = last;
  }
  txSeq = maxId;
}

function nextTxId(day: number): string {
  txSeq += 1;
  return `tx_${day}_${txSeq}`;
}

export function classifyTransaction(
  category: TransactionCategory,
  amount = 0
): TransactionClassification {
  switch (category) {
    case 'game_sales':
      return amount < 0 ? 'operating_expense' : 'operating_revenue';
    case 'salaries':
    case 'rent':
    case 'utilities':
    case 'maintenance':
    case 'licenses':
    case 'rent_utilities':
    case 'hiring':
    case 'training':
    case 'project_dev':
    case 'marketing':
    case 'research':
      return 'operating_expense';
    case 'interest':
      return 'financing_expense';
    case 'construction':
      return 'capex';
    case 'furniture':
      return amount > 0 ? 'asset_disposal' : 'capex';
    case 'furniture_sale':
      return 'asset_disposal';
    case 'advance_write_off':
      return 'non_operating_income';
    case 'initial_capital':
    case 'loan':
    case 'loan_repayment':
    case 'publisher_advance':
      return 'capital_or_financing';
  }
}

export function createInitialFacilityAsset(): FacilityAssetState {
  return {
    costBasis: 0,
    accumulatedDepreciation: 0,
    netBookValue: 0,
  };
}

export function createEmptyMonthAccumulator(
  year: number,
  month: number
): CurrentMonthAccumulator {
  return {
    year,
    month,
    operatingRevenue: 0,
    salaries: 0,
    rent: 0,
    utilities: 0,
    maintenance: 0,
    licenses: 0,
    legacyRentAndUpkeep: 0,
    hiring: 0,
    training: 0,
    development: 0,
    marketing: 0,
    research: 0,
    interest: 0,
    capexConstruction: 0,
    capexFurniture: 0,
    furnitureDisposalProceeds: 0,
    nonOperatingIncome: 0,
    processedTxIds: [],
  };
}

export function applyEntryToMonthAccumulator(
  acc: CurrentMonthAccumulator,
  entry: LedgerEntry
): CurrentMonthAccumulator {
  if (entry.year !== acc.year || entry.month !== acc.month) {
    return acc;
  }
  if (acc.processedTxIds.includes(entry.id)) {
    return acc;
  }

  const next: CurrentMonthAccumulator = {
    ...acc,
    processedTxIds: [...acc.processedTxIds, entry.id],
  };

  switch (entry.category) {
    case 'initial_capital':
    case 'loan':
    case 'loan_repayment':
    case 'publisher_advance':
      break;
    case 'advance_write_off': {
      const forgiven = Math.max(0, Math.round(entry.nonCashAmount ?? entry.amount));
      next.nonOperatingIncome += forgiven;
      break;
    }
    case 'game_sales':
      if (entry.amount > 0) {
        next.operatingRevenue += entry.amount;
      } else {
        next.marketing += Math.abs(entry.amount);
      }
      break;
    case 'salaries':
      next.salaries += Math.abs(entry.amount);
      break;
    case 'rent':
      next.rent += Math.abs(entry.amount);
      break;
    case 'utilities':
      next.utilities += Math.abs(entry.amount);
      break;
    case 'maintenance':
      next.maintenance += Math.abs(entry.amount);
      break;
    case 'licenses':
      next.licenses += Math.abs(entry.amount);
      break;
    case 'rent_utilities':
      next.legacyRentAndUpkeep += Math.abs(entry.amount);
      break;
    case 'hiring':
      next.hiring += Math.abs(entry.amount);
      break;
    case 'training':
      next.training += Math.abs(entry.amount);
      break;
    case 'project_dev':
      next.development += Math.abs(entry.amount);
      break;
    case 'marketing':
      next.marketing += Math.abs(entry.amount);
      break;
    case 'research':
      next.research += Math.abs(entry.amount);
      break;
    case 'interest':
      next.interest += Math.abs(entry.amount);
      break;
    case 'construction':
      if (entry.amount < 0) {
        next.capexConstruction += Math.abs(entry.amount);
      } else if (entry.amount > 0) {
        next.capexConstruction = Math.max(0, next.capexConstruction - entry.amount);
      }
      break;
    case 'furniture':
      if (entry.amount < 0) {
        next.capexFurniture += Math.abs(entry.amount);
      } else if (entry.amount > 0) {
        next.furnitureDisposalProceeds += entry.amount;
      }
      break;
    case 'furniture_sale':
      if (entry.amount > 0) {
        next.furnitureDisposalProceeds += entry.amount;
      }
      break;
  }

  return next;
}

export function reverseEntryFromMonthAccumulator(
  acc: CurrentMonthAccumulator,
  entry: LedgerEntry
): CurrentMonthAccumulator {
  if (entry.year !== acc.year || entry.month !== acc.month) {
    return acc;
  }
  if (!acc.processedTxIds.includes(entry.id)) {
    return acc;
  }

  const next: CurrentMonthAccumulator = {
    ...acc,
    processedTxIds: acc.processedTxIds.filter((id) => id !== entry.id),
  };

  switch (entry.category) {
    case 'initial_capital':
    case 'loan':
    case 'loan_repayment':
    case 'publisher_advance':
      break;
    case 'advance_write_off': {
      const forgiven = Math.max(0, Math.round(entry.nonCashAmount ?? entry.amount));
      next.nonOperatingIncome = Math.max(0, next.nonOperatingIncome - forgiven);
      break;
    }
    case 'game_sales':
      if (entry.amount > 0) {
        next.operatingRevenue = Math.max(0, next.operatingRevenue - entry.amount);
      }
      break;
    case 'salaries':
      next.salaries = Math.max(0, next.salaries - Math.abs(entry.amount));
      break;
    case 'rent':
      next.rent = Math.max(0, next.rent - Math.abs(entry.amount));
      break;
    case 'utilities':
      next.utilities = Math.max(0, next.utilities - Math.abs(entry.amount));
      break;
    case 'maintenance':
      next.maintenance = Math.max(0, next.maintenance - Math.abs(entry.amount));
      break;
    case 'licenses':
      next.licenses = Math.max(0, next.licenses - Math.abs(entry.amount));
      break;
    case 'rent_utilities':
      next.legacyRentAndUpkeep = Math.max(0, next.legacyRentAndUpkeep - Math.abs(entry.amount));
      break;
    case 'hiring':
      next.hiring = Math.max(0, next.hiring - Math.abs(entry.amount));
      break;
    case 'training':
      next.training = Math.max(0, next.training - Math.abs(entry.amount));
      break;
    case 'project_dev':
      next.development = Math.max(0, next.development - Math.abs(entry.amount));
      break;
    case 'marketing':
      next.marketing = Math.max(0, next.marketing - Math.abs(entry.amount));
      break;
    case 'research':
      next.research = Math.max(0, next.research - Math.abs(entry.amount));
      break;
    case 'interest':
      next.interest = Math.max(0, next.interest - Math.abs(entry.amount));
      break;
    case 'construction':
      if (entry.amount < 0) {
        next.capexConstruction = Math.max(0, next.capexConstruction - Math.abs(entry.amount));
      } else if (entry.amount > 0) {
        next.capexConstruction += entry.amount;
      }
      break;
    case 'furniture':
      if (entry.amount < 0) {
        next.capexFurniture = Math.max(0, next.capexFurniture - Math.abs(entry.amount));
      } else if (entry.amount > 0) {
        next.furnitureDisposalProceeds = Math.max(
          0,
          next.furnitureDisposalProceeds - entry.amount
        );
      }
      break;
    case 'furniture_sale':
      if (entry.amount > 0) {
        next.furnitureDisposalProceeds = Math.max(
          0,
          next.furnitureDisposalProceeds - entry.amount
        );
      }
      break;
  }

  return next;
}

export function buildMonthAccumulatorFromLedger(
  ledger: LedgerEntry[],
  year: number,
  month: number
): CurrentMonthAccumulator {
  let acc = createEmptyMonthAccumulator(year, month);
  const matching = ledger.filter((e) => e.year === year && e.month === month);
  for (let i = matching.length - 1; i >= 0; i -= 1) {
    acc = applyEntryToMonthAccumulator(acc, matching[i]);
  }
  return acc;
}

export function summarizeMonthFromAccumulator(
  acc: CurrentMonthAccumulator
): MonthlyFinancialSummary {
  const rentAndUpkeep =
    acc.rent + acc.utilities + acc.maintenance + acc.licenses + acc.legacyRentAndUpkeep;
  const researchAndTraining = acc.research + acc.training;
  const other = acc.hiring;
  const capex = acc.capexConstruction + acc.capexFurniture;
  const operatingExpenses =
    acc.salaries +
    rentAndUpkeep +
    acc.development +
    acc.marketing +
    researchAndTraining +
    other;
  const ebitda = acc.operatingRevenue - operatingExpenses;
  const operatingProfit = ebitda;
  const netProfit = operatingProfit - acc.interest + acc.nonOperatingIncome;

  return {
    year: acc.year,
    month: acc.month,
    revenue: acc.operatingRevenue,
    salaries: acc.salaries,
    rent: acc.rent,
    utilities: acc.utilities,
    maintenance: acc.maintenance,
    licenses: acc.licenses,
    rentAndUpkeep,
    development: acc.development,
    marketing: acc.marketing,
    construction: capex,
    capex,
    capexConstruction: acc.capexConstruction,
    capexFurniture: acc.capexFurniture,
    furnitureDisposalProceeds: acc.furnitureDisposalProceeds,
    researchAndTraining,
    other,
    interest: acc.interest,
    nonOperatingIncome: acc.nonOperatingIncome,
    operatingExpenses,
    ebitda,
    operatingProfit,
    netProfit,
  };
}

export function updateFacilityAssetForEntry(
  facilityAsset: FacilityAssetState,
  entry: LedgerEntry,
  reverse = false
): FacilityAssetState {
  if (entry.category !== 'construction') {
    return facilityAsset;
  }

  const delta = !reverse ? -entry.amount : entry.amount;
  if (delta === 0) return facilityAsset;

  const nextCostBasis = Math.max(0, facilityAsset.costBasis + delta);
  const nextNetBookValue = Math.max(0, facilityAsset.netBookValue + delta);
  return {
    ...facilityAsset,
    costBasis: nextCostBasis,
    netBookValue: nextNetBookValue,
  };
}

export function createInitialFinance(startingCapital: number, date: SimDate): FinancialState {
  const initialEntry: LedgerEntry = {
    id: nextTxId(date.totalDays),
    day: date.totalDays,
    year: date.year,
    month: date.month,
    category: 'initial_capital',
    description: 'Initial studio founding capital',
    amount: startingCapital,
    balanceAfter: startingCapital,
  };

  const accumulator = applyEntryToMonthAccumulator(
    createEmptyMonthAccumulator(date.year, date.month),
    initialEntry
  );

  return {
    cash: startingCapital,
    debt: 0,
    totalRevenue: 0,
    totalExpenses: 0,
    ledger: [initialEntry],
    monthlyHistory: [],
    creditLimit: 50000,
    isBankrupt: false,
    facilityAsset: createInitialFacilityAsset(),
    currentMonthAccumulator: accumulator,
    publisherAdvanceLiability: 0,
  };
}

export function canAfford(
  finance: FinancialState,
  cost: number,
  unlimitedMoney = false
): boolean {
  if (unlimitedMoney || cost <= 0) return true;
  return finance.cash >= cost;
}

export function isOperatingRevenueEntry(category: TransactionCategory, amount: number): boolean {
  return classifyTransaction(category, amount) === 'operating_revenue' && amount > 0;
}

export function isRecordedExpenseEntry(category: TransactionCategory, amount: number): boolean {
  if (amount >= 0) return false;
  const cls = classifyTransaction(category, amount);
  return cls === 'operating_expense' || cls === 'financing_expense';
}

export function recordTransaction(
  finance: FinancialState,
  date: SimDate,
  category: TransactionCategory,
  description: string,
  amount: number
): FinancialState {
  if (amount === 0) return finance;
  const rounded = Math.round(amount);
  const nextCash = finance.cash + rounded;
  const entry: LedgerEntry = {
    id: nextTxId(date.totalDays),
    day: date.totalDays,
    year: date.year,
    month: date.month,
    category,
    description,
    amount: rounded,
    balanceAfter: nextCash,
  };

  let acc = finance.currentMonthAccumulator ?? createEmptyMonthAccumulator(date.year, date.month);
  if (date.year > acc.year || (date.year === acc.year && date.month > acc.month)) {
    acc = createEmptyMonthAccumulator(date.year, date.month);
  }
  acc = applyEntryToMonthAccumulator(acc, entry);

  const facilityAsset = updateFacilityAssetForEntry(
    finance.facilityAsset ?? createInitialFacilityAsset(),
    entry,
    false
  );

  let publisherAdvanceLiability = finance.publisherAdvanceLiability ?? 0;
  if (category === 'publisher_advance' && rounded > 0) {
    publisherAdvanceLiability += rounded;
  }

  return {
    ...finance,
    cash: nextCash,
    totalRevenue: isOperatingRevenueEntry(category, rounded)
      ? finance.totalRevenue + rounded
      : finance.totalRevenue,
    totalExpenses: isRecordedExpenseEntry(category, rounded)
      ? finance.totalExpenses + Math.abs(rounded)
      : finance.totalExpenses,
    ledger: [entry, ...finance.ledger].slice(0, 400),
    facilityAsset,
    currentMonthAccumulator: acc,
    publisherAdvanceLiability,
  };
}

/**
 * Records a non-recourse publisher advance write-off when a game's sales window
 * ends with an outstanding advance balance.
 *
 * - Clears the remaining advance liability
 * - Records a visible "Advance Write-off" ledger entry
 * - Classifies as non-operating income (contributes to netProfit exactly once)
 * - Does not change cash or operating revenue
 */
export function recordPublisherAdvanceWriteOff(
  finance: FinancialState,
  date: SimDate,
  gameTitle: string,
  forgivenAmount: number
): FinancialState {
  const forgiven = Math.round(forgivenAmount);
  if (forgiven <= 0) return finance;

  const entry: LedgerEntry = {
    id: nextTxId(date.totalDays),
    day: date.totalDays,
    year: date.year,
    month: date.month,
    category: 'advance_write_off',
    description: `Advance Write-off: "${gameTitle}"`,
    amount: 0,
    nonCashAmount: forgiven,
    balanceAfter: finance.cash,
  };

  let acc = finance.currentMonthAccumulator ?? createEmptyMonthAccumulator(date.year, date.month);
  if (date.year > acc.year || (date.year === acc.year && date.month > acc.month)) {
    acc = createEmptyMonthAccumulator(date.year, date.month);
  }
  acc = applyEntryToMonthAccumulator(acc, entry);

  return {
    ...finance,
    ledger: [entry, ...finance.ledger].slice(0, 400),
    currentMonthAccumulator: acc,
    publisherAdvanceLiability: Math.max(
      0,
      (finance.publisherAdvanceLiability ?? 0) - forgiven
    ),
  };
}

export function calculateMonthlyOperatingEstimate(
  office: OfficeGrid,
  employees: Employee[],
  era: HistoricalEra,
  options?: {
    waiveSalaries?: boolean;
    waiveRent?: boolean;
    waiveUpkeep?: boolean;
  }
): {
  salaries: number;
  rent: number;
  upkeep: number;
  total: number;
} {
  const salaries = options?.waiveSalaries
    ? 0
    : employees.reduce((sum, emp) => sum + emp.monthlySalary, 0);

  let ownedTiles = 0;
  for (const row of office.tiles) {
    for (const tile of row) {
      if (tile.isOwned) ownedTiles += 1;
    }
  }

  const rent = options?.waiveRent
    ? 0
    : calculateStudioRent(ownedTiles, era.operatingCostMultiplier);

  const catalogMap = new Map(FURNITURE_CATALOG.map((item) => [item.type, item]));
  const upkeep = options?.waiveUpkeep
    ? 0
    : Math.round(
        office.furniture.reduce((sum, f) => {
          const def = catalogMap.get(f.type);
          return sum + (def ? def.monthlyUpkeep * era.operatingCostMultiplier : 0);
        }, 0)
      );

  return {
    salaries,
    rent,
    upkeep,
    total: salaries + rent + upkeep,
  };
}

export function summarizeMonthFromLedger(
  ledger: LedgerEntry[],
  year: number,
  month: number
): MonthlyFinancialSummary {
  return summarizeMonthFromAccumulator(buildMonthAccumulatorFromLedger(ledger, year, month));
}

export function processMonthEndFinances(
  finance: FinancialState,
  closingYear: number,
  closingMonth: number,
  currentDate: SimDate,
  office: OfficeGrid,
  employees: Employee[],
  era: HistoricalEra,
  options?: {
    waiveSalaries?: boolean;
    waiveRent?: boolean;
    waiveUpkeep?: boolean;
    unlimitedMoney?: boolean;
  }
): FinancialState {
  const estimate = calculateMonthlyOperatingEstimate(office, employees, era, options);

  // Record fixed expenses under the closing month date
  const closingDate: SimDate = {
    year: closingYear,
    month: closingMonth,
    day: 30,
    totalDays: currentDate.totalDays - 1,
  };

  let next = finance;
  if (estimate.salaries > 0) {
    next = recordTransaction(
      next,
      closingDate,
      'salaries',
      `Monthly payroll (${employees.length} staff)`,
      -estimate.salaries
    );
  }
  if (estimate.rent > 0) {
    next = recordTransaction(
      next,
      closingDate,
      'rent',
      'Studio commercial lease',
      -estimate.rent
    );
  }
  if (estimate.upkeep > 0) {
    next = recordTransaction(
      next,
      closingDate,
      'maintenance',
      'Equipment & facility upkeep',
      -estimate.upkeep
    );
  }

  // Monthly loan interest (1.5% per month on active debt) -> Financing Expense
  if (next.debt > 0) {
    const interest = Math.max(50, Math.round(next.debt * 0.015));
    next = recordTransaction(next, closingDate, 'interest', 'Credit line interest', -interest);
  }

  const accMatchesClosing =
    next.currentMonthAccumulator &&
    next.currentMonthAccumulator.year === closingYear &&
    next.currentMonthAccumulator.month === closingMonth;

  const summary = accMatchesClosing
    ? summarizeMonthFromAccumulator(next.currentMonthAccumulator)
    : summarizeMonthFromLedger(next.ledger, closingYear, closingMonth);

  const nextAccumulator =
    next.currentMonthAccumulator &&
    next.currentMonthAccumulator.year === currentDate.year &&
    next.currentMonthAccumulator.month === currentDate.month
      ? next.currentMonthAccumulator
      : createEmptyMonthAccumulator(currentDate.year, currentDate.month);

  const isBankrupt = options?.unlimitedMoney ? false : next.cash < -next.creditLimit;

  return {
    ...next,
    monthlyHistory: [...next.monthlyHistory, summary].slice(-60),
    currentMonthAccumulator: nextAccumulator,
    isBankrupt,
  };
}

export function takeStudioLoan(
  finance: FinancialState,
  date: SimDate,
  amount: number,
  unlimitedMoney = false
): FinancialState | null {
  if (amount <= 0) return null;
  if (finance.debt + amount > finance.creditLimit) return null;
  const updated = recordTransaction(
    finance,
    date,
    'loan',
    `Studio credit draw ($${amount.toLocaleString()})`,
    amount
  );
  return {
    ...updated,
    debt: updated.debt + amount,
    isBankrupt: unlimitedMoney ? false : updated.cash < -updated.creditLimit,
  };
}

export function repayStudioLoan(
  finance: FinancialState,
  date: SimDate,
  amount: number
): FinancialState | null {
  const repayAmt = Math.min(amount, finance.debt);
  if (repayAmt <= 0 || !canAfford(finance, repayAmt)) return null;
  const updated = recordTransaction(
    finance,
    date,
    'loan_repayment',
    `Credit repayment ($${repayAmt.toLocaleString()})`,
    -repayAmt
  );
  return {
    ...updated,
    debt: updated.debt - repayAmt,
  };
}
