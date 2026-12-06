export type TransactionCategory =
  | 'initial_capital'
  | 'game_sales'
  | 'publisher_advance'
  | 'advance_write_off'
  | 'salaries'
  | 'rent'
  | 'utilities'
  | 'maintenance'
  | 'licenses'
  | 'rent_utilities'
  | 'construction'
  | 'furniture'
  | 'furniture_sale'
  | 'hiring'
  | 'project_dev'
  | 'marketing'
  | 'research'
  | 'training'
  | 'interest'
  | 'loan'
  | 'loan_repayment';

export type TransactionClassification =
  | 'operating_revenue'
  | 'operating_expense'
  | 'financing_expense'
  | 'capex'
  | 'asset_disposal'
  | 'non_operating_income'
  | 'capital_or_financing';

export interface LedgerEntry {
  id: string;
  day: number;
  year: number;
  month: number;
  category: TransactionCategory;
  description: string;
  amount: number; // positive = cash inflow, negative = cash outflow, 0 = non-cash entry
  balanceAfter: number;
  nonCashAmount?: number; // non-cash accounting amount (e.g. non-recourse advance write-off)
}

export interface FacilityAssetState {
  costBasis: number;
  accumulatedDepreciation: number;
  netBookValue: number;
}

export interface CurrentMonthAccumulator {
  year: number;
  month: number;
  operatingRevenue: number;
  salaries: number;
  rent: number;
  utilities: number;
  maintenance: number;
  licenses: number;
  legacyRentAndUpkeep: number;
  hiring: number;
  training: number;
  development: number;
  marketing: number;
  research: number;
  interest: number;
  capexConstruction: number;
  capexFurniture: number;
  furnitureDisposalProceeds: number;
  nonOperatingIncome: number;
  processedTxIds: string[];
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
  // Stage 1 separated accounting fields
  rent?: number;
  utilities?: number;
  maintenance?: number;
  licenses?: number;
  interest?: number;
  capex?: number;
  capexConstruction?: number;
  capexFurniture?: number;
  furnitureDisposalProceeds?: number;
  nonOperatingIncome?: number;
  operatingExpenses?: number;
  ebitda?: number;
  operatingProfit?: number;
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
  facilityAsset: FacilityAssetState;
  currentMonthAccumulator: CurrentMonthAccumulator;
  publisherAdvanceLiability: number;
}
