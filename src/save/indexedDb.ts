import {
  CompetitorCompany,
  DevTeam,
  Employee,
  GameProject,
  GameState,
  ReleasedGame,
  SAVE_SCHEMA_VERSION,
  SaveRecord,
  SaveSlotMeta,
} from '../types';
import { getDefaultSpecialization } from '../simulation/employees/employeeSystem';

const DB_NAME = 'studio_tycoon_db';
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

  return {
    ...rawState,
    version: SAVE_SCHEMA_VERSION,
    employees,
    teams,
    projects,
    releasedGames,
    market: {
      ...rawState.market,
      competitors,
    },
  };
}

export async function saveGameToSlot(slotId: string, state: GameState): Promise<SaveSlotMeta> {
  const db = await openSaveDatabase();
  const normalizedState: GameState = {
    ...state,
    slotId,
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
      resolve(migrateSaveState(result.state));
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to load save record'));
    tx.oncomplete = () => db.close();
  });
}

export async function listSaveSlots(): Promise<SaveSlotMeta[]> {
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
