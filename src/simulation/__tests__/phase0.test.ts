import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  deleteSaveSlot,
  loadGameFromSlot,
  migrateSaveState,
  saveGameToSlot,
} from '../../save/indexedDb';
import {
  actionCreateProject,
  actionHireCandidate,
  actionPlaceFurniture,
  actionRepayLoan,
  actionTakeLoan,
  createNewGameState,
  tickSimulationDay,
} from '../engine/gameEngine';

describe('Phase 0 — Save Reliability, ID Uniqueness & Finance Consistency', () => {
  it('synchronizes entity ID sequences on IndexedDB load so post-reload IDs never collide', async () => {
    const base = createNewGameState({
      companyName: 'Reload Safety Studio',
      startYear: 1990,
      startingCapital: 120000,
      slotId: 'phase0_id_sync_slot',
    });

    // Inject high-numbered IDs simulating a long-running studio loaded after a browser refresh
    const highFurniture = {
      ...base.office.furniture[0],
      id: 'furn_420',
      x: 6,
      y: 8,
      assignedEmployeeId: null,
    };
    const highEmp = {
      ...base.employees[0],
      id: 'emp_350',
      assignedDeskId: null,
    };
    const highRelease = {
      id: 'proj_190',
      title: 'Historic Release',
      primaryGenre: 'rpg' as const,
      secondaryGenre: null,
      platformId: 'ibm_dos',
      engineId: 'engine_basic_text',
      targetAudience: 'teens' as const,
      selectedFeatures: ['feat_high_score'],
      releaseDay: base.date.totalDays - 20,
      releaseYear: 1990,
      releaseMonth: 1,
      developmentCost: 5000,
      marketingCost: 0,
      retailPrice: 40,
      distributionChannel: 'self_physical' as const,
      publisherId: 'self' as const,
      publisherAdvance: 0,
      qualityScore: 72,
      reviewScore: 7.4,
      reviews: [],
      hypeAtLaunch: 20,
      unitsSold: 1200,
      totalRevenue: 48000,
      weeklySalesHistory: [600, 600],
      activeWeeksRemaining: 0,
      reputationDelta: 2.5,
    };
    const highTx = {
      ...base.finance.ledger[0],
      id: 'tx_3600_880',
    };
    const highEvt = {
      ...base.market.events[0],
      id: 'evt_3600_270',
    };

    const hydratedState = {
      ...base,
      office: {
        ...base.office,
        furniture: [...base.office.furniture, highFurniture],
      },
      employees: [...base.employees, highEmp],
      releasedGames: [highRelease],
      finance: {
        ...base.finance,
        ledger: [...base.finance.ledger, highTx],
      },
      market: {
        ...base.market,
        events: [...base.market.events, highEvt],
      },
    };

    await saveGameToSlot('phase0_id_sync_slot', hydratedState);
    const reloaded = await loadGameFromSlot('phase0_id_sync_slot');
    expect(reloaded).not.toBeNull();

    // Subsequent creations must advance strictly past loaded high-water IDs
    const afterFurn = actionPlaceFurniture(reloaded!, 'potted_plant', 8, 8, 0);
    expect(afterFurn.error).toBeUndefined();
    const placedFurn = afterFurn.state.office.furniture[afterFurn.state.office.furniture.length - 1];
    expect(Number(placedFurn.id.replace('furn_', ''))).toBeGreaterThan(420);

    const afterHire = actionHireCandidate(afterFurn.state, afterFurn.state.candidates[0]);
    expect(afterHire.error).toBeUndefined();
    const hiredEmp = afterHire.state.employees[afterHire.state.employees.length - 1];
    expect(Number(hiredEmp.id.replace('emp_', ''))).toBeGreaterThan(350);

    const afterProj = actionCreateProject(afterHire.state, {
      title: 'Post-Reload Sequel',
      primaryGenre: 'action',
      secondaryGenre: null,
      platformId: 'ibm_dos',
      engineId: 'engine_basic_text',
      targetAudience: 'everyone',
      selectedFeatures: ['feat_high_score'],
      budget: 4000,
      assignedTeamId: 'team_core',
      assignedEmployeeIds: [],
      retailPrice: 40,
      startedDay: afterHire.state.date.totalDays,
    });
    expect(afterProj.error).toBeUndefined();
    expect(Number(afterProj.state.projects[0].id.replace('proj_', ''))).toBeGreaterThan(190);

    const afterLoan = actionTakeLoan(afterProj.state, 5000);
    expect(afterLoan.error).toBeUndefined();
    const latestTx = afterLoan.state.finance.ledger[0];
    const txSeqNum = Number(latestTx.id.split('_').pop());
    expect(txSeqNum).toBeGreaterThan(880);

    // Advance 7 days to trigger a weekly market tick & ensure event IDs stay unique
    let stepped = afterLoan.state;
    for (let i = 0; i < 7; i += 1) {
      stepped = tickSimulationDay(stepped).state;
    }
    const evtIds = stepped.market.events.map((e) => e.id);
    expect(new Set(evtIds).size).toBe(evtIds.length);

    await deleteSaveSlot('phase0_id_sync_slot');
  });

  it('normalizes missing optional collections defensively during save migration', () => {
    const base = createNewGameState({
      companyName: 'Defensive Migration Co',
      startYear: 1992,
      startingCapital: 70000,
    });

    const partialRaw = {
      ...base,
      version: 1,
      research: {
        unlockedTechIds: ['tech_sprite_blitting'],
        activeResearch: {
          techId: 'tech_chiptune_synth',
          pointsCompleted: 10,
          pointsRequired: 30,
        },
        availableEngines: [
          {
            ...base.research.availableEngines[0],
            version: undefined,
          },
        ],
      },
      finance: {
        ...base.finance,
        ledger: undefined as unknown as typeof base.finance.ledger,
        monthlyHistory: undefined as unknown as typeof base.finance.monthlyHistory,
      },
      market: {
        ...base.market,
        events: undefined as unknown as typeof base.market.events,
      },
    };

    const migrated = migrateSaveState(partialRaw);
    expect(migrated.research.activeResearch?.assignedTeamId).toBeNull();
    expect(migrated.research.availableEngines[0].version).toBe(1);
    expect(Array.isArray(migrated.finance.ledger)).toBe(true);
    expect(Array.isArray(migrated.finance.monthlyHistory)).toBe(true);
    expect(Array.isArray(migrated.market.events)).toBe(true);
  });

  it('allows repaying small credit balances even when cash is under $5,000', () => {
    const base = createNewGameState({
      companyName: 'Small Debt Studio',
      startYear: 1988,
      startingCapital: 2000,
    });

    const borrowed = actionTakeLoan(base, 2500);
    expect(borrowed.error).toBeUndefined();
    expect(borrowed.state.finance.cash).toBe(4500);
    expect(borrowed.state.finance.debt).toBe(2500);

    const repaid = actionRepayLoan(
      borrowed.state,
      Math.min(10000, borrowed.state.finance.debt)
    );
    expect(repaid.error).toBeUndefined();
    expect(repaid.state.finance.debt).toBe(0);
    expect(repaid.state.finance.cash).toBe(2000);
  });

  it('guards GameWorkspace autosave interval and FinancePanel debt repayment UI against regressions', () => {
    const workspaceSrc = readFileSync(resolve(process.cwd(), 'src/screens/GameWorkspace.tsx'), 'utf8');
    expect(workspaceSrc).toContain('gameStateRef.current = gameState');
    expect(workspaceSrc).not.toMatch(/saveGameToSlot\(gameState\.slotId,\s*gameState\)/);

    const financeSrc = readFileSync(
      resolve(process.cwd(), 'src/components/panels/FinancePanel.tsx'),
      'utf8'
    );
    expect(financeSrc).not.toContain('gameState.finance.cash < 5000');
  });
});
