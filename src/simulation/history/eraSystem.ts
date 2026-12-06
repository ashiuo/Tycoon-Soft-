import {
  DISTRIBUTION_CHANNELS,
  DistributionChannelDef,
  HISTORICAL_ERAS,
  MARKETING_CHANNELS,
  MarketingChannelDef,
  PUBLISHER_OFFERS,
  PublisherOfferDef,
} from '../../data/eras';
import { FLOOR_CATALOG, FURNITURE_CATALOG, WALL_CATALOG } from '../../data/furniture';
import { GAME_FEATURES, LICENSED_ENGINES } from '../../data/genres';
import { PLATFORMS } from '../../data/platforms';
import { TECHNOLOGIES } from '../../data/technologies';
import {
  FloorCatalogItem,
  FurnitureCatalogItem,
  GameEngineDef,
  GameFeatureDef,
  HistoricalEra,
  PlatformDef,
  TechnologyDef,
  WallMaterialCatalogItem,
} from '../../types';

export function getEraForYear(year: number): HistoricalEra {
  const matched = HISTORICAL_ERAS.find(
    (era) => year >= era.startYear && (era.endYear === null || year <= era.endYear)
  );
  if (matched) return matched;
  if (year < HISTORICAL_ERAS[0].startYear) return HISTORICAL_ERAS[0];
  return HISTORICAL_ERAS[HISTORICAL_ERAS.length - 1];
}

export function getAvailablePlatforms(year: number): PlatformDef[] {
  return PLATFORMS.filter(
    (p) => p.releaseYear <= year && (p.retireYear === null || p.retireYear >= year)
  );
}

export function getTechnologiesForYear(year: number): TechnologyDef[] {
  return TECHNOLOGIES.filter((t) => t.availableYear <= year);
}

export function getResearchableTechnologies(year: number, unlockedTechIds: string[]): TechnologyDef[] {
  const unlockedSet = new Set(unlockedTechIds);
  return TECHNOLOGIES.filter(
    (t) =>
      t.availableYear <= year &&
      !unlockedSet.has(t.id) &&
      t.prerequisites.every((req) => unlockedSet.has(req))
  );
}

export function getInitialUnlockedTechs(startYear: number): string[] {
  // Starting in later eras provides foundational technologies from prior eras,
  // while leaving era-current and advanced technologies to be researched.
  return TECHNOLOGIES.filter((t) => t.availableYear <= startYear - 4).map((t) => t.id);
}

export function getAvailableFeatures(year: number, unlockedTechIds: string[]): GameFeatureDef[] {
  const unlocked = new Set(unlockedTechIds);
  return GAME_FEATURES.filter(
    (f) => f.availableYear <= year && (!f.requiredTechId || unlocked.has(f.requiredTechId))
  );
}

export function getAvailableMarketingChannels(year: number): MarketingChannelDef[] {
  return MARKETING_CHANNELS.filter((c) => c.availableYear <= year);
}

export function getAvailableDistributionChannels(year: number): DistributionChannelDef[] {
  return DISTRIBUTION_CHANNELS.filter((d) => d.availableYear <= year);
}

export function getAvailablePublisherOffers(year: number, reputation: number): PublisherOfferDef[] {
  return PUBLISHER_OFFERS.filter(
    (p) => p.availableYear <= year && reputation >= p.minReputation
  );
}

export function getAvailableFurniture(year: number): FurnitureCatalogItem[] {
  return FURNITURE_CATALOG.filter((f) => f.availableYear <= year);
}

export function getAvailableFloors(year: number): FloorCatalogItem[] {
  return FLOOR_CATALOG.filter((f) => f.availableYear <= year);
}

export function getAvailableWallMaterials(year: number): WallMaterialCatalogItem[] {
  return WALL_CATALOG.filter((w) => w.availableYear <= year);
}

export function getAvailableEngines(year: number, studioEngines: GameEngineDef[]): GameEngineDef[] {
  const licensed = LICENSED_ENGINES.filter((e) => e.availableYear <= year);
  return [...studioEngines, ...licensed];
}

export function getEraDeviceVisualTier(year: number): 'retro_crt' | 'beige_tower' | 'flat_lcd' | 'modern_dual' {
  if (year < 1993) return 'retro_crt';
  if (year < 2004) return 'beige_tower';
  if (year < 2015) return 'flat_lcd';
  return 'modern_dual';
}
