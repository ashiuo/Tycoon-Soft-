/**
 * Historical Economic Indices (1980–2025+)
 *
 * Configurable game-economic model estimates anchored at Year 2000 = 1.00.
 * Kept strictly separate from individual catalog item prices and unlock years.
 */

export type EconomyDomain =
  | 'labor'
  | 'property'
  | 'hardware'
  | 'publishing'
  | 'utilities'
  | 'software'
  | 'internet';

export const ECONOMY_ANCHOR_YEAR = 2000;

export const ECONOMY_BENCHMARK_YEARS = [
  1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025,
] as const;

export type EconomyBenchmarkYear = (typeof ECONOMY_BENCHMARK_YEARS)[number];

export interface EconomyBenchmarkRow {
  year: EconomyBenchmarkYear;
  labor: number;
  property: number;
  hardware: number;
  publishing: number;
  utilities: number;
  software: number;
  internetRate: number;
  internetDemand: number;
  internet: number;
}

export const ECONOMY_INDEX_BENCHMARKS: readonly EconomyBenchmarkRow[] = [
  {
    year: 1980,
    labor: 0.58,
    property: 0.52,
    hardware: 1.4,
    publishing: 0.4,
    utilities: 0.62,
    software: 0.45,
    internetRate: 0,
    internetDemand: 0,
    internet: 0,
  },
  {
    year: 1985,
    labor: 0.68,
    property: 0.65,
    hardware: 1.25,
    publishing: 0.54,
    utilities: 0.72,
    software: 0.6,
    internetRate: 0,
    internetDemand: 0,
    internet: 0,
  },
  {
    year: 1990,
    labor: 0.8,
    property: 0.78,
    hardware: 1.12,
    publishing: 0.72,
    utilities: 0.82,
    software: 0.78,
    internetRate: 0,
    internetDemand: 0,
    internet: 0,
  },
  {
    year: 1995,
    labor: 0.9,
    property: 0.88,
    hardware: 1.04,
    publishing: 0.88,
    utilities: 0.9,
    software: 0.9,
    internetRate: 1.35,
    internetDemand: 0.55,
    internet: 0.74,
  },
  {
    year: 2000,
    labor: 1.0,
    property: 1.0,
    hardware: 1.0,
    publishing: 1.0,
    utilities: 1.0,
    software: 1.0,
    internetRate: 1.0,
    internetDemand: 1.0,
    internet: 1.0,
  },
  {
    year: 2005,
    labor: 1.14,
    property: 1.16,
    hardware: 0.94,
    publishing: 1.35,
    utilities: 1.12,
    software: 1.08,
    internetRate: 0.82,
    internetDemand: 1.45,
    internet: 1.19,
  },
  {
    year: 2010,
    labor: 1.32,
    property: 1.32,
    hardware: 0.88,
    publishing: 1.85,
    utilities: 1.24,
    software: 1.16,
    internetRate: 0.72,
    internetDemand: 2.0,
    internet: 1.44,
  },
  {
    year: 2015,
    labor: 1.54,
    property: 1.5,
    hardware: 0.9,
    publishing: 2.35,
    utilities: 1.35,
    software: 1.24,
    internetRate: 0.68,
    internetDemand: 2.45,
    internet: 1.67,
  },
  {
    year: 2020,
    labor: 1.8,
    property: 1.72,
    hardware: 0.92,
    publishing: 2.9,
    utilities: 1.46,
    software: 1.3,
    internetRate: 0.65,
    internetDemand: 2.9,
    internet: 1.89,
  },
  {
    year: 2025,
    labor: 2.05,
    property: 1.95,
    hardware: 0.94,
    publishing: 3.35,
    utilities: 1.62,
    software: 1.35,
    internetRate: 0.64,
    internetDemand: 3.3,
    internet: 2.11,
  },
] as const;

export const POST_2025_ANNUAL_RATES: Record<EconomyDomain, number> = {
  labor: 0.022,
  property: 0.022,
  hardware: 0.0,
  publishing: 0.02,
  utilities: 0.018,
  software: 0.012,
  internet: 0.015,
};

function roundIndex(value: number): number {
  return Number(value.toFixed(4));
}

function interpolateSeries(
  year: number,
  selector: (row: EconomyBenchmarkRow) => number,
  post2025AnnualRate: number
): number {
  const first = ECONOMY_INDEX_BENCHMARKS[0];
  if (year <= first.year) {
    return roundIndex(selector(first));
  }

  const last = ECONOMY_INDEX_BENCHMARKS[ECONOMY_INDEX_BENCHMARKS.length - 1];
  if (year >= last.year) {
    if (year === last.year || post2025AnnualRate === 0) {
      return roundIndex(selector(last));
    }
    const yearsBeyond = year - last.year;
    return roundIndex(selector(last) * Math.pow(1 + post2025AnnualRate, yearsBeyond));
  }

  for (let i = 0; i < ECONOMY_INDEX_BENCHMARKS.length - 1; i += 1) {
    const low = ECONOMY_INDEX_BENCHMARKS[i];
    const high = ECONOMY_INDEX_BENCHMARKS[i + 1];
    if (year >= low.year && year <= high.year) {
      if (year === low.year) return roundIndex(selector(low));
      if (year === high.year) return roundIndex(selector(high));
      const t = (year - low.year) / (high.year - low.year);
      const lowVal = selector(low);
      const highVal = selector(high);
      return roundIndex(lowVal + (highVal - lowVal) * t);
    }
  }

  return roundIndex(selector(last));
}

export function getDomainIndex(domain: EconomyDomain, year: number): number {
  if (domain === 'internet' && year < 1995) {
    return 0;
  }
  return interpolateSeries(year, (row) => row[domain], POST_2025_ANNUAL_RATES[domain]);
}

export function getInternetBreakdown(year: number): {
  rate: number;
  demand: number;
  index: number;
} {
  if (year < 1995) {
    return { rate: 0, demand: 0, index: 0 };
  }
  const index = getDomainIndex('internet', year);
  const last = ECONOMY_INDEX_BENCHMARKS[ECONOMY_INDEX_BENCHMARKS.length - 1];
  if (year > last.year) {
    const scale = index / last.internet;
    return {
      rate: roundIndex(last.internetRate),
      demand: roundIndex(last.internetDemand * scale),
      index,
    };
  }
  const rate = interpolateSeries(year, (row) => row.internetRate, 0);
  const demand = interpolateSeries(year, (row) => row.internetDemand, POST_2025_ANNUAL_RATES.internet);
  return { rate, demand, index };
}

/**
 * Blended Maintenance Index = 0.60 * propertyIndex + 0.40 * hardwareIndex.
 */
export function getBlendedMaintenanceIndex(year: number): number {
  const property = getDomainIndex('property', year);
  const hardware = getDomainIndex('hardware', year);
  return roundIndex(0.6 * property + 0.4 * hardware);
}
