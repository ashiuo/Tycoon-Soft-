import { LICENSED_ENGINES, GAME_FEATURES } from '../../data/genres';
import { PLATFORMS } from '../../data/platforms';
import { PROFESSION_META, HAIR_COLORS, SKIN_TONES } from '../../data/names';
import { TECHNOLOGIES } from '../../data/technologies';
import {
  DEFAULT_DEV_OVERRIDES,
  DEV_SANDBOX_SLOT_ID,
  DevRuntimeOverrides,
  Direction,
  DistributionChannelId,
  EmployeeSkills,
  EmployeeSpecialization,
  FurnitureType,
  GameProject,
  GameState,
  GenreId,
  IndustryEvent,
  Profession,
  PublisherId,
  RecruitmentCandidate,
  ReleasedGame,
  TargetAudience,
} from '../../types';
import { recordPublisherAdvanceWriteOff, recordTransaction } from '../economy/financeSystem';
import {
  calculateEmployeeProductivity,
  generateCandidates,
  getDefaultSpecialization,
  hireCandidate,
  syncEmployeeDeskAssignments,
} from '../employees/employeeSystem';
import { getEraForYear } from '../history/eraSystem';
import { processYearChangeMarket, stepMarketWeekly } from '../market/marketSystem';
import {
  canExpandTile,
  canPlaceFurniture,
  computeRoomQuality,
  createInventoryFurnitureItem,
  createStarterOffice,
  expandTileOnGrid,
  getCatalogItem,
  placeFurnitureOnGrid,
  removeFurnitureFromGrid,
} from '../office/gridSystem';
import {
  computeProjectQualityScore,
  createGameProject,
  finalizeGameRelease,
} from '../projects/projectSystem';
import { createSimDate } from '../time/clock';
import {
  actionFireEmployee,
  createNewGameState,
  tickSimulationDay,
} from '../engine/gameEngine';

// --- Sandbox Isolation & Runtime Overrides ---

export function cloneStateForDevSandbox(state: GameState): GameState {
  const deepCopy = JSON.parse(JSON.stringify(state)) as GameState;
  return {
    ...deepCopy,
    slotId: DEV_SANDBOX_SLOT_ID,
    devOverrides: {
      ...(deepCopy.devOverrides ?? DEFAULT_DEV_OVERRIDES),
    },
    lastPlayedAt: Date.now(),
  };
}

export function createFreshDevSandbox(
  companyName = 'QA Sandbox Studio',
  startYear = 1995,
  startingCapital = 250000
): GameState {
  const base = createNewGameState({
    companyName,
    startYear,
    startingCapital,
    slotId: DEV_SANDBOX_SLOT_ID,
  });
  return {
    ...base,
    devOverrides: { ...DEFAULT_DEV_OVERRIDES },
  };
}

export function devUpdateOverrides(
  state: GameState,
  partial: Partial<DevRuntimeOverrides>
): GameState {
  const nextOverrides: DevRuntimeOverrides = {
    ...(state.devOverrides ?? DEFAULT_DEV_OVERRIDES),
    ...partial,
  };
  return {
    ...state,
    devOverrides: nextOverrides,
    finance: nextOverrides.unlimitedMoney
      ? { ...state.finance, isBankrupt: false }
      : {
          ...state.finance,
          isBankrupt: state.finance.cash < -state.finance.creditLimit,
        },
  };
}

export function devClearAllOverrides(state: GameState): GameState {
  return {
    ...state,
    devOverrides: undefined,
    finance: {
      ...state.finance,
      isBankrupt: state.finance.cash < -state.finance.creditLimit,
    },
  };
}

// --- Company & Economy Controls ---

export function devAdjustCash(state: GameState, delta: number, label = 'Developer cash adjustment'): GameState {
  if (delta === 0) return state;
  const finance = recordTransaction(state.finance, state.date, 'initial_capital', label, delta);
  return {
    ...state,
    finance: {
      ...finance,
      isBankrupt: state.devOverrides?.unlimitedMoney
        ? false
        : finance.cash < -finance.creditLimit,
    },
  };
}

export function devSetCash(state: GameState, targetCash: number): GameState {
  const delta = Math.round(targetCash) - state.finance.cash;
  if (delta === 0) {
    return {
      ...state,
      finance: {
        ...state.finance,
        isBankrupt: state.devOverrides?.unlimitedMoney
          ? false
          : state.finance.cash < -state.finance.creditLimit,
      },
    };
  }
  return devAdjustCash(
    state,
    delta,
    `Developer cash set to $${Math.round(targetCash).toLocaleString()}`
  );
}

export function devSetReputation(state: GameState, reputation: number): GameState {
  const clamped = Math.max(0, Math.min(100, Math.round(reputation)));
  return {
    ...state,
    company: {
      ...state.company,
      reputation: clamped,
    },
  };
}

export function devSetFans(state: GameState, fans: number): GameState {
  const clamped = Math.max(0, Math.round(fans));
  return {
    ...state,
    company: {
      ...state.company,
      fans: clamped,
    },
  };
}

// --- Time Controls ---

export function devAdvanceDays(state: GameState, days: number): GameState {
  const clamped = Math.max(1, Math.min(360, Math.round(days)));
  let next = state;
  for (let i = 0; i < clamped; i += 1) {
    if (next.finance.isBankrupt && !next.devOverrides?.unlimitedMoney) {
      break;
    }
    next = tickSimulationDay(next).state;
  }
  return next;
}

export function devSetExactDate(
  state: GameState,
  year: number,
  month: number,
  day: number
): GameState {
  const clampedYear = Math.max(1980, Math.min(2035, Math.round(year)));
  const clampedMonth = Math.max(1, Math.min(12, Math.round(month)));
  const clampedDay = Math.max(1, Math.min(30, Math.round(day)));
  const nextDate = createSimDate(clampedYear, clampedMonth, clampedDay);
  const market =
    clampedYear !== state.date.year
      ? processYearChangeMarket(state.market, clampedYear, nextDate.totalDays)
      : state.market;
  return {
    ...state,
    date: nextDate,
    market,
  };
}

export function devJumpToHistoricalYear(state: GameState, year: number): GameState {
  return devSetExactDate(state, year, state.date.month, state.date.day);
}

// --- Employee Controls ---

export function devGenerateCandidates(state: GameState, count = 6): GameState {
  const era = getEraForYear(state.date.year);
  const receptionSummary = computeRoomQuality(state.office, 'reception', state.employees);
  const receptionBonus =
    receptionSummary.tileCount > 0 ? Math.round(receptionSummary.qualityScore / 8) : 0;
  const fresh = generateCandidates(
    state.date.year,
    Math.max(state.company.reputation, 35),
    state.date.totalDays,
    era,
    count,
    Math.floor(Math.random() * 5000),
    receptionBonus
  );
  return {
    ...state,
    candidates: fresh,
  };
}

export function devHireInstantEmployee(
  state: GameState,
  profession: Profession = 'programmer',
  options?: {
    level?: number;
    name?: string;
    teamId?: string | null;
    specialization?: EmployeeSpecialization;
  }
): GameState {
  const level = Math.max(1, Math.min(10, Math.round(options?.level ?? 5)));
  const era = getEraForYear(state.date.year);
  const meta = PROFESSION_META[profession];
  const base = 30 + level * 6;
  const skills: EmployeeSkills = {
    programming: Math.min(99, profession === 'programmer' ? base + 18 : base),
    design: Math.min(99, profession === 'designer' ? base + 18 : base),
    art: Math.min(99, profession === 'artist' || profession === 'animator' ? base + 18 : base),
    sound: Math.min(99, profession === 'sound_engineer' ? base + 18 : base),
    qa: Math.min(99, profession === 'qa_tester' ? base + 18 : base),
    marketing: Math.min(99, profession === 'marketer' ? base + 18 : base),
    research: Math.min(99, profession === 'researcher' ? base + 18 : base),
    management: Math.min(99, profession === 'manager' ? base + 18 : base),
  };

  const specialization = options?.specialization ?? getDefaultSpecialization(profession);
  const candidate: RecruitmentCandidate = {
    id: `dev_cand_${Date.now()}_${Math.random()}`,
    name: options?.name?.trim() || `Dev ${meta.label.split(' ')[0]} #${state.employees.length + 1}`,
    profession,
    specialization,
    avatarSeed: 500 + state.employees.length * 37,
    shirtColor: meta.shirtColor,
    hairColor: HAIR_COLORS[state.employees.length % HAIR_COLORS.length],
    skinTone: SKIN_TONES[state.employees.length % SKIN_TONES.length],
    skills,
    level,
    traits: ['fast_worker', 'creative'],
    requestedSalary: Math.round(meta.baseSalary * era.salaryMultiplier),
    hiringFee: 0,
    expiresDay: state.date.totalDays + 60,
  };

  const targetTeamId =
    options?.teamId !== undefined ? options.teamId : state.teams[0]?.id ?? null;
  const { employee, office } = hireCandidate(
    candidate,
    state.office,
    state.date.totalDays,
    targetTeamId
  );

  const teams = targetTeamId
    ? state.teams.map((t) =>
        t.id === targetTeamId
          ? {
              ...t,
              memberIds: [...t.memberIds, employee.id],
              leaderId: t.leaderId ?? employee.id,
            }
          : t
      )
    : state.teams;

  return {
    ...state,
    office,
    teams,
    employees: [...state.employees, employee],
  };
}

export function devRemoveEmployee(state: GameState, employeeId: string): GameState {
  return actionFireEmployee(state, employeeId);
}

export function devUpdateEmployeeStats(
  state: GameState,
  employeeId: string,
  updates: {
    skillBoostAll?: number;
    morale?: number;
    fatigue?: number;
    level?: number;
    experienceDelta?: number;
    specialization?: EmployeeSpecialization;
    specializationLevel?: number;
  }
): GameState {
  const employees = state.employees.map((emp) => {
    if (emp.id !== employeeId) return emp;

    const skills = { ...emp.skills };
    if (updates.skillBoostAll && updates.skillBoostAll !== 0) {
      const boost = updates.skillBoostAll;
      (Object.keys(skills) as Array<keyof EmployeeSkills>).forEach((k) => {
        skills[k] = Math.max(5, Math.min(99, skills[k] + boost));
      });
    }

    const nextEmp = {
      ...emp,
      skills,
      morale:
        updates.morale !== undefined
          ? Math.max(0, Math.min(100, updates.morale))
          : emp.morale,
      fatigue:
        updates.fatigue !== undefined
          ? Math.max(0, Math.min(100, updates.fatigue))
          : emp.fatigue,
      level:
        updates.level !== undefined
          ? Math.max(1, Math.min(10, updates.level))
          : emp.level,
      experience: Math.max(0, emp.experience + (updates.experienceDelta ?? 0)),
      specialization: updates.specialization ?? emp.specialization,
      specializationLevel:
        updates.specializationLevel !== undefined
          ? Math.max(1, Math.min(5, updates.specializationLevel))
          : emp.specializationLevel,
    };

    nextEmp.productivity = calculateEmployeeProductivity(nextEmp, state.office, state.teams);
    return nextEmp;
  });

  return { ...state, employees };
}

export function devReassignEmployeeWorkstation(
  state: GameState,
  employeeId: string,
  deskId: string | null
): { state: GameState; error?: string } {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return { state, error: 'Employee not found' };

  if (deskId === null) {
    const office = {
      ...state.office,
      furniture: state.office.furniture.map((f) =>
        f.assignedEmployeeId === employeeId ? { ...f, assignedEmployeeId: null } : f
      ),
    };
    const employees = state.employees.map((e) =>
      e.id === employeeId ? { ...e, assignedDeskId: null, assignedRoomType: null } : e
    );
    return { state: { ...state, office, employees } };
  }

  const targetDesk = state.office.furniture.find((f) => f.id === deskId);
  if (!targetDesk || !getCatalogItem(targetDesk.type).isWorkstation) {
    return { state, error: 'Target must be a workstation on the office grid' };
  }

  const prevHolderId = targetDesk.assignedEmployeeId;
  const tile = state.office.tiles[targetDesk.y]?.[targetDesk.x];

  const office = {
    ...state.office,
    furniture: state.office.furniture.map((f) => {
      if (f.id === deskId) return { ...f, assignedEmployeeId: employeeId };
      if (f.assignedEmployeeId === employeeId) return { ...f, assignedEmployeeId: null };
      return f;
    }),
  };

  const employees = state.employees.map((e) => {
    if (e.id === employeeId) {
      return {
        ...e,
        assignedDeskId: deskId,
        assignedRoomType: tile?.roomType ?? 'unassigned',
        x: targetDesk.x,
        y: targetDesk.y,
        targetX: targetDesk.x,
        targetY: targetDesk.y,
        path: [],
      };
    }
    if (prevHolderId && e.id === prevHolderId) {
      return { ...e, assignedDeskId: null, assignedRoomType: null };
    }
    return e;
  });

  return { state: { ...state, office, employees } };
}

// --- Office & Construction Controls ---

export function devAddFurnitureToInventory(
  state: GameState,
  type: FurnitureType,
  count = 1
): GameState {
  const clamped = Math.max(1, Math.min(20, Math.round(count)));
  const added = Array.from({ length: clamped }, () =>
    createInventoryFurnitureItem(type, state.date.totalDays)
  );
  return {
    ...state,
    office: {
      ...state.office,
      inventory: [...(state.office.inventory ?? []), ...added],
    },
  };
}

export function devSpawnFurnitureOnGrid(
  state: GameState,
  type: FurnitureType,
  coords?: { x?: number; y?: number; direction?: Direction }
): { state: GameState; furnitureId?: string; error?: string } {
  const dir: Direction = coords?.direction ?? 0;
  let targetX = coords?.x;
  let targetY = coords?.y;

  if (targetX === undefined || targetY === undefined) {
    outer: for (let y = 1; y < state.office.height - 1; y += 1) {
      for (let x = 1; x < state.office.width - 1; x += 1) {
        if (canPlaceFurniture(state.office, type, x, y, dir).valid) {
          targetX = x;
          targetY = y;
          break outer;
        }
      }
    }
  }

  if (targetX === undefined || targetY === undefined) {
    return { state, error: `No valid open spot found for ${type}` };
  }

  const res = placeFurnitureOnGrid(state.office, type, targetX, targetY, dir);
  if (!res) {
    return { state, error: `Cannot place ${type} at (${targetX}, ${targetY})` };
  }

  const synced = syncEmployeeDeskAssignments(state.employees, res.grid);
  return {
    state: {
      ...state,
      office: synced.office,
      employees: synced.employees,
    },
    furnitureId: res.placed.id,
  };
}

export function devRemoveSelectedFurniture(
  state: GameState,
  furnitureId: string
): { state: GameState; error?: string } {
  const res = removeFurnitureFromGrid(state.office, furnitureId);
  if (!res) return { state, error: 'Furniture not found' };
  const synced = syncEmployeeDeskAssignments(state.employees, res.grid);
  return {
    state: {
      ...state,
      office: synced.office,
      employees: synced.employees,
    },
  };
}

export function devExpandStudioRing(state: GameState, tileBudget = 12): GameState {
  let grid = state.office;
  let expanded = 0;

  for (let pass = 0; pass < 2 && expanded < tileBudget; pass += 1) {
    const candidates: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < grid.height; y += 1) {
      for (let x = 0; x < grid.width; x += 1) {
        if (canExpandTile(grid, x, y)) {
          candidates.push({ x, y });
        }
      }
    }
    for (const c of candidates) {
      if (expanded >= tileBudget) break;
      const next = expandTileOnGrid(grid, c.x, c.y);
      if (next) {
        grid = next;
        expanded += 1;
      }
    }
  }

  return { ...state, office: grid };
}

export function devResetOfficeLayout(state: GameState): GameState {
  const freshOffice = createStarterOffice();
  const clearedEmployees = state.employees.map((e) => ({
    ...e,
    assignedDeskId: null,
    assignedRoomType: null,
    x: 9,
    y: 7,
    targetX: 9,
    targetY: 7,
    path: [],
  }));
  const synced = syncEmployeeDeskAssignments(clearedEmployees, freshOffice);
  return {
    ...state,
    office: synced.office,
    employees: synced.employees,
  };
}

// --- Technology & Research Controls ---

export function devUnlockTech(state: GameState, techId: string): GameState {
  if (state.research.unlockedTechIds.includes(techId)) return state;
  const activeWasThis = state.research.activeResearch?.techId === techId;
  return {
    ...state,
    teams: activeWasThis
      ? state.teams.map((t) =>
          t.taskKind === 'research'
            ? { ...t, taskKind: 'idle', assignedResearchTechId: null }
            : t
        )
      : state.teams,
    research: {
      ...state.research,
      unlockedTechIds: [...state.research.unlockedTechIds, techId],
      activeResearch: activeWasThis ? null : state.research.activeResearch,
    },
  };
}

export function devUnlockAllTechs(state: GameState): GameState {
  const allIds = TECHNOLOGIES.map((t) => t.id);
  return {
    ...state,
    teams: state.teams.map((t) =>
      t.taskKind === 'research'
        ? { ...t, taskKind: 'idle', assignedResearchTechId: null }
        : t
    ),
    research: {
      ...state.research,
      unlockedTechIds: allIds,
      activeResearch: null,
    },
  };
}

export function devSetActiveResearchProgress(
  state: GameState,
  percent: number
): GameState {
  const active = state.research.activeResearch;
  if (!active) return state;
  const clamped = Math.max(0, Math.min(100, percent));
  if (clamped >= 100) {
    return devCompleteActiveResearch(state);
  }
  return {
    ...state,
    research: {
      ...state.research,
      activeResearch: {
        ...active,
        pointsCompleted: Math.round((active.pointsRequired * clamped) / 100),
      },
    },
  };
}

export function devCompleteActiveResearch(state: GameState): GameState {
  const active = state.research.activeResearch;
  if (!active) return state;
  const unlockedTechIds = state.research.unlockedTechIds.includes(active.techId)
    ? state.research.unlockedTechIds
    : [...state.research.unlockedTechIds, active.techId];
  return {
    ...state,
    teams: state.teams.map((t) =>
      t.taskKind === 'research'
        ? { ...t, taskKind: 'idle', assignedResearchTechId: null }
        : t
    ),
    research: {
      ...state.research,
      unlockedTechIds,
      activeResearch: null,
    },
  };
}

export function devUnlockAllEngines(state: GameState): GameState {
  const existingIds = new Set(state.research.availableEngines.map((e) => e.id));
  const missing = LICENSED_ENGINES.filter((e) => !existingIds.has(e.id));
  const upgradedExisting = state.research.availableEngines.map((e) =>
    e.isProprietary
      ? {
          ...e,
          techTier: 5,
          version: Math.max(e.version ?? 1, 5),
          supportedFeatures: GAME_FEATURES.map((f) => f.id),
          qualityBonus: Math.max(e.qualityBonus, 22),
          speedBonus: Math.max(e.speedBonus, 1.45),
        }
      : e
  );
  return {
    ...state,
    research: {
      ...state.research,
      availableEngines: [...upgradedExisting, ...missing],
    },
  };
}

// --- Project Controls ---

export function devCreateTestProject(
  state: GameState,
  options?: {
    title?: string;
    primaryGenre?: GenreId;
    platformId?: string;
    readyImmediately?: boolean;
  }
): GameState {
  const platformId =
    options?.platformId ??
    PLATFORMS.find((p) => p.releaseYear <= state.date.year)?.id ??
    PLATFORMS[0].id;
  const primaryGenre = options?.primaryGenre ?? 'rpg';
  const engineId = state.research.availableEngines[0]?.id ?? 'engine_basic_text';
  const availableStaff = state.employees.filter((e) => !e.assignedProjectId);
  const memberIds = availableStaff.map((e) => e.id);

  let proj = createGameProject({
    title: options?.title?.trim() || `QA Build ${state.projects.length + state.releasedGames.length + 1}`,
    primaryGenre,
    secondaryGenre: null,
    platformId,
    engineId,
    targetAudience: 'everyone' as TargetAudience,
    selectedFeatures: GAME_FEATURES.slice(0, 3).map((f) => f.id),
    budget: 15000,
    assignedTeamId: null,
    assignedEmployeeIds: memberIds,
    retailPrice: 40,
    distributionChannel: 'self_physical' as DistributionChannelId,
    publisherId: 'self' as PublisherId,
    startedDay: state.date.totalDays,
  });

  if (options?.readyImmediately) {
    proj = completeProjectRecord(proj, state);
  }

  const assignedSet = new Set(memberIds);
  const employees = state.employees.map((e) =>
    assignedSet.has(e.id) ? { ...e, assignedProjectId: proj.id } : e
  );

  return {
    ...state,
    projects: [proj, ...state.projects],
    employees,
  };
}

function completeProjectRecord(proj: GameProject, state: GameState): GameProject {
  const era = getEraForYear(state.date.year);
  const completedStages = proj.stages.map((st) => ({
    ...st,
    completedPoints: st.requiredPoints,
  }));
  const boosted: GameProject = {
    ...proj,
    stages: completedStages,
    currentStageIndex: completedStages.length - 1,
    status: 'ready_to_release',
    openBugs: 0,
    points: {
      programming: Math.max(proj.points.programming, 120),
      design: Math.max(proj.points.design, 110),
      art: Math.max(proj.points.art, 95),
      sound: Math.max(proj.points.sound, 85),
      polish: Math.max(proj.points.polish, 90),
    },
  };
  boosted.estimatedQuality = computeProjectQualityScore(
    boosted,
    state.employees,
    state.office,
    state.research,
    era,
    state.teams
  );
  return boosted;
}

export function devAdvanceProjectStage(state: GameState, projectId: string): GameState {
  const era = getEraForYear(state.date.year);
  const projects = state.projects.map((proj) => {
    if (proj.id !== projectId) return proj;
    if (proj.status === 'ready_to_release') return proj;

    const nextStages = proj.stages.map((st, idx) =>
      idx === proj.currentStageIndex ? { ...st, completedPoints: st.requiredPoints } : st
    );
    const isLast = proj.currentStageIndex >= proj.stages.length - 1;
    const updated: GameProject = {
      ...proj,
      stages: nextStages,
      currentStageIndex: isLast ? proj.currentStageIndex : proj.currentStageIndex + 1,
      status: isLast ? 'ready_to_release' : proj.status,
      points: {
        ...proj.points,
        programming: proj.points.programming + 25,
        design: proj.points.design + 20,
        art: proj.points.art + 18,
        sound: proj.points.sound + 15,
        polish: proj.points.polish + 15,
      },
    };
    updated.estimatedQuality = computeProjectQualityScore(
      updated,
      state.employees,
      state.office,
      state.research,
      era,
      state.teams
    );
    return updated;
  });

  return { ...state, projects };
}

export function devCompleteProjectImmediately(state: GameState, projectId: string): GameState {
  const projects = state.projects.map((proj) =>
    proj.id === projectId ? completeProjectRecord(proj, state) : proj
  );
  return { ...state, projects };
}

export function devModifyProjectStats(
  state: GameState,
  projectId: string,
  updates: {
    estimatedQuality?: number;
    hype?: number;
    openBugs?: number;
  }
): GameState {
  const projects = state.projects.map((proj) => {
    if (proj.id !== projectId) return proj;
    return {
      ...proj,
      estimatedQuality:
        updates.estimatedQuality !== undefined
          ? Math.max(10, Math.min(99, Math.round(updates.estimatedQuality)))
          : proj.estimatedQuality,
      hype:
        updates.hype !== undefined
          ? Math.max(0, Math.min(100, Math.round(updates.hype)))
          : proj.hype,
      openBugs:
        updates.openBugs !== undefined
          ? Math.max(0, Math.round(updates.openBugs))
          : proj.openBugs,
    };
  });
  return { ...state, projects };
}

export function devGenerateTestRelease(
  state: GameState,
  options?: {
    title?: string;
    primaryGenre?: GenreId;
    platformId?: string;
    reviewScoreOverride?: number;
  }
): { state: GameState; released: ReleasedGame } {
  const withProj = devCreateTestProject(state, {
    title: options?.title ?? `Test Release ${state.releasedGames.length + 1}`,
    primaryGenre: options?.primaryGenre ?? 'rpg',
    platformId: options?.platformId,
    readyImmediately: true,
  });
  const target = withProj.projects[0];
  const era = getEraForYear(withProj.date.year);
  let released = finalizeGameRelease(
    target,
    withProj.date,
    withProj.employees,
    withProj.office,
    withProj.research,
    withProj.market,
    era,
    withProj.company,
    withProj.teams
  );
  if (options?.reviewScoreOverride !== undefined) {
    const score = Number(Math.max(1, Math.min(10, options.reviewScoreOverride)).toFixed(1));
    released = {
      ...released,
      reviewScore: score,
      qualityScore: Math.round(score * 10),
    };
  }
  const employees = withProj.employees.map((e) =>
    e.assignedProjectId === target.id ? { ...e, assignedProjectId: null } : e
  );
  return {
    state: {
      ...withProj,
      projects: withProj.projects.filter((p) => p.id !== target.id),
      releasedGames: [released, ...withProj.releasedGames],
      employees,
      company: {
        ...withProj.company,
        reputation: Math.max(5, Math.min(100, Math.round(withProj.company.reputation + released.reputationDelta))),
      },
    },
    released,
  };
}

// --- Market & Industry Controls ---

export function devInjectMarketEvent(
  state: GameState,
  title: string,
  description: string,
  category: IndustryEvent['category'] = 'trend'
): GameState {
  const evt: IndustryEvent = {
    id: `dev_evt_${state.date.totalDays}_${state.market.events.length + 1}`,
    day: state.date.totalDays,
    year: state.date.year,
    month: state.date.month,
    title: title.trim() || 'Developer Market Event',
    description: description.trim() || 'Injected market event for industry testing.',
    category,
  };
  return {
    ...state,
    market: {
      ...state.market,
      events: [evt, ...state.market.events].slice(0, 60),
    },
  };
}

export function devSetMarketTrends(
  state: GameState,
  hotGenres: GenreId[],
  coldGenres: GenreId[]
): GameState {
  return {
    ...state,
    market: {
      ...state.market,
      trends: {
        ...state.market.trends,
        hotGenres: hotGenres.length > 0 ? hotGenres : state.market.trends.hotGenres,
        coldGenres: coldGenres.length > 0 ? coldGenres : state.market.trends.coldGenres,
        lastUpdatedDay: state.date.totalDays,
      },
    },
  };
}

export function devTriggerWeeklyMarketAndSales(state: GameState): GameState {
  const era = getEraForYear(state.date.year);
  const res = stepMarketWeekly(
    state.market,
    state.releasedGames,
    state.date,
    era,
    state.company
  );
  let finance =
    res.weeklyRevenue > 0
      ? recordTransaction(
          state.finance,
          state.date,
          'game_sales',
          'Dev-triggered weekly game sales',
          res.weeklyRevenue
        )
      : state.finance;

  for (const writeOff of res.advanceWriteOffs) {
    finance = recordPublisherAdvanceWriteOff(
      finance,
      state.date,
      writeOff.title,
      writeOff.amount
    );
  }

  return {
    ...state,
    market: res.market,
    releasedGames: res.releasedGames,
    finance,
    company: {
      ...state.company,
      fans: state.company.fans + res.fansGained,
    },
  };
}
