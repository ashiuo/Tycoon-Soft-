import {
  EconomyDomain,
  getBlendedMaintenanceIndex,
  getDomainIndex,
} from '../../data/economyIndex';

export type ValuationDomain = EconomyDomain | 'maintenance';

export interface HistoricalEconomySnapshot {
  year: number;
  labor: number;
  property: number;
  hardware: number;
  publishing: number;
  utilities: number;
  software: number;
  internet: number;
  maintenance: number;
}

export function getValuationIndex(domain: ValuationDomain, year: number): number {
  if (domain === 'maintenance') {
    return getBlendedMaintenanceIndex(year);
  }
  return getDomainIndex(domain, year);
}

/**
 * Deterministic clean rounding helper for nominal studio prices.
 */
export function cleanRoundPrice(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  if (raw < 20) return Math.max(1, Math.round(raw));
  if (raw < 100) return Math.round(raw / 5) * 5;
  if (raw < 1000) return Math.round(raw / 10) * 10;
  if (raw < 10000) return Math.round(raw / 25) * 25;
  return Math.round(raw / 100) * 100;
}

/**
 * Computes a deterministic nominal USD price from a Year-2000 base cost,
 * domain curve, year, and optional item spec multiplier.
 */
export function calculateNominalPrice(
  baseCost2000: number,
  domain: ValuationDomain,
  year: number,
  options?: {
    specMultiplier?: number;
    cleanRound?: boolean;
  }
): number {
  if (!Number.isFinite(baseCost2000) || baseCost2000 <= 0) return 0;
  const specMultiplier = options?.specMultiplier ?? 1;
  if (!Number.isFinite(specMultiplier) || specMultiplier <= 0) return 0;

  const index = getValuationIndex(domain, year);
  if (index <= 0) return 0;

  const raw = baseCost2000 * index * specMultiplier;
  return options?.cleanRound === false ? Math.round(raw) : cleanRoundPrice(raw);
}

/**
 * Derives a virtual Year-2000 base cost from a known target nominal price in an
 * available year (`baseCost2000 = round(targetCost / (index * specMultiplier))`).
 */
export function backProjectBaseCost2000(
  targetLaunchCost: number,
  domain: ValuationDomain,
  availableYear: number,
  specMultiplier = 1
): number {
  if (!Number.isFinite(targetLaunchCost) || targetLaunchCost <= 0) return 0;
  if (!Number.isFinite(specMultiplier) || specMultiplier <= 0) return 0;

  const index = getValuationIndex(domain, availableYear);
  if (index <= 0) return 0;

  return Math.round(targetLaunchCost / (index * specMultiplier));
}

export function getHistoricalEconomySnapshot(year: number): HistoricalEconomySnapshot {
  return {
    year,
    labor: getDomainIndex('labor', year),
    property: getDomainIndex('property', year),
    hardware: getDomainIndex('hardware', year),
    publishing: getDomainIndex('publishing', year),
    utilities: getDomainIndex('utilities', year),
    software: getDomainIndex('software', year),
    internet: getDomainIndex('internet', year),
    maintenance: getBlendedMaintenanceIndex(year),
  };
}
