import {
  FLOOR_CATALOG,
  FURNITURE_CATALOG,
  ROOM_TYPES_CLEAN,
  WALL_CATALOG,
} from '../../data/furniture';
import { getStructureBuildPrice } from '../economy/catalogPricing';
import {
  Direction,
  FloorType,
  FurnitureCatalogItem,
  FurnitureType,
  OfficeGrid,
  OfficeRoom,
  OfficeTile,
  PlacedFurniture,
  RoomQualitySummary,
  RoomType,
  StoredFurnitureItem,
  TileStructure,
  WallMaterialType,
} from '../../types';

export const OFFICE_GRID_WIDTH = 22;
export const OFFICE_GRID_HEIGHT = 16;
export const MIN_ROOM_TILES = 4;

let furnitureSeq = 0;
let roomSeq = 0;

function extractTrailingNumber(id: string, prefix: string): number {
  if (!id.startsWith(prefix)) return 0;
  const num = Number(id.slice(prefix.length));
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function syncFurnitureIdCounter(
  furniture: PlacedFurniture[],
  inventory: StoredFurnitureItem[] = []
): void {
  let maxId = furnitureSeq;
  for (const item of furniture) {
    maxId = Math.max(maxId, extractTrailingNumber(item.id, 'furn_'));
  }
  for (const stored of inventory) {
    maxId = Math.max(maxId, extractTrailingNumber(stored.id, 'furn_'));
  }
  furnitureSeq = maxId;
}

export function syncRoomIdCounter(rooms: OfficeRoom[] = []): void {
  let maxId = roomSeq;
  for (const room of rooms) {
    maxId = Math.max(maxId, extractTrailingNumber(room.id, 'room_'));
  }
  roomSeq = maxId;
}

function nextFurnitureId(): string {
  furnitureSeq += 1;
  return `furn_${furnitureSeq}`;
}

function nextRoomId(): string {
  roomSeq += 1;
  return `room_${roomSeq}`;
}

export function getCatalogItem(type: FurnitureType): FurnitureCatalogItem {
  const item = FURNITURE_CATALOG.find((f) => f.type === type);
  if (!item) {
    throw new Error(`Unknown furniture type: ${type}`);
  }
  return item;
}

export function getFurnitureFootprint(
  item: FurnitureCatalogItem,
  x: number,
  y: number,
  direction: Direction
): Array<{ x: number; y: number }> {
  const rotated = direction === 1 || direction === 3;
  const w = rotated ? item.height : item.width;
  const h = rotated ? item.width : item.height;
  const cells: Array<{ x: number; y: number }> = [];
  for (let dy = 0; dy < h; dy += 1) {
    for (let dx = 0; dx < w; dx += 1) {
      cells.push({ x: x + dx, y: y + dy });
    }
  }
  return cells;
}

function defaultRoomName(roomType: RoomType, existingRooms: OfficeRoom[]): string {
  const base = ROOM_TYPES_CLEAN.find((r) => r.type === roomType)?.name ?? 'Studio Room';
  const count = existingRooms.filter((r) => r.roomType === roomType).length;
  return count === 0 ? base : `${base} ${count + 1}`;
}

export function deriveRoomsFromTiles(tiles: OfficeTile[][]): {
  tiles: OfficeTile[][];
  rooms: OfficeRoom[];
} {
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  const visited = new Set<string>();
  const rooms: OfficeRoom[] = [];
  const nextTiles = tiles.map((row) =>
    row.map((t) => ({
      ...t,
      wallMaterial: t.wallMaterial ?? 'drywall',
      roomId: null as string | null,
    }))
  );

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const tile = nextTiles[y][x];
      const key = `${x},${y}`;
      if (
        visited.has(key) ||
        !tile.isOwned ||
        tile.structure === 'wall' ||
        tile.structure === 'window' ||
        tile.structure === 'door' ||
        tile.roomType === 'unassigned'
      ) {
        continue;
      }

      const targetType = tile.roomType;
      const queue: Array<{ x: number; y: number }> = [{ x, y }];
      const component: Array<{ x: number; y: number }> = [];
      visited.add(key);

      while (queue.length > 0) {
        const curr = queue.shift()!;
        component.push(curr);

        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = curr.x + dx;
          const ny = curr.y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const nKey = `${nx},${ny}`;
          if (visited.has(nKey)) continue;
          const nt = nextTiles[ny][nx];
          if (
            !nt.isOwned ||
            nt.structure === 'wall' ||
            nt.structure === 'window' ||
            nt.structure === 'door' ||
            nt.roomType !== targetType
          ) {
            continue;
          }
          visited.add(nKey);
          queue.push({ x: nx, y: ny });
        }
      }

      const roomId = nextRoomId();
      const name = defaultRoomName(targetType, rooms);
      for (const cell of component) {
        nextTiles[cell.y][cell.x].roomId = roomId;
      }
      rooms.push({
        id: roomId,
        name,
        roomType: targetType,
        tiles: component,
        wallMaterial: 'drywall',
      });
    }
  }

  return { tiles: nextTiles, rooms };
}

export function createStarterOffice(): OfficeGrid {
  const rawTiles: OfficeTile[][] = [];
  const startX = 5;
  const endX = 16; // 12 wide
  const startY = 4;
  const endY = 11; // 8 tall

  for (let y = 0; y < OFFICE_GRID_HEIGHT; y += 1) {
    const row: OfficeTile[] = [];
    for (let x = 0; x < OFFICE_GRID_WIDTH; x += 1) {
      const inBounds = x >= startX && x <= endX && y >= startY && y <= endY;
      const isPerimeter =
        inBounds && (x === startX || x === endX || y === startY || y === endY);

      let structure: TileStructure = 'none';
      if (isPerimeter) {
        if (y === endY && (x === 10 || x === 11)) {
          structure = 'door';
        } else if (
          (y === startY && (x === 7 || x === 8 || x === 13 || x === 14)) ||
          (x === startX && (y === 6 || y === 8))
        ) {
          structure = 'window';
        } else {
          structure = 'wall';
        }
      }

      // Partition inside: x === 12 separates main dev space from rest/meeting lounge
      if (inBounds && x === 12 && y > startY && y < endY) {
        structure = y === 7 ? 'door' : 'wall';
      }

      let roomType: RoomType = 'unassigned';
      if (inBounds && structure === 'none') {
        if (x < 12) {
          roomType = 'programming';
        } else {
          roomType = 'rest';
        }
      }

      row.push({
        x,
        y,
        floor: inBounds ? (x >= 12 ? 'tile' : 'wood') : 'outside',
        structure,
        wallMaterial: 'drywall',
        roomType,
        roomId: null,
        isOwned: inBounds,
      });
    }
    rawTiles.push(row);
  }

  const { tiles, rooms } = deriveRoomsFromTiles(rawTiles);

  const starterFurniture: PlacedFurniture[] = [
    { id: nextFurnitureId(), type: 'dev_desk', x: 7, y: 6, direction: 0, assignedEmployeeId: null },
    { id: nextFurnitureId(), type: 'design_desk', x: 9, y: 6, direction: 0, assignedEmployeeId: null },
    { id: nextFurnitureId(), type: 'coffee_machine', x: 15, y: 5, direction: 0, assignedEmployeeId: null },
    { id: nextFurnitureId(), type: 'lounge_sofa', x: 13, y: 9, direction: 0, assignedEmployeeId: null },
    { id: nextFurnitureId(), type: 'potted_plant', x: 6, y: 5, direction: 0, assignedEmployeeId: null },
    { id: nextFurnitureId(), type: 'potted_plant', x: 15, y: 10, direction: 0, assignedEmployeeId: null },
  ];

  return {
    width: OFFICE_GRID_WIDTH,
    height: OFFICE_GRID_HEIGHT,
    tiles,
    furniture: starterFurniture,
    inventory: [],
    rooms,
    expansionLevel: 1,
  };
}

export function isInsideGrid(grid: OfficeGrid, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < grid.width && y < grid.height;
}

export function isTileWalkable(grid: OfficeGrid, x: number, y: number): boolean {
  if (!isInsideGrid(grid, x, y)) return false;
  const tile = grid.tiles[y][x];
  if (!tile.isOwned) return false;
  if (tile.structure === 'wall' || tile.structure === 'window') return false;
  return true;
}

export function isTileOccupiedByFurniture(
  grid: OfficeGrid,
  x: number,
  y: number,
  ignoreFurnitureId?: string
): boolean {
  for (const placed of grid.furniture) {
    if (ignoreFurnitureId && placed.id === ignoreFurnitureId) continue;
    const item = getCatalogItem(placed.type);
    const cells = getFurnitureFootprint(item, placed.x, placed.y, placed.direction);
    if (cells.some((c) => c.x === x && c.y === y)) {
      return true;
    }
  }
  return false;
}

export function canPlaceFurniture(
  grid: OfficeGrid,
  type: FurnitureType,
  x: number,
  y: number,
  direction: Direction,
  ignoreFurnitureId?: string
): { valid: boolean; reason?: string } {
  const item = getCatalogItem(type);
  const cells = getFurnitureFootprint(item, x, y, direction);

  for (const cell of cells) {
    if (!isInsideGrid(grid, cell.x, cell.y)) {
      return { valid: false, reason: 'Outside studio lot' };
    }
    const tile = grid.tiles[cell.y][cell.x];
    if (!tile.isOwned) {
      return { valid: false, reason: 'Expand office floor here first' };
    }
    if (tile.structure !== 'none') {
      return { valid: false, reason: 'Cannot place on walls or doors' };
    }
    if (isTileOccupiedByFurniture(grid, cell.x, cell.y, ignoreFurnitureId)) {
      return { valid: false, reason: 'Space already occupied' };
    }
  }

  return { valid: true };
}

export function placeFurnitureOnGrid(
  grid: OfficeGrid,
  type: FurnitureType,
  x: number,
  y: number,
  direction: Direction,
  explicitId?: string
): { grid: OfficeGrid; placed: PlacedFurniture } | null {
  const check = canPlaceFurniture(grid, type, x, y, direction);
  if (!check.valid) return null;
  if (explicitId && grid.furniture.some((f) => f.id === explicitId)) {
    return null;
  }

  const placed: PlacedFurniture = {
    id: explicitId ?? nextFurnitureId(),
    type,
    x,
    y,
    direction,
    assignedEmployeeId: null,
  };

  return {
    grid: {
      ...grid,
      furniture: [...grid.furniture, placed],
    },
    placed,
  };
}

export function removeFurnitureFromGrid(
  grid: OfficeGrid,
  furnitureId: string
): { grid: OfficeGrid; removed: PlacedFurniture } | null {
  const target = grid.furniture.find((f) => f.id === furnitureId);
  if (!target) return null;
  return {
    grid: {
      ...grid,
      furniture: grid.furniture.filter((f) => f.id !== furnitureId),
    },
    removed: target,
  };
}

export function storeFurnitureOnGrid(
  grid: OfficeGrid,
  furnitureId: string,
  storedAtDay: number
): { grid: OfficeGrid; stored: StoredFurnitureItem } | null {
  const target = grid.furniture.find((f) => f.id === furnitureId);
  if (!target) return null;
  const inventory = grid.inventory ?? [];
  if (inventory.some((item) => item.id === target.id)) {
    return null;
  }

  const stored: StoredFurnitureItem = {
    id: target.id,
    type: target.type,
    direction: target.direction,
    storedAtDay,
  };

  return {
    grid: {
      ...grid,
      furniture: grid.furniture.filter((f) => f.id !== furnitureId),
      inventory: [...inventory, stored],
    },
    stored,
  };
}

export function createInventoryFurnitureItem(
  type: FurnitureType,
  storedAtDay: number
): StoredFurnitureItem {
  // Validate furniture type exists in catalog
  getCatalogItem(type);
  return {
    id: nextFurnitureId(),
    type,
    direction: 0,
    storedAtDay,
  };
}

export function retrieveFurnitureFromInventory(
  grid: OfficeGrid,
  inventoryItemId: string,
  x: number,
  y: number,
  direction?: Direction
): { valid: true; grid: OfficeGrid; placed: PlacedFurniture } | { valid: false; reason: string } {
  const inventory = grid.inventory ?? [];
  const item = inventory.find((i) => i.id === inventoryItemId);
  if (!item) {
    return { valid: false, reason: 'Item not found in company inventory' };
  }
  if (grid.furniture.some((f) => f.id === item.id)) {
    return { valid: false, reason: 'Item is already placed in the office' };
  }

  const targetDir = direction ?? item.direction;
  const check = canPlaceFurniture(grid, item.type, x, y, targetDir);
  if (!check.valid) {
    return { valid: false, reason: check.reason ?? 'Cannot place furniture here' };
  }

  const placed: PlacedFurniture = {
    id: item.id,
    type: item.type,
    x,
    y,
    direction: targetDir,
    assignedEmployeeId: null,
  };

  return {
    valid: true,
    grid: {
      ...grid,
      furniture: [...grid.furniture, placed],
      inventory: inventory.filter((i) => i.id !== inventoryItemId),
    },
    placed,
  };
}

export function sellInventoryFurnitureFromGrid(
  grid: OfficeGrid,
  inventoryItemId: string
): { grid: OfficeGrid; removed: StoredFurnitureItem } | null {
  const inventory = grid.inventory ?? [];
  const target = inventory.find((i) => i.id === inventoryItemId);
  if (!target) return null;
  return {
    grid: {
      ...grid,
      inventory: inventory.filter((i) => i.id !== inventoryItemId),
    },
    removed: target,
  };
}

export function moveFurnitureOnGrid(
  grid: OfficeGrid,
  furnitureId: string,
  newX: number,
  newY: number,
  newDir: Direction
): OfficeGrid | null {
  const target = grid.furniture.find((f) => f.id === furnitureId);
  if (!target) return null;
  const check = canPlaceFurniture(grid, target.type, newX, newY, newDir, furnitureId);
  if (!check.valid) return null;

  return {
    ...grid,
    furniture: grid.furniture.map((f) =>
      f.id === furnitureId ? { ...f, x: newX, y: newY, direction: newDir } : f
    ),
  };
}

export function canPlaceStructure(
  grid: OfficeGrid,
  x: number,
  y: number,
  structure: TileStructure
): { valid: boolean; reason?: string } {
  if (!isInsideGrid(grid, x, y)) return { valid: false, reason: 'Out of bounds' };
  const tile = grid.tiles[y][x];
  if (!tile.isOwned) return { valid: false, reason: 'Expand floor area first' };
  if (tile.structure === structure) return { valid: false, reason: 'Already built here' };
  if (structure !== 'none' && isTileOccupiedByFurniture(grid, x, y)) {
    return { valid: false, reason: 'Remove furniture first' };
  }
  return { valid: true };
}

export function setStructureOnGrid(
  grid: OfficeGrid,
  x: number,
  y: number,
  structure: TileStructure,
  wallMaterial?: WallMaterialType
): OfficeGrid | null {
  const check = canPlaceStructure(grid, x, y, structure);
  if (!check.valid) return null;

  const oldTile = grid.tiles[y][x];
  let rooms = grid.rooms ?? [];
  let nextRoomIdVal = oldTile.roomId ?? null;
  let nextRoomType = oldTile.roomType;

  // Placing a wall/window/door removes that tile from a room's interior tile list
  if (structure !== 'none' && nextRoomIdVal) {
    rooms = rooms
      .map((r) =>
        r.id === nextRoomIdVal
          ? { ...r, tiles: r.tiles.filter((c) => !(c.x === x && c.y === y)) }
          : r
      )
      .filter((r) => r.tiles.length > 0);
    nextRoomIdVal = null;
    nextRoomType = 'unassigned';
  }

  const tiles = grid.tiles.map((row, ry) =>
    ry === y
      ? row.map((t, rx) =>
          rx === x
            ? {
                ...t,
                structure,
                wallMaterial: wallMaterial ?? t.wallMaterial ?? 'drywall',
                roomId: nextRoomIdVal,
                roomType: nextRoomType,
              }
            : t
        )
      : row
  );
  return { ...grid, tiles, rooms };
}

export function setWallMaterialOnGrid(
  grid: OfficeGrid,
  x: number,
  y: number,
  wallMaterial: WallMaterialType
): OfficeGrid | null {
  if (!isInsideGrid(grid, x, y)) return null;
  const tile = grid.tiles[y][x];
  if (!tile.isOwned || (tile.structure !== 'wall' && tile.structure !== 'window')) return null;
  if ((tile.wallMaterial ?? 'drywall') === wallMaterial) return null;

  const tiles = grid.tiles.map((row, ry) =>
    ry === y ? row.map((t, rx) => (rx === x ? { ...t, wallMaterial } : t)) : row
  );
  return { ...grid, tiles };
}

export function setFloorOnGrid(
  grid: OfficeGrid,
  x: number,
  y: number,
  floor: FloorType
): OfficeGrid | null {
  if (!isInsideGrid(grid, x, y)) return null;
  const tile = grid.tiles[y][x];
  if (!tile.isOwned || floor === 'outside') return null;
  if (tile.floor === floor) return null;

  const tiles = grid.tiles.map((row, ry) =>
    ry === y ? row.map((t, rx) => (rx === x ? { ...t, floor } : t)) : row
  );
  return { ...grid, tiles };
}

export function setRoomTypeOnGrid(
  grid: OfficeGrid,
  x: number,
  y: number,
  roomType: RoomType
): OfficeGrid | null {
  if (!isInsideGrid(grid, x, y)) return null;
  const tile = grid.tiles[y][x];
  if (!tile.isOwned) return null;
  if (tile.structure === 'wall' || tile.structure === 'window') return null;
  if (tile.roomType === roomType) return null;

  let rooms = (grid.rooms ?? []).map((r) => ({ ...r, tiles: [...r.tiles] }));
  if (tile.roomId) {
    rooms = rooms
      .map((r) =>
        r.id === tile.roomId
          ? { ...r, tiles: r.tiles.filter((c) => !(c.x === x && c.y === y)) }
          : r
      )
      .filter((r) => r.tiles.length > 0);
  }

  let assignedRoomId: string | null = null;
  if (roomType !== 'unassigned') {
    const adjacentRoom = rooms.find(
      (r) =>
        r.roomType === roomType &&
        r.tiles.some((c) => Math.abs(c.x - x) + Math.abs(c.y - y) === 1)
    );
    if (adjacentRoom) {
      adjacentRoom.tiles.push({ x, y });
      assignedRoomId = adjacentRoom.id;
    } else {
      const id = nextRoomId();
      const created: OfficeRoom = {
        id,
        name: defaultRoomName(roomType, rooms),
        roomType,
        tiles: [{ x, y }],
        wallMaterial: 'drywall',
      };
      rooms.push(created);
      assignedRoomId = id;
    }
  }

  const tiles = grid.tiles.map((row, ry) =>
    ry === y
      ? row.map((t, rx) => (rx === x ? { ...t, roomType, roomId: assignedRoomId } : t))
      : row
  );
  return { ...grid, tiles, rooms };
}

export function canExpandTile(grid: OfficeGrid, x: number, y: number): boolean {
  if (!isInsideGrid(grid, x, y)) return false;
  const tile = grid.tiles[y][x];
  if (tile.isOwned) return false;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  return dirs.some(([dx, dy]) => {
    const nx = x + dx;
    const ny = y + dy;
    return isInsideGrid(grid, nx, ny) && grid.tiles[ny][nx].isOwned;
  });
}

export function expandTileOnGrid(grid: OfficeGrid, x: number, y: number): OfficeGrid | null {
  if (!canExpandTile(grid, x, y)) return null;
  const tiles = grid.tiles.map((row, ry) =>
    ry === y
      ? row.map((t, rx) =>
          rx === x
            ? {
                ...t,
                isOwned: true,
                floor: 'wood' as FloorType,
                structure: 'none' as TileStructure,
                wallMaterial: 'drywall' as WallMaterialType,
                roomType: 'unassigned' as RoomType,
                roomId: null,
              }
            : t
        )
      : row
  );
  return { ...grid, tiles, expansionLevel: grid.expansionLevel + 1 };
}

// --- Phase 2: Room Construction, Validation & Editing ---

export function normalizeRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { minX: number; maxX: number; minY: number; maxY: number; width: number; height: number } {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

function areTilesContiguous(cells: Array<{ x: number; y: number }>): boolean {
  if (cells.length === 0) return false;
  const cellSet = new Set(cells.map((c) => `${c.x},${c.y}`));
  const queue = [cells[0]];
  const visited = new Set([`${cells[0].x},${cells[0].y}`]);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const key = `${curr.x + dx},${curr.y + dy}`;
      if (cellSet.has(key) && !visited.has(key)) {
        visited.add(key);
        queue.push({ x: curr.x + dx, y: curr.y + dy });
      }
    }
  }
  return visited.size === cells.length;
}

function checkNoSplitFurniture(grid: OfficeGrid, regionTiles: Array<{ x: number; y: number }>): boolean {
  const regionSet = new Set(regionTiles.map((t) => `${t.x},${t.y}`));
  for (const placed of grid.furniture) {
    const def = getCatalogItem(placed.type);
    const cells = getFurnitureFootprint(def, placed.x, placed.y, placed.direction);
    let insideCount = 0;
    for (const c of cells) {
      if (regionSet.has(`${c.x},${c.y}`)) insideCount += 1;
    }
    if (insideCount > 0 && insideCount < cells.length) {
      return false;
    }
  }
  return true;
}

function validateRegionDoorAccess(
  grid: OfficeGrid,
  regionTiles: Array<{ x: number; y: number }>
): { valid: boolean; reason?: string } {
  const regionSet = new Set(regionTiles.map((t) => `${t.x},${t.y}`));
  let hasOpenBorder = false;
  let hasDoorBorder = false;

  for (const cell of regionTiles) {
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cell.x + dx;
      const ny = cell.y + dy;
      if (regionSet.has(`${nx},${ny}`)) continue;
      if (!isInsideGrid(grid, nx, ny)) continue;
      const nt = grid.tiles[ny][nx];
      if (!nt.isOwned) continue;
      if (nt.structure === 'none') {
        hasOpenBorder = true;
      } else if (nt.structure === 'door') {
        hasDoorBorder = true;
      }
    }
  }

  if (!hasOpenBorder && !hasDoorBorder) {
    return {
      valid: false,
      reason: 'Room has no door or open connection to the rest of the studio',
    };
  }
  return { valid: true };
}

export function previewRoomZone(
  grid: OfficeGrid,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  excludeRoomId?: string
): {
  valid: boolean;
  reason?: string;
  tiles: Array<{ x: number; y: number }>;
  bounds: ReturnType<typeof normalizeRect>;
} {
  const bounds = normalizeRect(x1, y1, x2, y2);
  const tiles: Array<{ x: number; y: number }> = [];

  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      tiles.push({ x, y });
    }
  }

  if (tiles.length < MIN_ROOM_TILES || bounds.width < 2 || bounds.height < 2) {
    return { valid: false, reason: 'Room must be at least 2x2 (4 tiles)', tiles, bounds };
  }

  for (const c of tiles) {
    if (!isInsideGrid(grid, c.x, c.y)) {
      return { valid: false, reason: 'Selection exceeds office bounds', tiles, bounds };
    }
    const tile = grid.tiles[c.y][c.x];
    if (!tile.isOwned) {
      return { valid: false, reason: 'Expand office floor before creating a room here', tiles, bounds };
    }
    if (tile.structure !== 'none') {
      return { valid: false, reason: 'Room interior cannot cover walls, windows, or doors', tiles, bounds };
    }
    if (tile.roomId && tile.roomId !== excludeRoomId) {
      return { valid: false, reason: 'Overlaps an existing assigned room', tiles, bounds };
    }
  }

  if (!checkNoSplitFurniture(grid, tiles)) {
    return {
      valid: false,
      reason: 'Multi-tile furniture cannot straddle the room boundary',
      tiles,
      bounds,
    };
  }

  const access = validateRegionDoorAccess(grid, tiles);
  if (!access.valid) {
    return { valid: false, reason: access.reason, tiles, bounds };
  }

  return { valid: true, tiles, bounds };
}

export function previewWalledRoom(
  grid: OfficeGrid,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  year = 1980
): {
  valid: boolean;
  reason?: string;
  bounds: ReturnType<typeof normalizeRect>;
  interiorTiles: Array<{ x: number; y: number }>;
  wallTiles: Array<{ x: number; y: number }>;
  doorTile: { x: number; y: number } | null;
  totalCost: number;
} {
  const bounds = normalizeRect(x1, y1, x2, y2);
  if (bounds.width < 4 || bounds.height < 4) {
    return {
      valid: false,
      reason: 'Walled room needs at least 4x4 outer dimensions (2x2 interior)',
      bounds,
      interiorTiles: [],
      wallTiles: [],
      doorTile: null,
      totalCost: 0,
    };
  }

  const interiorTiles: Array<{ x: number; y: number }> = [];
  const perimeterTiles: Array<{ x: number; y: number; isCorner: boolean }> = [];

  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      if (!isInsideGrid(grid, x, y)) {
        return {
          valid: false,
          reason: 'Room bounds extend outside studio lot',
          bounds,
          interiorTiles: [],
          wallTiles: [],
          doorTile: null,
          totalCost: 0,
        };
      }
      const tile = grid.tiles[y][x];
      if (!tile.isOwned) {
        return {
          valid: false,
          reason: 'All tiles must be on owned studio floor',
          bounds,
          interiorTiles: [],
          wallTiles: [],
          doorTile: null,
          totalCost: 0,
        };
      }

      const onBorder =
        x === bounds.minX || x === bounds.maxX || y === bounds.minY || y === bounds.maxY;
      if (onBorder) {
        const isCorner =
          (x === bounds.minX || x === bounds.maxX) &&
          (y === bounds.minY || y === bounds.maxY);
        perimeterTiles.push({ x, y, isCorner });
      } else {
        if (tile.structure !== 'none') {
          return {
            valid: false,
            reason: 'Interior contains existing walls or doors',
            bounds,
            interiorTiles: [],
            wallTiles: [],
            doorTile: null,
            totalCost: 0,
          };
        }
        if (tile.roomId) {
          return {
            valid: false,
            reason: 'Interior overlaps another existing room',
            bounds,
            interiorTiles: [],
            wallTiles: [],
            doorTile: null,
            totalCost: 0,
          };
        }
        interiorTiles.push({ x, y });
      }
    }
  }

  if (!checkNoSplitFurniture(grid, interiorTiles)) {
    return {
      valid: false,
      reason: 'Furniture cannot straddle the new room boundary',
      bounds,
      interiorTiles: [],
      wallTiles: [],
      doorTile: null,
      totalCost: 0,
    };
  }

  for (const pt of perimeterTiles) {
    if (isTileOccupiedByFurniture(grid, pt.x, pt.y)) {
      return {
        valid: false,
        reason: 'Move furniture off the planned wall perimeter first',
        bounds,
        interiorTiles: [],
        wallTiles: [],
        doorTile: null,
        totalCost: 0,
      };
    }
  }

  const boxSet = new Set<string>();
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      boxSet.add(`${x},${y}`);
    }
  }

  // Check if perimeter already has a valid door connecting to studio exterior
  const existingDoor = perimeterTiles.find((pt) => {
    const t = grid.tiles[pt.y][pt.x];
    if (t.structure !== 'door') return false;
    return [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([dx, dy]) => {
      const nx = pt.x + dx;
      const ny = pt.y + dy;
      return (
        !boxSet.has(`${nx},${ny}`) &&
        isInsideGrid(grid, nx, ny) &&
        grid.tiles[ny][nx].isOwned &&
        grid.tiles[ny][nx].structure === 'none'
      );
    });
  });

  let doorTile: { x: number; y: number } | null = existingDoor
    ? { x: existingDoor.x, y: existingDoor.y }
    : null;

  if (!doorTile) {
    const candidateDoor = perimeterTiles.find(
      (pt) =>
        !pt.isCorner &&
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dx, dy]) => {
          const nx = pt.x + dx;
          const ny = pt.y + dy;
          return (
            !boxSet.has(`${nx},${ny}`) &&
            isInsideGrid(grid, nx, ny) &&
            grid.tiles[ny][nx].isOwned &&
            grid.tiles[ny][nx].structure === 'none'
          );
        })
    );
    if (!candidateDoor) {
      return {
        valid: false,
        reason: 'Room needs at least one wall bordering open studio floor for a door',
        bounds,
        interiorTiles: [],
        wallTiles: [],
        doorTile: null,
        totalCost: 0,
      };
    }
    doorTile = { x: candidateDoor.x, y: candidateDoor.y };
  }

  const wallTiles: Array<{ x: number; y: number }> = [];
  const doorCost = getStructureBuildPrice('door', year);
  const wallCost = getStructureBuildPrice('wall', year);
  let cost = 0;

  for (const pt of perimeterTiles) {
    const t = grid.tiles[pt.y][pt.x];
    if (doorTile && pt.x === doorTile.x && pt.y === doorTile.y) {
      if (t.structure !== 'door') {
        cost += doorCost;
      }
      continue;
    }
    // Keep existing perimeter doors or windows intact
    if (t.structure === 'wall' || t.structure === 'door' || t.structure === 'window') {
      continue;
    }
    wallTiles.push({ x: pt.x, y: pt.y });
    cost += wallCost;
  }

  return {
    valid: true,
    bounds,
    interiorTiles,
    wallTiles,
    doorTile,
    totalCost: cost,
  };
}

export function createRoomZoneFromRect(
  grid: OfficeGrid,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  roomType: RoomType,
  customName?: string
): { grid: OfficeGrid; room: OfficeRoom } | { error: string } {
  if (roomType === 'unassigned') {
    return { error: 'Select a specialized room type to draw a room' };
  }
  const preview = previewRoomZone(grid, x1, y1, x2, y2);
  if (!preview.valid) {
    return { error: preview.reason ?? 'Invalid room region' };
  }

  const rooms = [...(grid.rooms ?? [])];
  const roomId = nextRoomId();
  const room: OfficeRoom = {
    id: roomId,
    name: customName?.trim() || defaultRoomName(roomType, rooms),
    roomType,
    tiles: preview.tiles,
    wallMaterial: 'drywall',
  };

  const regionSet = new Set(preview.tiles.map((t) => `${t.x},${t.y}`));
  const tiles = grid.tiles.map((row, ry) =>
    row.map((t, rx) =>
      regionSet.has(`${rx},${ry}`)
        ? { ...t, roomType, roomId }
        : t
    )
  );

  return {
    grid: {
      ...grid,
      tiles,
      rooms: [...rooms, room],
    },
    room,
  };
}

export function buildWalledRoomFromRect(
  grid: OfficeGrid,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  roomType: RoomType,
  customName?: string,
  wallMaterial: WallMaterialType = 'drywall',
  year = 1980
): { grid: OfficeGrid; room: OfficeRoom; totalCost: number } | { error: string } {
  if (roomType === 'unassigned') {
    return { error: 'Select a specialized room type before constructing a walled room' };
  }
  const preview = previewWalledRoom(grid, x1, y1, x2, y2, year);
  if (!preview.valid) {
    return { error: preview.reason ?? 'Cannot build walled room here' };
  }

  const wallSet = new Set(preview.wallTiles.map((w) => `${w.x},${w.y}`));
  const interiorSet = new Set(preview.interiorTiles.map((c) => `${c.x},${c.y}`));
  const doorKey = preview.doorTile ? `${preview.doorTile.x},${preview.doorTile.y}` : null;

  let rooms = (grid.rooms ?? []).map((r) => ({
    ...r,
    tiles: r.tiles.filter((c) => !wallSet.has(`${c.x},${c.y}`) && `${c.x},${c.y}` !== doorKey),
  })).filter((r) => r.tiles.length > 0);

  const roomId = nextRoomId();
  const room: OfficeRoom = {
    id: roomId,
    name: customName?.trim() || defaultRoomName(roomType, rooms),
    roomType,
    tiles: preview.interiorTiles,
    wallMaterial,
  };
  rooms = [...rooms, room];

  const tiles = grid.tiles.map((row, ry) =>
    row.map((t, rx) => {
      const k = `${rx},${ry}`;
      if (k === doorKey) {
        return {
          ...t,
          structure: 'door' as TileStructure,
          roomId: null,
          roomType: 'unassigned' as RoomType,
        };
      }
      if (wallSet.has(k)) {
        return {
          ...t,
          structure: 'wall' as TileStructure,
          wallMaterial,
          roomId: null,
          roomType: 'unassigned' as RoomType,
        };
      }
      if (interiorSet.has(k)) {
        return {
          ...t,
          roomId,
          roomType,
        };
      }
      return t;
    })
  );

  return {
    grid: {
      ...grid,
      tiles,
      rooms,
    },
    room,
    totalCost: preview.totalCost,
  };
}

export function resizeRoomOnGrid(
  grid: OfficeGrid,
  roomId: string,
  newTiles: Array<{ x: number; y: number }>
): { grid: OfficeGrid; room: OfficeRoom } | { error: string } {
  const existing = (grid.rooms ?? []).find((r) => r.id === roomId);
  if (!existing) {
    return { error: 'Room not found' };
  }

  // Deduplicate tiles
  const uniqueMap = new Map<string, { x: number; y: number }>();
  for (const t of newTiles) {
    uniqueMap.set(`${t.x},${t.y}`, { x: t.x, y: t.y });
  }
  const deduped = Array.from(uniqueMap.values());

  if (deduped.length < MIN_ROOM_TILES) {
    return { error: `Room must have at least ${MIN_ROOM_TILES} tiles` };
  }
  if (!areTilesContiguous(deduped)) {
    return { error: 'Room tiles must stay connected as a single region' };
  }

  for (const c of deduped) {
    if (!isInsideGrid(grid, c.x, c.y)) {
      return { error: 'Room bounds extend outside the office' };
    }
    const tile = grid.tiles[c.y][c.x];
    if (!tile.isOwned) {
      return { error: 'Room must stay inside owned studio floor' };
    }
    if (tile.structure !== 'none') {
      return { error: 'Room cannot overlap walls, windows, or doors' };
    }
    if (tile.roomId && tile.roomId !== roomId) {
      return { error: 'Cannot overlap another existing room' };
    }
  }

  if (!checkNoSplitFurniture(grid, deduped)) {
    return { error: 'Multi-tile furniture cannot straddle the resized boundary' };
  }

  const access = validateRegionDoorAccess(grid, deduped);
  if (!access.valid) {
    return { error: access.reason ?? 'Resized room has no studio access' };
  }

  const nextSet = new Set(deduped.map((t) => `${t.x},${t.y}`));
  const updatedRoom: OfficeRoom = { ...existing, tiles: deduped };
  const rooms = (grid.rooms ?? []).map((r) => (r.id === roomId ? updatedRoom : r));

  const tiles = grid.tiles.map((row, ry) =>
    row.map((t, rx) => {
      const key = `${rx},${ry}`;
      if (nextSet.has(key)) {
        return { ...t, roomId, roomType: existing.roomType };
      }
      if (t.roomId === roomId) {
        return { ...t, roomId: null, roomType: 'unassigned' as RoomType };
      }
      return t;
    })
  );

  return {
    grid: {
      ...grid,
      tiles,
      rooms,
    },
    room: updatedRoom,
  };
}

export function updateRoomPropertiesOnGrid(
  grid: OfficeGrid,
  roomId: string,
  updates: { name?: string; roomType?: RoomType }
): { grid: OfficeGrid; room: OfficeRoom } | { error: string } {
  const existing = (grid.rooms ?? []).find((r) => r.id === roomId);
  if (!existing) return { error: 'Room not found' };
  if (updates.roomType === 'unassigned') {
    return { error: 'Use Remove Room to convert a room back to open floor' };
  }

  const nextType = updates.roomType ?? existing.roomType;
  const nextName = updates.name?.trim() || existing.name;
  const updatedRoom: OfficeRoom = {
    ...existing,
    name: nextName,
    roomType: nextType,
  };

  const rooms = (grid.rooms ?? []).map((r) => (r.id === roomId ? updatedRoom : r));
  const tiles = grid.tiles.map((row) =>
    row.map((t) => (t.roomId === roomId ? { ...t, roomType: nextType } : t))
  );

  return {
    grid: { ...grid, tiles, rooms },
    room: updatedRoom,
  };
}

export function deleteRoomOnGrid(grid: OfficeGrid, roomId: string): OfficeGrid | null {
  const existing = (grid.rooms ?? []).find((r) => r.id === roomId);
  if (!existing) return null;

  const rooms = (grid.rooms ?? []).filter((r) => r.id !== roomId);
  const tiles = grid.tiles.map((row) =>
    row.map((t) =>
      t.roomId === roomId ? { ...t, roomId: null, roomType: 'unassigned' as RoomType } : t
    )
  );

  return { ...grid, tiles, rooms };
}

export function applyFloorToRoomOnGrid(
  grid: OfficeGrid,
  roomId: string,
  floor: FloorType
): { grid: OfficeGrid; changedCount: number } | null {
  if (floor === 'outside') return null;
  const existing = (grid.rooms ?? []).find((r) => r.id === roomId);
  if (!existing) return null;

  const tileSet = new Set(existing.tiles.map((t) => `${t.x},${t.y}`));
  let changedCount = 0;

  const tiles = grid.tiles.map((row, ry) =>
    row.map((t, rx) => {
      if (tileSet.has(`${rx},${ry}`) && t.floor !== floor) {
        changedCount += 1;
        return { ...t, floor };
      }
      return t;
    })
  );

  if (changedCount === 0) return null;
  return { grid: { ...grid, tiles }, changedCount };
}

export function applyWallMaterialToRoomOnGrid(
  grid: OfficeGrid,
  roomId: string,
  wallMaterial: WallMaterialType
): { grid: OfficeGrid; changedCount: number } | null {
  const existing = (grid.rooms ?? []).find((r) => r.id === roomId);
  if (!existing) return null;

  const wallKeys = new Set<string>();
  for (const cell of existing.tiles) {
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const nx = cell.x + dx;
      const ny = cell.y + dy;
      if (!isInsideGrid(grid, nx, ny)) continue;
      const nt = grid.tiles[ny][nx];
      if (nt.isOwned && (nt.structure === 'wall' || nt.structure === 'window')) {
        wallKeys.add(`${nx},${ny}`);
      }
    }
  }

  let changedCount = 0;
  const tiles = grid.tiles.map((row, ry) =>
    row.map((t, rx) => {
      if (wallKeys.has(`${rx},${ry}`) && (t.wallMaterial ?? 'drywall') !== wallMaterial) {
        changedCount += 1;
        return { ...t, wallMaterial };
      }
      return t;
    })
  );

  if (changedCount === 0 && existing.wallMaterial === wallMaterial) return null;

  const rooms = (grid.rooms ?? []).map((r) =>
    r.id === roomId ? { ...r, wallMaterial } : r
  );

  return { grid: { ...grid, tiles, rooms }, changedCount };
}

// --- Room Quality & Pathfinding ---

export function computeRoomQuality(
  grid: OfficeGrid,
  roomType: RoomType,
  employees: Array<{ assignedDeskId: string | null; profession: string }> = []
): RoomQualitySummary {
  const floorDefMap = new Map(FLOOR_CATALOG.map((f) => [f.type, f]));
  const wallDefMap = new Map(WALL_CATALOG.map((w) => [w.type, w]));

  let tileCount = 0;
  let windowCount = 0;
  let carpetTiles = 0;
  let concreteOrTile = 0;
  let floorComfortTotal = 0;
  let wallPrestigeTotal = 0;
  let wallSeen = new Set<string>();

  for (let y = 0; y < grid.height; y += 1) {
    for (let x = 0; x < grid.width; x += 1) {
      const t = grid.tiles[y][x];
      if (!t.isOwned) continue;
      if (t.structure !== 'wall' && t.roomType === roomType) {
        tileCount += 1;
        if (t.floor === 'carpet' || t.floor === 'acoustic_panel_floor') carpetTiles += 1;
        if (t.floor === 'concrete' || t.floor === 'tile' || t.floor === 'terrazzo' || t.floor === 'glass_tile') {
          concreteOrTile += 1;
        }
        const fDef = floorDefMap.get(t.floor);
        if (fDef) {
          floorComfortTotal += fDef.comfortBonus + fDef.prestigeBonus * 0.5;
        }

        const adj = [
          grid.tiles[y - 1]?.[x],
          grid.tiles[y + 1]?.[x],
          grid.tiles[y]?.[x - 1],
          grid.tiles[y]?.[x + 1],
        ];
        if (adj.some((n) => n?.structure === 'window')) {
          windowCount += 1;
        }
        for (const n of adj) {
          if (n && (n.structure === 'wall' || n.structure === 'window')) {
            const wKey = `${n.x},${n.y}`;
            if (!wallSeen.has(wKey)) {
              wallSeen.add(wKey);
              const wDef = wallDefMap.get(n.wallMaterial ?? 'drywall');
              if (wDef) {
                wallPrestigeTotal += wDef.comfortBonus * 0.5 + wDef.prestigeBonus * 0.5;
              }
            }
          }
        }
      }
    }
  }

  if (tileCount === 0) {
    return {
      roomType,
      tileCount: 0,
      workstationCount: 0,
      qualityScore: 0,
      bonusMultiplier: 1.0,
      matchingProfessionCount: 0,
      synergyNotes: [],
      penalties: [],
    };
  }

  let workstationCount = 0;
  let equipmentBonus = 0;
  let decorBonus = 0;
  let mismatchedFurniture = 0;
  const furnCounts: Partial<Record<FurnitureType, number>> = {};

  for (const placed of grid.furniture) {
    const tile = grid.tiles[placed.y]?.[placed.x];
    if (!tile || tile.roomType !== roomType) continue;
    furnCounts[placed.type] = (furnCounts[placed.type] ?? 0) + 1;
    const item = getCatalogItem(placed.type);

    if (item.isWorkstation) {
      workstationCount += 1;
      equipmentBonus += item.qualityBonus;
      if (item.preferredRoom === roomType) {
        equipmentBonus += 5;
      } else if (roomType !== 'unassigned') {
        mismatchedFurniture += 1;
        equipmentBonus -= 4;
      }
    } else {
      decorBonus += item.qualityBonus + item.moraleBonus;
      if (item.preferredRoom === roomType) {
        decorBonus += 3;
      }
    }
  }

  const synergyNotes: string[] = [];
  const penalties: string[] = [];
  let synergyPoints = 0;

  if (roomType === 'programming') {
    if (
      ((furnCounts.server_rack ?? 0) > 0 || (furnCounts.server_cluster ?? 0) > 0) &&
      ((furnCounts.dev_desk ?? 0) > 0 || (furnCounts.standing_desk ?? 0) > 0)
    ) {
      synergyPoints += (furnCounts.server_cluster ?? 0) > 0 ? 15 : 12;
      synergyNotes.push('Local build server cache (+12)');
    }
    if ((furnCounts.bookshelf ?? 0) > 0) {
      synergyPoints += 5;
      synergyNotes.push('Technical reference library (+5)');
    }
  } else if (roomType === 'design') {
    if (
      ((furnCounts.design_desk ?? 0) > 0 || (furnCounts.drafting_table ?? 0) > 0) &&
      (furnCounts.bookshelf ?? 0) > 0
    ) {
      synergyPoints += 9;
      synergyNotes.push('Design archive synergy (+9)');
    }
    if ((furnCounts.whiteboard_wall ?? 0) > 0) {
      synergyPoints += 6;
      synergyNotes.push('Sprint whiteboard planning (+6)');
    }
    if ((furnCounts.meeting_table ?? 0) > 0) {
      synergyPoints += 8;
      synergyNotes.push('Design brainstorm table (+8)');
    }
  } else if (roomType === 'graphics') {
    if ((furnCounts.art_station ?? 0) > 0 && windowCount > 0) {
      synergyPoints += 10;
      synergyNotes.push('Natural studio daylight (+10)');
    }
    if ((furnCounts.mocap_rig ?? 0) > 0) {
      synergyPoints += 10;
      synergyNotes.push('Motion capture stage (+10)');
    }
    if ((furnCounts.potted_plant ?? 0) > 0) {
      synergyPoints += 5;
      synergyNotes.push('Creative greenery (+5)');
    }
  } else if (roomType === 'sound') {
    if ((furnCounts.sound_console ?? 0) > 0 && carpetTiles >= Math.ceil(tileCount * 0.5)) {
      synergyPoints += 12;
      synergyNotes.push('Acoustic carpet treatment (+12)');
    }
    if ((furnCounts.sound_booth ?? 0) > 0) {
      synergyPoints += 10;
      synergyNotes.push('Isolated recording booth (+10)');
    }
    if (windowCount > 2) {
      synergyPoints -= 6;
      penalties.push('Too many windows cause acoustic echo (-6)');
    }
  } else if (roomType === 'qa') {
    if (
      (furnCounts.qa_rig ?? 0) > 0 &&
      ((furnCounts.server_rack ?? 0) > 0 || (furnCounts.server_cluster ?? 0) > 0)
    ) {
      synergyPoints += 12;
      synergyNotes.push('Automated crash-test rig (+12)');
    }
  } else if (roomType === 'research') {
    if (
      (furnCounts.research_terminal ?? 0) > 0 &&
      ((furnCounts.server_rack ?? 0) > 0 ||
        (furnCounts.server_cluster ?? 0) > 0 ||
        (furnCounts.bookshelf ?? 0) > 0)
    ) {
      synergyPoints += 12;
      synergyNotes.push('Lab prototype & archive cluster (+12)');
    }
    if (concreteOrTile >= Math.ceil(tileCount * 0.5)) {
      synergyPoints += 5;
      synergyNotes.push('Clean R&D lab flooring (+5)');
    }
  } else if (roomType === 'meeting') {
    if ((furnCounts.meeting_table ?? 0) > 0) {
      synergyPoints += 14;
      synergyNotes.push('Sprint sync table active (+14)');
    } else {
      penalties.push('Needs a Conference Table for sprint syncs');
    }
    if ((furnCounts.whiteboard_wall ?? 0) > 0 || (furnCounts.studio_banner ?? 0) > 0) {
      synergyPoints += 5;
      synergyNotes.push('Planning board active (+5)');
    }
  } else if (roomType === 'reception') {
    if ((furnCounts.reception_desk ?? 0) > 0) {
      synergyPoints += 10;
      synergyNotes.push('Front lobby desk staffed (+10)');
    }
    if ((furnCounts.lounge_sofa ?? 0) > 0 && ((furnCounts.potted_plant ?? 0) > 0 || (furnCounts.trophy_case ?? 0) > 0)) {
      synergyPoints += 12;
      synergyNotes.push('Welcoming studio lobby (+12)');
    }
  } else if (roomType === 'rest') {
    if (
      ((furnCounts.coffee_machine ?? 0) > 0 ||
        (furnCounts.espresso_bar ?? 0) > 0 ||
        (furnCounts.water_cooler ?? 0) > 0) &&
      (furnCounts.lounge_sofa ?? 0) > 0
    ) {
      synergyPoints += 15;
      synergyNotes.push('Coffee + sofa recovery combo (+15)');
    }
    if (
      (furnCounts.arcade_cabinet ?? 0) > 0 ||
      (furnCounts.arcade_twin ?? 0) > 0 ||
      (furnCounts.snack_vending ?? 0) > 0
    ) {
      synergyPoints += 7;
      synergyNotes.push('Recreation & snack bar (+7)');
    }
  } else if (roomType === 'management') {
    if (
      (furnCounts.exec_desk ?? 0) > 0 &&
      ((furnCounts.bookshelf ?? 0) > 0 ||
        (furnCounts.meeting_table ?? 0) > 0 ||
        (furnCounts.filing_cabinet ?? 0) > 0 ||
        (furnCounts.trophy_case ?? 0) > 0)
    ) {
      synergyPoints += 11;
      synergyNotes.push('Executive leadership suite (+11)');
    }
  }

  let spaceScore = 10;
  if (workstationCount > 0) {
    const tilesPerStation = tileCount / workstationCount;
    if (tilesPerStation < 2.6) {
      spaceScore = -16;
      penalties.push('Severe overcrowding (<2.6 tiles/desk)');
    } else if (tilesPerStation < 3.6) {
      spaceScore = -6;
      penalties.push('Tight workspace layout');
    } else {
      spaceScore = Math.min(16, Math.round(tilesPerStation * 3));
    }
  }

  if (mismatchedFurniture > 0) {
    penalties.push(`${mismatchedFurniture} mismatched workstation(s)`);
  }

  const materialFinishBonus = Math.min(
    6,
    Math.round(floorComfortTotal / Math.max(1, tileCount) + wallPrestigeTotal / Math.max(2, wallSeen.size))
  );

  const roomDeskIds = new Set(
    grid.furniture
      .filter((f) => grid.tiles[f.y]?.[f.x]?.roomType === roomType)
      .map((f) => f.id)
  );
  const matchingMap: Partial<Record<RoomType, string[]>> = {
    programming: ['programmer'],
    design: ['designer'],
    graphics: ['artist', 'animator'],
    sound: ['sound_engineer'],
    qa: ['qa_tester'],
    research: ['researcher'],
    management: ['manager', 'marketer'],
  };
  const expectedProfs = matchingMap[roomType] ?? [];
  const matchingProfessionCount = employees.filter(
    (e) => e.assignedDeskId && roomDeskIds.has(e.assignedDeskId) && expectedProfs.includes(e.profession)
  ).length;

  const rawQuality =
    36 +
    Math.min(28, equipmentBonus * 1.3) +
    Math.min(20, decorBonus * 1.4) +
    synergyPoints +
    spaceScore +
    materialFinishBonus +
    Math.min(6, windowCount * 1.5);

  const qualityScore = Math.max(15, Math.min(100, Math.round(rawQuality)));
  const bonusMultiplier =
    roomType === 'unassigned'
      ? 0.96
      : Number((0.76 + (qualityScore / 100) * 0.56).toFixed(2));

  return {
    roomType,
    tileCount,
    workstationCount,
    qualityScore,
    bonusMultiplier,
    matchingProfessionCount,
    synergyNotes,
    penalties,
  };
}

export function findWalkablePath(
  grid: OfficeGrid,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): Array<{ x: number; y: number }> {
  const sx = Math.round(startX);
  const sy = Math.round(startY);
  const gx = Math.round(goalX);
  const gy = Math.round(goalY);

  if (sx === gx && sy === gy) return [];
  if (!isTileWalkable(grid, gx, gy)) return [];

  const queue: Array<{ x: number; y: number }> = [{ x: sx, y: sy }];
  const visited = new Set<string>([`${sx},${sy}`]);
  const parent = new Map<string, string>();

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.x === gx && curr.y === gy) {
      const path: Array<{ x: number; y: number }> = [];
      let key = `${gx},${gy}`;
      while (key !== `${sx},${sy}`) {
        const [px, py] = key.split(',').map(Number);
        path.unshift({ x: px, y: py });
        const p = parent.get(key);
        if (!p) break;
        key = p;
      }
      return path;
    }

    for (const [dx, dy] of dirs) {
      const nx = curr.x + dx;
      const ny = curr.y + dy;
      const nKey = `${nx},${ny}`;
      if (visited.has(nKey)) continue;
      if (!isTileWalkable(grid, nx, ny)) continue;
      const blockedByFurn =
        !(nx === gx && ny === gy) &&
        isTileOccupiedByFurniture(grid, nx, ny);
      if (blockedByFurn) continue;

      visited.add(nKey);
      parent.set(nKey, `${curr.x},${curr.y}`);
      queue.push({ x: nx, y: ny });
    }
  }

  return [];
}
