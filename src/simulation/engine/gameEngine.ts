import { DISTRIBUTION_CHANNELS, MARKETING_CHANNELS, PUBLISHER_OFFERS } from '../../data/eras';
import {
  FLOOR_CATALOG,
  WALL_CATALOG,
} from '../../data/furniture';
import { GAME_FEATURES, LICENSED_ENGINES } from '../../data/genres';
import { PLATFORMS } from '../../data/platforms';
import {
  PRICING_CONFIG,
  calculateEngineUpgradeCost,
  calculateProprietaryEngineCost,
} from '../../data/pricingConfig';
import { TECHNOLOGIES } from '../../data/technologies';
import {
  DevTeam,
  Direction,
  EmployeeSkills,
  FloorType,
  FurnitureType,
  GameEngineDef,
  GameState,
  MarketingChannelId,
  RecruitmentCandidate,
  ReleasedGame,
  RoomType,
  SAVE_SCHEMA_VERSION,
  TeamTaskKind,
  TeamWorkloadMode,
  TileStructure,
  WallMaterialType,
} from '../../types';
import {
  getExpansionTilePrice,
  getFloorMaterialPrice,
  getFurniturePrice,
  getFurnitureResaleValue,
  getStructureBuildPrice,
  getWallMaterialPrice,
} from '../economy/catalogPricing';
import {
  canAfford,
  createInitialFinance,
  processMonthEndFinances,
  recordPublisherAdvanceWriteOff,
  recordTransaction,
  repayStudioLoan,
  takeStudioLoan,
} from '../economy/financeSystem';
import {
  createStarterEmployees,
  generateCandidates,
  hireCandidate,
  stepEmployeesDaily,
  syncEmployeeDeskAssignments,
  trainEmployeeSkill,
} from '../employees/employeeSystem';
import {
  getAvailableFurniture,
  getEraForYear,
  getInitialUnlockedTechs,
  getMaxProprietaryEngineTier,
} from '../history/eraSystem';
import {
  createInitialMarket,
  processYearChangeMarket,
  stepMarketWeekly,
} from '../market/marketSystem';
import {
  applyFloorToRoomOnGrid,
  applyWallMaterialToRoomOnGrid,
  buildWalledRoomFromRect,
  computeRoomQuality,
  createRoomZoneFromRect,
  createStarterOffice,
  deleteRoomOnGrid,
  expandTileOnGrid,
  getCatalogItem,
  moveFurnitureOnGrid,
  normalizeRect,
  placeFurnitureOnGrid,
  removeFurnitureFromGrid,
  resizeRoomOnGrid,
  retrieveFurnitureFromInventory,
  sellInventoryFurnitureFromGrid,
  setFloorOnGrid,
  setRoomTypeOnGrid,
  setStructureOnGrid,
  setWallMaterialOnGrid,
  storeFurnitureOnGrid,
  updateRoomPropertiesOnGrid,
} from '../office/gridSystem';
import {
  CreateProjectInput,
  createGameProject,
  finalizeGameRelease,
  stepProjectsDaily,
} from '../projects/projectSystem';
import { advanceSimDate, createSimDate } from '../time/clock';

export interface NewGameConfig {
  companyName: string;
  startYear: number;
  startingCapital: number;
  slotId?: string;
}

export function createNewGameState(config: NewGameConfig): GameState {
  const startYear = Math.max(1980, Math.min(2030, config.startYear));
  const date = createSimDate(startYear, 1, 1);
  const era = getEraForYear(startYear);
  const starterOffice = createStarterOffice();
  const { employees, office, teams } = createStarterEmployees(
    startYear,
    starterOffice,
    era,
    date.totalDays
  );

  const unlockedTechIds = getInitialUnlockedTechs(startYear);
  const starterEngines = LICENSED_ENGINES.filter((e) => e.isProprietary);

  return {
    version: SAVE_SCHEMA_VERSION,
    slotId: config.slotId ?? `slot_${Date.now()}`,
    company: {
      name: config.companyName.trim() || 'Pixelworks Studio',
      foundedYear: startYear,
      reputation: 15,
      fans: 0,
    },
    date,
    office,
    employees,
    teams,
    candidates: generateCandidates(startYear, 15, date.totalDays, era, 6),
    projects: [],
    releasedGames: [],
    research: {
      unlockedTechIds,
      activeResearch: null,
      availableEngines: starterEngines,
    },
    finance: createInitialFinance(config.startingCapital, date),
    market: createInitialMarket(startYear, date.totalDays),
    lastPlayedAt: Date.now(),
  };
}

export interface TickResult {
  state: GameState;
  events: Array<{
    type:
      | 'stage_complete'
      | 'project_ready'
      | 'research_complete'
      | 'month_end'
      | 'year_start'
      | 'bankrupt';
    message: string;
  }>;
}

export function tickSimulationDay(state: GameState): TickResult {
  if (state.finance.isBankrupt) {
    return { state, events: [] };
  }

  const events: TickResult['events'] = [];
  const prevDate = state.date;
  const { nextDate, isNewWeek, isNewMonth, isNewYear } = advanceSimDate(prevDate);
  const era = getEraForYear(nextDate.year);

  const { employees: steppedEmployees, researchPointsEarned } = stepEmployeesDaily(
    state.employees,
    state.office,
    state.projects,
    state.research.activeResearch !== null,
    state.teams
  );

  let research = state.research;
  let teams = state.teams;
  if (research.activeResearch && researchPointsEarned > 0) {
    const nextPoints = research.activeResearch.pointsCompleted + researchPointsEarned;
    if (nextPoints >= research.activeResearch.pointsRequired) {
      const completedTech = TECHNOLOGIES.find((t) => t.id === research.activeResearch!.techId);
      research = {
        ...research,
        unlockedTechIds: [...research.unlockedTechIds, research.activeResearch.techId],
        activeResearch: null,
      };
      teams = teams.map((t) =>
        t.taskKind === 'research'
          ? { ...t, taskKind: 'idle', assignedResearchTechId: null }
          : t
      );
      if (completedTech) {
        events.push({
          type: 'research_complete',
          message: `Research completed: ${completedTech.name}`,
        });
      }
    } else {
      research = {
        ...research,
        activeResearch: {
          ...research.activeResearch,
          pointsCompleted: nextPoints,
        },
      };
    }
  }

  const prevProjects = state.projects;
  const steppedProjects = stepProjectsDaily(
    state.projects,
    steppedEmployees,
    state.office,
    research,
    era,
    teams
  );

  steppedProjects.forEach((p, idx) => {
    const prev = prevProjects[idx];
    if (!prev) return;
    if (p.status === 'ready_to_release' && prev.status !== 'ready_to_release') {
      events.push({
        type: 'project_ready',
        message: `"${p.title}" is ready to release!`,
      });
    } else if (p.currentStageIndex > prev.currentStageIndex) {
      events.push({
        type: 'stage_complete',
        message: `"${p.title}" entered ${p.stages[p.currentStageIndex].stage.replace('_', ' ')}`,
      });
    }
  });

  let market = state.market;
  let releasedGames = state.releasedGames;
  let finance = state.finance;
  let company = state.company;

  if (isNewMonth) {
    finance = processMonthEndFinances(
      finance,
      prevDate.year,
      prevDate.month,
      nextDate,
      state.office,
      steppedEmployees,
      era,
      state.devOverrides
    );
    events.push({
      type: 'month_end',
      message: `Monthly payroll & studio expenses processed`,
    });
    if (finance.isBankrupt && !state.devOverrides?.unlimitedMoney) {
      events.push({
        type: 'bankrupt',
        message: 'Studio cash fell below credit limit!',
      });
    }
  }

  if (isNewWeek) {
    const marketStep = stepMarketWeekly(market, releasedGames, nextDate, era, company);
    market = marketStep.market;
    releasedGames = marketStep.releasedGames;

    if (marketStep.weeklyRevenue > 0) {
      finance = recordTransaction(
        finance,
        nextDate,
        'game_sales',
        'Weekly game sales revenue',
        marketStep.weeklyRevenue
      );
    }
    for (const writeOff of marketStep.advanceWriteOffs) {
      finance = recordPublisherAdvanceWriteOff(
        finance,
        nextDate,
        writeOff.title,
        writeOff.amount
      );
    }
    if (marketStep.fansGained > 0) {
      company = {
        ...company,
        fans: company.fans + marketStep.fansGained,
      };
    }
  }

  const receptionSummary = computeRoomQuality(state.office, 'reception', steppedEmployees);
  const receptionBonus = receptionSummary.tileCount > 0 ? Math.round(receptionSummary.qualityScore / 8) : 0;

  let candidates = state.candidates.filter((c) => c.expiresDay > nextDate.totalDays);
  if (candidates.length < 4) {
    const fresh = generateCandidates(
      nextDate.year,
      company.reputation,
      nextDate.totalDays,
      era,
      6 - candidates.length,
      candidates.length,
      receptionBonus
    );
    candidates = [...candidates, ...fresh];
  }

  if (isNewYear) {
    market = processYearChangeMarket(market, nextDate.year, nextDate.totalDays);
    events.push({
      type: 'year_start',
      message: `Welcome to ${nextDate.year}!`,
    });
  }

  return {
    state: {
      ...state,
      date: nextDate,
      employees: steppedEmployees,
      teams,
      candidates,
      projects: steppedProjects,
      releasedGames,
      research,
      finance,
      market,
      company,
      lastPlayedAt: Date.now(),
    },
    events,
  };
}

// --- Office Construction Actions ---

export function actionBuildStructure(
  state: GameState,
  x: number,
  y: number,
  structure: TileStructure
): { state: GameState; error?: string } {
  const cost = getStructureBuildPrice(structure, state.date.year);

  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, cost, unlimited)) {
    return { state, error: `Insufficient funds ($${cost.toLocaleString()} required)` };
  }

  const nextOffice = setStructureOnGrid(state.office, x, y, structure);
  if (!nextOffice) {
    return { state, error: 'Cannot build here' };
  }

  const finance =
    cost > 0 && !unlimited
      ? recordTransaction(state.finance, state.date, 'construction', `Built ${structure}`, -cost)
      : state.finance;

  return { state: { ...state, office: nextOffice, finance } };
}

export function actionPaintFloor(
  state: GameState,
  x: number,
  y: number,
  floor: FloorType
): { state: GameState; error?: string } {
  const def = FLOOR_CATALOG.find((f) => f.type === floor);
  const cost = getFloorMaterialPrice(floor, state.date.year);
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, cost, unlimited)) {
    return { state, error: `Insufficient funds ($${cost.toLocaleString()} required)` };
  }

  const nextOffice = setFloorOnGrid(state.office, x, y, floor);
  if (!nextOffice) return { state };

  const finance =
    cost > 0 && !unlimited
      ? recordTransaction(
          state.finance,
          state.date,
          'construction',
          `Flooring: ${def?.name ?? floor}`,
          -cost
        )
      : state.finance;
  return { state: { ...state, office: nextOffice, finance } };
}

export function actionZoneRoom(
  state: GameState,
  x: number,
  y: number,
  roomType: RoomType
): GameState {
  const nextOffice = setRoomTypeOnGrid(state.office, x, y, roomType);
  if (!nextOffice) return state;
  const synced = syncEmployeeDeskAssignments(state.employees, nextOffice);
  return { ...state, office: synced.office, employees: synced.employees };
}

export function actionExpandTile(
  state: GameState,
  x: number,
  y: number
): { state: GameState; error?: string } {
  const cost = getExpansionTilePrice(state.date.year);
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, cost, unlimited)) {
    return { state, error: `Insufficient funds ($${cost.toLocaleString()} required)` };
  }
  const nextOffice = expandTileOnGrid(state.office, x, y);
  if (!nextOffice) {
    return { state, error: 'Expand adjacent to existing studio floor' };
  }
  const finance =
    cost > 0 && !unlimited
      ? recordTransaction(
          state.finance,
          state.date,
          'construction',
          'Office floor expansion',
          -cost
        )
      : state.finance;
  return { state: { ...state, office: nextOffice, finance } };
}

export function actionPlaceFurniture(
  state: GameState,
  type: FurnitureType,
  x: number,
  y: number,
  direction: Direction
): { state: GameState; error?: string } {
  const item = getCatalogItem(type);
  const bypassEra = Boolean(state.devOverrides?.bypassEraUnlocks);
  const availableItems = getAvailableFurniture(state.date.year, bypassEra);
  if (!availableItems.some((f) => f.type === type)) {
    return { state, error: `Furniture ${item.name} is not unlocked in the current era` };
  }

  const cost = getFurniturePrice(type, state.date.year);
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, cost, unlimited)) {
    return { state, error: `Insufficient funds ($${cost.toLocaleString()} required)` };
  }

  const placedRes = placeFurnitureOnGrid(state.office, type, x, y, direction);
  if (!placedRes) {
    return { state, error: 'Cannot place furniture on that tile' };
  }

  const finance =
    cost > 0 && !unlimited
      ? recordTransaction(
          state.finance,
          state.date,
          'furniture',
          `Purchased ${item.name}`,
          -cost
        )
      : state.finance;
  const synced = syncEmployeeDeskAssignments(state.employees, placedRes.grid);

  return {
    state: {
      ...state,
      office: synced.office,
      employees: synced.employees,
      finance,
    },
  };
}

export function actionMoveFurniture(
  state: GameState,
  furnitureId: string,
  newX: number,
  newY: number,
  newDir: Direction
): { state: GameState; error?: string } {
  const moved = moveFurnitureOnGrid(state.office, furnitureId, newX, newY, newDir);
  if (!moved) return { state, error: 'Invalid target position' };
  const synced = syncEmployeeDeskAssignments(state.employees, moved);
  return { state: { ...state, office: synced.office, employees: synced.employees } };
}

export function actionSellFurniture(state: GameState, furnitureId: string): GameState {
  const removed = removeFurnitureFromGrid(state.office, furnitureId);
  if (!removed) return state;

  const item = getCatalogItem(removed.removed.type);
  const refund = getFurnitureResaleValue(item.type, state.date.year);
  const finance = recordTransaction(
    state.finance,
    state.date,
    'furniture_sale',
    `Sold ${item.name}`,
    refund
  );
  const synced = syncEmployeeDeskAssignments(state.employees, removed.grid);

  return {
    ...state,
    office: synced.office,
    employees: synced.employees,
    finance,
  };
}

export function actionStoreFurniture(
  state: GameState,
  furnitureId: string
): { state: GameState; error?: string } {
  const stored = storeFurnitureOnGrid(state.office, furnitureId, state.date.totalDays);
  if (!stored) {
    return { state, error: 'Could not store furniture item' };
  }
  const synced = syncEmployeeDeskAssignments(state.employees, stored.grid);
  return {
    state: {
      ...state,
      office: synced.office,
      employees: synced.employees,
    },
  };
}

export function actionRetrieveFurniture(
  state: GameState,
  inventoryItemId: string,
  x: number,
  y: number,
  direction?: Direction
): { state: GameState; error?: string } {
  const retrieved = retrieveFurnitureFromInventory(
    state.office,
    inventoryItemId,
    x,
    y,
    direction
  );
  if (!retrieved.valid) {
    return { state, error: retrieved.reason };
  }
  const synced = syncEmployeeDeskAssignments(state.employees, retrieved.grid);
  return {
    state: {
      ...state,
      office: synced.office,
      employees: synced.employees,
    },
  };
}

export function actionSellInventoryFurniture(
  state: GameState,
  inventoryItemId: string
): { state: GameState; error?: string } {
  const removed = sellInventoryFurnitureFromGrid(state.office, inventoryItemId);
  if (!removed) {
    return { state, error: 'Inventory item not found' };
  }
  const item = getCatalogItem(removed.removed.type);
  const refund = getFurnitureResaleValue(item.type, state.date.year);
  const finance = recordTransaction(
    state.finance,
    state.date,
    'furniture_sale',
    `Sold stored ${item.name}`,
    refund
  );
  return {
    state: {
      ...state,
      office: removed.grid,
      finance,
    },
  };
}

export function actionSetWallMaterial(
  state: GameState,
  x: number,
  y: number,
  wallMaterial: WallMaterialType
): { state: GameState; error?: string } {
  const def = WALL_CATALOG.find((w) => w.type === wallMaterial);
  const cost = getWallMaterialPrice(wallMaterial, state.date.year);
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, cost, unlimited)) {
    return { state, error: `Insufficient funds ($${cost.toLocaleString()} required)` };
  }
  const nextOffice = setWallMaterialOnGrid(state.office, x, y, wallMaterial);
  if (!nextOffice) {
    return { state, error: 'Click a wall or window tile to change its finish' };
  }
  const finance =
    cost > 0 && !unlimited
      ? recordTransaction(
          state.finance,
          state.date,
          'construction',
          `Wall finish: ${def?.name ?? wallMaterial}`,
          -cost
        )
      : state.finance;
  return { state: { ...state, office: nextOffice, finance } };
}

export function actionCreateRoomZone(
  state: GameState,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  roomType: RoomType,
  customName?: string
): { state: GameState; roomId?: string; error?: string } {
  const res = createRoomZoneFromRect(state.office, x1, y1, x2, y2, roomType, customName);
  if ('error' in res) {
    return { state, error: res.error };
  }
  const synced = syncEmployeeDeskAssignments(state.employees, res.grid);
  return {
    state: {
      ...state,
      office: synced.office,
      employees: synced.employees,
    },
    roomId: res.room.id,
  };
}

export function actionBuildWalledRoom(
  state: GameState,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  roomType: RoomType,
  customName?: string,
  wallMaterial: WallMaterialType = 'drywall'
): { state: GameState; roomId?: string; error?: string } {
  const res = buildWalledRoomFromRect(
    state.office,
    x1,
    y1,
    x2,
    y2,
    roomType,
    customName,
    wallMaterial,
    state.date.year
  );
  if ('error' in res) {
    return { state, error: res.error };
  }
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, res.totalCost, unlimited)) {
    return {
      state,
      error: `Insufficient funds ($${res.totalCost.toLocaleString()} required)`,
    };
  }
  const finance =
    res.totalCost > 0 && !unlimited
      ? recordTransaction(
          state.finance,
          state.date,
          'construction',
          `Constructed ${res.room.name}`,
          -res.totalCost
        )
      : state.finance;

  const synced = syncEmployeeDeskAssignments(state.employees, res.grid);
  return {
    state: {
      ...state,
      office: synced.office,
      employees: synced.employees,
      finance,
    },
    roomId: res.room.id,
  };
}

export function actionResizeRoom(
  state: GameState,
  roomId: string,
  newTiles: Array<{ x: number; y: number }>
): { state: GameState; error?: string } {
  const res = resizeRoomOnGrid(state.office, roomId, newTiles);
  if ('error' in res) {
    return { state, error: res.error };
  }
  const synced = syncEmployeeDeskAssignments(state.employees, res.grid);
  return {
    state: {
      ...state,
      office: synced.office,
      employees: synced.employees,
    },
  };
}

export function actionResizeRoomFromRect(
  state: GameState,
  roomId: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { state: GameState; error?: string } {
  const bounds = normalizeRect(x1, y1, x2, y2);
  const tiles: Array<{ x: number; y: number }> = [];
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      tiles.push({ x, y });
    }
  }
  return actionResizeRoom(state, roomId, tiles);
}

export function actionUpdateRoom(
  state: GameState,
  roomId: string,
  updates: { name?: string; roomType?: RoomType }
): { state: GameState; error?: string } {
  const res = updateRoomPropertiesOnGrid(state.office, roomId, updates);
  if ('error' in res) {
    return { state, error: res.error };
  }
  const synced = syncEmployeeDeskAssignments(state.employees, res.grid);
  return {
    state: {
      ...state,
      office: synced.office,
      employees: synced.employees,
    },
  };
}

export function actionDeleteRoom(state: GameState, roomId: string): GameState {
  const nextOffice = deleteRoomOnGrid(state.office, roomId);
  if (!nextOffice) return state;
  const synced = syncEmployeeDeskAssignments(state.employees, nextOffice);
  return {
    ...state,
    office: synced.office,
    employees: synced.employees,
  };
}

export function actionApplyFloorToRoom(
  state: GameState,
  roomId: string,
  floor: FloorType
): { state: GameState; error?: string } {
  const def = FLOOR_CATALOG.find((f) => f.type === floor);
  const tileCost = getFloorMaterialPrice(floor, state.date.year);
  const preview = applyFloorToRoomOnGrid(state.office, roomId, floor);
  if (!preview) {
    return { state, error: 'Room already uses this floor material' };
  }
  const totalCost = preview.changedCount * tileCost;
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, totalCost, unlimited)) {
    return { state, error: `Insufficient funds ($${totalCost.toLocaleString()} required)` };
  }
  const finance =
    totalCost > 0 && !unlimited
      ? recordTransaction(
          state.finance,
          state.date,
          'construction',
          `Room flooring (${def?.name ?? floor} ×${preview.changedCount})`,
          -totalCost
        )
      : state.finance;
  return {
    state: {
      ...state,
      office: preview.grid,
      finance,
    },
  };
}

export function actionApplyWallMaterialToRoom(
  state: GameState,
  roomId: string,
  wallMaterial: WallMaterialType
): { state: GameState; error?: string } {
  const def = WALL_CATALOG.find((w) => w.type === wallMaterial);
  const tileCost = getWallMaterialPrice(wallMaterial, state.date.year);
  const preview = applyWallMaterialToRoomOnGrid(state.office, roomId, wallMaterial);
  if (!preview) {
    return { state, error: 'Room walls already use this material' };
  }
  const totalCost = preview.changedCount * tileCost;
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, totalCost, unlimited)) {
    return { state, error: `Insufficient funds ($${totalCost.toLocaleString()} required)` };
  }
  const finance =
    totalCost > 0 && !unlimited
      ? recordTransaction(
          state.finance,
          state.date,
          'construction',
          `Room walls (${def?.name ?? wallMaterial} ×${preview.changedCount})`,
          -totalCost
        )
      : state.finance;
  return {
    state: {
      ...state,
      office: preview.grid,
      finance,
    },
  };
}

// --- Staff & Multi-Team Management ---

export function actionHireCandidate(
  state: GameState,
  candidate: RecruitmentCandidate,
  teamId?: string | null
): { state: GameState; error?: string } {
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, candidate.hiringFee, unlimited)) {
    return { state, error: `Need $${candidate.hiringFee} hiring fee` };
  }

  const resolvedTeamId =
    teamId === undefined ? state.teams[0]?.id ?? null : teamId;

  const { employee, office } = hireCandidate(
    candidate,
    state.office,
    state.date.totalDays,
    resolvedTeamId
  );

  // If the target team is actively assigned to a project, assign the new hire if compatible
  const targetTeam = resolvedTeamId
    ? state.teams.find((t) => t.id === resolvedTeamId)
    : undefined;
  const assignedProjectId =
    targetTeam?.taskKind === 'project' ? targetTeam.assignedProjectId : null;

  const finalEmployee = assignedProjectId
    ? { ...employee, assignedProjectId }
    : employee;

  const teams = resolvedTeamId
    ? state.teams.map((t) =>
        t.id === resolvedTeamId
          ? {
              ...t,
              memberIds: [...t.memberIds, finalEmployee.id],
              leaderId: t.leaderId ?? finalEmployee.id,
            }
          : t
      )
    : state.teams;

  const projects = assignedProjectId
    ? state.projects.map((p) =>
        p.id === assignedProjectId
          ? { ...p, assignedEmployeeIds: [...p.assignedEmployeeIds, finalEmployee.id] }
          : p
      )
    : state.projects;

  const finance =
    candidate.hiringFee > 0 && !unlimited
      ? recordTransaction(
          state.finance,
          state.date,
          'hiring',
          `Hired ${finalEmployee.name}`,
          -candidate.hiringFee
        )
      : state.finance;

  return {
    state: {
      ...state,
      office,
      employees: [...state.employees, finalEmployee],
      teams,
      projects,
      candidates: state.candidates.filter((c) => c.id !== candidate.id),
      finance,
    },
  };
}

export function actionFireEmployee(state: GameState, employeeId: string): GameState {
  const office = {
    ...state.office,
    furniture: state.office.furniture.map((f) =>
      f.assignedEmployeeId === employeeId ? { ...f, assignedEmployeeId: null } : f
    ),
  };
  const projects = state.projects.map((p) => ({
    ...p,
    assignedEmployeeIds: p.assignedEmployeeIds.filter((id) => id !== employeeId),
  }));
  const teams = state.teams.map((t) => {
    const nextMembers = t.memberIds.filter((id) => id !== employeeId);
    return {
      ...t,
      memberIds: nextMembers,
      leaderId: t.leaderId === employeeId ? nextMembers[0] ?? null : t.leaderId,
    };
  });
  return {
    ...state,
    office,
    projects,
    teams,
    employees: state.employees.filter((e) => e.id !== employeeId),
  };
}

export function actionTrainEmployee(
  state: GameState,
  employeeId: string,
  skill: keyof EmployeeSkills
): { state: GameState; error?: string } {
  const cost = PRICING_CONFIG.staff.trainingWorkshopCost;
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, cost, unlimited)) {
    return { state, error: `Training costs $${cost}` };
  }
  const employees = state.employees.map((e) =>
    e.id === employeeId ? trainEmployeeSkill(e, skill) : e
  );
  const finance = !unlimited
    ? recordTransaction(
        state.finance,
        state.date,
        'training',
        `Staff skill workshop (${skill})`,
        -cost
      )
    : state.finance;
  return { state: { ...state, employees, finance } };
}

export function actionRefreshCandidates(state: GameState): { state: GameState; error?: string } {
  const cost = PRICING_CONFIG.staff.candidateSearchCost;
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, cost, unlimited)) {
    return { state, error: `Recruiting agency search costs $${cost}` };
  }
  const era = getEraForYear(state.date.year);
  const receptionSummary = computeRoomQuality(state.office, 'reception', state.employees);
  const receptionBonus =
    receptionSummary.tileCount > 0 ? Math.round(receptionSummary.qualityScore / 8) : 0;

  const candidates = generateCandidates(
    state.date.year,
    state.company.reputation,
    state.date.totalDays,
    era,
    6,
    Math.floor(Math.random() * 1000),
    receptionBonus
  );
  const finance = !unlimited
    ? recordTransaction(
        state.finance,
        state.date,
        'hiring',
        'Recruitment agency talent search',
        -cost
      )
    : state.finance;
  return { state: { ...state, candidates, finance } };
}

export function actionCreateTeam(
  state: GameState,
  name: string,
  leaderId: string | null = null
): { state: GameState; team?: DevTeam; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { state, error: 'Team name cannot be empty' };
  }
  const newTeam: DevTeam = {
    id: `team_${Date.now()}_${state.teams.length + 1}`,
    name: trimmed,
    leaderId,
    memberIds: leaderId ? [leaderId] : [],
    taskKind: 'idle',
    assignedProjectId: null,
    assignedResearchTechId: null,
    workloadMode: 'focused',
  };

  let teams = [...state.teams, newTeam];
  let employees = state.employees;
  let projects = state.projects;

  if (leaderId) {
    // Move leader cleanly out of previous team and incompatible active tasks
    teams = teams.map((t) =>
      t.id === newTeam.id
        ? t
        : {
            ...t,
            memberIds: t.memberIds.filter((id) => id !== leaderId),
            leaderId: t.leaderId === leaderId ? null : t.leaderId,
          }
    );
    employees = employees.map((e) =>
      e.id === leaderId ? { ...e, teamId: newTeam.id, assignedProjectId: null } : e
    );
    projects = projects.map((p) => ({
      ...p,
      assignedEmployeeIds: p.assignedEmployeeIds.filter((id) => id !== leaderId),
    }));
  }

  return {
    state: {
      ...state,
      teams,
      employees,
      projects,
    },
    team: newTeam,
  };
}

export function actionDisbandTeam(
  state: GameState,
  teamId: string
): { state: GameState; error?: string } {
  const team = state.teams.find((t) => t.id === teamId);
  if (!team) return { state, error: 'Team not found' };
  if (team.taskKind === 'project' && team.assignedProjectId) {
    const activeProj = state.projects.find(
      (p) => p.id === team.assignedProjectId && p.status === 'in_development'
    );
    if (activeProj) {
      return { state, error: `Cannot disband while assigned to "${activeProj.title}"` };
    }
  }

  const teams = state.teams.filter((t) => t.id !== teamId);
  const employees = state.employees.map((e) =>
    e.teamId === teamId ? { ...e, teamId: null } : e
  );
  const research =
    state.research.activeResearch?.assignedTeamId === teamId
      ? {
          ...state.research,
          activeResearch: { ...state.research.activeResearch, assignedTeamId: null },
        }
      : state.research;

  return { state: { ...state, teams, employees, research } };
}

export function actionAssignEmployeeToTeam(
  state: GameState,
  employeeId: string,
  targetTeamId: string | null
): { state: GameState; error?: string } {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return { state, error: 'Employee not found' };

  const targetTeam = targetTeamId ? state.teams.find((t) => t.id === targetTeamId) : null;
  if (targetTeamId && !targetTeam) return { state, error: 'Target team not found' };

  // Remove from all old teams & sync project membership to target team's task
  const teams = state.teams.map((t) => {
    if (t.id === targetTeamId) {
      const nextMembers = t.memberIds.includes(employeeId)
        ? t.memberIds
        : [...t.memberIds, employeeId];
      return {
        ...t,
        memberIds: nextMembers,
        leaderId: t.leaderId ?? employeeId,
      };
    }
    const nextMembers = t.memberIds.filter((id) => id !== employeeId);
    return {
      ...t,
      memberIds: nextMembers,
      leaderId: t.leaderId === employeeId ? nextMembers[0] ?? null : t.leaderId,
    };
  });

  const nextProjectId =
    targetTeam && targetTeam.taskKind === 'project' ? targetTeam.assignedProjectId : null;

  const employees = state.employees.map((e) =>
    e.id === employeeId
      ? {
          ...e,
          teamId: targetTeamId,
          assignedProjectId: nextProjectId,
        }
      : e
  );

  const projects = state.projects.map((p) => {
    if (p.id === nextProjectId) {
      return p.assignedEmployeeIds.includes(employeeId)
        ? p
        : { ...p, assignedEmployeeIds: [...p.assignedEmployeeIds, employeeId] };
    }
    return {
      ...p,
      assignedEmployeeIds: p.assignedEmployeeIds.filter((id) => id !== employeeId),
    };
  });

  return { state: { ...state, teams, employees, projects } };
}

export function actionUpdateTeamSettings(
  state: GameState,
  teamId: string,
  updates: { name?: string; leaderId?: string | null; workloadMode?: TeamWorkloadMode }
): GameState {
  const teams = state.teams.map((t) => {
    if (t.id !== teamId) return t;
    return {
      ...t,
      name: updates.name?.trim() || t.name,
      leaderId: updates.leaderId !== undefined ? updates.leaderId : t.leaderId,
      workloadMode: updates.workloadMode ?? t.workloadMode,
    };
  });
  return { ...state, teams };
}

export function actionAssignTeamTask(
  state: GameState,
  teamId: string,
  taskKind: TeamTaskKind,
  targetId: string | null = null
): { state: GameState; error?: string } {
  const team = state.teams.find((t) => t.id === teamId);
  if (!team) return { state, error: 'Team not found' };

  if (taskKind === 'research') {
    if (!state.research.activeResearch) {
      return { state, error: 'Start a research technology before assigning a research team' };
    }
    // Incompatible task check: cannot move team directly if locked on an active in-dev project
    if (team.taskKind === 'project' && team.assignedProjectId) {
      const activeProj = state.projects.find(
        (p) => p.id === team.assignedProjectId && p.status === 'in_development'
      );
      if (activeProj) {
        return {
          state,
          error: `${team.name} is busy developing "${activeProj.title}". Finish or unassign project first.`,
        };
      }
    }
    const teams = state.teams.map((t) =>
      t.id === teamId
        ? {
            ...t,
            taskKind: 'research' as const,
            assignedProjectId: null,
            assignedResearchTechId: state.research.activeResearch!.techId,
          }
        : t
    );
    const employees = state.employees.map((e) =>
      e.teamId === teamId ? { ...e, assignedProjectId: null } : e
    );
    return {
      state: {
        ...state,
        teams,
        employees,
        research: {
          ...state.research,
          activeResearch: {
            ...state.research.activeResearch,
            assignedTeamId: teamId,
          },
        },
      },
    };
  }

  if (taskKind === 'project' && targetId) {
    const project = state.projects.find((p) => p.id === targetId);
    if (!project) return { state, error: 'Project not found' };
    if (team.taskKind === 'project' && team.assignedProjectId && team.assignedProjectId !== targetId) {
      const activeProj = state.projects.find(
        (p) => p.id === team.assignedProjectId && p.status === 'in_development'
      );
      if (activeProj) {
        return {
          state,
          error: `${team.name} is already assigned to "${activeProj.title}"`,
        };
      }
    }
    const teams = state.teams.map((t) =>
      t.id === teamId
        ? {
            ...t,
            taskKind: 'project' as const,
            assignedProjectId: targetId,
            assignedResearchTechId: null,
          }
        : t.assignedProjectId === targetId
        ? { ...t, taskKind: 'idle' as const, assignedProjectId: null }
        : t
    );
    const teamMemberSet = new Set(team.memberIds);
    const projects = state.projects.map((p) =>
      p.id === targetId
        ? { ...p, assignedTeamId: teamId, assignedEmployeeIds: [...team.memberIds] }
        : {
            ...p,
            assignedEmployeeIds: p.assignedEmployeeIds.filter((id) => !teamMemberSet.has(id)),
          }
    );
    const employees = state.employees.map((e) =>
      teamMemberSet.has(e.id) ? { ...e, assignedProjectId: targetId } : e
    );
    return { state: { ...state, teams, projects, employees } };
  }

  // Idle
  const teams = state.teams.map((t) =>
    t.id === teamId
      ? { ...t, taskKind: 'idle' as const, assignedProjectId: null, assignedResearchTechId: null }
      : t
  );
  const memberSet = new Set(team.memberIds);
  const projects = state.projects.map((p) =>
    p.assignedTeamId === teamId
      ? { ...p, assignedTeamId: null, assignedEmployeeIds: p.assignedEmployeeIds.filter((id) => !memberSet.has(id)) }
      : p
  );
  const employees = state.employees.map((e) =>
    e.teamId === teamId ? { ...e, assignedProjectId: null } : e
  );
  return { state: { ...state, teams, projects, employees } };
}

// --- Project Creation, Assignment, Publishing & Release ---

export function actionCreateProject(
  state: GameState,
  input: CreateProjectInput
): { state: GameState; error?: string } {
  const platform = PLATFORMS.find((p) => p.id === input.platformId);
  const engine =
    state.research.availableEngines.find((e) => e.id === input.engineId) ??
    LICENSED_ENGINES.find((e) => e.id === input.engineId);
  const distChannel = DISTRIBUTION_CHANNELS.find(
    (d) => d.id === (input.distributionChannel ?? 'self_physical')
  );
  const publisherOffer = PUBLISHER_OFFERS.find(
    (p) => p.id === (input.publisherId ?? 'self')
  );

  // Validate assigned team isn't already busy on another active project
  let resolvedMemberIds = [...input.assignedEmployeeIds];
  if (input.assignedTeamId) {
    const team = state.teams.find((t) => t.id === input.assignedTeamId);
    if (!team) {
      return { state, error: 'Selected team not found' };
    }
    if (team.taskKind === 'project' && team.assignedProjectId) {
      const busyProj = state.projects.find(
        (p) => p.id === team.assignedProjectId && p.status === 'in_development'
      );
      if (busyProj) {
        return {
          state,
          error: `${team.name} is already working on "${busyProj.title}".`,
        };
      }
    }
    if (team.memberIds.length === 0) {
      return { state, error: `${team.name} has no members assigned.` };
    }
    resolvedMemberIds = [...team.memberIds];
  } else {
    // Individual selection: prevent pulling staff already busy on another project
    const busyMember = state.employees.find(
      (e) =>
        resolvedMemberIds.includes(e.id) &&
        e.assignedProjectId !== null &&
        state.projects.some(
          (p) => p.id === e.assignedProjectId && p.status === 'in_development'
        )
    );
    if (busyMember) {
      return {
        state,
        error: `${busyMember.name} is already assigned to another active project.`,
      };
    }
  }

  const featureBudget = input.selectedFeatures.reduce((sum, fid) => {
    const f = GAME_FEATURES.find((item) => item.id === fid);
    return sum + (f ? f.budgetCost : 0);
  }, 0);

  const upfrontCost =
    input.budget +
    featureBudget +
    (platform?.devLicenseCost ?? 0) +
    (engine && !engine.isProprietary ? engine.licenseCost : 0) +
    (distChannel?.upfrontCost ?? 0);

  const advance = publisherOffer?.advanceAmount ?? 0;
  const netRequired = Math.max(0, upfrontCost - advance);
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);

  if (!canAfford(state.finance, netRequired, unlimited)) {
    return {
      state,
      error: `Insufficient funds ($${upfrontCost.toLocaleString()} required)`,
    };
  }

  const project = createGameProject({
    ...input,
    assignedEmployeeIds: resolvedMemberIds,
    startedDay: state.date.totalDays,
  });

  const assignedSet = new Set(resolvedMemberIds);
  const employees = state.employees.map((e) =>
    assignedSet.has(e.id) ? { ...e, assignedProjectId: project.id } : e
  );

  const teams = input.assignedTeamId
    ? state.teams.map((t) =>
        t.id === input.assignedTeamId
          ? {
              ...t,
              taskKind: 'project' as const,
              assignedProjectId: project.id,
              assignedResearchTechId: null,
            }
          : t
      )
    : state.teams;

  let finance = state.finance;
  if (advance > 0) {
    finance = recordTransaction(
      finance,
      state.date,
      'publisher_advance',
      `Publisher advance (${publisherOffer?.name}) for "${project.title}"`,
      advance
    );
  }
  if (upfrontCost > 0 && !unlimited) {
    finance = recordTransaction(
      finance,
      state.date,
      'project_dev',
      `Project kickoff: ${project.title}`,
      -upfrontCost
    );
  }

  return {
    state: {
      ...state,
      projects: [project, ...state.projects],
      employees,
      teams,
      finance,
    },
  };
}

export function actionToggleProjectEmployee(
  state: GameState,
  projectId: string,
  employeeId: string
): GameState {
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return state;

  const isAssigned = project.assignedEmployeeIds.includes(employeeId);
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return state;

  // Prevent accidentally double-booking an employee on another active in-development project
  if (!isAssigned && emp.assignedProjectId && emp.assignedProjectId !== projectId) {
    const otherActive = state.projects.find(
      (p) => p.id === emp.assignedProjectId && p.status === 'in_development'
    );
    if (otherActive) {
      return state;
    }
  }

  const projects = state.projects.map((p) => {
    if (p.id === projectId) {
      return {
        ...p,
        assignedEmployeeIds: isAssigned
          ? p.assignedEmployeeIds.filter((id) => id !== employeeId)
          : [...p.assignedEmployeeIds, employeeId],
      };
    }
    return {
      ...p,
      assignedEmployeeIds: p.assignedEmployeeIds.filter((id) => id !== employeeId),
    };
  });

  const employees = state.employees.map((e) => {
    if (e.id !== employeeId) return e;
    return {
      ...e,
      assignedProjectId: isAssigned ? null : projectId,
    };
  });

  return { ...state, projects, employees };
}

export function actionRunMarketing(
  state: GameState,
  projectId: string,
  channelId: MarketingChannelId
): { state: GameState; error?: string } {
  const channel = MARKETING_CHANNELS.find((c) => c.id === channelId);
  const project = state.projects.find((p) => p.id === projectId);
  if (!channel || !project) return { state, error: 'Invalid project or campaign' };
  if (project.activeMarketing.includes(channelId)) {
    return { state, error: 'Campaign already active for this project' };
  }
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, channel.cost, unlimited)) {
    return { state, error: `Insufficient funds ($${channel.cost.toLocaleString()} required)` };
  }

  const projects = state.projects.map((p) =>
    p.id === projectId
      ? {
          ...p,
          activeMarketing: [...p.activeMarketing, channelId],
          marketingSpend: p.marketingSpend + channel.cost,
          hype: Math.min(100, p.hype + channel.hypeGain),
        }
      : p
  );

  const finance = !unlimited
    ? recordTransaction(
        state.finance,
        state.date,
        'marketing',
        `${channel.name} for "${project.title}"`,
        -channel.cost
      )
    : state.finance;

  return { state: { ...state, projects, finance } };
}

export function actionReleaseProject(
  state: GameState,
  projectId: string
): { state: GameState; released?: ReleasedGame; error?: string } {
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return { state, error: 'Project not found' };
  if (project.status !== 'ready_to_release') {
    return { state, error: 'Finish development stages before releasing' };
  }

  const era = getEraForYear(state.date.year);
  const released = finalizeGameRelease(
    project,
    state.date,
    state.employees,
    state.office,
    state.research,
    state.market,
    era,
    state.company,
    state.teams
  );

  const reception = computeRoomQuality(state.office, 'reception', state.employees);
  const receptionRepBonus = reception.tileCount > 0 && reception.qualityScore >= 60 ? 1 : 0;

  const nextReputation = Math.max(
    5,
    Math.min(100, Math.round(state.company.reputation + released.reputationDelta + receptionRepBonus))
  );

  const employees = state.employees.map((e) =>
    e.assignedProjectId === projectId ? { ...e, assignedProjectId: null } : e
  );

  const teams = state.teams.map((t) =>
    t.assignedProjectId === projectId
      ? { ...t, taskKind: 'idle' as const, assignedProjectId: null }
      : t
  );

  const releaseEvent = {
    id: `rel_${state.date.totalDays}_${released.id}`,
    day: state.date.totalDays,
    year: state.date.year,
    month: state.date.month,
    title: `Released "${released.title}"`,
    description: `Averaged ${released.reviewScore}/10 across critics.`,
    category: 'milestone' as const,
  };

  return {
    state: {
      ...state,
      projects: state.projects.filter((p) => p.id !== projectId),
      releasedGames: [released, ...state.releasedGames],
      employees,
      teams,
      company: {
        ...state.company,
        reputation: nextReputation,
      },
      market: {
        ...state.market,
        events: [releaseEvent, ...state.market.events].slice(0, 60),
      },
    },
    released,
  };
}

// --- Research & Proprietary Engines ---

export function actionStartResearch(
  state: GameState,
  techId: string,
  assignedTeamId: string | null = null
): { state: GameState; error?: string } {
  if (state.research.activeResearch) {
    return { state, error: 'Another research project is already in progress' };
  }
  const tech = TECHNOLOGIES.find((t) => t.id === techId);
  if (!tech) return { state, error: 'Technology not found' };
  if (state.research.unlockedTechIds.includes(techId)) {
    return { state, error: 'Already researched' };
  }
  if (assignedTeamId) {
    const team = state.teams.find((t) => t.id === assignedTeamId);
    if (!team) return { state, error: 'Selected team not found' };
    if (team.taskKind === 'project' && team.assignedProjectId) {
      const busyProj = state.projects.find(
        (p) => p.id === team.assignedProjectId && p.status === 'in_development'
      );
      if (busyProj) {
        return { state, error: `${team.name} is busy on "${busyProj.title}"` };
      }
    }
  }
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, tech.researchCost, unlimited)) {
    return { state, error: `Insufficient funds ($${tech.researchCost.toLocaleString()} required)` };
  }

  const finance = !unlimited
    ? recordTransaction(
        state.finance,
        state.date,
        'research',
        `Research started: ${tech.name}`,
        -tech.researchCost
      )
    : state.finance;

  const teams = assignedTeamId
    ? state.teams.map((t) =>
        t.id === assignedTeamId
          ? {
              ...t,
              taskKind: 'research' as const,
              assignedProjectId: null,
              assignedResearchTechId: tech.id,
            }
          : t
      )
    : state.teams;

  return {
    state: {
      ...state,
      finance,
      teams,
      research: {
        ...state.research,
        activeResearch: {
          techId: tech.id,
          pointsCompleted: 0,
          pointsRequired: tech.researchPoints,
          assignedTeamId,
        },
      },
    },
  };
}

export function actionCreateProprietaryEngine(
  state: GameState,
  name: string,
  featureIds: string[]
): { state: GameState; error?: string } {
  const bypass = Boolean(state.devOverrides?.bypassEraUnlocks);
  if (!bypass && !state.research.unlockedTechIds.includes('tech_engine_arch_1')) {
    return { state, error: 'Research Modular Engine Architecture first' };
  }
  const cost = calculateProprietaryEngineCost(featureIds.length);
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, cost, unlimited)) {
    return { state, error: `Insufficient funds ($${cost.toLocaleString()} required)` };
  }

  const maxTier = bypass ? 5 : getMaxProprietaryEngineTier(state.research.unlockedTechIds);
  const engine: GameEngineDef = {
    id: `eng_custom_${Date.now()}`,
    name: name.trim() || `${state.company.name} Engine`,
    isProprietary: true,
    version: 1,
    availableYear: state.date.year,
    licenseCost: 0,
    techTier: Math.min(maxTier, 2 + Math.floor(featureIds.length / 2)),
    supportedFeatures: [...featureIds],
    qualityBonus: 8 + featureIds.length * 2,
    speedBonus: Number((1.12 + featureIds.length * 0.03).toFixed(2)),
  };

  const finance = !unlimited
    ? recordTransaction(
        state.finance,
        state.date,
        'research',
        `Built proprietary engine: ${engine.name}`,
        -cost
      )
    : state.finance;

  return {
    state: {
      ...state,
      finance,
      research: {
        ...state.research,
        availableEngines: [engine, ...state.research.availableEngines],
      },
    },
  };
}

export function actionUpgradeProprietaryEngine(
  state: GameState,
  engineId: string,
  newFeatureIds: string[]
): { state: GameState; error?: string } {
  const existing = state.research.availableEngines.find((e) => e.id === engineId);
  if (!existing || !existing.isProprietary) {
    return { state, error: 'Only proprietary studio engines can be upgraded' };
  }

  const bypass = Boolean(state.devOverrides?.bypassEraUnlocks);
  const mergedFeatures = Array.from(new Set([...existing.supportedFeatures, ...newFeatureIds]));
  const addedCount = mergedFeatures.length - existing.supportedFeatures.length;
  const maxTier = bypass ? 5 : getMaxProprietaryEngineTier(state.research.unlockedTechIds);
  const nextTier = Math.min(maxTier, Math.max(existing.techTier, 2 + Math.floor(mergedFeatures.length / 2)));

  if (addedCount === 0 && nextTier <= existing.techTier) {
    return { state, error: 'Select new features or unlock higher engine architecture tech to upgrade' };
  }

  const cost = calculateEngineUpgradeCost(addedCount, nextTier > existing.techTier);
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  if (!canAfford(state.finance, cost, unlimited)) {
    return { state, error: `Upgrade costs $${cost.toLocaleString()}` };
  }

  const upgraded: GameEngineDef = {
    ...existing,
    version: (existing.version ?? 1) + 1,
    techTier: nextTier,
    supportedFeatures: mergedFeatures,
    qualityBonus: Math.min(24, existing.qualityBonus + Math.max(2, addedCount * 2)),
    speedBonus: Number(Math.min(1.5, existing.speedBonus + 0.04 + addedCount * 0.015).toFixed(2)),
  };

  const finance = !unlimited
    ? recordTransaction(
        state.finance,
        state.date,
        'research',
        `Upgraded engine ${upgraded.name} to v${upgraded.version}.0`,
        -cost
      )
    : state.finance;

  return {
    state: {
      ...state,
      finance,
      research: {
        ...state.research,
        availableEngines: state.research.availableEngines.map((e) =>
          e.id === engineId ? upgraded : e
        ),
      },
    },
  };
}

export function actionTakeLoan(state: GameState, amount: number): { state: GameState; error?: string } {
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);
  const next = takeStudioLoan(state.finance, state.date, amount, unlimited);
  if (!next) return { state, error: 'Credit limit exceeded' };
  return { state: { ...state, finance: next } };
}

export function actionRepayLoan(state: GameState, amount: number): { state: GameState; error?: string } {
  const next = repayStudioLoan(state.finance, state.date, amount);
  if (!next) return { state, error: 'Cannot repay loan right now' };
  return { state: { ...state, finance: next } };
}
