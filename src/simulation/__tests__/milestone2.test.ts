import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { TECHNOLOGIES } from '../../data/technologies';
import { deleteSaveSlot, loadGameFromSlot } from '../../save/indexedDb';
import { SAVE_SCHEMA_VERSION, SaveRecord, TechCategory } from '../../types';
import {
  calculateEmployeeProductivity,
  stepEmployeesDaily,
} from '../employees/employeeSystem';
import {
  actionAssignEmployeeToTeam,
  actionAssignTeamTask,
  actionCreateProject,
  actionCreateProprietaryEngine,
  actionCreateTeam,
  actionHireCandidate,
  actionPlaceFurniture,
  actionStartResearch,
  actionUpdateTeamSettings,
  actionUpgradeProprietaryEngine,
  createNewGameState,
  tickSimulationDay,
} from '../engine/gameEngine';
import {
  getAvailableDistributionChannels,
  getAvailablePublisherOffers,
  getEraForYear,
} from '../history/eraSystem';
import {
  calculateWeeklyGameSales,
  createInitialMarket,
  getCompetitorPressureMultiplier,
  stepMarketWeekly,
} from '../market/marketSystem';
import {
  computeRoomQuality,
  createStarterOffice,
  placeFurnitureOnGrid,
  setFloorOnGrid,
  setRoomTypeOnGrid,
} from '../office/gridSystem';
import {
  computeProjectQualityScore,
  createGameProject,
  evaluateTeamForProject,
  finalizeGameRelease,
  getProjectOverallProgress,
  stepProjectsDaily,
} from '../projects/projectSystem';
import { createSimDate } from '../time/clock';

async function putRawSaveRecord(record: unknown): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open('studio_tycoon_db', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('saves')) {
        db.createObjectStore('saves', { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('saves', 'readwrite');
      const store = tx.objectStore('saves');
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error ?? new Error('Failed to write raw v1 record'));
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

describe('Milestone 2 — Multi-Team, Specializations, Synergies, AI, Research & Migration', () => {
  it('migrates v1 IndexedDB saves cleanly to v2 schema without losing progress', async () => {
    const baseState = createNewGameState({
      companyName: 'Legacy Studio V1',
      startYear: 1986,
      startingCapital: 95000,
      slotId: 'legacy_v1_slot',
    });

    // Strip v2 fields to simulate an authentic Milestone 1 save record
    const legacyEmployees = baseState.employees.map((e) => {
      const { specialization: _s, specializationLevel: _sl, teamId: _t, ...rest } = e;
      return rest;
    });
    const legacyCompetitors = baseState.market.competitors.map((c) => {
      const {
        researchLevel: _rl,
        marketingPower: _mp,
        lastReleaseGenre: _lg,
        lastReleasePlatformId: _lp,
        lastReleaseDay: _ld,
        activeProject: _ap,
        ...rest
      } = c;
      return rest;
    });

    const v1State = {
      ...baseState,
      version: 1,
      employees: legacyEmployees,
      projects: [
        {
          ...createGameProject({
            title: 'V1 In-Dev Game',
            primaryGenre: 'rpg',
            secondaryGenre: null,
            platformId: 'pixelcube_8',
            engineId: 'engine_basic_text',
            targetAudience: 'teens',
            selectedFeatures: ['feat_high_score'],
            budget: 5000,
            assignedEmployeeIds: legacyEmployees.map((e) => e.id),
            retailPrice: 40,
            startedDay: baseState.date.totalDays,
          }),
          assignedTeamId: undefined,
          distributionChannel: undefined,
          publisherId: undefined,
          publisherAdvance: undefined,
        },
      ],
      market: {
        ...baseState.market,
        competitors: legacyCompetitors,
      },
    } as Record<string, unknown>;
    delete v1State.teams;

    const rawRecord = {
      slotId: 'legacy_v1_slot',
      meta: {
        slotId: 'legacy_v1_slot',
        companyName: 'Legacy Studio V1',
        foundedYear: 1986,
        currentYear: 1986,
        currentMonth: 1,
        cash: 95000,
        employeeCount: 2,
        releasedCount: 0,
        reputation: 15,
        savedAt: Date.now() - 10000,
        version: 1,
      },
      state: v1State,
    } as unknown as SaveRecord;

    await putRawSaveRecord(rawRecord);
    const migrated = await loadGameFromSlot('legacy_v1_slot');
    expect(migrated).not.toBeNull();
    expect(migrated!.version).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated!.teams.length).toBeGreaterThanOrEqual(1);
    expect(migrated!.teams[0].id).toBe('team_core');
    expect(migrated!.employees[0].specialization).toBeDefined();
    expect(migrated!.employees[0].teamId).toBe('team_core');
    expect(migrated!.projects[0].distributionChannel).toBe('self_physical');
    expect(migrated!.projects[0].publisherId).toBe('self');
    expect(migrated!.market.competitors[0].researchLevel).toBeGreaterThanOrEqual(1);

    // Migrated state continues ticking smoothly
    const nextDay = tickSimulationDay(migrated!).state;
    expect(nextDay.date.totalDays).toBe(migrated!.date.totalDays + 1);

    await deleteSaveSlot('legacy_v1_slot');
  });

  it('supports multiple concurrent development teams and prevents incompatible double-assignments', () => {
    let state = createNewGameState({
      companyName: 'Dual Squad Studio',
      startYear: 1995,
      startingCapital: 250000,
    });

    // Place extra desks and hire two additional staff
    state = actionPlaceFurniture(state, 'dev_desk', 6, 8, 0).state;
    state = actionPlaceFurniture(state, 'design_desk', 8, 8, 0).state;
    state = actionHireCandidate(state, state.candidates[0]).state;
    state = actionHireCandidate(state, state.candidates[0]).state;
    expect(state.employees.length).toBe(4);

    // Create a second team led by employee #3 and transfer employee #4 into it
    const emp3 = state.employees[2];
    const emp4 = state.employees[3];
    const createTeamRes = actionCreateTeam(state, 'Strike Team B', emp3.id);
    expect(createTeamRes.error).toBeUndefined();
    expect(createTeamRes.team).toBeDefined();
    state = createTeamRes.state;
    const teamBId = createTeamRes.team!.id;

    const assignRes = actionAssignEmployeeToTeam(state, emp4.id, teamBId);
    expect(assignRes.error).toBeUndefined();
    state = assignRes.state;

    const coreTeam = state.teams.find((t) => t.id === 'team_core')!;
    const strikeTeam = state.teams.find((t) => t.id === teamBId)!;
    expect(coreTeam.memberIds.length).toBe(2);
    expect(strikeTeam.memberIds.length).toBe(2);
    expect(strikeTeam.memberIds).toContain(emp3.id);
    expect(strikeTeam.memberIds).toContain(emp4.id);
    expect(coreTeam.memberIds).not.toContain(emp3.id);

    // Start two concurrent projects on the two teams
    const proj1Res = actionCreateProject(state, {
      title: 'Alpha Quest',
      primaryGenre: 'rpg',
      secondaryGenre: null,
      platformId: 'optidisc_32',
      engineId: 'engine_basic_text',
      targetAudience: 'teens',
      selectedFeatures: ['feat_high_score'],
      budget: 6000,
      assignedTeamId: coreTeam.id,
      assignedEmployeeIds: coreTeam.memberIds,
      retailPrice: 45,
      startedDay: state.date.totalDays,
    });
    expect(proj1Res.error).toBeUndefined();
    state = proj1Res.state;

    const proj2Res = actionCreateProject(state, {
      title: 'Beta Racer',
      primaryGenre: 'racing',
      secondaryGenre: null,
      platformId: 'modern_pc',
      engineId: 'engine_basic_text',
      targetAudience: 'everyone',
      selectedFeatures: ['feat_high_score'],
      budget: 6000,
      assignedTeamId: strikeTeam.id,
      assignedEmployeeIds: strikeTeam.memberIds,
      retailPrice: 40,
      startedDay: state.date.totalDays,
    });
    expect(proj2Res.error).toBeUndefined();
    state = proj2Res.state;
    expect(state.projects.length).toBe(2);

    // Incompatible task guards: busy team cannot start a 2nd project or switch directly to research
    const busyProjCheck = actionCreateProject(state, {
      title: 'Conflict Title',
      primaryGenre: 'action',
      secondaryGenre: null,
      platformId: 'modern_pc',
      engineId: 'engine_basic_text',
      targetAudience: 'everyone',
      selectedFeatures: [],
      budget: 2000,
      assignedTeamId: coreTeam.id,
      assignedEmployeeIds: coreTeam.memberIds,
      retailPrice: 30,
      startedDay: state.date.totalDays,
    });
    expect(busyProjCheck.error).toBeDefined();

    state = actionStartResearch(state, state.research.unlockedTechIds.length > 0 ? 'tech_3d_polygons' : 'tech_sprite_blitting').state;
    // Ensure a researchable tech is active so research-assignment check runs cleanly
    if (!state.research.activeResearch) {
      state = actionStartResearch(state, 'tech_chiptune_synth').state;
    }
    const busyResearchAssign = actionAssignTeamTask(state, coreTeam.id, 'research');
    expect(busyResearchAssign.error).toBeDefined();

    // Advance 6 days and verify BOTH concurrent projects advance simultaneously
    for (let i = 0; i < 6; i += 1) {
      state = tickSimulationDay(state).state;
    }
    expect(getProjectOverallProgress(state.projects[0])).toBeGreaterThan(0);
    expect(getProjectOverallProgress(state.projects[1])).toBeGreaterThan(0);
  });

  it('evaluates team specializations, skill gaps, and crunch vs sustainable pace', () => {
    let state = createNewGameState({
      companyName: 'Spec Synergy Studio',
      startYear: 1998,
      startingCapital: 180000,
    });
    const era = getEraForYear(1998);

    // Build a specialized RPG squad vs an unbalanced squad
    const prog = {
      ...state.employees[0],
      profession: 'programmer' as const,
      specialization: 'systems' as const,
      skills: { ...state.employees[0].skills, programming: 65, design: 35, art: 32, sound: 30 },
    };
    const designer = {
      ...state.employees[1],
      profession: 'designer' as const,
      specialization: 'narrative' as const,
      skills: { ...state.employees[1].skills, design: 68, programming: 30, art: 30, sound: 30 },
    };
    const artist = {
      ...state.employees[0],
      id: 'emp_art_spec',
      profession: 'artist' as const,
      specialization: 'pixel_2d' as const,
      skills: { ...state.employees[0].skills, art: 62, programming: 20, design: 20, sound: 20 },
    };
    const manager = {
      ...state.employees[1],
      id: 'emp_mgr_spec',
      profession: 'manager' as const,
      specialization: 'people_ops' as const,
      skills: { ...state.employees[1].skills, management: 60 },
    };

    const strongEval = evaluateTeamForProject(
      [prog, designer, artist, manager],
      'rpg',
      undefined,
      ['feat_high_score', 'feat_chiptune_ost', 'feat_save_slots']
    );
    expect(strongEval.matchedSpecialists).toBeGreaterThanOrEqual(2);
    expect(strongEval.synergyBonus).toBeGreaterThan(6);

    const weakSingle = [
      {
        ...prog,
        specialization: 'engine_tools' as const,
        skills: { ...prog.skills, programming: 18, design: 15, art: 12, sound: 10 },
      },
    ];
    const weakEval = evaluateTeamForProject(
      weakSingle,
      'rpg',
      undefined,
      ['feat_high_score', 'feat_chiptune_ost', 'feat_save_slots']
    );
    expect(weakEval.skillGapPenalty).toBeGreaterThan(strongEval.skillGapPenalty);
    expect(weakEval.skillGaps.length).toBeGreaterThanOrEqual(2);

    // Compare crunch vs sustainable workload speed & fatigue
    const crunchTeamState = actionUpdateTeamSettings(state, 'team_core', { workloadMode: 'crunch' });
    const sustTeamState = actionUpdateTeamSettings(state, 'team_core', { workloadMode: 'sustainable' });

    const crunchEmpProd = calculateEmployeeProductivity(
      crunchTeamState.employees[0],
      crunchTeamState.office,
      crunchTeamState.teams
    );
    const sustEmpProd = calculateEmployeeProductivity(
      sustTeamState.employees[0],
      sustTeamState.office,
      sustTeamState.teams
    );
    expect(crunchEmpProd).toBeGreaterThan(sustEmpProd);

    // Step fatigue on an active project under crunch vs sustainable
    const coreProj = createGameProject({
      title: 'Workload Benchmark',
      primaryGenre: 'action',
      secondaryGenre: null,
      platformId: 'modern_pc',
      engineId: 'engine_basic_text',
      targetAudience: 'everyone',
      selectedFeatures: ['feat_high_score'],
      budget: 5000,
      assignedTeamId: 'team_core',
      assignedEmployeeIds: state.employees.map((e) => e.id),
      retailPrice: 40,
      startedDay: state.date.totalDays,
    });
    const crunchEmpList = state.employees.map((e) => ({ ...e, assignedProjectId: coreProj.id }));
    const crunchStep = stepEmployeesDaily(
      crunchEmpList,
      state.office,
      [coreProj],
      false,
      crunchTeamState.teams
    );
    const sustStep = stepEmployeesDaily(
      crunchEmpList,
      state.office,
      [coreProj],
      false,
      sustTeamState.teams
    );
    expect(crunchStep.employees[0].fatigue).toBeGreaterThan(sustStep.employees[0].fatigue);

    // Crunch also incurs quality penalty in computeProjectQualityScore
    const crunchQuality = computeProjectQualityScore(
      coreProj,
      crunchEmpList,
      state.office,
      state.research,
      era,
      crunchTeamState.teams
    );
    const sustQuality = computeProjectQualityScore(
      coreProj,
      crunchEmpList,
      state.office,
      state.research,
      era,
      sustTeamState.teams
    );
    expect(sustQuality).toBeGreaterThanOrEqual(crunchQuality);

    // Step projects in core_development stage to verify project points advance cleanly
    const midProj = { ...coreProj, currentStageIndex: 2 };
    const progressed = stepProjectsDaily(
      [midProj],
      crunchEmpList,
      state.office,
      state.research,
      era,
      sustTeamState.teams
    );
    expect(progressed[0].points.programming).toBeGreaterThan(0);
  });

  it('computes room equipment combos, overcrowding penalties, and profession mismatch penalties', () => {
    let grid = createStarterOffice();

    // Starter programming room quality before & after server rack + bookshelf combo
    const baseProgRoom = computeRoomQuality(grid, 'programming');
    const withServer = placeFurnitureOnGrid(grid, 'server_rack', 6, 8, 0)!.grid;
    const withShelf = placeFurnitureOnGrid(withServer, 'bookshelf', 7, 8, 0)!.grid;
    const upgradedProgRoom = computeRoomQuality(withShelf, 'programming');

    expect(upgradedProgRoom.qualityScore).toBeGreaterThan(baseProgRoom.qualityScore);
    expect(upgradedProgRoom.synergyNotes.some((n) => n.includes('build server'))).toBe(true);

    // Sound studio with carpet acoustic synergy
    for (let y = 5; y <= 7; y += 1) {
      for (let x = 13; x <= 15; x += 1) {
        grid = setRoomTypeOnGrid(grid, x, y, 'sound') ?? grid;
        grid = setFloorOnGrid(grid, x, y, 'carpet') ?? grid;
      }
    }
    grid = placeFurnitureOnGrid(grid, 'sound_console', 14, 6, 0)!.grid;
    const soundSummary = computeRoomQuality(grid, 'sound');
    expect(soundSummary.synergyNotes.some((n) => n.includes('Acoustic carpet'))).toBe(true);

    // Overcrowding test: carve a tiny 3-tile QA room with 2 QA workstations (< 2.6 tiles/desk)
    let crowdedGrid = createStarterOffice();
    crowdedGrid = setRoomTypeOnGrid(crowdedGrid, 6, 9, 'qa')!;
    crowdedGrid = setRoomTypeOnGrid(crowdedGrid, 7, 9, 'qa')!;
    crowdedGrid = setRoomTypeOnGrid(crowdedGrid, 8, 9, 'qa')!;
    crowdedGrid = placeFurnitureOnGrid(crowdedGrid, 'qa_rig', 6, 9, 0)!.grid;
    crowdedGrid = placeFurnitureOnGrid(crowdedGrid, 'qa_rig', 8, 9, 0)!.grid;
    const crowdedQa = computeRoomQuality(crowdedGrid, 'qa');
    expect(crowdedQa.penalties.some((p) => p.includes('overcrowding'))).toBe(true);

    // Employee room mismatch penalty (programmer placed at desk in sound room vs programming room)
    const state = createNewGameState({
      companyName: 'Room Penalty Test',
      startYear: 1990,
      startingCapital: 100000,
    });
    const emp = state.employees[0]; // programmer at dev_desk in programming room
    const matchedProd = calculateEmployeeProductivity(emp, state.office, state.teams);

    const desk = state.office.furniture.find((f) => f.id === emp.assignedDeskId)!;
    const mismatchedOffice = setRoomTypeOnGrid(state.office, desk.x, desk.y, 'sound')!;
    const mismatchedProd = calculateEmployeeProductivity(emp, mismatchedOffice, state.teams);
    expect(mismatchedProd).toBeLessThan(matchedProd);
  });

  it('simulates active competitor R&D, project launches, and rivalry sales pressure', () => {
    const startDay = createSimDate(1995, 1, 1).totalDays;
    let market = createInitialMarket(1995, startDay);
    const era = getEraForYear(1995);
    const company = {
      name: 'Player Studio',
      foundedYear: 1995,
      reputation: 50,
      fans: 2000,
    };

    expect(market.competitors.length).toBeGreaterThan(0);
    expect(market.competitors[0].activeProject).not.toBeNull();
    const initialReleasedTotal = market.competitors.reduce((s, c) => s + c.releasedCount, 0);

    // Step 24 weeks of market simulation so competitors complete projects & advance R&D
    let date = createSimDate(1995, 1, 1);
    for (let w = 0; w < 24; w += 1) {
      date = {
        ...date,
        totalDays: date.totalDays + 7,
        day: ((w * 7) % 30) + 1,
        month: Math.min(12, 1 + Math.floor(w / 4)),
      };
      const step = stepMarketWeekly(market, [], date, era, company);
      market = step.market;
    }

    const postReleasedTotal = market.competitors.reduce((s, c) => s + c.releasedCount, 0);
    expect(postReleasedTotal).toBeGreaterThan(initialReleasedTotal);
    const compWithLaunch = market.competitors.find((c) => c.lastReleaseDay !== null)!;
    expect(compWithLaunch).toBeDefined();
    expect(compWithLaunch.lastReleaseScore).toBeGreaterThan(4);

    // Verify rivalry sales pressure applies against matching genre + platform within 70 days
    const matchingGame = finalizeGameRelease(
      createGameProject({
        title: 'Rivalry Test',
        primaryGenre: compWithLaunch.lastReleaseGenre ?? 'action',
        secondaryGenre: null,
        platformId: compWithLaunch.lastReleasePlatformId ?? 'modern_pc',
        engineId: 'engine_basic_text',
        targetAudience: 'everyone',
        selectedFeatures: ['feat_high_score'],
        budget: 5000,
        assignedEmployeeIds: [],
        retailPrice: 40,
        startedDay: date.totalDays,
      }),
      date,
      [],
      createStarterOffice(),
      { unlockedTechIds: [], activeResearch: null, availableEngines: [] },
      market,
      era,
      company
    );

    const boostedMarket = {
      ...market,
      competitors: market.competitors.map((c) =>
        c.id === compWithLaunch.id ? { ...c, lastReleaseScore: 8.6 } : c
      ),
    };
    const pressure = getCompetitorPressureMultiplier(matchingGame, boostedMarket, date.totalDays + 5);
    expect(pressure).toBeLessThan(1.0);
  });

  it('covers all 9 research categories and proprietary engine upgrades eliminating platform tier penalties', () => {
    const categories = new Set<TechCategory>(TECHNOLOGIES.map((t) => t.category));
    const expected: TechCategory[] = [
      'programming',
      'graphics',
      'audio',
      'ai',
      'physics',
      'networking',
      'design',
      'tools',
      'engine',
    ];
    for (const cat of expected) {
      expect(categories.has(cat)).toBe(true);
    }

    let state = createNewGameState({
      companyName: 'Engine Lab Co',
      startYear: 2005,
      startingCapital: 350000,
    });

    // Dedicated research team boosts daily research speed
    const idleState = actionStartResearch(state, 'tech_automated_qa', null);
    expect(idleState.error).toBeUndefined();

    const teamResearchState = actionStartResearch(state, 'tech_automated_qa', 'team_core');
    expect(teamResearchState.error).toBeUndefined();
    expect(teamResearchState.state.teams[0].taskKind).toBe('research');

    // Create and upgrade a proprietary engine
    state = actionCreateProprietaryEngine(state, 'NovaCore', ['feat_high_score', 'feat_cutscenes']).state;
    const customEngine = state.research.availableEngines.find((e) => e.name === 'NovaCore')!;
    expect(customEngine).toBeDefined();
    expect(customEngine.version).toBe(1);

    const upgRes = actionUpgradeProprietaryEngine(state, customEngine.id, [
      'feat_voice_acting',
      'feat_3d_camera',
      'feat_online_mp',
      'feat_mod_support',
    ]);
    expect(upgRes.error).toBeUndefined();
    state = upgRes.state;
    const upgradedEngine = state.research.availableEngines.find((e) => e.id === customEngine.id)!;
    expect(upgradedEngine.version).toBe(2);
    expect(upgradedEngine.techTier).toBeGreaterThan(customEngine.techTier);
    expect(upgradedEngine.qualityBonus).toBeGreaterThan(customEngine.qualityBonus);
    expect(upgradedEngine.speedBonus).toBeGreaterThan(customEngine.speedBonus);
    expect(upgradedEngine.supportedFeatures).toContain('feat_online_mp');

    // Verify upgraded Tier-4 engine beats legacy Tier-1 engine on a Tier-4 PC platform (tier penalty eliminated)
    const era = getEraForYear(2005);
    const tier4ProjBase = createGameProject({
      title: 'NextGen Showcase',
      primaryGenre: 'action',
      secondaryGenre: null,
      platformId: 'modern_pc',
      engineId: 'engine_basic_text',
      targetAudience: 'teens',
      selectedFeatures: ['feat_high_score', 'feat_3d_camera'],
      budget: 12000,
      assignedTeamId: 'team_core',
      assignedEmployeeIds: state.employees.map((e) => e.id),
      retailPrice: 55,
      startedDay: state.date.totalDays,
    });
    const tier4ProjUpgraded = { ...tier4ProjBase, engineId: upgradedEngine.id };
    const lowEngineScore = computeProjectQualityScore(
      tier4ProjBase,
      state.employees,
      state.office,
      state.research,
      era,
      state.teams
    );
    const highEngineScore = computeProjectQualityScore(
      tier4ProjUpgraded,
      state.employees,
      state.office,
      state.research,
      era,
      state.teams
    );
    expect(highEngineScore).toBeGreaterThan(lowEngineScore);
  });

  it('applies historical distribution channels and publisher advance/royalty terms', () => {
    const dist1982 = getAvailableDistributionChannels(1982).map((d) => d.id);
    expect(dist1982).toContain('self_physical');
    expect(dist1982).toContain('retail_partner');
    expect(dist1982).not.toContain('digital_storefront');

    const dist2012 = getAvailableDistributionChannels(2012).map((d) => d.id);
    expect(dist2012).toContain('digital_storefront');
    expect(dist2012).toContain('self_digital');

    const pubLowRep = getAvailablePublisherOffers(2012, 12).map((p) => p.id);
    expect(pubLowRep).toContain('self');
    expect(pubLowRep).toContain('indie_label');
    expect(pubLowRep).not.toContain('major_publisher');

    const pubHighRep = getAvailablePublisherOffers(2012, 40).map((p) => p.id);
    expect(pubHighRep).toContain('major_publisher');

    // Publisher advance offsets cash outlay on project kickoff
    let state = createNewGameState({
      companyName: 'Publishing Test Studio',
      startYear: 2012,
      startingCapital: 50000,
    });
    const cashBefore = state.finance.cash;
    const projRes = actionCreateProject(state, {
      title: 'Indie Deal Hit',
      primaryGenre: 'adventure',
      secondaryGenre: null,
      platformId: 'modern_pc',
      engineId: 'engine_basic_text',
      targetAudience: 'everyone',
      selectedFeatures: ['feat_high_score'],
      budget: 5000,
      assignedTeamId: 'team_core',
      assignedEmployeeIds: state.employees.map((e) => e.id),
      retailPrice: 30,
      distributionChannel: 'digital_storefront', // $600 upfront
      publisherId: 'indie_label', // +$9000 advance
      startedDay: state.date.totalDays,
    });
    expect(projRes.error).toBeUndefined();
    state = projRes.state;
    // Net cash change: +9000 advance - (5000 budget + 500 feat_high_score + 600 digital storefront) = +2900
    expect(state.finance.cash).toBe(cashBefore + 9000 - 6100);

    // Sales comparison: Digital storefront boosts reach vs direct diskette; publisher reduces net cut per copy
    const era = getEraForYear(2012);
    const market = createInitialMarket(2012, state.date.totalDays);
    const releasedPub = finalizeGameRelease(
      {
        ...state.projects[0],
        points: { programming: 140, design: 140, art: 120, sound: 90, polish: 80 },
      },
      state.date,
      state.employees,
      state.office,
      state.research,
      market,
      era,
      state.company,
      state.teams
    );
    const releasedSelf = {
      ...releasedPub,
      publisherId: 'self' as const,
      hypeAtLaunch: releasedPub.hypeAtLaunch,
    };
    const salesPub = calculateWeeklyGameSales(releasedPub, 0, market, era, state.company);
    const salesSelf = calculateWeeklyGameSales(releasedSelf, 0, market, era, state.company);

    // Publisher provides broader reach (more units), while self-published retains higher per-unit margin
    expect(salesPub.units).toBeGreaterThan(salesSelf.units);
    expect(salesSelf.netRevenue / salesSelf.units).toBeGreaterThan(
      salesPub.netRevenue / salesPub.units
    );
  });
});
