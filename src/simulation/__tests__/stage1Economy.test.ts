import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  ECONOMY_ANCHOR_YEAR,
  ECONOMY_INDEX_BENCHMARKS,
  getBlendedMaintenanceIndex,
  getDomainIndex,
  getInternetBreakdown,
} from '../../data/economyIndex';
import { deleteSaveSlot, loadGameFromSlot, migrateSaveState, saveGameToSlot } from '../../save/indexedDb';
import { GameState, LedgerEntry, SAVE_SCHEMA_VERSION } from '../../types';
import { devUpdateOverrides } from '../dev/godModeActions';
import {
  getExpansionTilePrice,
  getFloorMaterialPrice,
  getStructureBuildPrice,
} from '../economy/catalogPricing';
import {
  applyEntryToMonthAccumulator,
  classifyTransaction,
  createEmptyMonthAccumulator,
  createInitialFinance,
  processMonthEndFinances,
  recordPublisherAdvanceWriteOff,
  recordTransaction,
  reverseEntryFromMonthAccumulator,
  summarizeMonthFromAccumulator,
  takeStudioLoan,
} from '../economy/financeSystem';
import {
  backProjectBaseCost2000,
  calculateNominalPrice,
  cleanRoundPrice,
  getHistoricalEconomySnapshot,
} from '../economy/valuationSystem';
import {
  actionBuildStructure,
  actionCreateProject,
  actionExpandTile,
  actionPaintFloor,
  actionPlaceFurniture,
  actionReleaseProject,
  createNewGameState,
  tickSimulationDay,
} from '../engine/gameEngine';
import { getEraForYear } from '../history/eraSystem';
import { stepMarketWeekly } from '../market/marketSystem';
import {
  createEmptyConstructionHistory,
  recordConstructionChange,
  redoConstructionAction,
  undoConstructionAction,
} from '../office/constructionHistory';
import { createSimDate } from '../time/clock';

describe('Task 002 — Stage 1 Financial Foundation', () => {
  it('1. anchors all economy indices at Year 2000 = 1.00 and interpolates/extrapolates deterministically', () => {
    expect(ECONOMY_ANCHOR_YEAR).toBe(2000);
    expect(getDomainIndex('labor', 2000)).toBe(1);
    expect(getDomainIndex('property', 2000)).toBe(1);
    expect(getDomainIndex('hardware', 2000)).toBe(1);
    expect(getDomainIndex('publishing', 2000)).toBe(1);
    expect(getDomainIndex('utilities', 2000)).toBe(1);
    expect(getDomainIndex('software', 2000)).toBe(1);
    expect(getDomainIndex('internet', 2000)).toBe(1);
    expect(getBlendedMaintenanceIndex(2000)).toBe(1);

    // Every benchmark row returns exact table values
    for (const row of ECONOMY_INDEX_BENCHMARKS) {
      expect(getDomainIndex('labor', row.year)).toBe(row.labor);
      expect(getDomainIndex('property', row.year)).toBe(row.property);
      expect(getDomainIndex('hardware', row.year)).toBe(row.hardware);
      expect(getDomainIndex('publishing', row.year)).toBe(row.publishing);
      expect(getDomainIndex('utilities', row.year)).toBe(row.utilities);
      expect(getDomainIndex('software', row.year)).toBe(row.software);
      expect(getDomainIndex('internet', row.year)).toBe(row.internet);
    }

    // Internet is unavailable pre-1995 and linearly interpolates afterward
    expect(getInternetBreakdown(1990)).toEqual({ rate: 0, demand: 0, index: 0 });
    expect(getInternetBreakdown(1994).index).toBe(0);
    expect(getInternetBreakdown(1995).index).toBe(0.74);

    // Intermediate linear interpolation (1985 labor = 0.68, 1990 = 0.80 -> 1987 = 0.728)
    expect(getDomainIndex('labor', 1987)).toBe(0.728);

    // Post-2025 extrapolation: hardware flat at 0.94; labor compounds at +2.2%/yr
    expect(getDomainIndex('hardware', 2030)).toBe(0.94);
    expect(getDomainIndex('labor', 2026)).toBe(Number((2.05 * 1.022).toFixed(4)));

    // Blended maintenance index = 0.60 * property + 0.40 * hardware
    expect(getBlendedMaintenanceIndex(1980)).toBe(
      Number((0.6 * 0.52 + 0.4 * 1.4).toFixed(4))
    );
  });

  it('2. computes deterministic nominal prices and Year-2000 back-projections in valuationSystem', () => {
    expect(cleanRoundPrice(14.6)).toBe(15);
    expect(cleanRoundPrice(63)).toBe(65);
    expect(cleanRoundPrice(638)).toBe(640);
    expect(cleanRoundPrice(1238)).toBe(1250);
    expect(cleanRoundPrice(14240)).toBe(14200);

    // Year 2000 identity
    expect(calculateNominalPrice(1100, 'hardware', 2000, { cleanRound: false })).toBe(1100);
    // Hardware scarcity in 1980 (1.40x) vs 2010 (0.88x)
    expect(calculateNominalPrice(1100, 'hardware', 1980, { cleanRound: false })).toBe(1540);
    expect(calculateNominalPrice(1100, 'hardware', 2010, { cleanRound: false })).toBe(968);

    // Back-projecting a post-2000 item (e.g. $2,200 in 2010 hardware = 0.88) -> $2,500 Year-2000 base
    expect(backProjectBaseCost2000(2200, 'hardware', 2010)).toBe(2500);
    expect(backProjectBaseCost2000(1000, 'internet', 1985)).toBe(0);

    const snap = getHistoricalEconomySnapshot(2000);
    expect(snap).toEqual({
      year: 2000,
      labor: 1,
      property: 1,
      hardware: 1,
      publishing: 1,
      utilities: 1,
      software: 1,
      internet: 1,
      maintenance: 1,
    });
  });

  it('3. separates OpEx, financing interest, and CapEx in classifications and monthly P&L', () => {
    expect(classifyTransaction('game_sales', 5000)).toBe('operating_revenue');
    expect(classifyTransaction('salaries', -4000)).toBe('operating_expense');
    expect(classifyTransaction('rent', -1200)).toBe('operating_expense');
    expect(classifyTransaction('utilities', -300)).toBe('operating_expense');
    expect(classifyTransaction('maintenance', -400)).toBe('operating_expense');
    expect(classifyTransaction('licenses', -200)).toBe('operating_expense');
    expect(classifyTransaction('interest', -150)).toBe('financing_expense');
    expect(classifyTransaction('construction', -2000)).toBe('capex');
    expect(classifyTransaction('furniture', -800)).toBe('capex');
    expect(classifyTransaction('furniture_sale', 480)).toBe('asset_disposal');
    expect(classifyTransaction('publisher_advance', 9000)).toBe('capital_or_financing');
    expect(classifyTransaction('advance_write_off', 0)).toBe('non_operating_income');

    const jan1 = createSimDate(1995, 1, 1);
    const feb1 = createSimDate(1995, 2, 1);
    let fin = createInitialFinance(100000, jan1);

    // Take a $10,000 loan -> Financing cash flow, $0 revenue, accrues $150 interest at month-end
    fin = takeStudioLoan(fin, jan1, 10000)!;
    // Build office & buy furniture (CapEx = $2,500) -> $0 immediate OpEx
    fin = recordTransaction(fin, jan1, 'construction', 'Office expansion', -1500);
    fin = recordTransaction(fin, jan1, 'furniture', 'Dev workstations', -1000);
    // Operating revenue & OpEx
    fin = recordTransaction(fin, jan1, 'game_sales', 'Game sales', 20000);
    fin = recordTransaction(fin, jan1, 'marketing', 'Magazine ads', -2000);

    // CapEx did not inflate totalExpenses
    expect(fin.totalExpenses).toBe(2000);
    expect(fin.totalRevenue).toBe(20000);

    const state = createNewGameState({
      companyName: 'Class Test',
      startYear: 1995,
      startingCapital: 100000,
    });
    const era = getEraForYear(1995);
    const closed = processMonthEndFinances(
      fin,
      1995,
      1,
      feb1,
      state.office,
      state.employees,
      era
    );

    const summary = closed.monthlyHistory[0];
    expect(summary.revenue).toBe(20000);
    expect(summary.capex).toBe(2500);
    expect(summary.capexConstruction).toBe(1500);
    expect(summary.capexFurniture).toBe(1000);
    expect(summary.interest).toBe(150);
    // Interest is separated from rentAndUpkeep
    expect(summary.rentAndUpkeep).toBe(
      summary.rent! + summary.utilities! + summary.maintenance! + summary.licenses!
    );
    expect(summary.ebitda).toBe(summary.revenue - summary.operatingExpenses!);
    // CapEx is NOT subtracted from netProfit; Interest IS subtracted once
    expect(summary.netProfit).toBe(summary.ebitda! - 150);
    // Interest entry in ledger uses 'interest' category
    expect(closed.ledger.some((e) => e.category === 'interest' && e.amount === -150)).toBe(true);
  });

  it('4. keeps CurrentMonthAccumulator exact past 400-tx ledger cap and prevents duplicate application', () => {
    const jan1 = createSimDate(1996, 1, 1);
    const feb1 = createSimDate(1996, 2, 1);
    let fin = createInitialFinance(500000, jan1);

    // Record 450 operating revenue transactions and 50 marketing expenses in one month (> 400 ledger cap)
    for (let i = 0; i < 450; i += 1) {
      fin = recordTransaction(fin, jan1, 'game_sales', `Unit batch ${i}`, 100);
    }
    for (let i = 0; i < 50; i += 1) {
      fin = recordTransaction(fin, jan1, 'marketing', `Ad click ${i}`, -20);
    }

    expect(fin.ledger.length).toBe(400);
    expect(fin.currentMonthAccumulator.operatingRevenue).toBe(45000);
    expect(fin.currentMonthAccumulator.marketing).toBe(1000);

    const state = createNewGameState({
      companyName: 'Volume Test',
      startYear: 1996,
      startingCapital: 500000,
    });
    const closed = processMonthEndFinances(
      fin,
      1996,
      1,
      feb1,
      state.office,
      state.employees,
      getEraForYear(1996),
      { waiveSalaries: true, waiveRent: true, waiveUpkeep: true }
    );

    expect(closed.monthlyHistory[0].revenue).toBe(45000);
    expect(closed.monthlyHistory[0].marketing).toBe(1000);
    expect(closed.monthlyHistory[0].netProfit).toBe(44000);
    // Accumulator rolled cleanly into February
    expect(closed.currentMonthAccumulator.year).toBe(1996);
    expect(closed.currentMonthAccumulator.month).toBe(2);
    expect(closed.currentMonthAccumulator.operatingRevenue).toBe(0);

    // Duplicate-prevention guard on accumulator apply/reverse
    let acc = createEmptyMonthAccumulator(1996, 2);
    const dupEntry: LedgerEntry = {
      id: 'tx_dup_1',
      day: 31,
      year: 1996,
      month: 2,
      category: 'marketing',
      description: 'Duplicate test',
      amount: -500,
      balanceAfter: 1000,
    };
    acc = applyEntryToMonthAccumulator(acc, dupEntry);
    acc = applyEntryToMonthAccumulator(acc, dupEntry);
    expect(acc.marketing).toBe(500);
    expect(summarizeMonthFromAccumulator(acc).marketing).toBe(500);

    acc = reverseEntryFromMonthAccumulator(acc, dupEntry);
    acc = reverseEntryFromMonthAccumulator(acc, dupEntry);
    expect(acc.marketing).toBe(0);
  });

  it('5. initializes facilityAsset at zero for new studios and legacy v1-v3 save migrations', () => {
    const fresh = createNewGameState({
      companyName: 'Zero Facility Co',
      startYear: 1990,
      startingCapital: 75000,
    });
    expect(fresh.finance.facilityAsset).toEqual({
      costBasis: 0,
      accumulatedDepreciation: 0,
      netBookValue: 0,
    });

    // Legacy save lacking facilityAsset and currentMonthAccumulator preserves SAVE_SCHEMA_VERSION = 3
    const legacyRaw = {
      ...fresh,
      version: 2,
      finance: {
        cash: fresh.finance.cash,
        debt: 0,
        totalRevenue: 0,
        totalExpenses: 0,
        ledger: fresh.finance.ledger,
        monthlyHistory: [],
        creditLimit: 50000,
        isBankrupt: false,
      },
    } as unknown as GameState;

    const migrated = migrateSaveState(legacyRaw);
    expect(migrated.version).toBe(SAVE_SCHEMA_VERSION);
    expect(SAVE_SCHEMA_VERSION).toBe(3);
    expect(migrated.finance.facilityAsset).toEqual({
      costBasis: 0,
      accumulatedDepreciation: 0,
      netBookValue: 0,
    });
    expect(migrated.finance.currentMonthAccumulator.year).toBe(1990);
    expect(migrated.finance.currentMonthAccumulator.month).toBe(1);
  });

  it('6 & 7. increases facilityAsset only on actual construction spending and never capitalizes maintenance', () => {
    let state = createNewGameState({
      companyName: 'Facility CapEx Co',
      startYear: 1994,
      startingCapital: 120000,
    });
    expect(state.finance.facilityAsset.costBasis).toBe(0);

    // Actual construction: build wall, door, floor paint, expand tile
    const wall = actionBuildStructure(state, 8, 8, 'wall');
    expect(wall.error).toBeUndefined();
    state = wall.state;

    const door = actionBuildStructure(state, 9, 8, 'door');
    expect(door.error).toBeUndefined();
    state = door.state;

    const floor = actionPaintFloor(state, 7, 8, 'carpet');
    expect(floor.error).toBeUndefined();
    state = floor.state;

    const expand = actionExpandTile(state, 4, 6);
    expect(expand.error).toBeUndefined();
    state = expand.state;

    const expectedConstructionCost =
      getStructureBuildPrice('wall', 1994) +
      getStructureBuildPrice('door', 1994) +
      getFloorMaterialPrice('carpet', 1994) +
      getExpansionTilePrice(1994);
    expect(state.finance.facilityAsset.costBasis).toBe(expectedConstructionCost);
    expect(state.finance.facilityAsset.netBookValue).toBe(expectedConstructionCost);
    expect(state.finance.currentMonthAccumulator.capexConstruction).toBe(expectedConstructionCost);

    // Buying furniture does NOT increase facilityAsset (tracked separately as capexFurniture)
    const furn = actionPlaceFurniture(state, 'potted_plant', 10, 8, 0);
    expect(furn.error).toBeUndefined();
    state = furn.state;
    expect(state.finance.facilityAsset.costBasis).toBe(expectedConstructionCost);
    expect(state.finance.currentMonthAccumulator.capexFurniture).toBeGreaterThan(0);

    // Maintenance, rent, and utilities never capitalize into facilityAsset
    const maintFin = recordTransaction(
      state.finance,
      state.date,
      'maintenance',
      'Routine HVAC & workstation tune-up',
      -650
    );
    const rentFin = recordTransaction(
      maintFin,
      state.date,
      'rent',
      'Monthly lease',
      -1200
    );
    expect(rentFin.facilityAsset.costBasis).toBe(expectedConstructionCost);
    expect(rentFin.facilityAsset.netBookValue).toBe(expectedConstructionCost);
    expect(rentFin.currentMonthAccumulator.maintenance).toBe(650);
    expect(rentFin.currentMonthAccumulator.capexConstruction).toBe(expectedConstructionCost);
  });

  it('8. enforces unlimitedMoney safeguards across construction undo/redo without bogus charges, refunds, or bankruptcy', () => {
    const base = createNewGameState({
      companyName: 'Undo Safeguard Co',
      startYear: 1995,
      startingCapital: 1000,
    });

    // Enable unlimitedMoney and set cash negative to confirm undo/redo never charges or trips bankruptcy
    let unlimitedState = devUpdateOverrides(
      {
        ...base,
        finance: {
          ...base.finance,
          cash: -80000,
          isBankrupt: false,
        },
      },
      { unlimitedMoney: true }
    );
    let history = createEmptyConstructionHistory();

    const builtWall = actionBuildStructure(unlimitedState, 8, 8, 'wall');
    expect(builtWall.error).toBeUndefined();
    history = recordConstructionChange(history, 'Free Wall', unlimitedState, builtWall.state);
    unlimitedState = builtWall.state;

    expect(unlimitedState.finance.cash).toBe(-80000);
    expect(unlimitedState.finance.facilityAsset.costBasis).toBe(0);

    // Disable unlimitedMoney and undo/redo the free build -> STILL must not refund or charge money
    let normalMode = devUpdateOverrides(unlimitedState, { unlimitedMoney: false });
    const cashBeforeUndo = normalMode.finance.cash;
    const undoFree = undoConstructionAction(normalMode, history);
    expect(undoFree.error).toBeUndefined();
    expect(undoFree.state.finance.cash).toBe(cashBeforeUndo);
    expect(undoFree.state.finance.facilityAsset.costBasis).toBe(0);

    const redoFree = redoConstructionAction(undoFree.state, undoFree.history);
    expect(redoFree.error).toBeUndefined();
    expect(redoFree.state.finance.cash).toBe(cashBeforeUndo);
    expect(redoFree.state.finance.facilityAsset.costBasis).toBe(0);

    // Normal paid construction, then toggle unlimitedMoney ON -> undo/redo reverses/reapplies cleanly without canAfford errors or bankruptcy
    let paidState = createNewGameState({
      companyName: 'Paid Undo Co',
      startYear: 1995,
      startingCapital: 500,
    });
    let paidHist = createEmptyConstructionHistory();
    const paidWall = actionBuildStructure(paidState, 8, 8, 'wall');
    expect(paidWall.error).toBeUndefined();
    paidHist = recordConstructionChange(paidHist, 'Paid Wall', paidState, paidWall.state);
    paidState = paidWall.state;
    const wallCost1995 = getStructureBuildPrice('wall', 1995);
    expect(paidState.finance.facilityAsset.costBasis).toBe(wallCost1995);

    // Drop cash to $0 and turn unlimitedMoney ON -> Redo must NOT fail with Insufficient funds or trigger isBankrupt
    const lowCashPaid = devUpdateOverrides(
      { ...paidState, finance: { ...paidState.finance, cash: -90000, isBankrupt: false } },
      { unlimitedMoney: true }
    );
    const undonePaid = undoConstructionAction(lowCashPaid, paidHist);
    expect(undonePaid.error).toBeUndefined();
    expect(undonePaid.state.finance.facilityAsset.costBasis).toBe(0);
    expect(undonePaid.state.finance.isBankrupt).toBe(false);

    const redonePaid = redoConstructionAction(undonePaid.state, undonePaid.history);
    expect(redonePaid.error).toBeUndefined();
    expect(redonePaid.state.finance.facilityAsset.costBasis).toBe(wallCost1995);
    expect(redonePaid.state.finance.isBankrupt).toBe(false);
  });

  it('9 & 10. clears publisher advance liability on window end with visible non-operating Advance Write-off and zero cash/revenue change', async () => {
    let state = createNewGameState({
      companyName: 'Publisher WriteOff Co',
      startYear: 2012,
      startingCapital: 60000,
      slotId: 'slot_stage1_writeoff_test',
    });

    const cashStart = state.finance.cash;
    const projRes = actionCreateProject(state, {
      title: 'Advance Test Title',
      primaryGenre: 'rpg',
      secondaryGenre: null,
      platformId: 'modern_pc',
      engineId: 'engine_basic_text',
      targetAudience: 'teens',
      selectedFeatures: ['feat_high_score'],
      budget: 5000,
      assignedTeamId: 'team_core',
      assignedEmployeeIds: state.employees.map((e) => e.id),
      retailPrice: 30,
      distributionChannel: 'digital_storefront', // $600 upfront
      publisherId: 'indie_label', // $9,000 advance
      startedDay: state.date.totalDays,
    });
    expect(projRes.error).toBeUndefined();
    state = projRes.state;

    // Kickoff advance increases cash and liability, NOT operating revenue
    expect(state.finance.cash).toBe(cashStart + 9000 - 6100);
    expect(state.finance.totalRevenue).toBe(0);
    expect(state.finance.publisherAdvanceLiability).toBe(9000);
    expect(state.finance.currentMonthAccumulator.operatingRevenue).toBe(0);

    // Fast-forward project to release
    const readyState: GameState = {
      ...state,
      projects: state.projects.map((p) => ({
        ...p,
        status: 'ready_to_release' as const,
      })),
    };
    const relRes = actionReleaseProject(readyState, readyState.projects[0].id);
    expect(relRes.error).toBeUndefined();
    state = relRes.state;
    expect(state.releasedGames[0].publisherAdvanceRemaining).toBe(9000);

    // Simulate final week of sales window with $4,200 remaining unrecouped advance
    const nearEndState: GameState = {
      ...state,
      releasedGames: state.releasedGames.map((g) => ({
        ...g,
        activeWeeksRemaining: 1,
        publisherAdvanceRemaining: 4200,
      })),
      finance: {
        ...state.finance,
        publisherAdvanceLiability: 4200,
      },
    };

    const weekRes = stepMarketWeekly(
      nearEndState.market,
      nearEndState.releasedGames,
      nearEndState.date,
      getEraForYear(nearEndState.date.year),
      nearEndState.company
    );
    expect(weekRes.advanceWriteOffs).toEqual([
      {
        gameId: nearEndState.releasedGames[0].id,
        title: 'Advance Test Title',
        amount: 4200,
      },
    ]);
    expect(weekRes.releasedGames[0].activeWeeksRemaining).toBe(0);
    expect(weekRes.releasedGames[0].publisherAdvanceRemaining).toBe(0);

    // Direct verification of recordPublisherAdvanceWriteOff invariants
    const cashBeforeWriteOff = nearEndState.finance.cash;
    const opRevBeforeWriteOff = nearEndState.finance.totalRevenue;
    const accRevBeforeWriteOff = nearEndState.finance.currentMonthAccumulator.operatingRevenue;

    const afterWriteOff = recordPublisherAdvanceWriteOff(
      nearEndState.finance,
      nearEndState.date,
      'Advance Test Title',
      4200
    );

    // Clears liability, adds visible "Advance Write-off", does not change cash or operating revenue
    expect(afterWriteOff.publisherAdvanceLiability).toBe(0);
    expect(afterWriteOff.cash).toBe(cashBeforeWriteOff);
    expect(afterWriteOff.totalRevenue).toBe(opRevBeforeWriteOff);
    expect(afterWriteOff.currentMonthAccumulator.operatingRevenue).toBe(accRevBeforeWriteOff);
    expect(afterWriteOff.currentMonthAccumulator.nonOperatingIncome).toBe(4200);
    expect(afterWriteOff.ledger[0].category).toBe('advance_write_off');
    expect(afterWriteOff.ledger[0].description).toContain('Advance Write-off');
    expect(afterWriteOff.ledger[0].amount).toBe(0);
    expect(afterWriteOff.ledger[0].nonCashAmount).toBe(4200);

    // Contributes to netProfit exactly once at month close (with $0 operating revenue impact)
    const closed = processMonthEndFinances(
      afterWriteOff,
      nearEndState.date.year,
      nearEndState.date.month,
      createSimDate(nearEndState.date.year, nearEndState.date.month + 1, 1),
      nearEndState.office,
      nearEndState.employees,
      getEraForYear(nearEndState.date.year),
      { waiveSalaries: true, waiveRent: true, waiveUpkeep: true }
    );
    const monthSummary = closed.monthlyHistory[closed.monthlyHistory.length - 1];
    expect(monthSummary.revenue).toBe(0);
    expect(monthSummary.nonOperatingIncome).toBe(4200);
    expect(monthSummary.netProfit).toBe(monthSummary.operatingProfit! + 4200);

    // End-to-end tickSimulationDay verification on final week day (2012-01-09 totalDays=11528 -> next=11529=1647*7)
    const dayBeforeNewWeek: GameState = {
      ...nearEndState,
      date: createSimDate(2012, 1, 9),
    };
    const tickRes = tickSimulationDay(dayBeforeNewWeek).state;
    expect(tickRes.releasedGames[0].publisherAdvanceRemaining).toBe(0);
    expect(tickRes.finance.publisherAdvanceLiability).toBe(0);
    expect(
      tickRes.finance.ledger.some(
        (e) =>
          e.category === 'advance_write_off' &&
          e.description.includes('Advance Write-off') &&
          e.amount === 0 &&
          e.nonCashAmount === 4200
      )
    ).toBe(true);

    // Verify IndexedDB persistence compatibility with SAVE_SCHEMA_VERSION = 3
    await saveGameToSlot('slot_stage1_writeoff_test', tickRes);
    const reloaded = await loadGameFromSlot('slot_stage1_writeoff_test');
    expect(reloaded).not.toBeNull();
    expect(reloaded!.version).toBe(SAVE_SCHEMA_VERSION);
    expect(reloaded!.finance.facilityAsset).toEqual(tickRes.finance.facilityAsset);
    expect(reloaded!.finance.currentMonthAccumulator.nonOperatingIncome).toBe(
      tickRes.finance.currentMonthAccumulator.nonOperatingIncome
    );
    await deleteSaveSlot('slot_stage1_writeoff_test');
  });
});
