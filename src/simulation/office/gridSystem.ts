import { FURNITURE_CATALOG } from '../../data/furniture';
import {
  Direction,
  FloorType,
  FurnitureCatalogItem,
  FurnitureType,
  OfficeGrid,
  OfficeTile,
  PlacedFurniture,
  RoomQualitySummary,
  RoomType,
  TileStructure,
} from '../../types';

export const OFFICE_GRID_WIDTH = 22;
export const OFFICE_GRID_HEIGHT = 16;

let furnitureSeq = 0;

function extractTrailingNumber(id: string, prefix: string): number {
  if (!id.startsWith(prefix)) return 0;
  const num = Number(id.slice(prefix.length));
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function syncFurnitureIdCounter(furniture: PlacedFurniture[]): void {
  let maxId = furnitureSeq;
  for (const item of furniture) {
    maxId = Math.max(maxId, extractTrailingNumber(item.id, 'furn_'));
  }
  furnitureSeq = maxId;
}

function nextFurnitureId(): string {
  furnitureSeq += 1;
  return `furn_${furnitureSeq}`;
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

export function createStarterOffice(): OfficeGrid {
  const tiles: OfficeTile[][] = [];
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
      if (inBounds && structure !== 'wall') {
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
        roomType,
        isOwned: inBounds,
      });
    }
    tiles.push(row);
  }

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
  direction: Direction
): { grid: OfficeGrid; placed: PlacedFurniture } | null {
  const check = canPlaceFurniture(grid, type, x, y, direction);
  if (!check.valid) return null;

  const placed: PlacedFurniture = {
    id: nextFurnitureId(),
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
  structure: TileStructure
): OfficeGrid | null {
  const check = canPlaceStructure(grid, x, y, structure);
  if (!check.valid) return null;

  const tiles = grid.tiles.map((row, ry) =>
    ry === y ? row.map((t, rx) => (rx === x ? { ...t, structure } : t)) : row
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
  if (tile.roomType === roomType) return null;

  const tiles = grid.tiles.map((row, ry) =>
    ry === y ? row.map((t, rx) => (rx === x ? { ...t, roomType } : t)) : row
  );
  return { ...grid, tiles };
}

export function canExpandTile(grid: OfficeGrid, x: number, y: number): boolean {
  if (!isInsideGrid(grid, x, y)) return false;
  const tile = grid.tiles[y][x];
  if (tile.isOwned) return false;
  // Must be adjacent to an already-owned tile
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
            ? { ...t, isOwned: true, floor: 'wood' as FloorType, structure: 'none' as TileStructure, roomType: 'unassigned' as RoomType }
            : t
        )
      : row
  );
  return { ...grid, tiles, expansionLevel: grid.expansionLevel + 1 };
}

export function computeRoomQuality(
  grid: OfficeGrid,
  roomType: RoomType,
  employees: Array<{ assignedDeskId: string | null; profession: string }> = []
): RoomQualitySummary {
  let tileCount = 0;
  let windowCount = 0;
  let carpetTiles = 0;
  let concreteOrTile = 0;

  for (let y = 0; y < grid.height; y += 1) {
    for (let x = 0; x < grid.width; x += 1) {
      const t = grid.tiles[y][x];
      if (!t.isOwned) continue;
      if (t.structure !== 'wall' && t.roomType === roomType) {
        tileCount += 1;
        if (t.floor === 'carpet') carpetTiles += 1;
        if (t.floor === 'concrete' || t.floor === 'tile') concreteOrTile += 1;
        // Count adjacent perimeter windows for daylight synergy
        const adj = [
          grid.tiles[y - 1]?.[x],
          grid.tiles[y + 1]?.[x],
          grid.tiles[y]?.[x - 1],
          grid.tiles[y]?.[x + 1],
        ];
        if (adj.some((n) => n?.structure === 'window')) {
          windowCount += 1;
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

  // Room-specific equipment & floor synergies
  if (roomType === 'programming') {
    if ((furnCounts.server_rack ?? 0) > 0 && (furnCounts.dev_desk ?? 0) > 0) {
      synergyPoints += 12;
      synergyNotes.push('Local build server cache (+12)');
    }
    if ((furnCounts.bookshelf ?? 0) > 0) {
      synergyPoints += 5;
      synergyNotes.push('Technical reference library (+5)');
    }
  } else if (roomType === 'design') {
    if ((furnCounts.design_desk ?? 0) > 0 && (furnCounts.bookshelf ?? 0) > 0) {
      synergyPoints += 9;
      synergyNotes.push('Design archive synergy (+9)');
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
    if ((furnCounts.potted_plant ?? 0) > 0) {
      synergyPoints += 5;
      synergyNotes.push('Creative greenery (+5)');
    }
  } else if (roomType === 'sound') {
    if ((furnCounts.sound_console ?? 0) > 0 && carpetTiles >= Math.ceil(tileCount * 0.5)) {
      synergyPoints += 12;
      synergyNotes.push('Acoustic carpet treatment (+12)');
    }
    if (windowCount > 2) {
      synergyPoints -= 6;
      penalties.push('Too many windows cause acoustic echo (-6)');
    }
  } else if (roomType === 'qa') {
    if ((furnCounts.qa_rig ?? 0) > 0 && (furnCounts.server_rack ?? 0) > 0) {
      synergyPoints += 12;
      synergyNotes.push('Automated crash-test rig (+12)');
    }
  } else if (roomType === 'research') {
    if ((furnCounts.research_terminal ?? 0) > 0 && ((furnCounts.server_rack ?? 0) > 0 || (furnCounts.bookshelf ?? 0) > 0)) {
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
  } else if (roomType === 'reception') {
    if ((furnCounts.lounge_sofa ?? 0) > 0 && (furnCounts.potted_plant ?? 0) > 0) {
      synergyPoints += 12;
      synergyNotes.push('Welcoming studio lobby (+12)');
    }
  } else if (roomType === 'rest') {
    if ((furnCounts.coffee_machine ?? 0) > 0 && (furnCounts.lounge_sofa ?? 0) > 0) {
      synergyPoints += 15;
      synergyNotes.push('Coffee + sofa recovery combo (+15)');
    }
  } else if (roomType === 'management') {
    if ((furnCounts.exec_desk ?? 0) > 0 && ((furnCounts.bookshelf ?? 0) > 0 || (furnCounts.meeting_table ?? 0) > 0)) {
      synergyPoints += 11;
      synergyNotes.push('Executive leadership suite (+11)');
    }
  }

  // Space & overcrowding evaluation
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

  // Matching profession count in room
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
    Math.min(6, windowCount * 1.5);

  const qualityScore = Math.max(15, Math.min(100, Math.round(rawQuality)));
  const bonusMultiplier =
    roomType === 'unassigned'
      ? 0.96
      : Number((0.76 + (qualityScore / 100) * 0.56).toFixed(2)); // 0.84 to 1.32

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
      // Allow stepping on furniture tile only if it is the destination or start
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
