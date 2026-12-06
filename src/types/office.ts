export type FloorType =
  | 'outside'
  | 'wood'
  | 'carpet'
  | 'tile'
  | 'concrete'
  | 'linoleum'
  | 'brick_tile'
  | 'terrazzo'
  | 'acoustic_panel_floor'
  | 'premium_parquet'
  | 'glass_tile';

export type WallMaterialType =
  | 'drywall'
  | 'brick'
  | 'wood_panel'
  | 'metal'
  | 'glass_partition';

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
  | 'standing_desk'
  | 'design_desk'
  | 'drafting_table'
  | 'art_station'
  | 'sound_console'
  | 'qa_rig'
  | 'research_terminal'
  | 'exec_desk'
  | 'reception_desk'
  | 'coffee_machine'
  | 'water_cooler'
  | 'espresso_bar'
  | 'lounge_sofa'
  | 'potted_plant'
  | 'bookshelf'
  | 'meeting_table'
  | 'server_rack'
  | 'server_cluster'
  | 'filing_cabinet'
  | 'floor_lamp'
  | 'game_poster'
  | 'trophy_case'
  | 'studio_banner'
  | 'whiteboard_wall'
  | 'snack_vending'
  | 'arcade_cabinet'
  | 'arcade_twin'
  | 'ergo_chair'
  | 'sound_booth'
  | 'mocap_rig';

export interface FloorCatalogItem {
  type: FloorType;
  name: string;
  cost: number;
  availableYear: number;
  comfortBonus: number;
  prestigeBonus: number;
  description: string;
}

export interface WallMaterialCatalogItem {
  type: WallMaterialType;
  name: string;
  cost: number;
  availableYear: number;
  comfortBonus: number;
  prestigeBonus: number;
  description: string;
}

export interface FurnitureCatalogItem {
  type: FurnitureType;
  name: string;
  description: string;
  category: 'workstation' | 'facility' | 'decor';
  priceDomain: 'hardware' | 'property';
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

export interface StoredFurnitureItem {
  id: string;
  type: FurnitureType;
  direction: Direction;
  storedAtDay: number;
}

export interface OfficeTile {
  x: number;
  y: number;
  floor: FloorType;
  structure: TileStructure;
  wallMaterial?: WallMaterialType;
  roomType: RoomType;
  roomId?: string | null;
  isOwned: boolean;
}

export interface OfficeRoom {
  id: string;
  name: string;
  roomType: RoomType;
  tiles: Array<{ x: number; y: number }>;
  wallMaterial: WallMaterialType;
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
  inventory: StoredFurnitureItem[];
  rooms: OfficeRoom[];
  expansionLevel: number;
}
