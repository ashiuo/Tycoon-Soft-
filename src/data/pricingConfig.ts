/**
 * Centralized Economic & Pricing Configuration.
 *
 * All core monetary costs, resale multipliers, operating expense formulas,
 * staffing fees, engine R&D costs, and market reference price points live here
 * so future economy balancing can be tuned in one place without UI or engine edits.
 *
 * NOTE: Historical unlock years and era gates remain separate in era/platform/catalog data.
 */

export const PRICING_CONFIG = {
  furniture: {
    resaleRefundRate: 0.6,
  },
  construction: {
    wallBuildCost: 120,
    doorBuildCost: 220,
    windowBuildCost: 260,
    expansionTileCost: 180,
    defaultFloorCost: 40,
    defaultWallMaterialCost: 20,
  },
  operating: {
    baseRentPerTile: 12,
  },
  staff: {
    trainingWorkshopCost: 900,
    candidateSearchCost: 400,
  },
  engines: {
    createBaseCost: 12000,
    createFeatureCost: 1800,
    upgradeBaseCost: 4500,
    upgradeFeatureCost: 1400,
    upgradeTierJumpCost: 3000,
  },
  market: {
    idealMobileRetailPrice: 10,
    idealStandardRetailPrice: 45,
    baseWeeklyUnits: 420,
    competitorMarketingPerPower: 180,
    defaultProjectBudget: 8000,
    defaultModernMobileSuggestedPrice: 25,
    defaultStandardSuggestedPrice: 40,
  },
} as const;

export function calculateFurnitureResaleValue(purchaseCost: number): number {
  return Math.round(purchaseCost * PRICING_CONFIG.furniture.resaleRefundRate);
}

export function calculateProprietaryEngineCost(featureCount: number): number {
  return (
    PRICING_CONFIG.engines.createBaseCost +
    featureCount * PRICING_CONFIG.engines.createFeatureCost
  );
}

export function calculateEngineUpgradeCost(
  addedFeatureCount: number,
  tierIncreased: boolean
): number {
  return (
    PRICING_CONFIG.engines.upgradeBaseCost +
    addedFeatureCount * PRICING_CONFIG.engines.upgradeFeatureCost +
    (tierIncreased ? PRICING_CONFIG.engines.upgradeTierJumpCost : 0)
  );
}

export function calculateStudioRent(
  ownedTileCount: number,
  operatingCostMultiplier: number
): number {
  return Math.round(
    ownedTileCount * PRICING_CONFIG.operating.baseRentPerTile * operatingCostMultiplier
  );
}
