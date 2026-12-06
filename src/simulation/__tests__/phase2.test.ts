import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { FLOOR_CATALOG, FURNITURE_CATALOG, WALL_CATALOG } from '../../data/furniture';
import { deleteSaveSlot, loadGameFromSlot, migrateSaveState, saveGameToSlot } from '../../save/indexedDb';
import { GameState, SAVE_SCHEMA_VERSION } from '../../types';
import {
  getFurnitureMonthlyUpkeep,
  getFurnitureResaleValue,
} from '../economy/catalogPricing';
import { calculateMonthlyOperatingEstimate } from '../economy/financeSystem';
import {
  actionApplyFloorToRoom,
  actionApplyWallMaterialToRoom,
  actionBuildWalledRoom,
  actionCreateRoomZone,
  actionDeleteRoom,
  actionExpandTile,
  actionMoveFurniture,
  actionPaintFloor,
  actionPlaceFurniture,
  actionResizeRoom,
  actionResizeRoomFromRect,
  actionRetrieveFurniture,
  actionSellFurniture,
  actionSellInventoryFurniture,
  actionSetWallMaterial,
  actionStoreFurniture,
  actionUpdateRoom,
  createNewGameState,
  tickSimulationDay,
} from '../engine/gameEngine';
import {
  getAvailableFloors,
  getAvailableFurniture,
  getAvailableWallMaterials,
  getEraForYear,
} from '../history/eraSystem';
import {
  MAX_CONSTRUCTION_HISTORY,
  createEmptyConstructionHistory,
  recordConstructionChange,
  redoConstructionAction,
  undoConstructionAction,
} from '../office/constructionHistory';
import { computeRoomQuality, deriveRoomsFromTiles, getCatalogItem } from '../office/gridSystem';

describe('Phase 2 — Furniture Inventory, Room Construction, Materials & Undo/Redo', () => {
  describe('Persistent Furniture Inventory', () => {
    it('stores placed furniture with no refund, removes monthly upkeep, clears assignment, and preserves ID', () => {
      const base = createNewGameState({
        companyName: 'Inventory Studio',
        startYear: 1995,
        startingCapital: 120000,
      });

      const era = getEraForYear(base.date.year);
      const serverPlace = actionPlaceFurniture(base, 'server_rack', 6, 8, 0);
      expect(serverPlace.error).toBeUndefined();
      const placedServer =
        serverPlace.state.office.furniture[serverPlace.state.office.furniture.length - 1];
      const serverUpkeep = getFurnitureMonthlyUpkeep('server_rack', base.date.year);

      const upkeepBefore = calculateMonthlyOperatingEstimate(
        serverPlace.state.office,
        serverPlace.state.employees,
        era,
        undefined,
        base.date.year
      ).upkeep;
      const cashBeforeStore = serverPlace.state.finance.cash;
      const ledgerBeforeStore = serverPlace.state.finance.ledger.length;

      // Also verify storing an assigned employee desk clears/reassigns cleanly
      const assignedEmp = serverPlace.state.employees.find((e) => e.assignedDeskId !== null)!;
      const originalDeskId = assignedEmp.assignedDeskId!;

      const storedServer = actionStoreFurniture(serverPlace.state, placedServer.id);
      expect(storedServer.error).toBeUndefined();
      expect(storedServer.state.finance.cash).toBe(cashBeforeStore);
      expect(storedServer.state.finance.ledger.length).toBe(ledgerBeforeStore);
      expect(storedServer.state.office.furniture.some((f) => f.id === placedServer.id)).toBe(false);
      expect(storedServer.state.office.inventory.some((i) => i.id === placedServer.id)).toBe(true);
      expect(
        calculateMonthlyOperatingEstimate(
          storedServer.state.office,
          storedServer.state.employees,
          era,
          undefined,
          base.date.year
        ).upkeep
      ).toBe(upkeepBefore - serverUpkeep);

      const storedDeskRes = actionStoreFurniture(storedServer.state, originalDeskId);
      expect(storedDeskRes.error).toBeUndefined();
      const storedDesk = storedDeskRes.state.office.inventory.find((i) => i.id === originalDeskId);
      expect(storedDesk).toBeDefined();
      expect(storedDeskRes.state.employees.some((e) => e.assignedDeskId === originalDeskId)).toBe(
        false
      );
    });

    it('retrieves stored furniture at $0 cost with original ID and keeps item on invalid placement', () => {
      const base = createNewGameState({
        companyName: 'Retrieve Works',
        startYear: 1995,
        startingCapital: 100000,
      });

      const placed = actionPlaceFurniture(base, 'coffee_machine', 6, 8, 0);
      expect(placed.error).toBeUndefined();
      const targetId = placed.state.office.furniture[placed.state.office.furniture.length - 1].id;

      const stored = actionStoreFurniture(placed.state, targetId);
      expect(stored.error).toBeUndefined();
      const cashAfterStore = stored.state.finance.cash;
      const ledgerAfterStore = stored.state.finance.ledger.length;

      // Attempt invalid retrieval onto perimeter wall (5,4) -> item must remain in inventory
      const failedRetrieve = actionRetrieveFurniture(stored.state, targetId, 5, 4, 0);
      expect(failedRetrieve.error).toBeDefined();
      expect(failedRetrieve.state.office.inventory.some((i) => i.id === targetId)).toBe(true);
      expect(failedRetrieve.state.office.furniture.some((f) => f.id === targetId)).toBe(false);

      // Valid retrieval back onto floor (8, 8)
      const okRetrieve = actionRetrieveFurniture(stored.state, targetId, 8, 8, 1);
      expect(okRetrieve.error).toBeUndefined();
      expect(okRetrieve.state.finance.cash).toBe(cashAfterStore);
      expect(okRetrieve.state.finance.ledger.length).toBe(ledgerAfterStore);
      expect(okRetrieve.state.office.inventory.some((i) => i.id === targetId)).toBe(false);

      const activeMatches = okRetrieve.state.office.furniture.filter((f) => f.id === targetId);
      expect(activeMatches.length).toBe(1);
      expect(activeMatches[0].x).toBe(8);
      expect(activeMatches[0].y).toBe(8);
      expect(activeMatches[0].direction).toBe(1);
    });

    it('applies exact 60% resale refund once for both placed and stored furniture', () => {
      const base = createNewGameState({
        companyName: 'Resale Corp',
        startYear: 1998,
        startingCapital: 150000,
      });

      const p1 = actionPlaceFurniture(base, 'qa_rig', 6, 8, 0);
      const p2 = actionPlaceFurniture(p1.state, 'qa_rig', 8, 8, 0);
      expect(p1.error).toBeUndefined();
      expect(p2.error).toBeUndefined();

      const expectedRefund = getFurnitureResaleValue('qa_rig', base.date.year);

      const placedId = p2.state.office.furniture[p2.state.office.furniture.length - 2].id;
      const toStoreId = p2.state.office.furniture[p2.state.office.furniture.length - 1].id;

      // Sell placed item (asset disposal increases cash without inflating operating revenue)
      const cashBeforeSellPlaced = p2.state.finance.cash;
      const revBeforeSellPlaced = p2.state.finance.totalRevenue;
      const soldPlaced = actionSellFurniture(p2.state, placedId);
      expect(soldPlaced.finance.cash).toBe(cashBeforeSellPlaced + expectedRefund);
      expect(soldPlaced.finance.totalRevenue).toBe(revBeforeSellPlaced);
      expect(soldPlaced.finance.ledger[0].category).toBe('furniture_sale');
      expect(soldPlaced.finance.ledger[0].amount).toBe(expectedRefund);

      // Store second item then sell from inventory
      const stored = actionStoreFurniture(soldPlaced, toStoreId);
      expect(stored.error).toBeUndefined();

      const cashBeforeSellStored = stored.state.finance.cash;
      const revBeforeSellStored = stored.state.finance.totalRevenue;
      const ledgerLenBefore = stored.state.finance.ledger.length;

      const soldStored = actionSellInventoryFurniture(stored.state, toStoreId);
      expect(soldStored.error).toBeUndefined();
      expect(soldStored.state.finance.cash).toBe(cashBeforeSellStored + expectedRefund);
      expect(soldStored.state.finance.totalRevenue).toBe(revBeforeSellStored);
      expect(soldStored.state.finance.ledger.length).toBe(ledgerLenBefore + 1);
      expect(soldStored.state.finance.ledger[0].category).toBe('furniture_sale');
      expect(soldStored.state.office.inventory.some((i) => i.id === toStoreId)).toBe(false);
    });

    it('persists furniture inventory across IndexedDB save/load and syncs ID sequences', async () => {
      const base = createNewGameState({
        companyName: 'Persist Inventory Co',
        startYear: 2002,
        startingCapital: 120000,
        slotId: 'phase2_inv_slot',
      });

      const placed = actionPlaceFurniture(base, 'sound_booth', 6, 8, 0);
      expect(placed.error).toBeUndefined();
      const storedItem = placed.state.office.furniture[placed.state.office.furniture.length - 1];
      const stored = actionStoreFurniture(placed.state, storedItem.id);
      expect(stored.error).toBeUndefined();

      const patchedHighId = {
        ...stored.state,
        office: {
          ...stored.state.office,
          inventory: stored.state.office.inventory.map((i) =>
            i.id === storedItem.id ? { ...i, id: 'furn_950' } : i
          ),
        },
      };

      await saveGameToSlot('phase2_inv_slot', patchedHighId);
      const reloaded = await loadGameFromSlot('phase2_inv_slot');
      expect(reloaded).not.toBeNull();
      expect(reloaded!.office.inventory.some((i) => i.id === 'furn_950')).toBe(true);

      // Newly placed item after reload must get ID > 950 (no collision with stored inventory ID)
      const nextPlaced = actionPlaceFurniture(reloaded!, 'potted_plant', 8, 8, 0);
      expect(nextPlaced.error).toBeUndefined();
      const newFurn =
        nextPlaced.state.office.furniture[nextPlaced.state.office.furniture.length - 1];
      expect(Number(newFurn.id.replace('furn_', ''))).toBeGreaterThan(950);

      await deleteSaveSlot('phase2_inv_slot');
    });
  });

  describe('Room Construction, Validation, Editing & Materials', () => {
    it('creates room zones and walled rooms, rejects invalid bounds/overlaps/furniture splits', () => {
      const base = createNewGameState({
        companyName: 'Architects Inc',
        startYear: 1995,
        startingCapital: 160000,
      });

      // Clear starter programming room zone safely without deleting starter furniture or walls
      const progRoom = base.office.rooms.find((r) => r.roomType === 'programming')!;
      const starterFurnCount = base.office.furniture.length;
      const cleared = actionDeleteRoom(base, progRoom.id);
      expect(cleared.office.rooms.some((r) => r.id === progRoom.id)).toBe(false);
      expect(cleared.office.furniture.length).toBe(starterFurnCount);

      // Reject too-small zone (1x3 < 4 tiles)
      const tooSmall = actionCreateRoomZone(cleared, 6, 5, 6, 7, 'graphics', 'Tiny Art');
      expect(tooSmall.error).toBeDefined();

      // Reject outside/unowned bounds (x=3 is outside starter x=5..16)
      const outside = actionCreateRoomZone(cleared, 3, 5, 6, 7, 'graphics', 'Out Of Bounds');
      expect(outside.error).toBeDefined();

      // Reject walled room overlapping rest lounge room
      const overlapWalled = actionBuildWalledRoom(
        cleared,
        11,
        5,
        15,
        9,
        'sound',
        'Overlap Audio'
      );
      expect(overlapWalled.error).toBeDefined();

      // Place a 2x1 meeting table at (7,8) and try a zone cutting across (7,8) only -> must reject straddling furniture
      const withTable = actionPlaceFurniture(cleared, 'meeting_table', 7, 8, 0);
      expect(withTable.error).toBeUndefined();
      const splitRes = actionCreateRoomZone(
        withTable.state,
        6,
        7,
        7,
        9,
        'meeting',
        'Split Room'
      );
      expect(splitRes.error).toMatch(/straddle/i);

      // Build valid walled room in open zone (6..10, 5..9) -> interior (7..9, 6..8), clear existing starter furniture out first
      let openState = cleared;
      for (const f of [...openState.office.furniture]) {
        if (f.x <= 11) {
          openState = actionStoreFurniture(openState, f.id).state;
        }
      }
      const cashBeforeBuild = openState.finance.cash;
      const built = actionBuildWalledRoom(
        openState,
        6,
        5,
        10,
        9,
        'sound',
        'Studio A Acoustics',
        'wood_panel'
      );
      expect(built.error).toBeUndefined();
      expect(built.roomId).toBeDefined();
      expect(built.state.finance.cash).toBeLessThan(cashBeforeBuild);

      const createdRoom = built.state.office.rooms.find((r) => r.id === built.roomId)!;
      expect(createdRoom.roomType).toBe('sound');
      expect(createdRoom.name).toBe('Studio A Acoustics');
      expect(createdRoom.tiles.length).toBe(3 * 3); // interior of 5x5 rectangle

      // Perimeter must contain walls and at least one door connecting to studio floor
      let wallCount = 0;
      let doorCount = 0;
      for (let x = 6; x <= 10; x += 1) {
        for (let y = 5; y <= 9; y += 1) {
          if (x === 6 || x === 10 || y === 5 || y === 9) {
            const tile = built.state.office.tiles[y][x];
            if (tile.structure === 'wall') wallCount += 1;
            if (tile.structure === 'door') doorCount += 1;
          }
        }
      }
      expect(wallCount).toBeGreaterThanOrEqual(12);
      expect(doorCount).toBeGreaterThanOrEqual(1);
    });

    it('resizes, renames, retypes, and applies era materials cleanly while updating room quality', () => {
      const base = createNewGameState({
        companyName: 'Remodel Works',
        startYear: 2005,
        startingCapital: 200000,
      });

      // Clear starter programming room and create a fresh programming zone at (6..9, 5..8)
      const starterProg = base.office.rooms.find((r) => r.roomType === 'programming')!;
      let state = actionDeleteRoom(base, starterProg.id);

      const zone = actionCreateRoomZone(state, 6, 5, 9, 8, 'programming', 'Core Bay');
      expect(zone.error).toBeUndefined();
      state = zone.state;
      const roomId = zone.roomId!;

      // Expand room rectangle to (6..11, 5..9) preserving starter desks
      const resized = actionResizeRoomFromRect(state, roomId, 6, 5, 11, 9);
      expect(resized.error).toBeUndefined();
      state = resized.state;
      const updatedRoom = state.office.rooms.find((r) => r.id === roomId)!;
      expect(updatedRoom.tiles.length).toBe(6 * 5);

      // Rename & retype room -> employees at desks in that room update assignedRoomType
      const retyped = actionUpdateRoom(state, roomId, {
        name: 'Engine Lab',
        roomType: 'research',
      });
      expect(retyped.error).toBeUndefined();
      state = retyped.state;
      expect(state.office.rooms.find((r) => r.id === roomId)?.name).toBe('Engine Lab');
      expect(state.employees.some((e) => e.assignedRoomType === 'research')).toBe(true);

      // Apply premium floor & glass wall finish to room and verify quality reflection
      const qualityBefore = computeRoomQuality(state.office, 'research').qualityScore;
      const floored = actionApplyFloorToRoom(state, roomId, 'premium_parquet');
      expect(floored.error).toBeUndefined();
      state = floored.state;

      const walled = actionApplyWallMaterialToRoom(state, roomId, 'glass_partition');
      expect(walled.error).toBeUndefined();
      state = walled.state;

      const qualityAfter = computeRoomQuality(state.office, 'research').qualityScore;
      expect(qualityAfter).toBeGreaterThanOrEqual(qualityBefore);

      // Verify disconnected tile layout is rejected cleanly
      const disconnected = actionResizeRoom(state, roomId, [
        { x: 6, y: 5 },
        { x: 7, y: 5 },
        { x: 10, y: 10 },
        { x: 11, y: 10 },
      ]);
      expect(disconnected.error).toMatch(/connected/i);
    });

    it('gates floors, wall materials, and expanded furniture by starting year and migrates v1/v2 saves to v3', () => {
      const floors1980 = getAvailableFloors(1980).map((f) => f.type);
      const floors2015 = getAvailableFloors(2015).map((f) => f.type);
      expect(floors1980).toContain('linoleum');
      expect(floors1980).not.toContain('glass_tile');
      expect(floors2015).toContain('glass_tile');

      const walls1980 = getAvailableWallMaterials(1980).map((w) => w.type);
      const walls2015 = getAvailableWallMaterials(2015).map((w) => w.type);
      expect(walls1980).toContain('drywall');
      expect(walls1980).not.toContain('glass_partition');
      expect(walls2015).toContain('glass_partition');

      const furn1980 = getAvailableFurniture(1980).map((f) => f.type);
      const furn2010 = getAvailableFurniture(2010).map((f) => f.type);
      expect(furn1980).toContain('filing_cabinet');
      expect(furn1980).not.toContain('mocap_rig');
      expect(furn2010).toContain('mocap_rig');

      expect(FLOOR_CATALOG.length).toBeGreaterThanOrEqual(10);
      expect(WALL_CATALOG.length).toBe(5);
      expect(FURNITURE_CATALOG.length).toBeGreaterThanOrEqual(22);

      // Migrate legacy v2 save lacking inventory, rooms array, and tile wallMaterial/roomId
      const modern = createNewGameState({
        companyName: 'Legacy Migrate V2',
        startYear: 1994,
        startingCapital: 80000,
      });

      const legacyV2Raw = {
        ...modern,
        version: 2,
        office: {
          width: modern.office.width,
          height: modern.office.height,
          expansionLevel: modern.office.expansionLevel,
          furniture: modern.office.furniture,
          tiles: modern.office.tiles.map((row) =>
            row.map((t) => {
              const { wallMaterial: _wm, roomId: _rid, ...rest } = t;
              return rest;
            })
          ),
        },
      };

      const migrated = migrateSaveState(legacyV2Raw as unknown as GameState);
      expect(migrated.version).toBe(SAVE_SCHEMA_VERSION);
      expect(SAVE_SCHEMA_VERSION).toBe(3);
      expect(Array.isArray(migrated.office.inventory)).toBe(true);
      expect(migrated.office.inventory.length).toBe(0);
      expect(migrated.office.rooms.length).toBeGreaterThanOrEqual(2);
      expect(migrated.office.tiles[4][5].wallMaterial).toBe('drywall');

      // Ensure deriveRoomsFromTiles produces stable rooms
      const derived = deriveRoomsFromTiles(modern.office.tiles);
      expect(derived.rooms.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Bounded Construction Undo / Redo', () => {
    it('reverses and reapplies furniture, room, material, and expansion changes without duplicating ledger entries', () => {
      const base = createNewGameState({
        companyName: 'Undoable Studios',
        startYear: 1998,
        startingCapital: 160000,
      });

      let state = base;
      let history = createEmptyConstructionHistory();

      const apply = (
        label: string,
        fn: (s: typeof state) => { state: typeof state; error?: string }
      ) => {
        const res = fn(state);
        if (!res.error && res.state !== state) {
          history = recordConstructionChange(history, label, state, res.state);
          state = res.state;
        }
        return res;
      };

      const startCash = state.finance.cash;
      const startExpenses = state.finance.totalExpenses;
      const startLedgerLen = state.finance.ledger.length;

      // 1. Place furniture
      const placeRes = apply('Place Server Rack', (s) =>
        actionPlaceFurniture(s, 'server_rack', 6, 8, 0)
      );
      expect(placeRes.error).toBeUndefined();
      const placedId = state.office.furniture[state.office.furniture.length - 1].id;

      // 2. Move furniture
      const moveRes = apply('Move Server Rack', (s) =>
        actionMoveFurniture(s, placedId, 8, 8, 2)
      );
      expect(moveRes.error).toBeUndefined();

      // 3. Paint floor
      const floorRes = apply('Paint Carpet', (s) => actionPaintFloor(s, 8, 8, 'carpet'));
      expect(floorRes.error).toBeUndefined();

      // 4. Set wall finish
      const wallRes = apply('Brick Wall', (s) => actionSetWallMaterial(s, 5, 5, 'brick'));
      expect(wallRes.error).toBeUndefined();

      // 5. Expand floor tile (4, 6) adjacent to starter x=5
      const expandRes = apply('Expand Floor', (s) => actionExpandTile(s, 4, 6));
      expect(expandRes.error).toBeUndefined();

      // Failed action must NOT add history entry
      const histCountBeforeFail = history.undoStack.length;
      const failRes = apply('Invalid Wall Place', (s) =>
        actionPlaceFurniture(s, 'coffee_machine', 5, 4, 0)
      );
      expect(failRes.error).toBeDefined();
      expect(history.undoStack.length).toBe(histCountBeforeFail);

      const finalAfterBuildCash = state.finance.cash;
      const finalAfterBuildExpenses = state.finance.totalExpenses;
      const finalAfterBuildLedgerLen = state.finance.ledger.length;
      expect(history.undoStack.length).toBe(5);

      // Undo all 5 steps back to initial baseline
      for (let i = 0; i < 5; i += 1) {
        const u = undoConstructionAction(state, history);
        expect(u.error).toBeUndefined();
        state = u.state;
        history = u.history;
      }

      expect(state.finance.cash).toBe(startCash);
      expect(state.finance.totalExpenses).toBe(startExpenses);
      expect(state.finance.ledger.length).toBe(startLedgerLen);
      expect(state.office.furniture.some((f) => f.id === placedId)).toBe(false);
      expect(state.office.tiles[6][4].isOwned).toBe(false);

      // Redo all 5 steps forward and ensure NO duplicate ledger rows
      for (let i = 0; i < 5; i += 1) {
        const r = redoConstructionAction(state, history);
        expect(r.error).toBeUndefined();
        state = r.state;
        history = r.history;
      }

      expect(state.finance.cash).toBe(finalAfterBuildCash);
      expect(state.finance.totalExpenses).toBe(finalAfterBuildExpenses);
      expect(state.finance.ledger.length).toBe(finalAfterBuildLedgerLen);
      expect(state.office.tiles[6][4].isOwned).toBe(true);
      expect(state.office.tiles[5][5].wallMaterial).toBe('brick');

      const restoredFurn = state.office.furniture.find((f) => f.id === placedId);
      expect(restoredFurn?.x).toBe(8);
      expect(restoredFurn?.y).toBe(8);
      expect(restoredFurn?.direction).toBe(2);

      // Undo 1 step, run a simulation day, then commit a new build -> redo stack must clear
      const u1 = undoConstructionAction(state, history);
      state = u1.state;
      history = u1.history;
      expect(history.redoStack.length).toBe(1);

      state = tickSimulationDay(state).state;

      const afterTickBuild = actionPlaceFurniture(state, 'potted_plant', 10, 8, 0);
      expect(afterTickBuild.error).toBeUndefined();
      history = recordConstructionChange(history, 'Place Plant', state, afterTickBuild.state);
      state = afterTickBuild.state;
      expect(history.redoStack.length).toBe(0);
    });

    it('preserves desk assignments across store/undo/redo and enforces bounded stack limit', () => {
      const base = createNewGameState({
        companyName: 'Bounded Undo Co',
        startYear: 1995,
        startingCapital: 250000,
      });

      let state = base;
      let history = createEmptyConstructionHistory();

      // Store an employee's assigned desk, undo, and verify employee assignment & furniture ID return
      const assignedEmp = state.employees.find((e) => e.assignedDeskId !== null)!;
      const deskId = assignedEmp.assignedDeskId!;
      const stored = actionStoreFurniture(state, deskId);
      expect(stored.error).toBeUndefined();
      history = recordConstructionChange(history, 'Store Desk', state, stored.state);
      state = stored.state;

      expect(state.employees.find((e) => e.id === assignedEmp.id)?.assignedDeskId).not.toBe(
        deskId
      );

      const undone = undoConstructionAction(state, history);
      expect(undone.error).toBeUndefined();
      state = undone.state;
      history = undone.history;
      expect(state.office.furniture.some((f) => f.id === deskId)).toBe(true);
      expect(state.employees.find((e) => e.id === assignedEmp.id)?.assignedDeskId).toBe(deskId);

      // Push > MAX_CONSTRUCTION_HISTORY actions and verify stack stays bounded
      for (let i = 0; i < MAX_CONSTRUCTION_HISTORY + 10; i += 1) {
        const floorType = i % 2 === 0 ? 'carpet' : 'wood';
        const painted = actionPaintFloor(state, 6, 8, floorType);
        expect(painted.error).toBeUndefined();
        history = recordConstructionChange(history, `Paint ${i}`, state, painted.state);
        state = painted.state;
      }
      expect(history.undoStack.length).toBe(MAX_CONSTRUCTION_HISTORY);
    });
  });
});
