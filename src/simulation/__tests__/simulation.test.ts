import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  deleteSaveSlot,
  listSaveSlots,
  loadGameFromSlot,
  saveGameToSlot,
} from '../../save/indexedDb';
import {
  calculateMonthlyOperatingEstimate,
  canAfford,
  createInitialFinance,
  processMonthEndFinances,
  recordTransaction,
  takeStudioLoan,
} from '../economy/financeSystem';
import {
  calculateEmployeeProductivity,
  stepEmployeesDaily,
} from '../employees/employeeSystem';
import {
  actionBuildStructure,
  actionCreateProject,
  actionHireCandidate,
  actionPlaceFurniture,
  actionReleaseProject,
  actionStartResearch,
  createNewGameState,
  tickSimulationDay,
} from '../engine/gameEngine';
import {
  getAvailableMarketingChannels,
  getAvailablePlatforms,
  getEraForYear,
  getResearchableTechnologies,
} from '../history/eraSystem';
import { calculateWeeklyGameSales, createInitialMarket } from '../market/marketSystem';
import { findWalkablePath } from '../office/gridSystem';
import {
  computeProjectQualityScore,
  createGameProject,
  finalizeGameRelease,
  getProjectOverallProgress,
} from '../projects/projectSystem';
import { createSimDate } from '../time/clock';

describe('Studio Tycoon Simulation & Persistence Suite', () => {
  it('enforces historical technology, platform, and marketing availability by year', () => {
    const era1982 = getEraForYear(1982);
    expect(era1982.id).toBe('era_1980');

    const platforms1982 = getAvailablePlatforms(1982).map((p) => p.id);
    expect(platforms1982).toContain('ibm_dos');
    expect(platforms1982).toContain('bytemaster_64');
    expect(platforms1982).not.toContain('optidisc_32');
    expect(platforms1982).not.toContain('touchslate_mobile');

    const marketing1982 = getAvailableMarketingChannels(1982).map((c) => c.id);
    expect(marketing1982).toContain('magazine_ads');
    expect(marketing1982).not.toContain('social_media');
    expect(marketing1982).not.toContain('influencer_campaign');

    const tech1982 = getResearchableTechnologies(1982, []).map((t) => t.id);
    expect(tech1982).toContain('tech_sprite_blitting');
    // Parallax requires tech_sprite_blitting and year 1986
    expect(tech1982).not.toContain('tech_parallax_scroll');

    const tech1996 = getResearchableTechnologies(1996, [
      'tech_sprite_blitting',
      'tech_parallax_scroll',
      'tech_16bit_palette',
    ]).map((t) => t.id);
    expect(tech1996).toContain('tech_3d_polygons');
  });

  it('tracks financial transactions, prevents overspending, and aggregates accurate monthly P&L', () => {
    const startDate = createSimDate(1985, 1, 1);
    let fin = createInitialFinance(20000, startDate);

    expect(canAfford(fin, 15000)).toBe(true);
    expect(canAfford(fin, 25000)).toBe(false);

    fin = recordTransaction(fin, startDate, 'project_dev', 'Game budget', -5000);
    fin = recordTransaction(fin, startDate, 'game_sales', 'Launch revenue', 12000);

    expect(fin.cash).toBe(27000);
    expect(fin.totalRevenue).toBe(12000);
    expect(fin.totalExpenses).toBe(5000);

    const state = createNewGameState({
      companyName: 'Finance Test Co',
      startYear: 1985,
      startingCapital: 80000,
    });
    const era = getEraForYear(1985);
    const est = calculateMonthlyOperatingEstimate(state.office, state.employees, era);
    expect(est.salaries).toBeGreaterThan(0);
    expect(est.rent).toBeGreaterThan(0);

    const closed = processMonthEndFinances(
      fin,
      1985,
      1,
      createSimDate(1985, 2, 1),
      state.office,
      state.employees,
      era
    );
    expect(closed.monthlyHistory.length).toBe(1);
    expect(closed.monthlyHistory[0].revenue).toBe(12000);
    expect(closed.monthlyHistory[0].netProfit).toBe(
      12000 - 5000 - est.salaries - est.rent - est.upkeep
    );

    const loaned = takeStudioLoan(closed, createSimDate(1985, 2, 1), 10000);
    expect(loaned).not.toBeNull();
    expect(loaned!.debt).toBe(10000);
  });

  it('calculates employee productivity from fatigue, morale, desk assignment, and room quality', () => {
    const state = createNewGameState({
      companyName: 'Prod Test Studio',
      startYear: 1990,
      startingCapital: 90000,
    });
    const emp = state.employees[0];
    const freshProd = calculateEmployeeProductivity(emp, state.office);
    const fatiguedEmp = { ...emp, fatigue: 92, morale: 40 };
    const tiredProd = calculateEmployeeProductivity(fatiguedEmp, state.office);

    expect(freshProd).toBeGreaterThan(tiredProd);

    const desklessEmp = { ...emp, assignedDeskId: null };
    expect(calculateEmployeeProductivity(desklessEmp, state.office)).toBeLessThan(freshProd);
  });

  it('navigates employees through walkable office doors and around walls', () => {
    const state = createNewGameState({
      companyName: 'Path Test',
      startYear: 1985,
      startingCapital: 80000,
    });
    // From programming desk (7,6) to coffee machine at (15,5) through door at (12,7)
    const path = findWalkablePath(state.office, 7, 6, 15, 5);
    expect(path.length).toBeGreaterThan(0);
    expect(path.some((p) => p.x === 12 && p.y === 7)).toBe(true);
    expect(path[path.length - 1]).toEqual({ x: 15, y: 5 });
  });

  it('simulates project quality, stage progress, reviews, and market sales deterministically', () => {
    const state = createNewGameState({
      companyName: 'Quality Test',
      startYear: 1986,
      startingCapital: 120000,
    });
    const era = getEraForYear(1986);

    const proj = createGameProject({
      title: 'Dungeon Pixel',
      primaryGenre: 'rpg',
      secondaryGenre: 'adventure',
      platformId: 'pixelcube_8',
      engineId: 'engine_basic_text',
      targetAudience: 'teens',
      selectedFeatures: ['feat_high_score', 'feat_chiptune_ost'],
      budget: 8000,
      assignedEmployeeIds: state.employees.map((e) => e.id),
      retailPrice: 40,
      startedDay: state.date.totalDays,
    });

    const cleanQuality = computeProjectQualityScore(
      proj,
      state.employees,
      state.office,
      state.research,
      era
    );
    const buggyProj = { ...proj, openBugs: 10 };
    const buggyQuality = computeProjectQualityScore(
      buggyProj,
      state.employees,
      state.office,
      state.research,
      era
    );
    expect(cleanQuality).toBeGreaterThan(buggyQuality);

    const market = createInitialMarket(1986, state.date.totalDays);
    const releasedHit = finalizeGameRelease(
      { ...proj, points: { programming: 120, design: 110, art: 90, sound: 70, polish: 50 } },
      state.date,
      state.employees,
      state.office,
      state.research,
      market,
      era,
      state.company
    );

    expect(releasedHit.reviews.length).toBe(3);
    expect(releasedHit.reviewScore).toBeGreaterThan(1);

    const week0 = calculateWeeklyGameSales(releasedHit, 0, market, era, state.company);
    const week5 = calculateWeeklyGameSales(releasedHit, 5, market, era, state.company);
    expect(week0.units).toBeGreaterThan(week5.units);
    expect(week0.netRevenue).toBeGreaterThan(0);
  });

  it('verifies full gameplay loop and IndexedDB save/load integrity', async () => {
    // 1. New company
    let state = createNewGameState({
      companyName: 'Cascade Software',
      startYear: 1985,
      startingCapital: 100000,
      slotId: 'test_slot_1',
    });
    expect(state.employees.length).toBe(2);

    // 2. Build office: place a new Programming Desk and Potted Plant
    const furnRes = actionPlaceFurniture(state, 'dev_desk', 8, 8, 0);
    expect(furnRes.error).toBeUndefined();
    state = furnRes.state;

    const wallRes = actionBuildStructure(state, 9, 8, 'none'); // verify invalid/no-op does not crash
    expect(wallRes.state).toBeDefined();

    // 3. Recruit new employee (auto-assigns to the desk at 8,8)
    const candidate = state.candidates[0];
    const hireRes = actionHireCandidate(state, candidate);
    expect(hireRes.error).toBeUndefined();
    state = hireRes.state;
    expect(state.employees.length).toBe(3);

    // Start research too
    const researchable = getResearchableTechnologies(state.date.year, state.research.unlockedTechIds);
    if (researchable.length > 0) {
      const rRes = actionStartResearch(state, researchable[0].id);
      expect(rRes.error).toBeUndefined();
      state = rRes.state;
    }

    // 4. Create game
    const projRes = actionCreateProject(state, {
      title: 'Starbound 85',
      primaryGenre: 'action',
      secondaryGenre: 'platformer',
      platformId: 'pixelcube_8',
      engineId: 'engine_basic_text',
      targetAudience: 'everyone',
      selectedFeatures: ['feat_high_score'],
      budget: 5000,
      assignedEmployeeIds: state.employees.map((e) => e.id),
      retailPrice: 40,
      startedDay: state.date.totalDays,
    });
    expect(projRes.error).toBeUndefined();
    state = projRes.state;
    expect(state.projects.length).toBe(1);

    // 5. Develop game across simulation days until ready to release
    let safety = 0;
    while (state.projects[0]?.status !== 'ready_to_release' && safety < 240) {
      state = tickSimulationDay(state).state;
      safety += 1;
    }
    expect(state.projects[0]?.status).toBe('ready_to_release');
    expect(getProjectOverallProgress(state.projects[0])).toBe(100);

    // 6. Release game & receive reviews
    const relRes = actionReleaseProject(state, state.projects[0].id);
    expect(relRes.error).toBeUndefined();
    expect(relRes.released).toBeDefined();
    state = relRes.state;
    expect(state.releasedGames.length).toBe(1);
    expect(state.releasedGames[0].reviews.length).toBe(3);

    // 7. Advance 14 days to generate weekly sales & revenue
    const cashBeforeSales = state.finance.cash;
    for (let i = 0; i < 14; i += 1) {
      state = tickSimulationDay(state).state;
    }
    expect(state.releasedGames[0].unitsSold).toBeGreaterThan(0);
    expect(state.releasedGames[0].totalRevenue).toBeGreaterThan(0);
    expect(state.finance.totalRevenue).toBeGreaterThan(0);
    expect(state.finance.cash).not.toBe(cashBeforeSales);

    // 8. Save & reload via IndexedDB
    const meta = await saveGameToSlot('test_slot_1', state);
    expect(meta.companyName).toBe('Cascade Software');

    const slots = await listSaveSlots();
    expect(slots.some((s) => s.slotId === 'test_slot_1')).toBe(true);

    const reloaded = await loadGameFromSlot('test_slot_1');
    expect(reloaded).not.toBeNull();
    expect(reloaded!.company.name).toBe('Cascade Software');
    expect(reloaded!.releasedGames[0].title).toBe('Starbound 85');
    expect(reloaded!.employees.length).toBe(3);
    expect(reloaded!.finance.cash).toBe(state.finance.cash);

    await deleteSaveSlot('test_slot_1');
    const afterDelete = await loadGameFromSlot('test_slot_1');
    expect(afterDelete).toBeNull();
  });

  it('recovers employee fatigue when resting at coffee station', () => {
    const state = createNewGameState({
      companyName: 'Rest Test',
      startYear: 1988,
      startingCapital: 80000,
    });
    const exhausted = state.employees.map((e) => ({ ...e, fatigue: 80 }));
    const res = stepEmployeesDaily(exhausted, state.office, [], false);
    expect(res.employees[0].activity).toBe('resting');
    expect(res.employees[0].fatigue).toBeLessThan(80);
  });
});
