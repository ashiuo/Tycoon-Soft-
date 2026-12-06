import {
  FLOOR_CATALOG,
  FURNITURE_CATALOG,
  WALL_CATALOG,
} from '../../data/furniture';
import {
  PRICING_CONFIG,
  calculateFurnitureResaleValue,
} from '../../data/pricingConfig';
import {
  FloorType,
  FurnitureCatalogItem,
  FurnitureType,
  TileStructure,
  WallMaterialType,
} from '../../types';
import { backProjectBaseCost2000, calculateNominalPrice } from './valuationSystem';

const CONSTRUCTION_LAUNCH_YEAR = 1980;

export interface FurnitureBaseCostEntry {
  readonly item: FurnitureCatalogItem;
  readonly baseCost2000: number;
  readonly baseUpkeep2000: number;
}

const furnitureBaseMap = new Map<FurnitureType, FurnitureBaseCostEntry>(
  FURNITURE_CATALOG.map((item) => [
    item.type,
    {
      item,
      baseCost2000: backProjectBaseCost2000(item.cost, item.priceDomain, item.availableYear),
      baseUpkeep2000:
        item.monthlyUpkeep > 0
          ? backProjectBaseCost2000(item.monthlyUpkeep, 'maintenance', item.availableYear)
          : 0,
    },
  ])
);

const floorBaseMap = new Map<FloorType, number>(
  FLOOR_CATALOG.map((item) => [
    item.type,
    backProjectBaseCost2000(item.cost, 'property', item.availableYear),
  ])
);

const wallMaterialBaseMap = new Map<WallMaterialType, number>(
  WALL_CATALOG.map((item) => [
    item.type,
    backProjectBaseCost2000(item.cost, 'property', item.availableYear),
  ])
);

export const CONSTRUCTION_BASE_COSTS_2000 = {
  wall: backProjectBaseCost2000(
    PRICING_CONFIG.construction.wallBuildCost,
    'property',
    CONSTRUCTION_LAUNCH_YEAR
  ),
  door: backProjectBaseCost2000(
    PRICING_CONFIG.construction.doorBuildCost,
    'property',
    CONSTRUCTION_LAUNCH_YEAR
  ),
  window: backProjectBaseCost2000(
    PRICING_CONFIG.construction.windowBuildCost,
    'property',
    CONSTRUCTION_LAUNCH_YEAR
  ),
  expansion: backProjectBaseCost2000(
    PRICING_CONFIG.construction.expansionTileCost,
    'property',
    CONSTRUCTION_LAUNCH_YEAR
  ),
  defaultFloor: backProjectBaseCost2000(
    PRICING_CONFIG.construction.defaultFloorCost,
    'property',
    CONSTRUCTION_LAUNCH_YEAR
  ),
  defaultWallMaterial: backProjectBaseCost2000(
    PRICING_CONFIG.construction.defaultWallMaterialCost,
    'property',
    CONSTRUCTION_LAUNCH_YEAR
  ),
} as const;

function getFurnitureEntry(type: FurnitureType): FurnitureBaseCostEntry {
  const entry = furnitureBaseMap.get(type);
  if (!entry) {
    throw new Error(`Unknown furniture type: ${type}`);
  }
  return entry;
}

export function getFurnitureBaseCost2000(type: FurnitureType): number {
  return getFurnitureEntry(type).baseCost2000;
}

export function getFurnitureBaseUpkeep2000(type: FurnitureType): number {
  return getFurnitureEntry(type).baseUpkeep2000;
}

export function getFurniturePrice(type: FurnitureType, year: number): number {
  const { item, baseCost2000 } = getFurnitureEntry(type);
  return calculateNominalPrice(baseCost2000, item.priceDomain, year);
}

export function getFurnitureMonthlyUpkeep(type: FurnitureType, year: number): number {
  const { item, baseUpkeep2000 } = getFurnitureEntry(type);
  if (item.category === 'decor' || item.monthlyUpkeep <= 0 || baseUpkeep2000 <= 0) {
    return 0;
  }
  return calculateNominalPrice(baseUpkeep2000, 'maintenance', year);
}

export function getFurnitureResaleValue(type: FurnitureType, year: number): number {
  return calculateFurnitureResaleValue(getFurniturePrice(type, year));
}

export function getFloorBaseCost2000(floor: FloorType): number {
  if (floor === 'outside') return 0;
  return floorBaseMap.get(floor) ?? CONSTRUCTION_BASE_COSTS_2000.defaultFloor;
}

export function getFloorMaterialPrice(floor: FloorType, year: number): number {
  if (floor === 'outside') return 0;
  return calculateNominalPrice(getFloorBaseCost2000(floor), 'property', year);
}

export function getWallMaterialBaseCost2000(wallMaterial: WallMaterialType): number {
  return wallMaterialBaseMap.get(wallMaterial) ?? CONSTRUCTION_BASE_COSTS_2000.defaultWallMaterial;
}

export function getWallMaterialPrice(wallMaterial: WallMaterialType, year: number): number {
  return calculateNominalPrice(getWallMaterialBaseCost2000(wallMaterial), 'property', year);
}

export function getStructureBuildBaseCost2000(structure: TileStructure): number {
  switch (structure) {
    case 'wall':
      return CONSTRUCTION_BASE_COSTS_2000.wall;
    case 'door':
      return CONSTRUCTION_BASE_COSTS_2000.door;
    case 'window':
      return CONSTRUCTION_BASE_COSTS_2000.window;
    case 'none':
      return 0;
  }
}

export function getStructureBuildPrice(structure: TileStructure, year: number): number {
  const base2000 = getStructureBuildBaseCost2000(structure);
  if (base2000 <= 0) return 0;
  return calculateNominalPrice(base2000, 'property', year);
}

export function getExpansionTileBaseCost2000(): number {
  return CONSTRUCTION_BASE_COSTS_2000.expansion;
}

export function getExpansionTilePrice(year: number): number {
  return calculateNominalPrice(CONSTRUCTION_BASE_COSTS_2000.expansion, 'property', year);
}
