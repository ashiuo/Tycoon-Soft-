import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { BuildToolMode } from '../../canvas/OfficeCanvas';
import {
  DOOR_BUILD_COST,
  EXPANSION_TILE_COST,
  FLOOR_CATALOG,
  ROOM_TYPES_CLEAN,
  WALL_BUILD_COST,
  WINDOW_BUILD_COST,
} from '../../data/furniture';
import { getAvailableFurniture } from '../../simulation/history/eraSystem';
import { computeRoomQuality } from '../../simulation/office/gridSystem';
import { Direction, GameState } from '../../types';

interface BuildPanelProps {
  gameState: GameState;
  tool: BuildToolMode;
  rotation: Direction;
  showRoomOverlay: boolean;
  onSelectTool: (tool: BuildToolMode) => void;
  onRotate: () => void;
  onToggleRoomOverlay: () => void;
}

type BuildTab = 'furniture' | 'rooms' | 'structure' | 'floors';

export const BuildPanel: React.FC<BuildPanelProps> = ({
  gameState,
  tool,
  rotation,
  showRoomOverlay,
  onSelectTool,
  onRotate,
  onToggleRoomOverlay,
}) => {
  const [tab, setTab] = useState<BuildTab>('furniture');
  const furnitureList = getAvailableFurniture(gameState.date.year);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-[#0f141c] p-1 rounded border border-[#242e3f] max-w-full overflow-x-auto">
          {(['furniture', 'rooms', 'structure', 'floors'] as BuildTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRotate}
            className="px-2.5 py-1.5 text-xs bg-[#0f141c] border border-[#2a3447] hover:border-slate-500 rounded text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Rotate ({rotation * 90}°)</span>
          </button>
          <button
            type="button"
            onClick={onToggleRoomOverlay}
            className={`px-2.5 py-1.5 text-xs border rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showRoomOverlay
                ? 'bg-sky-500/20 border-sky-500 text-sky-200'
                : 'bg-[#0f141c] border-[#2a3447] text-slate-300 hover:border-slate-500'
            }`}
          >
            Room Overlay
          </button>
        </div>
      </div>

      {tab === 'furniture' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTool({ kind: 'select' })}
              className={`px-3 py-1.5 text-xs rounded border cursor-pointer ${
                tool.kind === 'select'
                  ? 'bg-[#253247] border-amber-500 text-white'
                  : 'bg-[#0f141c] border-[#283345] text-slate-300'
              }`}
            >
              Inspect / Select
            </button>
            <button
              type="button"
              onClick={() => onSelectTool({ kind: 'sell_furniture' })}
              className={`px-3 py-1.5 text-xs rounded border cursor-pointer ${
                tool.kind === 'sell_furniture'
                  ? 'bg-red-900/40 border-red-500 text-red-200'
                  : 'bg-[#0f141c] border-[#283345] text-slate-300'
              }`}
            >
              Sell Furniture (60% refund)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {furnitureList.map((item) => {
              const active = tool.kind === 'furniture' && tool.furnitureType === item.type;
              const affordable = gameState.finance.cash >= item.cost;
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
                      ${item.cost.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{item.description}</div>
                  <div className="text-[11px] text-slate-500 mt-1 font-mono-tabular">
                    {item.width}x{item.height} · ${item.monthlyUpkeep}/mo upkeep
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'rooms' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ROOM_TYPES_CLEAN.map((room) => {
            const active = tool.kind === 'room' && tool.roomType === room.type;
            const summary = computeRoomQuality(gameState.office, room.type, gameState.employees);
            return (
              <button
                key={room.type}
                type="button"
                onClick={() => onSelectTool({ kind: 'room', roomType: room.type })}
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
      )}

      {tab === 'structure' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {[
            { label: 'Build Wall', structure: 'wall' as const, cost: WALL_BUILD_COST, desc: 'Enclose rooms and isolate workspaces.' },
            { label: 'Place Door', structure: 'door' as const, cost: DOOR_BUILD_COST, desc: 'Allow staff to pass between rooms.' },
            { label: 'Place Window', structure: 'window' as const, cost: WINDOW_BUILD_COST, desc: 'Natural daylight along studio walls.' },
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
                    {item.cost > 0 ? `$${item.cost}` : 'Free'}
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
                ${EXPANSION_TILE_COST} / tile
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Click any highlighted grass tile adjacent to your studio to claim new interior floor space.
            </div>
          </button>
        </div>
      )}

      {tab === 'floors' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FLOOR_CATALOG.map((fl) => {
            const active = tool.kind === 'floor' && tool.floor === fl.type;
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
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">{fl.name}</span>
                  <span className="text-xs font-mono-tabular text-emerald-400">${fl.cost} / tile</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{fl.description}</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
