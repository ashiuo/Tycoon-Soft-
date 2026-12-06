export type TransactionCategory =
  | 'initial_capital'
  | 'game_sales'
  | 'salaries'
  | 'rent_utilities'
  | 'construction'
  | 'furniture'
  | 'hiring'
  | 'project_dev'
  | 'marketing'
  | 'research'
  | 'training'
  | 'loan'
  | 'loan_repayment';

export interface LedgerEntry {
  id: string;
  day: number;
  year: number;
  month: number;
  category: TransactionCategory;
  description: string;
  amount: number; // positive = income, negative = expense
  balanceAfter: number;
}

export interface MonthlyFinancialSummary {
  year: number;
  month: number;
  revenue: number;
  salaries: number;
  rentAndUpkeep: number;
  development: number;
  marketing: number;
  construction: number;
  researchAndTraining: number;
  other: number;
  netProfit: number;
}

export interface FinancialState {
  cash: number;
  debt: number;
  totalRevenue: number;
  totalExpenses: number;
  ledger: LedgerEntry[];
  monthlyHistory: MonthlyFinancialSummary[];
  creditLimit: number;
  isBankrupt: boolean;
}
