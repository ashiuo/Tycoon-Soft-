import {
  CompetitorCompany,
  DEV_SANDBOX_SLOT_ID,
  DevTeam,
  Employee,
  GameProject,
  GameState,
  OfficeTile,
  ReleasedGame,
  SAVE_SCHEMA_VERSION,
  SaveRecord,
  SaveSlotMeta,
} from '../types';
import { getDefaultSpecialization, syncEmployeeIdCounter } from '../simulation/employees/employeeSystem';
import {
  buildMonthAccumulatorFromLedger,
  createInitialFacilityAsset,
  syncTransactionIdCounter,
} from '../simulation/economy/financeSystem';
import { syncMarketEventIdCounter } from '../simulation/market/marketSystem';
import {
  deriveRoomsFromTiles,
  syncFurnitureIdCounter,
  syncRoomIdCounter,
} from '../simulation/office/gridSystem';
import { syncProjectIdCounter } from '../simulation/projects/projectSystem';

const DB_NAME = 'studio_tycoon_db';
/**
 * Physical IndexedDB database/object-store version.
 * Independent from SAVE_SCHEMA_VERSION (which tracks application JSON payload migrations).
 */
const DB_VERSION = 1;
const STORE_NAME = 'saves';

function openSaveDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export function buildSaveMeta(slotId: string, state: GameState): SaveSlotMeta {
  return {
    slotId,
    companyName: state.company.name,
    foundedYear: state.company.foundedYear,
    currentYear: state.date.year,
    currentMonth: state.date.month,
    cash: state.finance.cash,
    employeeCount: state.employees.length,
    releasedCount: state.releasedGames.length,
    reputation: state.company.reputation,
    savedAt: Date.now(),
    version: SAVE_SCHEMA_VERSION,
  };
}

export function validateSaveRecord(record: unknown): record is SaveRecord {
  if (!record || typeof record !== 'object') return false;
  const rec = record as Partial<SaveRecord>;
  if (typeof rec.slotId !== 'string' || !rec.meta || !rec.state) return false;
  if (typeof rec.meta.version !== 'number' || rec.meta.version < 1 || rec.meta.version > SAVE_SCHEMA_VERSION) {
    return false;
  }
  const st = rec.state as Partial<GameState>;
  if (!st.company?.name || !st.date || !st.office?.tiles || !Array.isArray(st.employees) || !st.finance) {
    return false;
  }
  return true;
}

export function migrateSaveState(rawState: GameState): GameState {
  const defaultTeamId = 'team_core';
  const rawTeams = Array.isArray((rawState as Partial<GameState>).teams)
    ? rawState.teams
    : null;

  const employees: Employee[] = rawState.employees.map((emp) => ({
    ...emp,
    specialization: emp.specialization ?? getDefaultSpecialization(emp.profession),
    specializationLevel: emp.specializationLevel ?? Math.max(1, Math.ceil(emp.level / 2)),
    teamId: emp.teamId !== undefined ? emp.teamId : defaultTeamId,
  }));

  const projects: GameProject[] = (rawState.projects ?? []).map((p) => ({
    ...p,
    assignedTeamId: p.assignedTeamId ?? (rawTeams ? null : defaultTeamId),
    distributionChannel: p.distributionChannel ?? 'self_physical',
    publisherId: p.publisherId ?? 'self',
    publisherAdvance: p.publisherAdvance ?? 0,
  }));

  const releasedGames: ReleasedGame[] = (rawState.releasedGames ?? []).map((g) => ({
    ...g,
    distributionChannel: g.distributionChannel ?? 'self_physical',
    publisherId: g.publisherId ?? 'self',
    publisherAdvance: g.publisherAdvance ?? 0,
    publisherAdvanceRemaining: g.publisherAdvanceRemaining ?? 0,
  }));

  let teams: DevTeam[];
  if (rawTeams && rawTeams.length > 0) {
    teams = rawTeams;
  } else {
    const firstActiveProj = projects.find((p) => p.status === 'in_development');
    teams = [
      {
        id: defaultTeamId,
        name: 'Core Studio Team',
        leaderId: employees[0]?.id ?? null,
        memberIds: employees.map((e) => e.id),
        taskKind: firstActiveProj ? 'project' : 'idle',
        assignedProjectId: firstActiveProj ? firstActiveProj.id : null,
        assignedResearchTechId: null,
        workloadMode: 'focused',
      },
    ];
  }

  const competitors: CompetitorCompany[] = (rawState.market?.competitors ?? []).map((comp) => ({
    ...comp,
    researchLevel: comp.researchLevel ?? 2,
    marketingPower: comp.marketingPower ?? 35,
    lastReleaseGenre: comp.lastReleaseGenre ?? null,
    lastReleasePlatformId: comp.lastReleasePlatformId ?? null,
    lastReleaseDay: comp.lastReleaseDay ?? null,
    activeProject: comp.activeProject ?? null,
  }));

  const activeResearch = rawState.research?.activeResearch
    ? {
        ...rawState.research.activeResearch,
        assignedTeamId: rawState.research.activeResearch.assignedTeamId ?? null,
      }
    : null;

  const availableEngines = (rawState.research?.availableEngines ?? []).map((eng) => ({
    ...eng,
    version: eng.version ?? 1,
  }));

  const rawOffice = rawState.office;
  const rawInventory = Array.isArray((rawOffice as { inventory?: unknown }).inventory)
    ? rawOffice.inventory.map((item) => ({
        ...item,
        storedAtDay: item.storedAtDay ?? 0,
      }))
    : [];

  let nextTiles: OfficeTile[][] = rawOffice.tiles.map((row) =>
    row.map((t) => ({
      ...t,
      wallMaterial: t.wallMaterial ?? 'drywall',
      roomId: t.roomId ?? null,
    }))
  );
  let nextRooms = Array.isArray((rawOffice as { rooms?: unknown }).rooms)
    ? rawOffice.rooms.map((r) => ({
        ...r,
        wallMaterial: r.wallMaterial ?? 'drywall',
        tiles: Array.isArray(r.tiles) ? r.tiles : [],
      }))
    : null;

  if (!nextRooms) {
    const derived = deriveRoomsFromTiles(nextTiles);
    nextTiles = derived.tiles;
    nextRooms = derived.rooms;
  }

  const migrated: GameState = {
    ...rawState,
    version: SAVE_SCHEMA_VERSION,
    devOverrides:
      rawState.slotId === DEV_SANDBOX_SLOT_ID ? rawState.devOverrides : undefined,
    office: {
      ...rawOffice,
      tiles: nextTiles,
      inventory: rawInventory,
      rooms: nextRooms,
    },
    employees,
    teams,
    projects,
    releasedGames,
    research: {
      unlockedTechIds: rawState.research?.unlockedTechIds ?? [],
      activeResearch,
      availableEngines,
    },
    finance: (() => {
      const ledger = Array.isArray(rawState.finance?.ledger) ? rawState.finance.ledger : [];
      const monthlyHistory = Array.isArray(rawState.finance?.monthlyHistory)
        ? rawState.finance.monthlyHistory
        : [];
      const facilityAsset = rawState.finance?.facilityAsset
        ? {
            costBasis: rawState.finance.facilityAsset.costBasis ?? 0,
            accumulatedDepreciation:
              rawState.finance.facilityAsset.accumulatedDepreciation ?? 0,
            netBookValue: rawState.finance.facilityAsset.netBookValue ?? 0,
          }
        : createInitialFacilityAsset();
      const currentMonthAccumulator =
        rawState.finance?.currentMonthAccumulator ??
        buildMonthAccumulatorFromLedger(ledger, rawState.date.year, rawState.date.month);
      return {
        ...rawState.finance,
        ledger,
        monthlyHistory,
        facilityAsset,
        currentMonthAccumulator,
        publisherAdvanceLiability: rawState.finance?.publisherAdvanceLiability ?? 0,
      };
    })(),
    market: {
      ...rawState.market,
      competitors,
      events: Array.isArray(rawState.market?.events) ? rawState.market.events : [],
    },
  };

  syncAllIdCountersFromState(migrated);
  return migrated;
}

export function syncAllIdCountersFromState(state: GameState): void {
  syncFurnitureIdCounter(state.office?.furniture ?? [], state.office?.inventory ?? []);
  syncRoomIdCounter(state.office?.rooms ?? []);
  syncEmployeeIdCounter(state.employees ?? []);
  syncProjectIdCounter(state.projects ?? [], state.releasedGames ?? []);
  syncTransactionIdCounter(state.finance?.ledger ?? []);
  syncMarketEventIdCounter(state.market?.events ?? []);
}

export async function saveGameToSlot(slotId: string, state: GameState): Promise<SaveSlotMeta> {
  const db = await openSaveDatabase();
  const normalizedState: GameState = {
    ...state,
    slotId,
    devOverrides: isDevSandboxSlot(slotId) ? state.devOverrides : undefined,
    version: SAVE_SCHEMA_VERSION,
    lastPlayedAt: Date.now(),
  };
  const meta = buildSaveMeta(slotId, normalizedState);
  const record: SaveRecord = { slotId, meta, state: normalizedState };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve(meta);
    req.onerror = () => reject(req.error ?? new Error('Failed to write save record'));
    tx.oncomplete = () => db.close();
  });
}

export async function loadGameFromSlot(slotId: string): Promise<GameState | null> {
  const db = await openSaveDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(slotId);
    req.onsuccess = () => {
      const result = req.result;
      if (!result) {
        resolve(null);
        return;
      }
      if (!validateSaveRecord(result)) {
        reject(new Error('Save file failed schema validation'));
        return;
      }
      resolve(
        migrateSaveState({
          ...result.state,
          slotId: result.slotId,
        })
      );
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to load save record'));
    tx.oncomplete = () => db.close();
  });
}

export function isDevSandboxSlot(slotId: string): boolean {
  return slotId === DEV_SANDBOX_SLOT_ID;
}

export async function listSaveSlots(includeSandbox = false): Promise<SaveSlotMeta[]> {
  const db = await openSaveDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const records = (req.result as unknown[]) ?? [];
      const metas = records
        .filter(validateSaveRecord)
        .map((r) => r.meta)
        .filter((m) => includeSandbox || !isDevSandboxSlot(m.slotId))
        .sort((a, b) => b.savedAt - a.savedAt);
      resolve(metas);
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to list save slots'));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteSaveSlot(slotId: string): Promise<void> {
  const db = await openSaveDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(slotId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error ?? new Error('Failed to delete save slot'));
    tx.oncomplete = () => db.close();
  });
}

export async function resetDevSandboxSlot(): Promise<void> {
  await deleteSaveSlot(DEV_SANDBOX_SLOT_ID);
}
