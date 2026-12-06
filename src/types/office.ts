export type FloorType = 'outside' | 'wood' | 'carpet' | 'tile' | 'concrete';

export type RoomType =
  | 'unassigned'
  | 'programming'
  | 'design'
  | 'graphics'
  | 'sound'
  | 'qa'
  | 'research'
  | 'meeting'
  | 'reception'
  | 'rest'
  | 'management';

export type TileStructure = 'none' | 'wall' | 'door' | 'window';

export type Direction = 0 | 1 | 2 | 3; // 0: North/Down-facing, 1: East, 2: South, 3: West

export type FurnitureType =
  | 'dev_desk'
  | 'design_desk'
  | 'art_station'
  | 'sound_console'
  | 'qa_rig'
  | 'research_terminal'
  | 'exec_desk'
  | 'coffee_machine'
  | 'lounge_sofa'
  | 'potted_plant'
  | 'bookshelf'
  | 'meeting_table'
  | 'server_rack';

export interface FurnitureCatalogItem {
  type: FurnitureType;
  name: string;
  description: string;
  category: 'workstation' | 'facility' | 'decor';
  width: number;
  height: number;
  cost: number;
  monthlyUpkeep: number;
  availableYear: number;
  isWorkstation: boolean;
  preferredRoom?: RoomType;
  qualityBonus: number;
  fatigueRecoveryBonus: number;
  moraleBonus: number;
  rotatable: boolean;
}

export interface PlacedFurniture {
  id: string;
  type: FurnitureType;
  x: number;
  y: number;
  direction: Direction;
  assignedEmployeeId: string | null;
}

export interface OfficeTile {
  x: number;
  y: number;
  floor: FloorType;
  structure: TileStructure;
  roomType: RoomType;
  isOwned: boolean;
}

export interface RoomQualitySummary {
  roomType: RoomType;
  tileCount: number;
  workstationCount: number;
  qualityScore: number; // 0 - 100
  bonusMultiplier: number; // 0.72 - 1.38
  matchingProfessionCount: number;
  synergyNotes: string[];
  penalties: string[];
}

export interface OfficeGrid {
  width: number;
  height: number;
  tiles: OfficeTile[][]; // [y][x]
  furniture: PlacedFurniture[];
  expansionLevel: number;
}
