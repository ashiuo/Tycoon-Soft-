import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { resolveEmployeeVisualState } from '../../canvas/effects/employeeAnimator';
import { StudioParticleEngine } from '../../canvas/effects/particleSystem';
import { FURNITURE_CATALOG, WINDOW_BUILD_COST } from '../../data/furniture';
import {
  PRICING_CONFIG,
  calculateFurnitureResaleValue,
  calculateProprietaryEngineCost,
  calculateStudioRent,
} from '../../data/pricingConfig';
import { PROFESSION_META } from '../../data/names';
import { PLATFORMS } from '../../data/platforms';
import { TECHNOLOGIES } from '../../data/technologies';
import {
  deleteSaveSlot,
  isDevSandboxSlot,
  listSaveSlots,
  loadGameFromSlot,
  migrateSaveState,
  resetDevSandboxSlot,
  saveGameToSlot,
} from '../../save/indexedDb';
import {
  cloneStateForDevSandbox,
  createFreshDevSandbox,
  devAddFurnitureToInventory,
  devAdjustCash,
  devAdvanceDays,
  devAdvanceProjectStage,
  devClearAllOverrides,
  devCompleteActiveResearch,
  devCompleteProjectImmediately,
  devCreateTestProject,
  devExpandStudioRing,
  devGenerateCandidates,
  devGenerateTestRelease,
  devHireInstantEmployee,
  devInjectMarketEvent,
  devJumpToHistoricalYear,
  devModifyProjectStats,
  devReassignEmployeeWorkstation,
  devRemoveEmployee,
  devRemoveSelectedFurniture,
  devResetOfficeLayout,
  devSetActiveResearchProgress,
  devSetCash,
  devSetExactDate,
  devSetFans,
  devSetMarketTrends,
  devSetReputation,
  devSpawnFurnitureOnGrid,
  devTriggerWeeklyMarketAndSales,
  devUnlockAllEngines,
  devUnlockAllTechs,
  devUnlockTech,
  devUpdateEmployeeStats,
  devUpdateOverrides,
} from '../dev/godModeActions';
import {
  actionBuildStructure,
  actionPlaceFurniture,
  actionStartResearch,
  actionTakeLoan,
  createNewGameState,
} from '../engine/gameEngine';
import {
  getAvailableFurniture,
  getAvailablePlatforms,
  getTechnologiesForYear,
} from '../history/eraSystem';
import { DEV_SANDBOX_SLOT_ID, DEFAULT_VISUAL_SETTINGS, SAVE_SCHEMA_VERSION } from '../../types';

function makeTestStudio(year = 1988, startingCapital = 120000) {
  return createNewGameState({
    companyName: 'Phase3 Test Studio',
    startYear: year,
    startingCapital,
    slotId: 'slot_player_main',
  });
}

describe('Phase 3: Pricing Config Centralization (Preserving Existing Numbers)', () => {
  it('centralizes construction, staff, research, and resale prices without altering values', () => {
    expect(PRICING_CONFIG.construction.wallBuildCost).toBe(120);
    expect(PRICING_CONFIG.construction.doorBuildCost).toBe(220);
    expect(PRICING_CONFIG.construction.windowBuildCost).toBe(260);
    expect(PRICING_CONFIG.construction.expansionTileCost).toBe(180);
    expect(PRICING_CONFIG.staff.trainingWorkshopCost).toBe(900);
    expect(PRICING_CONFIG.staff.candidateSearchCost).toBe(400);
    expect(PRICING_CONFIG.operating.baseRentPerTile).toBe(12);
    expect(calculateStudioRent(100, 1)).toBe(1200);
    expect(calculateFurnitureResaleValue(800)).toBe(480);
    expect(calculateProprietaryEngineCost(2)).toBe(15600);
  });
});

describe('Phase 3: Expanded Pixel Furniture Assets & Era Gating', () => {
  it('includes 8 new era-gated Phase 3 furniture items respecting historical availability', () => {
    const expectedNewTypes = [
      'standing_desk',
      'drafting_table',
      'water_cooler',
      'espresso_bar',
      'server_cluster',
      'arcade_twin',
      'trophy_case',
      'studio_banner',
    ] as const;

    for (const fType of expectedNewTypes) {
      expect(FURNITURE_CATALOG.some((c) => c.type === fType)).toBe(true);
    }

    const furniture1980 = getAvailableFurniture(1980, false).map((f) => f.type);
    expect(furniture1980).toContain('water_cooler');
    expect(furniture1980).toContain('drafting_table');
    expect(furniture1980).not.toContain('standing_desk');
    expect(furniture1980).not.toContain('espresso_bar');
    expect(furniture1980).not.toContain('server_cluster');

    const furnitureBypass = getAvailableFurniture(1980, true).map((f) => f.type);
    for (const fType of expectedNewTypes) {
      expect(furnitureBypass).toContain(fType);
    }
  });
});

describe('Phase 3: Developer God Mode & Test Save Isolation', () => {
  it('handles cash adjustments, exact cash, unlimited money without corrupting ledger, and restores rules when disabled', () => {
    let state = makeTestStudio(1990, 50000);
    state = devAdjustCash(state, 25000);
    expect(state.finance.cash).toBe(75000);

    state = devSetCash(state, 10000);
    expect(state.finance.cash).toBe(10000);
    expect(state.finance.ledger[0].amount).toBe(-65000);

    // Put cash deep negative without unlimited money -> bankrupt check applies when unlimited is turned off
    state = devSetCash(state, -90000);
    state = devUpdateOverrides(state, { unlimitedMoney: true });
    expect(state.finance.isBankrupt).toBe(false);

    // Building while unlimited money is active succeeds without charging the cash ledger
    const built = actionBuildStructure(state, 6, 6, 'window');
    expect(built.error).toBeUndefined();
    expect(built.state.finance.cash).toBe(-90000);

    // Taking a credit draw while unlimitedMoney is active must NOT mark studio bankrupt
    const loaned = actionTakeLoan(built.state, 10000);
    expect(loaned.error).toBeUndefined();
    expect(loaned.state.finance.isBankrupt).toBe(false);

    // Disabling God Mode restores normal insolvency evaluation
    const restored = devClearAllOverrides(loaned.state);
    expect(restored.devOverrides).toBeUndefined();
    expect(restored.finance.isBankrupt).toBe(true);
  });

  it('supports expense waivers and era bypass toggles cleanly', () => {
    let state = makeTestStudio(1982, 50000);
    expect(getAvailablePlatforms(1982, false).some((p) => p.releaseYear > 1982)).toBe(false);
    expect(getAvailablePlatforms(1982, true).length).toBe(PLATFORMS.length);
    expect(getTechnologiesForYear(1982, false).some((t) => t.availableYear > 1982)).toBe(false);
    expect(getTechnologiesForYear(1982, true).length).toBe(TECHNOLOGIES.length);

    state = devUpdateOverrides(state, {
      waiveSalaries: true,
      waiveRent: true,
      waiveUpkeep: true,
      bypassEraUnlocks: true,
    });

    // Can place 2012 standing_desk in 1982 under bypassEraUnlocks
    const placed = actionPlaceFurniture(state, 'standing_desk', 7, 7, 0);
    expect(placed.error).toBeUndefined();

    // Advance across month end (30 days) with expenses waived
    const cashBeforeMonth = placed.state.finance.cash;
    const afterMonth = devAdvanceDays(placed.state, 30);
    expect(afterMonth.finance.cash).toBe(cashBeforeMonth);
    expect(afterMonth.finance.monthlyHistory[0].salaries).toBe(0);
    expect(afterMonth.finance.monthlyHistory[0].rentAndUpkeep).toBe(0);

    // Disable God Mode -> 1982 era restrictions and normal rules return
    const normal = devClearAllOverrides(afterMonth);
    expect(normal.devOverrides).toBeUndefined();
    const badPlace = actionPlaceFurniture(normal, 'server_cluster', 8, 7, 0);
    expect(badPlace.error).toBeDefined();
    expect(typeof badPlace.error).toBe('string');
  });

  it('advances simulation clock (1d, 7d, 30d, 360d), sets exact dates, and jumps historical years', () => {
    let state = makeTestStudio(1984, 80000);
    const startDays = state.date.totalDays;

    state = devAdvanceDays(state, 1);
    expect(state.date.totalDays).toBe(startDays + 1);

    state = devAdvanceDays(state, 7);
    expect(state.date.totalDays).toBe(startDays + 8);

    state = devAdvanceDays(state, 30);
    expect(state.date.totalDays).toBe(startDays + 38);

    state = devJumpToHistoricalYear(state, 2006);
    expect(state.date.year).toBe(2006);

    state = devSetExactDate(state, 2018, 6, 15);
    expect(state.date).toMatchObject({ year: 2018, month: 6, day: 15 });

    state = devSetReputation(state, 88);
    state = devSetFans(state, 42000);
    expect(state.company.reputation).toBe(88);
    expect(state.company.fans).toBe(42000);
  });

  it('manages employees, workstations, furniture spawning, and studio expansion safely', () => {
    let state = makeTestStudio(1996, 200000);
    const initialCount = state.employees.length;

    state = devGenerateCandidates(state, 6);
    expect(state.candidates).toHaveLength(6);

    state = devHireInstantEmployee(state, 'sound_engineer', {
      level: 7,
      specialization: PROFESSION_META.sound_engineer.specializations[0],
    });
    expect(state.employees).toHaveLength(initialCount + 1);
    const hired = state.employees[state.employees.length - 1];
    expect(hired.profession).toBe('sound_engineer');

    state = devUpdateEmployeeStats(state, hired.id, {
      skillBoostAll: 12,
      morale: 95,
      fatigue: 15,
    });
    const updatedEmp = state.employees.find((e) => e.id === hired.id)!;
    expect(updatedEmp.morale).toBe(95);
    expect(updatedEmp.fatigue).toBe(15);

    // Add furniture to inventory & spawn onto office grid with unique ID
    state = devAddFurnitureToInventory(state, 'espresso_bar', 1);
    expect(state.office.inventory.some((i) => i.type === 'espresso_bar')).toBe(true);

    const spawnedDesk = devSpawnFurnitureOnGrid(state, 'sound_console');
    expect(spawnedDesk.error).toBeUndefined();
    expect(spawnedDesk.furnitureId).toBeTruthy();
    state = spawnedDesk.state;

    // Reassign hired employee to newly spawned workstation
    const reassigned = devReassignEmployeeWorkstation(state, hired.id, spawnedDesk.furnitureId!);
    expect(reassigned.error).toBeUndefined();
    state = reassigned.state;
    expect(state.employees.find((e) => e.id === hired.id)?.assignedDeskId).toBe(
      spawnedDesk.furnitureId
    );

    // Removing workstation clears employee's assignedDeskId cleanly
    const removedFurn = devRemoveSelectedFurniture(state, spawnedDesk.furnitureId!);
    expect(removedFurn.error).toBeUndefined();
    state = removedFurn.state;
    expect(state.employees.find((e) => e.id === hired.id)?.assignedDeskId).toBeNull();

    // Remove employee safely clears links
    state = devRemoveEmployee(state, hired.id);
    expect(state.employees.some((e) => e.id === hired.id)).toBe(false);

    // Expand & reset office layout
    const ownedBefore = state.office.tiles.flat().filter((t) => t.isOwned).length;
    state = devExpandStudioRing(state, 6);
    const ownedAfter = state.office.tiles.flat().filter((t) => t.isOwned).length;
    expect(ownedAfter).toBeGreaterThan(ownedBefore);

    state = devResetOfficeLayout(state);
    expect(state.office.furniture.length).toBeGreaterThan(0);
    expect(state.employees.length).toBe(initialCount);
  });

  it('supports tech unlocks, test projects, releases, market events, and weekly sales simulation', () => {
    let state = makeTestStudio(1998, 250000);
    state = devUnlockTech(state, 'tech_basic_2d');
    expect(state.research.unlockedTechIds).toContain('tech_basic_2d');

    const started = actionStartResearch(state, 'tech_basic_sound', null);
    if (!started.error) {
      state = devSetActiveResearchProgress(started.state, 50);
      expect(state.research.activeResearch?.pointsCompleted).toBeGreaterThan(0);
      state = devCompleteActiveResearch(state);
      expect(state.research.activeResearch).toBeNull();
      expect(state.research.unlockedTechIds).toContain('tech_basic_sound');
    }

    state = devUnlockAllTechs(state);
    expect(state.research.unlockedTechIds.length).toBe(TECHNOLOGIES.length);

    state = devUnlockAllEngines(state);
    expect(state.research.availableEngines.length).toBeGreaterThanOrEqual(4);

    state = devCreateTestProject(state, {
      primaryGenre: 'rpg',
      readyImmediately: false,
    });
    expect(state.projects).toHaveLength(1);
    const pid = state.projects[0].id;

    state = devAdvanceProjectStage(state, pid);
    expect(state.projects[0].currentStageIndex).toBe(1);

    state = devModifyProjectStats(state, pid, { estimatedQuality: 84, hype: 65, openBugs: 0 });
    expect(state.projects[0].estimatedQuality).toBe(84);

    state = devCompleteProjectImmediately(state, pid);
    expect(state.projects[0].status).toBe('ready_to_release');

    const rel = devGenerateTestRelease(state, { primaryGenre: 'action', reviewScoreOverride: 8.7 });
    state = rel.state;
    expect(rel.released.reviewScore).toBe(8.7);
    expect(state.releasedGames.length).toBeGreaterThanOrEqual(1);

    state = devInjectMarketEvent(state, 'QA Convention', 'Testing market spike', 'trend');
    expect(state.market.events[0].title).toBe('QA Convention');

    state = devSetMarketTrends(state, ['simulation'], ['puzzle']);
    expect(state.market.trends.hotGenres).toContain('simulation');

    state = devTriggerWeeklyMarketAndSales(state);
    expect(state.releasedGames[0].unitsSold).toBeGreaterThan(0);
  });

  it('isolates developer test sandbox from player save slots and preserves schema migrations', () => {
    const playerSave = makeTestStudio(1992, 65000);
    const sandboxClone = cloneStateForDevSandbox(playerSave);

    expect(isDevSandboxSlot(playerSave.slotId)).toBe(false);
    expect(isDevSandboxSlot(sandboxClone.slotId)).toBe(true);
    expect(sandboxClone.slotId).toBe(DEV_SANDBOX_SLOT_ID);

    // Modifying sandbox never mutates player save
    const tweakedSandbox = devAdjustCash(sandboxClone, 500000);
    expect(tweakedSandbox.finance.cash).toBe(565000);
    expect(playerSave.finance.cash).toBe(65000);

    // Fresh sandbox uses isolated slot
    const freshSandbox = createFreshDevSandbox();
    expect(freshSandbox.slotId).toBe(DEV_SANDBOX_SLOT_ID);

    // Migrating a normal save strips any stray devOverrides while keeping sandbox overrides intact
    const pollutedNormal = {
      ...playerSave,
      devOverrides: {
        unlimitedMoney: true,
        bypassEraUnlocks: true,
        waiveRent: true,
        waiveSalaries: true,
        waiveUpkeep: true,
      },
    };
    const migratedNormal = migrateSaveState(pollutedNormal);
    expect(migratedNormal.version).toBe(SAVE_SCHEMA_VERSION);
    expect(migratedNormal.devOverrides).toBeUndefined();

    const migratedSandbox = migrateSaveState({
      ...freshSandbox,
      devOverrides: {
        unlimitedMoney: true,
        bypassEraUnlocks: false,
        waiveRent: false,
        waiveSalaries: false,
        waiveUpkeep: false,
      },
    });
    expect(migratedSandbox.devOverrides?.unlimitedMoney).toBe(true);
  });

  it('persists sandbox isolation in IndexedDB, excludes sandbox from normal listings, and loads legacy Phase 0-2 saves safely', async () => {
    const normalSlotId = 'slot_phase3_normal_iso';
    const playerStudio = createNewGameState({
      companyName: 'Normal Verification Co',
      startYear: 1991,
      startingCapital: 72000,
      slotId: normalSlotId,
    });

    // Normal save must strip any stray devOverrides
    await saveGameToSlot(normalSlotId, {
      ...playerStudio,
      devOverrides: {
        unlimitedMoney: true,
        bypassEraUnlocks: true,
        waiveRent: true,
        waiveSalaries: true,
        waiveUpkeep: true,
      },
    });

    // Clone to sandbox, mutate cash & overrides, and save sandbox slot
    const cloned = devUpdateOverrides(
      devSetCash(cloneStateForDevSandbox(playerStudio), 999999),
      { unlimitedMoney: true, waiveRent: true }
    );
    await saveGameToSlot(DEV_SANDBOX_SLOT_ID, cloned);

    const normalListings = await listSaveSlots(false);
    expect(normalListings.some((m) => m.slotId === DEV_SANDBOX_SLOT_ID)).toBe(false);
    expect(normalListings.some((m) => m.slotId === normalSlotId)).toBe(true);

    const allListings = await listSaveSlots(true);
    expect(allListings.some((m) => m.slotId === DEV_SANDBOX_SLOT_ID)).toBe(true);

    const loadedNormal = await loadGameFromSlot(normalSlotId);
    expect(loadedNormal?.finance.cash).toBe(72000);
    expect(loadedNormal?.devOverrides).toBeUndefined();

    const loadedSandbox = await loadGameFromSlot(DEV_SANDBOX_SLOT_ID);
    expect(loadedSandbox?.finance.cash).toBe(999999);
    expect(loadedSandbox?.devOverrides?.unlimitedMoney).toBe(true);
    expect(loadedSandbox?.devOverrides?.waiveRent).toBe(true);

    // Resetting sandbox must not affect normal save
    await resetDevSandboxSlot();
    expect(await loadGameFromSlot(DEV_SANDBOX_SLOT_ID)).toBeNull();
    const normalAfterReset = await loadGameFromSlot(normalSlotId);
    expect(normalAfterReset?.company.name).toBe('Normal Verification Co');

    // Legacy Phase 0 save (v1, missing teams/rooms/inventory and with high entity IDs + stray devOverrides)
    const legacySlotId = 'slot_legacy_v1_compat';
    const baseLegacy = createNewGameState({
      companyName: 'Legacy Studio 1984',
      startYear: 1984,
      startingCapital: 55000,
      slotId: legacySlotId,
    });
    const highEmpId = 'emp_44';
    const highFurnId = 'furn_77';
    const legacyRaw = {
      ...baseLegacy,
      version: 1,
      employees: baseLegacy.employees.map((e, idx) =>
        idx === 0 ? { ...e, id: highEmpId, teamId: undefined as unknown as null } : e
      ),
      office: {
        ...baseLegacy.office,
        furniture: baseLegacy.office.furniture.map((f, idx) =>
          idx === 0 ? { ...f, id: highFurnId } : f
        ),
        rooms: undefined,
        inventory: undefined,
      },
      teams: undefined,
      devOverrides: {
        unlimitedMoney: true,
        bypassEraUnlocks: true,
        waiveRent: false,
        waiveSalaries: false,
        waiveUpkeep: false,
      },
    };
    delete (legacyRaw as { slotId?: string }).slotId;

    const dbReq = indexedDB.open('studio_tycoon_db', 1);
    await new Promise<void>((resolve, reject) => {
      dbReq.onsuccess = () => {
        const db = dbReq.result;
        const tx = db.transaction('saves', 'readwrite');
        tx.objectStore('saves').put({
          slotId: legacySlotId,
          meta: {
            slotId: legacySlotId,
            companyName: 'Legacy Studio 1984',
            foundedYear: 1984,
            currentYear: 1984,
            currentMonth: 1,
            cash: 55000,
            employeeCount: baseLegacy.employees.length,
            releasedCount: 0,
            reputation: 10,
            savedAt: Date.now(),
            version: 1,
          },
          state: legacyRaw,
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      dbReq.onerror = () => reject(dbReq.error);
    });

    const migratedLoaded = await loadGameFromSlot(legacySlotId);
    expect(migratedLoaded).not.toBeNull();
    expect(migratedLoaded!.slotId).toBe(legacySlotId);
    expect(migratedLoaded!.version).toBe(SAVE_SCHEMA_VERSION);
    expect(migratedLoaded!.devOverrides).toBeUndefined();
    expect(migratedLoaded!.teams.length).toBeGreaterThanOrEqual(1);
    expect(migratedLoaded!.office.rooms.length).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(migratedLoaded!.office.inventory)).toBe(true);

    // Entity ID counters synced cleanly past emp_44 and furn_77
    const nextSpawned = devSpawnFurnitureOnGrid(migratedLoaded!, 'potted_plant');
    expect(nextSpawned.error).toBeUndefined();
    expect(Number(nextSpawned.furnitureId?.slice(5))).toBeGreaterThan(77);

    const nextHired = devHireInstantEmployee(nextSpawned.state, 'programmer');
    const newestEmp = nextHired.employees[nextHired.employees.length - 1];
    expect(Number(newestEmp.id.slice(4))).toBeGreaterThan(44);

    await deleteSaveSlot(normalSlotId);
    await deleteSaveSlot(legacySlotId);
  });
});

describe('Phase 3: Pure Visual Employee Animations & Pixel Particles', () => {
  it('derives role-driven poses and directional facing without mutating Employee state', () => {
    const state = makeTestStudio(1995, 100000);
    const emp = state.employees[0];
    const workingProg = { ...emp, profession: 'programmer' as const, activity: 'working' as const, path: [] };
    const snapBefore = JSON.stringify(workingProg);

    const progVisual = resolveEmployeeVisualState(workingProg, state, 1000, 0, true, false);
    expect(progVisual.pose).toBe('programming');

    const artistVisual = resolveEmployeeVisualState(
      { ...workingProg, profession: 'artist' },
      state,
      1000,
      0,
      true,
      false
    );
    expect(artistVisual.pose).toBe('art');

    const soundVisual = resolveEmployeeVisualState(
      { ...workingProg, profession: 'sound_engineer' },
      state,
      1000,
      0,
      true,
      false
    );
    expect(soundVisual.pose).toBe('sound');

    const qaVisual = resolveEmployeeVisualState(
      { ...workingProg, profession: 'qa_tester' },
      state,
      1000,
      0,
      true,
      false
    );
    expect(qaVisual.pose).toBe('testing');

    const walkingVisual = resolveEmployeeVisualState(
      { ...workingProg, path: [{ x: workingProg.x + 1, y: workingProg.y }] },
      state,
      1000,
      0,
      true,
      false
    );
    expect(walkingVisual.pose).toBe('walking');
    expect(walkingVisual.facing).toBe('right');

    const celebratingVisual = resolveEmployeeVisualState(workingProg, state, 1000, 3000, true, false);
    expect(celebratingVisual.pose).toBe('celebrating');

    const fatiguedVisual = resolveEmployeeVisualState(
      { ...workingProg, fatigue: 85, activity: 'idle' },
      state,
      1000,
      0,
      true,
      false
    );
    expect(fatiguedVisual.pose).toBe('fatigued');

    // Reduced-motion zeros oscillation phase
    const reducedVisual = resolveEmployeeVisualState(
      { ...workingProg, animPhase: 2.5 },
      state,
      1000,
      0,
      true,
      true
    );
    expect(reducedVisual.phase).toBe(0);

    // Zero mutation of input Employee
    expect(JSON.stringify(workingProg)).toBe(snapBefore);
  });

  it('respects particle toggle, reduced motion, and particle cap', () => {
    const engine = new StudioParticleEngine();

    engine.emitPlacementDust(5, 5, { ...DEFAULT_VISUAL_SETTINGS, particlesEnabled: false });
    expect(engine.getCount()).toBe(0);

    engine.emitCelebrationBurst(5, 5, { ...DEFAULT_VISUAL_SETTINGS, reducedMotion: 'on' });
    expect(engine.getCount()).toBe(0);

    for (let i = 0; i < 15; i += 1) {
      engine.emitCelebrationBurst(5, 5, {
        ...DEFAULT_VISUAL_SETTINGS,
        effectIntensity: 'high',
        reducedMotion: 'off',
      });
    }
    expect(engine.getCount()).toBeGreaterThan(0);
    expect(engine.getCount()).toBeLessThanOrEqual(120);
  });
});
