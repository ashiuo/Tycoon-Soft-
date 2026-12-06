import { FURNITURE_CATALOG } from '../../data/furniture';
import { calculateStudioRent } from '../../data/pricingConfig';
import {
  Employee,
  FinancialState,
  HistoricalEra,
  LedgerEntry,
  MonthlyFinancialSummary,
  OfficeGrid,
  SimDate,
  TransactionCategory,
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

  return {
    cash: startingCapital,
    debt: 0,
    totalRevenue: 0,
    totalExpenses: 0,
    ledger: [initialEntry],
    monthlyHistory: [],
    creditLimit: 50000,
    isBankrupt: false,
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

  return {
    ...finance,
    cash: nextCash,
    totalRevenue: rounded > 0 && category !== 'initial_capital' && category !== 'loan'
      ? finance.totalRevenue + rounded
      : finance.totalRevenue,
    totalExpenses: rounded < 0 && category !== 'loan_repayment'
      ? finance.totalExpenses + Math.abs(rounded)
      : finance.totalExpenses,
    ledger: [entry, ...finance.ledger].slice(0, 400),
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
  const entries = ledger.filter((e) => e.year === year && e.month === month);
  let revenue = 0;
  let salaries = 0;
  let rentAndUpkeep = 0;
  let development = 0;
  let marketing = 0;
  let construction = 0;
  let researchAndTraining = 0;
  let other = 0;

  for (const e of entries) {
    if (e.category === 'initial_capital' || e.category === 'loan' || e.category === 'loan_repayment') {
      continue;
    }
    if (e.amount > 0) {
      revenue += e.amount;
    } else {
      const abs = Math.abs(e.amount);
      switch (e.category) {
        case 'salaries':
          salaries += abs;
          break;
        case 'rent_utilities':
          rentAndUpkeep += abs;
          break;
        case 'project_dev':
          development += abs;
          break;
        case 'marketing':
          marketing += abs;
          break;
        case 'construction':
        case 'furniture':
          construction += abs;
          break;
        case 'research':
        case 'training':
          researchAndTraining += abs;
          break;
        default:
          other += abs;
          break;
      }
    }
  }

  const totalOut =
    salaries + rentAndUpkeep + development + marketing + construction + researchAndTraining + other;

  return {
    year,
    month,
    revenue,
    salaries,
    rentAndUpkeep,
    development,
    marketing,
    construction,
    researchAndTraining,
    other,
    netProfit: revenue - totalOut,
  };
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
  if (estimate.rent + estimate.upkeep > 0) {
    next = recordTransaction(
      next,
      closingDate,
      'rent_utilities',
      'Studio lease, utilities & equipment upkeep',
      -(estimate.rent + estimate.upkeep)
    );
  }

  // Monthly loan interest (1.5% per month on active debt)
  if (next.debt > 0) {
    const interest = Math.max(50, Math.round(next.debt * 0.015));
    next = recordTransaction(next, closingDate, 'rent_utilities', 'Credit line interest', -interest);
  }

  const summary = summarizeMonthFromLedger(next.ledger, closingYear, closingMonth);
  const isBankrupt = options?.unlimitedMoney ? false : next.cash < -next.creditLimit;

  return {
    ...next,
    monthlyHistory: [...next.monthlyHistory, summary].slice(-60),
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
