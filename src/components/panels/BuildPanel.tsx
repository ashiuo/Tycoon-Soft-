import React, { useState } from 'react';
import { ArchiveRestore, Expand, Redo2, RotateCw, Trash2, Undo2 } from 'lucide-react';
import { BuildToolMode } from '../../canvas/OfficeCanvas';
import { ROOM_TYPES_CLEAN } from '../../data/furniture';
import {
  getExpansionTilePrice,
  getFloorMaterialPrice,
  getFurnitureMonthlyUpkeep,
  getFurniturePrice,
  getFurnitureResaleValue,
  getStructureBuildPrice,
  getWallMaterialPrice,
} from '../../simulation/economy/catalogPricing';
import {
  getAvailableFloors,
  getAvailableFurniture,
  getAvailableWallMaterials,
} from '../../simulation/history/eraSystem';
import { computeRoomQuality, getCatalogItem } from '../../simulation/office/gridSystem';
import {
  Direction,
  FloorType,
  GameState,
  RoomType,
  WallMaterialType,
} from '../../types';

interface BuildPanelProps {
  gameState: GameState;
  tool: BuildToolMode;
  rotation: Direction;
  showRoomOverlay: boolean;
  canUndo: boolean;
  canRedo: boolean;
  nextUndoLabel?: string;
  nextRedoLabel?: string;
  onSelectTool: (tool: BuildToolMode) => void;
  onRotate: () => void;
  onToggleRoomOverlay: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSellInventoryItem: (inventoryItemId: string) => void;
  onUpdateRoom: (roomId: string, updates: { name?: string; roomType?: RoomType }) => void;
  onDeleteRoom: (roomId: string) => void;
  onApplyRoomFloor: (roomId: string, floor: FloorType) => void;
  onApplyRoomWallMaterial: (roomId: string, wallMaterial: WallMaterialType) => void;
}

type BuildTab = 'furniture' | 'inventory' | 'rooms' | 'structure' | 'materials';
type FurnitureCategory = 'all' | 'workstation' | 'facility' | 'decor';
type RoomToolMode = 'draw_room' | 'build_walled_room' | 'room';

export const BuildPanel: React.FC<BuildPanelProps> = ({
  gameState,
  tool,
  rotation,
  showRoomOverlay,
  canUndo,
  canRedo,
  nextUndoLabel,
  nextRedoLabel,
  onSelectTool,
  onRotate,
  onToggleRoomOverlay,
  onUndo,
  onRedo,
  onSellInventoryItem,
  onUpdateRoom,
  onDeleteRoom,
  onApplyRoomFloor,
  onApplyRoomWallMaterial,
}) => {
  const [tab, setTab] = useState<BuildTab>('furniture');
  const [furnCategory, setFurnCategory] = useState<FurnitureCategory>('all');
  const [roomMode, setRoomMode] = useState<RoomToolMode>('draw_room');
  const [walledRoomMaterial, setWalledRoomMaterial] = useState<WallMaterialType>('drywall');

  const simYear = gameState.date.year;
  const unlimitedMoney = Boolean(gameState.devOverrides?.unlimitedMoney);
  const bypassEra = Boolean(gameState.devOverrides?.bypassEraUnlocks);
  const furnitureList = getAvailableFurniture(simYear, bypassEra).filter(
    (item) => furnCategory === 'all' || item.category === furnCategory
  );
  const floorList = getAvailableFloors(simYear, bypassEra);
  const wallList = getAvailableWallMaterials(simYear, bypassEra);
  const inventory = gameState.office.inventory ?? [];
  const rooms = gameState.office.rooms ?? [];
  const wallBuildCost = getStructureBuildPrice('wall', simYear);
  const doorBuildCost = getStructureBuildPrice('door', simYear);
  const windowBuildCost = getStructureBuildPrice('window', simYear);
  const expansionTileCost = getExpansionTilePrice(simYear);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-[#0f141c] p-1 rounded border border-[#242e3f] max-w-full overflow-x-auto">
          {(
            [
              { id: 'furniture', label: 'Furniture' },
              {
                id: 'inventory',
                label: inventory.length > 0 ? `Inventory (${inventory.length})` : 'Inventory',
              },
              { id: 'rooms', label: 'Rooms' },
              { id: 'structure', label: 'Structure' },
              { id: 'materials', label: 'Materials' },
            ] as Array<{ id: BuildTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-2.5 sm:px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title={nextUndoLabel ? `Undo: ${nextUndoLabel}` : 'Nothing to undo'}
            className="px-2.5 py-1.5 min-h-[34px] text-xs bg-[#0f141c] border border-[#2a3447] hover:border-slate-500 disabled:opacity-40 disabled:cursor-not-allowed rounded text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5 shrink-0" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title={nextRedoLabel ? `Redo: ${nextRedoLabel}` : 'Nothing to redo'}
            className="px-2.5 py-1.5 min-h-[34px] text-xs bg-[#0f141c] border border-[#2a3447] hover:border-slate-500 disabled:opacity-40 disabled:cursor-not-allowed rounded text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5 shrink-0" />
            <span>Redo</span>
          </button>
          <button
            type="button"
            onClick={onRotate}
            className="px-2.5 py-1.5 min-h-[34px] text-xs bg-[#0f141c] border border-[#2a3447] hover:border-slate-500 rounded text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 shrink-0" />
            <span>{rotation * 90}°</span>
          </button>
          <button
            type="button"
            onClick={onToggleRoomOverlay}
            className={`px-2.5 py-1.5 min-h-[34px] text-xs border rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showRoomOverlay
                ? 'bg-sky-500/20 border-sky-500 text-sky-200'
                : 'bg-[#0f141c] border-[#2a3447] text-slate-300 hover:border-slate-500'
            }`}
          >
            Zones
          </button>
        </div>
      </div>

      {tab === 'furniture' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTool({ kind: 'select' })}
              className={`px-3 py-1.5 min-h-[34px] text-xs rounded border whitespace-nowrap cursor-pointer ${
                tool.kind === 'select'
                  ? 'bg-[#253247] border-amber-500 text-white'
                  : 'bg-[#0f141c] border-[#283345] text-slate-300'
              }`}
            >
              Inspect / Select
            </button>
            <button
              type="button"
              onClick={() => onSelectTool({ kind: 'store_furniture' })}
              className={`px-3 py-1.5 min-h-[34px] text-xs rounded border whitespace-nowrap cursor-pointer ${
                tool.kind === 'store_furniture'
                  ? 'bg-amber-900/40 border-amber-500 text-amber-200'
                  : 'bg-[#0f141c] border-[#283345] text-slate-300'
              }`}
            >
              Store in Inventory ($0 upkeep)
            </button>
            <button
              type="button"
              onClick={() => onSelectTool({ kind: 'sell_furniture' })}
              className={`px-3 py-1.5 min-h-[34px] text-xs rounded border whitespace-nowrap cursor-pointer ${
                tool.kind === 'sell_furniture'
                  ? 'bg-red-900/40 border-red-500 text-red-200'
                  : 'bg-[#0f141c] border-[#283345] text-slate-300'
              }`}
            >
              Sell Furniture (60% refund)
            </button>
          </div>

          <div className="flex items-center gap-1 bg-[#0f141c] p-1 rounded border border-[#242e3f] w-fit max-w-full overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'workstation', label: 'Workstations' },
                { id: 'facility', label: 'Facilities' },
                { id: 'decor', label: 'Decor' },
              ] as Array<{ id: FurnitureCategory; label: string }>
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFurnCategory(cat.id)}
                className={`px-2.5 py-1 text-xs rounded whitespace-nowrap shrink-0 cursor-pointer ${
                  furnCategory === cat.id
                    ? 'bg-[#232f42] text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {furnitureList.map((item) => {
              const active = tool.kind === 'furniture' && tool.furnitureType === item.type;
              const price = getFurniturePrice(item.type, simYear);
              const monthlyUpkeep = getFurnitureMonthlyUpkeep(item.type, simYear);
              const affordable = unlimitedMoney || gameState.finance.cash >= price;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => onSelectTool({ kind: 'furniture', furnitureType: item.type })}
                  className={`p-2.5 rounded border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#222d3f] border-[#e07a38]'
                      : 'bg-[#0f141c] border-[#242e3f] hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{item.name}</span>
                    <span
                      className={`text-xs font-mono-tabular font-semibold ${
                        affordable ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      ${price.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{item.description}</div>
                  <div className="text-[11px] text-slate-500 mt-1 font-mono-tabular">
                    {item.width}x{item.height} · ${monthlyUpkeep.toLocaleString()}/mo upkeep
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-400 leading-relaxed">
            Stored furniture remains owned by {gameState.company.name} with zero monthly upkeep and can be placed back into the studio for free.
          </p>

          {inventory.length === 0 ? (
            <div className="bg-[#0f141c] border border-[#242e3f] rounded p-6 text-center text-xs text-slate-400 space-y-1">
              <p>Company furniture inventory is empty.</p>
              <p className="text-slate-500">
                Select any placed item and click Store (or use the Store tool) to keep equipment without selling it.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {inventory.map((stored) => {
                const def = getCatalogItem(stored.type);
                const resale = getFurnitureResaleValue(stored.type, simYear);
                const active =
                  tool.kind === 'retrieve_furniture' && tool.inventoryItemId === stored.id;

                return (
                  <div
                    key={stored.id}
                    className={`p-3 rounded border space-y-2 ${
                      active
                        ? 'bg-[#222d3f] border-[#e07a38]'
                        : 'bg-[#0f141c] border-[#242e3f]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{def.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono-tabular">
                          {def.width}x{def.height} · Owned ($0 to place)
                        </div>
                      </div>
                      <span className="text-[11px] text-emerald-400 font-mono-tabular shrink-0">
                        +${resale.toLocaleString()} sell
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectTool({
                            kind: 'retrieve_furniture',
                            inventoryItemId: stored.id,
                            furnitureType: stored.type,
                          })
                        }
                        className="flex-1 min-h-[36px] px-2.5 py-1.5 bg-[#e07a38] hover:bg-[#ea8748] text-slate-950 text-xs font-semibold rounded flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <ArchiveRestore className="w-3.5 h-3.5 shrink-0" />
                        <span>{active ? 'Click Floor to Place' : 'Place Free'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSellInventoryItem(stored.id)}
                        className="min-h-[36px] px-2.5 py-1.5 bg-red-900/50 hover:bg-red-800/60 text-red-200 text-xs rounded flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Sell</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'rooms' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#0f141c] p-1 rounded border border-[#242e3f] max-w-full overflow-x-auto">
                {(
                  [
                    { id: 'draw_room', label: 'Drag Room Zone ($0)' },
                    { id: 'build_walled_room', label: 'Build Walled Room' },
                    { id: 'room', label: 'Tile Brush' },
                  ] as Array<{ id: RoomToolMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setRoomMode(m.id);
                      if (m.id === 'draw_room') {
                        onSelectTool({ kind: 'draw_room', roomType: 'programming' });
                      } else if (m.id === 'build_walled_room') {
                        onSelectTool({
                          kind: 'build_walled_room',
                          roomType: 'programming',
                          wallMaterial: walledRoomMaterial,
                        });
                      } else {
                        onSelectTool({ kind: 'room', roomType: 'programming' });
                      }
                    }}
                    className={`px-2.5 py-1.5 text-xs rounded whitespace-nowrap shrink-0 cursor-pointer ${
                      roomMode === m.id
                        ? 'bg-[#232f42] text-white font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {roomMode === 'build_walled_room' && (
                <select
                  aria-label="Wall material for new room"
                  value={walledRoomMaterial}
                  onChange={(e) => {
                    const mat = e.target.value as WallMaterialType;
                    setWalledRoomMaterial(mat);
                    if (tool.kind === 'build_walled_room') {
                      onSelectTool({ ...tool, wallMaterial: mat });
                    }
                  }}
                  className="bg-[#0f141c] border border-[#2d394e] rounded px-2.5 py-1.5 text-xs text-white"
                >
                  {wallList.map((w) => (
                    <option key={w.type} value={w.type}>
                      {w.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <p className="text-[11px] text-slate-400">
              {roomMode === 'draw_room'
                ? 'Drag across open studio floor (min 2×2) to preview and assign a room region.'
                : roomMode === 'build_walled_room'
                ? 'Drag at least 4×4 across studio floor to construct perimeter walls, an access door, and the room.'
                : 'Paint individual floor tiles to extend or adjust custom room shapes.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ROOM_TYPES_CLEAN.filter(
              (r) => roomMode === 'room' || r.type !== 'unassigned'
            ).map((room) => {
              const active =
                (tool.kind === 'room' ||
                  tool.kind === 'draw_room' ||
                  tool.kind === 'build_walled_room') &&
                tool.roomType === room.type;
              const summary = computeRoomQuality(gameState.office, room.type, gameState.employees);
              return (
                <button
                  key={room.type}
                  type="button"
                  onClick={() => {
                    if (roomMode === 'draw_room') {
                      onSelectTool({ kind: 'draw_room', roomType: room.type });
                    } else if (roomMode === 'build_walled_room') {
                      onSelectTool({
                        kind: 'build_walled_room',
                        roomType: room.type,
                        wallMaterial: walledRoomMaterial,
                      });
                    } else {
                      onSelectTool({ kind: 'room', roomType: room.type });
                    }
                  }}
                  className={`p-2.5 rounded border text-left transition-colors cursor-pointer space-y-1 ${
                    active
                      ? 'bg-[#222d3f] border-[#e07a38]'
                      : 'bg-[#0f141c] border-[#242e3f] hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{room.name}</span>
                    <span className="text-[11px] font-mono-tabular text-slate-300 shrink-0">
                      {summary.tileCount > 0
                        ? `${summary.tileCount}t · Q${summary.qualityScore} · ${summary.bonusMultiplier.toFixed(2)}x`
                        : 'Unused'}
                    </span>
                  </div>
                  <div className="text-[11px] text-amber-300/90">{room.effectSummary}</div>
                  <div className="text-[11px] text-slate-400">{room.description}</div>
                  {summary.synergyNotes.length > 0 && (
                    <div className="text-[11px] text-emerald-400 pt-0.5">
                      {summary.synergyNotes.join(' · ')}
                    </div>
                  )}
                  {summary.penalties.length > 0 && (
                    <div className="text-[11px] text-red-400 pt-0.5">
                      {summary.penalties.join(' · ')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Existing Studio Rooms Editor */}
          <div className="space-y-2 pt-2 border-t border-[#242e3f]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-200">
                Studio Rooms ({rooms.length})
              </h3>
              <span className="text-[11px] text-slate-400">
                Resize, retype, or customize finishes safely
              </span>
            </div>

            {rooms.length === 0 ? (
              <div className="text-xs text-slate-500 py-3">No specialized rooms assigned yet.</div>
            ) : (
              <div className="space-y-2">
                {rooms.map((rm) => {
                  const resizingThis = tool.kind === 'resize_room' && tool.roomId === rm.id;
                  return (
                    <div
                      key={rm.id}
                      className={`p-3 rounded border space-y-2 ${
                        resizingThis
                          ? 'bg-[#222d3f] border-amber-500'
                          : 'bg-[#0f141c] border-[#242e3f]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="text"
                          value={rm.name}
                          maxLength={28}
                          onChange={(e) => onUpdateRoom(rm.id, { name: e.target.value })}
                          aria-label={`Room name for ${rm.name}`}
                          className="bg-[#151c27] border border-[#2a3447] rounded px-2 py-1 text-xs font-semibold text-white min-w-[140px] flex-1"
                        />
                        <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                          {rm.tiles.length} tiles
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                        <select
                          aria-label={`Department for ${rm.name}`}
                          value={rm.roomType}
                          onChange={(e) =>
                            onUpdateRoom(rm.id, { roomType: e.target.value as RoomType })
                          }
                          className="bg-[#151c27] border border-[#2a3447] rounded px-2 py-1.5 text-xs text-slate-200"
                        >
                          {ROOM_TYPES_CLEAN.filter((r) => r.type !== 'unassigned').map((rt) => (
                            <option key={rt.type} value={rt.type}>
                              {rt.name}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={`Apply floor to ${rm.name}`}
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              onApplyRoomFloor(rm.id, e.target.value as FloorType);
                              e.target.value = '';
                            }
                          }}
                          className="bg-[#151c27] border border-[#2a3447] rounded px-2 py-1.5 text-xs text-slate-200"
                        >
                          <option value="">Floor Material...</option>
                          {floorList.map((fl) => (
                            <option key={fl.type} value={fl.type}>
                              {fl.name} (${getFloorMaterialPrice(fl.type, simYear).toLocaleString()}/t)
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={`Apply wall material to ${rm.name}`}
                          value={rm.wallMaterial ?? 'drywall'}
                          onChange={(e) =>
                            onApplyRoomWallMaterial(rm.id, e.target.value as WallMaterialType)
                          }
                          className="bg-[#151c27] border border-[#2a3447] rounded px-2 py-1.5 text-xs text-slate-200"
                        >
                          {wallList.map((w) => (
                            <option key={w.type} value={w.type}>
                              Walls: {w.name} (${getWallMaterialPrice(w.type, simYear).toLocaleString()}/t)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectTool({ kind: 'resize_room', roomId: rm.id })}
                          className={`px-2.5 py-1.5 min-h-[34px] text-xs rounded border flex items-center gap-1.5 cursor-pointer ${
                            resizingThis
                              ? 'bg-[#e07a38] text-slate-950 border-[#e07a38] font-semibold'
                              : 'bg-[#151c27] border-[#2a3447] text-slate-200 hover:border-slate-500'
                          }`}
                        >
                          <Expand className="w-3.5 h-3.5 shrink-0" />
                          <span>{resizingThis ? 'Drag New Bounds' : 'Resize Area'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRoom(rm.id)}
                          className="px-2.5 py-1.5 min-h-[34px] text-xs rounded border border-red-900/60 bg-red-950/30 hover:bg-red-900/40 text-red-200 cursor-pointer"
                        >
                          Clear Room Zone
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'structure' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {[
            { label: 'Build Wall', structure: 'wall' as const, cost: wallBuildCost, desc: 'Enclose rooms and isolate workspaces.' },
            { label: 'Place Door', structure: 'door' as const, cost: doorBuildCost, desc: 'Allow staff to pass between rooms.' },
            { label: 'Place Window', structure: 'window' as const, cost: windowBuildCost, desc: 'Natural daylight along studio walls.' },
            { label: 'Clear Structure', structure: 'none' as const, cost: 0, desc: 'Remove wall, door, or window tile.' },
          ].map((item) => {
            const active = tool.kind === 'structure' && tool.structure === item.structure;
            return (
              <button
                key={item.structure}
                type="button"
                onClick={() => onSelectTool({ kind: 'structure', structure: item.structure })}
                className={`p-2.5 rounded border text-left cursor-pointer ${
                  active
                    ? 'bg-[#222d3f] border-[#e07a38]'
                    : 'bg-[#0f141c] border-[#242e3f] hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">{item.label}</span>
                  <span className="text-xs font-mono-tabular text-emerald-400">
                    {item.cost > 0 ? `$${item.cost.toLocaleString()}` : 'Free'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{item.desc}</div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onSelectTool({ kind: 'expand' })}
            className={`sm:col-span-2 p-2.5 rounded border text-left cursor-pointer ${
              tool.kind === 'expand'
                ? 'bg-[#222d3f] border-[#e07a38]'
                : 'bg-[#0f141c] border-[#242e3f] hover:border-slate-500'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Expand Office Floor</span>
              <span className="text-xs font-mono-tabular text-emerald-400">
                ${expansionTileCost.toLocaleString()} / tile
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Click any highlighted grass tile adjacent to your studio to claim new interior floor space.
            </div>
          </button>
        </div>
      )}

      {tab === 'materials' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-200">Floor Finishes</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {floorList.map((fl) => {
                const active = tool.kind === 'floor' && tool.floor === fl.type;
                const floorCost = getFloorMaterialPrice(fl.type, simYear);
                return (
                  <button
                    key={fl.type}
                    type="button"
                    onClick={() => onSelectTool({ kind: 'floor', floor: fl.type })}
                    className={`p-2.5 rounded border text-left cursor-pointer ${
                      active
                        ? 'bg-[#222d3f] border-[#e07a38]'
                        : 'bg-[#0f141c] border-[#242e3f] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{fl.name}</span>
                      <span className="text-xs font-mono-tabular text-emerald-400 shrink-0">
                        ${floorCost.toLocaleString()} / tile
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{fl.description}</div>
                    <div className="text-[11px] text-slate-500 mt-1 font-mono-tabular">
                      Comfort +{fl.comfortBonus} · Prestige +{fl.prestigeBonus}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#242e3f]">
            <h3 className="text-xs font-semibold text-slate-200">Wall Finishes</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {wallList.map((wm) => {
                const active = tool.kind === 'wall_material' && tool.wallMaterial === wm.type;
                const wallCost = getWallMaterialPrice(wm.type, simYear);
                return (
                  <button
                    key={wm.type}
                    type="button"
                    onClick={() => onSelectTool({ kind: 'wall_material', wallMaterial: wm.type })}
                    className={`p-2.5 rounded border text-left cursor-pointer ${
                      active
                        ? 'bg-[#222d3f] border-[#e07a38]'
                        : 'bg-[#0f141c] border-[#242e3f] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{wm.name}</span>
                      <span className="text-xs font-mono-tabular text-emerald-400 shrink-0">
                        ${wallCost.toLocaleString()} / wall
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{wm.description}</div>
                    <div className="text-[11px] text-slate-500 mt-1 font-mono-tabular">
                      Comfort +{wm.comfortBonus} · Prestige +{wm.prestigeBonus}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
