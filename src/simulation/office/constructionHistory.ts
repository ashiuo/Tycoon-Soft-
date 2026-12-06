import {
  Employee,
  FinancialState,
  GameState,
  LedgerEntry,
  OfficeGrid,
  RoomType,
} from '../../types';
import {
  applyEntryToMonthAccumulator,
  canAfford,
  createEmptyMonthAccumulator,
  createInitialFacilityAsset,
  isOperatingRevenueEntry,
  isRecordedExpenseEntry,
  reverseEntryFromMonthAccumulator,
  updateFacilityAssetForEntry,
} from '../economy/financeSystem';
import { syncEmployeeDeskAssignments } from '../employees/employeeSystem';

export const MAX_CONSTRUCTION_HISTORY = 40;

export interface DeskAssignmentSnapshot {
  assignedDeskId: string | null;
  assignedRoomType: RoomType | null;
}

export interface ConstructionHistoryEntry {
  id: string;
  label: string;
  beforeOffice: OfficeGrid;
  afterOffice: OfficeGrid;
  beforeDeskAssignments: Record<string, DeskAssignmentSnapshot>;
  afterDeskAssignments: Record<string, DeskAssignmentSnapshot>;
  ledgerEntry: LedgerEntry | null;
}

export interface ConstructionHistoryState {
  undoStack: ConstructionHistoryEntry[];
  redoStack: ConstructionHistoryEntry[];
}

let historySeq = 0;

export function createEmptyConstructionHistory(): ConstructionHistoryState {
  return {
    undoStack: [],
    redoStack: [],
  };
}

export function cloneOfficeGrid(office: OfficeGrid): OfficeGrid {
  return {
    width: office.width,
    height: office.height,
    expansionLevel: office.expansionLevel,
    tiles: office.tiles.map((row) => row.map((t) => ({ ...t }))),
    furniture: office.furniture.map((f) => ({ ...f })),
    inventory: (office.inventory ?? []).map((i) => ({ ...i })),
    rooms: (office.rooms ?? []).map((r) => ({
      ...r,
      tiles: r.tiles.map((c) => ({ ...c })),
    })),
  };
}

function captureDeskAssignments(
  employees: Employee[]
): Record<string, DeskAssignmentSnapshot> {
  const map: Record<string, DeskAssignmentSnapshot> = {};
  for (const emp of employees) {
    map[emp.id] = {
      assignedDeskId: emp.assignedDeskId,
      assignedRoomType: emp.assignedRoomType,
    };
  }
  return map;
}

function restoreEmployeesFromSnapshot(
  employees: Employee[],
  office: OfficeGrid,
  assignments: Record<string, DeskAssignmentSnapshot>
): { employees: Employee[]; office: OfficeGrid } {
  const furnIds = new Set(office.furniture.map((f) => f.id));
  const patchedEmployees = employees.map((emp) => {
    const snap = assignments[emp.id];
    if (!snap) return emp;
    const validDesk =
      snap.assignedDeskId && furnIds.has(snap.assignedDeskId)
        ? snap.assignedDeskId
        : null;
    const desk = validDesk ? office.furniture.find((f) => f.id === validDesk) : null;
    const roomType = desk
      ? office.tiles[desk.y]?.[desk.x]?.roomType ?? 'unassigned'
      : null;
    return {
      ...emp,
      assignedDeskId: validDesk,
      assignedRoomType: roomType,
    };
  });

  // Ensure furniture.assignedEmployeeId mirrors employee.assignedDeskId cleanly
  const deskToEmp = new Map<string, string>();
  for (const emp of patchedEmployees) {
    if (emp.assignedDeskId) {
      deskToEmp.set(emp.assignedDeskId, emp.id);
    }
  }

  const syncedOffice: OfficeGrid = {
    ...office,
    furniture: office.furniture.map((f) => ({
      ...f,
      assignedEmployeeId: deskToEmp.get(f.id) ?? null,
    })),
  };

  return syncEmployeeDeskAssignments(patchedEmployees, syncedOffice);
}

function findAddedLedgerEntry(
  beforeFinance: FinancialState,
  afterFinance: FinancialState
): LedgerEntry | null {
  const beforeIds = new Set(beforeFinance.ledger.map((e) => e.id));
  const added = afterFinance.ledger.find((e) => !beforeIds.has(e.id));
  return added ? { ...added } : null;
}

function reverseLedgerEntry(
  finance: FinancialState,
  entry: LedgerEntry | null,
  unlimitedMoney = false
): FinancialState {
  if (!entry) return finance;

  const idx = finance.ledger.findIndex((e) => e.id === entry.id);
  const delta = -entry.amount;
  const nextCash = finance.cash + delta;

  const nextLedger =
    idx >= 0
      ? finance.ledger
          .filter((e) => e.id !== entry.id)
          .map((e, i) => (i < idx ? { ...e, balanceAfter: e.balanceAfter + delta } : e))
      : finance.ledger;

  let nextRevenue = finance.totalRevenue;
  let nextExpenses = finance.totalExpenses;
  if (isOperatingRevenueEntry(entry.category, entry.amount)) {
    nextRevenue = Math.max(0, nextRevenue - entry.amount);
  } else if (isRecordedExpenseEntry(entry.category, entry.amount)) {
    nextExpenses = Math.max(0, nextExpenses - Math.abs(entry.amount));
  }

  const facilityAsset = updateFacilityAssetForEntry(
    finance.facilityAsset ?? createInitialFacilityAsset(),
    entry,
    true
  );
  const currentMonthAccumulator = reverseEntryFromMonthAccumulator(
    finance.currentMonthAccumulator ?? createEmptyMonthAccumulator(entry.year, entry.month),
    entry
  );

  return {
    ...finance,
    cash: nextCash,
    totalRevenue: nextRevenue,
    totalExpenses: nextExpenses,
    ledger: nextLedger,
    facilityAsset,
    currentMonthAccumulator,
    isBankrupt: unlimitedMoney ? false : nextCash < -finance.creditLimit,
  };
}

function reapplyLedgerEntry(
  finance: FinancialState,
  entry: LedgerEntry | null,
  unlimitedMoney = false
): FinancialState {
  if (!entry) return finance;

  // Guard strictly against duplicating an existing financial transaction
  if (finance.ledger.some((e) => e.id === entry.id)) {
    return finance;
  }

  const nextCash = finance.cash + entry.amount;
  const restoredEntry: LedgerEntry = {
    ...entry,
    balanceAfter: nextCash,
  };

  let nextRevenue = finance.totalRevenue;
  let nextExpenses = finance.totalExpenses;
  if (isOperatingRevenueEntry(entry.category, entry.amount)) {
    nextRevenue += entry.amount;
  } else if (isRecordedExpenseEntry(entry.category, entry.amount)) {
    nextExpenses += Math.abs(entry.amount);
  }

  const facilityAsset = updateFacilityAssetForEntry(
    finance.facilityAsset ?? createInitialFacilityAsset(),
    entry,
    false
  );
  const currentMonthAccumulator = applyEntryToMonthAccumulator(
    finance.currentMonthAccumulator ?? createEmptyMonthAccumulator(entry.year, entry.month),
    restoredEntry
  );

  return {
    ...finance,
    cash: nextCash,
    totalRevenue: nextRevenue,
    totalExpenses: nextExpenses,
    ledger: [restoredEntry, ...finance.ledger].slice(0, 400),
    facilityAsset,
    currentMonthAccumulator,
    isBankrupt: unlimitedMoney ? false : nextCash < -finance.creditLimit,
  };
}

/**
 * Records a committed construction change in undo history.
 * Clears redo stack on new action and ignores no-op / failed transitions.
 */
export function recordConstructionChange(
  history: ConstructionHistoryState,
  label: string,
  prevState: GameState,
  nextState: GameState
): ConstructionHistoryState {
  // Failed or no-op changes must not create history entries
  if (prevState === nextState || prevState.office === nextState.office) {
    return history;
  }

  historySeq += 1;
  const entry: ConstructionHistoryEntry = {
    id: `hist_${historySeq}`,
    label,
    beforeOffice: cloneOfficeGrid(prevState.office),
    afterOffice: cloneOfficeGrid(nextState.office),
    beforeDeskAssignments: captureDeskAssignments(prevState.employees),
    afterDeskAssignments: captureDeskAssignments(nextState.employees),
    ledgerEntry: findAddedLedgerEntry(prevState.finance, nextState.finance),
  };

  const nextUndo = [...history.undoStack, entry].slice(-MAX_CONSTRUCTION_HISTORY);
  return {
    undoStack: nextUndo,
    redoStack: [],
  };
}

export function undoConstructionAction(
  state: GameState,
  history: ConstructionHistoryState
): {
  state: GameState;
  history: ConstructionHistoryState;
  undoneLabel?: string;
  error?: string;
} {
  if (history.undoStack.length === 0) {
    return { state, history, error: 'Nothing to undo' };
  }

  const entry = history.undoStack[history.undoStack.length - 1];
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);

  // If undoing a refund (positive transaction), ensure company can cover cash deduction
  if (entry.ledgerEntry && entry.ledgerEntry.amount > 0) {
    if (!canAfford(state.finance, entry.ledgerEntry.amount, unlimited)) {
      return {
        state,
        history,
        error: `Need $${entry.ledgerEntry.amount.toLocaleString()} cash to undo "${entry.label}"`,
      };
    }
  }

  const restoredOffice = cloneOfficeGrid(entry.beforeOffice);
  const synced = restoreEmployeesFromSnapshot(
    state.employees,
    restoredOffice,
    entry.beforeDeskAssignments
  );
  const finance = reverseLedgerEntry(state.finance, entry.ledgerEntry, unlimited);

  const nextState: GameState = {
    ...state,
    office: synced.office,
    employees: synced.employees,
    finance,
  };

  return {
    state: nextState,
    history: {
      undoStack: history.undoStack.slice(0, -1),
      redoStack: [...history.redoStack, entry].slice(-MAX_CONSTRUCTION_HISTORY),
    },
    undoneLabel: entry.label,
  };
}

export function redoConstructionAction(
  state: GameState,
  history: ConstructionHistoryState
): {
  state: GameState;
  history: ConstructionHistoryState;
  redoneLabel?: string;
  error?: string;
} {
  if (history.redoStack.length === 0) {
    return { state, history, error: 'Nothing to redo' };
  }

  const entry = history.redoStack[history.redoStack.length - 1];
  const unlimited = Boolean(state.devOverrides?.unlimitedMoney);

  if (entry.ledgerEntry && entry.ledgerEntry.amount < 0) {
    const required = Math.abs(entry.ledgerEntry.amount);
    if (!canAfford(state.finance, required, unlimited)) {
      return {
        state,
        history,
        error: `Insufficient funds ($${required.toLocaleString()} required to redo "${entry.label}")`,
      };
    }
  }

  const restoredOffice = cloneOfficeGrid(entry.afterOffice);
  const synced = restoreEmployeesFromSnapshot(
    state.employees,
    restoredOffice,
    entry.afterDeskAssignments
  );
  const finance = reapplyLedgerEntry(state.finance, entry.ledgerEntry, unlimited);

  const nextState: GameState = {
    ...state,
    office: synced.office,
    employees: synced.employees,
    finance,
  };

  return {
    state: nextState,
    history: {
      undoStack: [...history.undoStack, entry].slice(-MAX_CONSTRUCTION_HISTORY),
      redoStack: history.redoStack.slice(0, -1),
    },
    redoneLabel: entry.label,
  };
}
