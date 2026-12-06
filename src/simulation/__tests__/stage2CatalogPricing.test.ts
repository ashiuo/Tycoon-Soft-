import { describe, expect, it } from 'vitest';
import { ECONOMY_ANCHOR_YEAR } from '../../data/economyIndex';
import { FLOOR_CATALOG, FURNITURE_CATALOG, WALL_CATALOG } from '../../data/furniture';
import { calculateFurnitureResaleValue } from '../../data/pricingConfig';
import {
  getExpansionTileBaseCost2000,
  getExpansionTilePrice,
  getFloorBaseCost2000,
  getFloorMaterialPrice,
  getFurnitureBaseCost2000,
  getFurnitureBaseUpkeep2000,
  getFurnitureMonthlyUpkeep,
  getFurniturePrice,
  getFurnitureResaleValue,
  getStructureBuildBaseCost2000,
  getStructureBuildPrice,
  getWallMaterialBaseCost2000,
  getWallMaterialPrice,
} from '../economy/catalogPricing';
import {
  calculateMonthlyOperatingEstimate,
  processMonthEndFinances,
} from '../economy/financeSystem';
import {
  backProjectBaseCost2000,
  cleanRoundPrice,
} from '../economy/valuationSystem';
import {
  actionApplyFloorToRoom,
  actionApplyWallMaterialToRoom,
  actionBuildStructure,
  actionBuildWalledRoom,
  actionDeleteRoom,
  actionExpandTile,
  actionPaintFloor,
  actionPlaceFurniture,
  actionSellFurniture,
  actionSellInventoryFurniture,
  actionSetWallMaterial,
  actionStoreFurniture,
  createNewGameState,
} from '../engine/gameEngine';
import { getEraForYear } from '../history/eraSystem';
import {
  createEmptyConstructionHistory,
  recordConstructionChange,
  redoConstructionAction,
  undoConstructionAction,
} from '../office/constructionHistory';
import { previewWalledRoom } from '../office/gridSystem';
import { createSimDate } from '../time/clock';

describe('Stage 2 — Catalog & Construction Price Calibration', () => {
  it('1 & 2. derives Year-2000 base anchors from launch-year prices and honors Year-2000 anchor identity', () => {
    for (const item of FURNITURE_CATALOG) {
      const expectedBase2000 = backProjectBaseCost2000(
        item.cost,
        item.priceDomain,
        item.availableYear
      );
      expect(getFurnitureBaseCost2000(item.type)).toBe(expectedBase2000);
      expect(getFurniturePrice(item.type, ECONOMY_ANCHOR_YEAR)).toBe(
        cleanRoundPrice(expectedBase2000)
      );
    }

    for (const floor of FLOOR_CATALOG) {
      const base2000 = getFloorBaseCost2000(floor.type);
      expect(base2000).toBe(
        backProjectBaseCost2000(floor.cost, 'property', floor.availableYear)
      );
      expect(getFloorMaterialPrice(floor.type, ECONOMY_ANCHOR_YEAR)).toBe(
        cleanRoundPrice(base2000)
      );
    }

    for (const wall of WALL_CATALOG) {
      const base2000 = getWallMaterialBaseCost2000(wall.type);
      expect(base2000).toBe(
        backProjectBaseCost2000(wall.cost, 'property', wall.availableYear)
      );
      expect(getWallMaterialPrice(wall.type, ECONOMY_ANCHOR_YEAR)).toBe(
        cleanRoundPrice(base2000)
      );
    }

    expect(getStructureBuildPrice('wall', ECONOMY_ANCHOR_YEAR)).toBe(
      cleanRoundPrice(getStructureBuildBaseCost2000('wall'))
    );
    expect(getStructureBuildPrice('door', ECONOMY_ANCHOR_YEAR)).toBe(
      cleanRoundPrice(getStructureBuildBaseCost2000('door'))
    );
    expect(getStructureBuildPrice('window', ECONOMY_ANCHOR_YEAR)).toBe(
      cleanRoundPrice(getStructureBuildBaseCost2000('window'))
    );
    expect(getStructureBuildPrice('none', ECONOMY_ANCHOR_YEAR)).toBe(0);
    expect(getExpansionTilePrice(ECONOMY_ANCHOR_YEAR)).toBe(
      cleanRoundPrice(getExpansionTileBaseCost2000())
    );
  });

  it('3, 4 & 5. scales hardware vs property domains distinctly across years without mutating catalogs or double-inflating', () => {
    const devDeskSnapshot = { ...FURNITURE_CATALOG.find((f) => f.type === 'dev_desk')! };
    const plantSnapshot = { ...FURNITURE_CATALOG.find((f) => f.type === 'potted_plant')! };
    const carpetSnapshot = { ...FLOOR_CATALOG.find((f) => f.type === 'carpet')! };
    const drywallSnapshot = { ...WALL_CATALOG.find((w) => w.type === 'drywall')! };

    // Hardware electronics (dev_desk) were pricier in 1980 than 2000/2025
    const desk1980 = getFurniturePrice('dev_desk', 1980);
    const desk2000 = getFurniturePrice('dev_desk', 2000);
    const desk2025 = getFurniturePrice('dev_desk', 2025);
    expect(desk1980).toBe(800);
    expect(desk1980).toBeGreaterThan(desk2000);
    expect(desk2000).toBeGreaterThanOrEqual(desk2025);

    // Property/construction & non-electronic decor scale upward from 1980 -> 2000 -> 2025 -> 2030
    expect(getFurniturePrice('potted_plant', 1980)).toBe(240);
    expect(getFurniturePrice('potted_plant', 2025)).toBeGreaterThan(
      getFurniturePrice('potted_plant', 2000)
    );
    expect(getStructureBuildPrice('wall', 1980)).toBe(120);
    expect(getStructureBuildPrice('wall', 2025)).toBeGreaterThan(
      getStructureBuildPrice('wall', 2000)
    );
    expect(getStructureBuildPrice('wall', 2030)).toBeGreaterThan(
      getStructureBuildPrice('wall', 2025)
    );
    expect(getFloorMaterialPrice('carpet', 1980)).toBe(40);
    expect(getFloorMaterialPrice('carpet', 2025)).toBeGreaterThan(
      getFloorMaterialPrice('carpet', 2000)
    );
    expect(getWallMaterialPrice('drywall', 1980)).toBe(15);
    expect(getWallMaterialPrice('drywall', 2025)).toBeGreaterThan(
      getWallMaterialPrice('drywall', 2000)
    );

    // Deterministic rounding & idempotency (repeated queries across years never compound)
    for (const y of [1980, 1995, 2000, 2015, 2025, 2030]) {
      expect(getFurniturePrice('dev_desk', y)).toBe(getFurniturePrice('dev_desk', y));
      expect(getStructureBuildPrice('door', y)).toBe(getStructureBuildPrice('door', y));
    }
    // Calling 2025 -> 2000 -> 1980 -> 2025 gives identical price
    const first2025 = getFurniturePrice('exec_desk', 2025);
    getFurniturePrice('exec_desk', 2000);
    getFurniturePrice('exec_desk', 1980);
    expect(getFurniturePrice('exec_desk', 2025)).toBe(first2025);

    // Shared catalog objects remain untouched & unlock years preserved
    expect(FURNITURE_CATALOG.find((f) => f.type === 'dev_desk')).toEqual(devDeskSnapshot);
    expect(FURNITURE_CATALOG.find((f) => f.type === 'potted_plant')).toEqual(plantSnapshot);
    expect(FLOOR_CATALOG.find((f) => f.type === 'carpet')).toEqual(carpetSnapshot);
    expect(WALL_CATALOG.find((w) => w.type === 'drywall')).toEqual(drywallSnapshot);
  });

  it('6. enforces $0 monthly upkeep on all 9 static decor items across all years and generates $0 maintenance charges', () => {
    const decorItems = FURNITURE_CATALOG.filter((item) => item.category === 'decor');
    expect(decorItems.map((d) => d.type).sort()).toEqual([
      'bookshelf',
      'ergo_chair',
      'filing_cabinet',
      'floor_lamp',
      'game_poster',
      'potted_plant',
      'studio_banner',
      'trophy_case',
      'whiteboard_wall',
    ]);

    for (const item of decorItems) {
      expect(item.monthlyUpkeep).toBe(0);
      expect(getFurnitureBaseUpkeep2000(item.type)).toBe(0);
      for (const year of [1980, 1995, 2000, 2015, 2025, 2030]) {
        expect(getFurnitureMonthlyUpkeep(item.type, year)).toBe(0);
      }
      // Purchase price and 60% resale still apply normally
      expect(getFurniturePrice(item.type, 2020)).toBeGreaterThan(0);
      expect(getFurnitureResaleValue(item.type, 2020)).toBe(
        calculateFurnitureResaleValue(getFurniturePrice(item.type, 2020))
      );
    }

    // Office containing only decor furniture incurs $0 upkeep and $0 maintenance ledger entry
    const base = createNewGameState({
      companyName: 'Decor Zero Upkeep Studio',
      startYear: 2015,
      startingCapital: 120000,
    });
    const decorOnlyOffice = {
      ...base.office,
      furniture: decorItems.map((d, idx) => ({
        id: `decor_${idx}`,
        type: d.type,
        x: 6 + (idx % 4),
        y: 6 + Math.floor(idx / 4),
        direction: 0 as const,
        assignedEmployeeId: null,
      })),
    };
    const era = getEraForYear(2015);
    const est = calculateMonthlyOperatingEstimate(
      decorOnlyOffice,
      base.employees,
      era,
      undefined,
      2015
    );
    expect(est.upkeep).toBe(0);

    const closed = processMonthEndFinances(
      base.finance,
      2015,
      1,
      createSimDate(2015, 2, 1),
      decorOnlyOffice,
      base.employees,
      era
    );
    expect(closed.monthlyHistory[0].maintenance).toBe(0);
    expect(closed.ledger.some((e) => e.category === 'maintenance')).toBe(false);
  });

  it('7. keeps powered equipment and workstations on the maintenance index rather than era.operatingCostMultiplier', () => {
    const poweredItems = FURNITURE_CATALOG.filter((item) => item.category !== 'decor');
    expect(poweredItems.length).toBe(22);

    for (const item of poweredItems) {
      expect(item.monthlyUpkeep).toBeGreaterThan(0);
      expect(getFurnitureBaseUpkeep2000(item.type)).toBeGreaterThan(0);
      expect(getFurnitureMonthlyUpkeep(item.type, 2025)).toBeGreaterThan(
        getFurnitureMonthlyUpkeep(item.type, 1980)
      );
    }

    // Verify 1995 vs 1998 within the same era_1990 (same era multiplier, different maintenance index)
    const server1990 = getFurnitureMonthlyUpkeep('server_rack', 1990);
    const server1999 = getFurnitureMonthlyUpkeep('server_rack', 1999);
    expect(server1999).toBeGreaterThan(server1990);

    const base = createNewGameState({
      companyName: 'Powered Upkeep Co',
      startYear: 1999,
      startingCapital: 120000,
    });
    const era1990 = getEraForYear(1999);
    const est = calculateMonthlyOperatingEstimate(
      base.office,
      base.employees,
      era1990,
      undefined,
      1999
    );
    const expectedUpkeep = base.office.furniture.reduce(
      (sum, f) => sum + getFurnitureMonthlyUpkeep(f.type, 1999),
      0
    );
    expect(est.upkeep).toBe(expectedUpkeep);
  });

  it('8 & 9. keeps floor, wall, structure, expansion, furniture, and walled-room preview prices identical to charged amounts', () => {
    const state2022 = createNewGameState({
      companyName: 'Exact Preview Studio',
      startYear: 2022,
      startingCapital: 400000,
    });
    const year = state2022.date.year;

    // Furniture purchase & resale (placed + inventory) match catalogPricing helpers
    const plantPrice = getFurniturePrice('potted_plant', year);
    const placedPlant = actionPlaceFurniture(state2022, 'potted_plant', 8, 8, 0);
    expect(placedPlant.error).toBeUndefined();
    expect(placedPlant.state.finance.cash).toBe(state2022.finance.cash - plantPrice);
    expect(placedPlant.state.finance.ledger[0].amount).toBe(-plantPrice);

    const plantId =
      placedPlant.state.office.furniture[placedPlant.state.office.furniture.length - 1].id;
    const expectedPlantResale = getFurnitureResaleValue('potted_plant', year);
    const soldPlaced = actionSellFurniture(placedPlant.state, plantId);
    expect(soldPlaced.finance.cash).toBe(placedPlant.state.finance.cash + expectedPlantResale);

    const placedDesk = actionPlaceFurniture(soldPlaced, 'dev_desk', 8, 8, 0);
    expect(placedDesk.error).toBeUndefined();
    const deskId =
      placedDesk.state.office.furniture[placedDesk.state.office.furniture.length - 1].id;
    const storedDesk = actionStoreFurniture(placedDesk.state, deskId);
    expect(storedDesk.error).toBeUndefined();
    const soldStored = actionSellInventoryFurniture(storedDesk.state, deskId);
    expect(soldStored.error).toBeUndefined();
    expect(soldStored.state.finance.cash).toBe(
      storedDesk.state.finance.cash + getFurnitureResaleValue('dev_desk', year)
    );

    // Single floor paint & room-wide floor apply match getFloorMaterialPrice * changed tiles
    const floorTilePrice = getFloorMaterialPrice('terrazzo', year);
    const painted = actionPaintFloor(soldStored.state, 8, 8, 'terrazzo');
    expect(painted.error).toBeUndefined();
    expect(painted.state.finance.cash).toBe(soldStored.state.finance.cash - floorTilePrice);

    const progRoom = painted.state.office.rooms.find((r) => r.roomType === 'programming')!;
    const roomFloorRes = actionApplyFloorToRoom(painted.state, progRoom.id, 'acoustic_panel_floor');
    expect(roomFloorRes.error).toBeUndefined();
    expect(roomFloorRes.state.finance.cash).toBe(
      painted.state.finance.cash -
        progRoom.tiles.length * getFloorMaterialPrice('acoustic_panel_floor', year)
    );

    // Single wall finish & room-wide wall finish match getWallMaterialPrice
    const wallMatPrice = getWallMaterialPrice('glass_partition', year);
    const wallPainted = actionSetWallMaterial(roomFloorRes.state, 5, 5, 'glass_partition');
    expect(wallPainted.error).toBeUndefined();
    expect(wallPainted.state.finance.cash).toBe(roomFloorRes.state.finance.cash - wallMatPrice);

    const roomWallRes = actionApplyWallMaterialToRoom(wallPainted.state, progRoom.id, 'brick');
    expect(roomWallRes.error).toBeUndefined();
    expect(
      Math.abs(roomWallRes.state.finance.ledger[0].amount) % getWallMaterialPrice('brick', year)
    ).toBe(0);

    // Structure & expansion match helpers
    const wallBuild = actionBuildStructure(roomWallRes.state, 8, 8, 'wall');
    expect(wallBuild.error).toBeUndefined();
    expect(wallBuild.state.finance.cash).toBe(
      roomWallRes.state.finance.cash - getStructureBuildPrice('wall', year)
    );

    const expandRes = actionExpandTile(wallBuild.state, 4, 6);
    expect(expandRes.error).toBeUndefined();
    expect(expandRes.state.finance.cash).toBe(
      wallBuild.state.finance.cash - getExpansionTilePrice(year)
    );

    // Walled room drag preview cost equals actual charge in actionBuildWalledRoom
    let cleanState = createNewGameState({
      companyName: 'Walled Preview Test',
      startYear: 2022,
      startingCapital: 400000,
    });
    const oldProg = cleanState.office.rooms.find((r) => r.roomType === 'programming')!;
    cleanState = actionDeleteRoom(cleanState, oldProg.id);
    for (const f of [...cleanState.office.furniture]) {
      if (f.x <= 11) {
        cleanState = actionStoreFurniture(cleanState, f.id).state;
      }
    }

    const preview = previewWalledRoom(cleanState.office, 6, 5, 10, 9, cleanState.date.year);
    expect(preview.valid).toBe(true);
    expect(preview.totalCost).toBeGreaterThan(
      // Ensure 2022 calibrated cost exceeds 1980 baseline cost
      previewWalledRoom(cleanState.office, 6, 5, 10, 9, 1980).totalCost
    );

    const built = actionBuildWalledRoom(
      cleanState,
      6,
      5,
      10,
      9,
      'sound',
      'Calibrated Booth',
      'drywall'
    );
    expect(built.error).toBeUndefined();
    expect(cleanState.finance.cash - built.state.finance.cash).toBe(preview.totalCost);
    expect(built.state.finance.facilityAsset.costBasis).toBe(preview.totalCost);
  });

  it('10 & 11. preserves $0 demolition without inventing salvage and prevents money creation on demolish/undo/redo', () => {
    let state = createNewGameState({
      companyName: 'Demolition Integrity Co',
      startYear: 2018,
      startingCapital: 250000,
    });
    let history = createEmptyConstructionHistory();

    const apply = (
      label: string,
      fn: (s: typeof state) => { state: typeof state; error?: string }
    ) => {
      const res = fn(state);
      expect(res.error).toBeUndefined();
      history = recordConstructionChange(history, label, state, res.state);
      state = res.state;
    };

    const wallCost = getStructureBuildPrice('wall', 2018);
    const doorCost = getStructureBuildPrice('door', 2018);
    const startCash = state.finance.cash;
    const startLedgerLen = state.finance.ledger.length;

    apply('Build Wall', (s) => actionBuildStructure(s, 8, 8, 'wall'));
    apply('Build Door', (s) => actionBuildStructure(s, 9, 8, 'door'));
    expect(state.finance.cash).toBe(startCash - wallCost - doorCost);
    expect(state.finance.facilityAsset.costBasis).toBe(wallCost + doorCost);
    expect(state.finance.totalRevenue).toBe(0);

    // Clear Structure ('none') removes the wall/door cleanly with $0 salvage refund (no undocumented salvage)
    const cashBeforeDemolish = state.finance.cash;
    const ledgerLenBeforeDemolish = state.finance.ledger.length;
    apply('Clear Wall', (s) => actionBuildStructure(s, 8, 8, 'none'));
    expect(state.office.tiles[8][8].structure).toBe('none');
    expect(state.finance.cash).toBe(cashBeforeDemolish);
    expect(state.finance.ledger.length).toBe(ledgerLenBeforeDemolish);
    expect(state.finance.totalRevenue).toBe(0);
    expect(state.finance.facilityAsset.costBasis).toBe(wallCost + doorCost);

    // Repeated undo / redo across demolition and construction never creates money or duplicates ledger rows
    for (let cycle = 0; cycle < 3; cycle += 1) {
      const uDemolish = undoConstructionAction(state, history);
      expect(uDemolish.error).toBeUndefined();
      state = uDemolish.state;
      history = uDemolish.history;
      expect(state.office.tiles[8][8].structure).toBe('wall');
      expect(state.finance.cash).toBe(cashBeforeDemolish);

      const uDoor = undoConstructionAction(state, history);
      const uWall = undoConstructionAction(uDoor.state, uDoor.history);
      state = uWall.state;
      history = uWall.history;
      expect(state.finance.cash).toBe(startCash);
      expect(state.finance.facilityAsset.costBasis).toBe(0);
      expect(state.finance.ledger.length).toBe(startLedgerLen);

      const rWall = redoConstructionAction(state, history);
      const rDoor = redoConstructionAction(rWall.state, rWall.history);
      const rDemolish = redoConstructionAction(rDoor.state, rDoor.history);
      state = rDemolish.state;
      history = rDemolish.history;
      expect(state.office.tiles[8][8].structure).toBe('none');
      expect(state.finance.cash).toBe(cashBeforeDemolish);
      expect(state.finance.facilityAsset.costBasis).toBe(wallCost + doorCost);
      expect(state.finance.ledger.length).toBe(ledgerLenBeforeDemolish);
    }
  });
});
