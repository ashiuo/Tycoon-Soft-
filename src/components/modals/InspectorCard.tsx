import React from 'react';
import { Archive, Move, RotateCw, Trash2, X } from 'lucide-react';
import { PROFESSION_META, SPECIALIZATION_META } from '../../data/names';
import { PRICING_CONFIG } from '../../data/pricingConfig';
import {
  getFurnitureMonthlyUpkeep,
  getFurnitureResaleValue,
} from '../../simulation/economy/catalogPricing';
import { getCatalogItem } from '../../simulation/office/gridSystem';
import { Employee, EmployeeSkills, GameState } from '../../types';

interface InspectorCardProps {
  gameState: GameState;
  selectedEmployeeId: string | null;
  selectedFurnitureId: string | null;
  onClose: () => void;
  onTrainEmployee: (empId: string, skill: keyof EmployeeSkills) => void;
  onMoveFurnitureStart: (furnId: string) => void;
  onRotateFurniture: (furnId: string) => void;
  onStoreFurniture: (furnId: string) => void;
  onSellFurniture: (furnId: string) => void;
}

export const InspectorCard: React.FC<InspectorCardProps> = ({
  gameState,
  selectedEmployeeId,
  selectedFurnitureId,
  onClose,
  onTrainEmployee,
  onMoveFurnitureStart,
  onRotateFurniture,
  onStoreFurniture,
  onSellFurniture,
}) => {
  const emp: Employee | undefined = selectedEmployeeId
    ? gameState.employees.find((e) => e.id === selectedEmployeeId)
    : undefined;

  const furn = selectedFurnitureId
    ? gameState.office.furniture.find((f) => f.id === selectedFurnitureId)
    : undefined;

  if (!emp && !furn) return null;

  const positionClass =
    'absolute inset-x-2 bottom-16 sm:inset-x-auto sm:right-4 sm:top-4 sm:bottom-auto z-20 sm:w-72 max-h-[55dvh] sm:max-h-[62dvh] overflow-y-auto pixel-panel p-3.5 space-y-2.5';

  if (emp) {
    const meta = PROFESSION_META[emp.profession];
    const specMeta = SPECIALIZATION_META[emp.specialization ?? meta.specializations[0]];
    const team = emp.teamId ? gameState.teams.find((t) => t.id === emp.teamId) : null;
    const proj = gameState.projects.find((p) => p.id === emp.assignedProjectId);
    return (
      <div className={positionClass}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">{emp.name}</div>
            <div className="text-xs text-amber-300">
              {meta.label} · Lv.{emp.level}
            </div>
            <div className="text-[11px] text-sky-300 truncate">{specMeta.label}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="pixel-inset p-2.5 text-xs text-slate-300 space-y-1 font-mono-tabular">
          <div className="flex justify-between gap-2">
            <span className="text-slate-400 font-sans">Team</span>
            <span className="font-sans text-white truncate max-w-[150px]">
              {team ? team.name : 'Unassigned'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400 font-sans">Status</span>
            <span className="capitalize font-sans text-white">{emp.activity}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400 font-sans">Project</span>
            <span className="font-sans text-sky-300 truncate max-w-[150px]">
              {proj ? proj.title : 'Unassigned'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400 font-sans">Morale / Fatigue</span>
            <span>
              {Math.round(emp.morale)}% / {Math.round(emp.fatigue)}%
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400 font-sans capitalize">{meta.primarySkill}</span>
            <span className="text-white">{emp.skills[meta.primarySkill]}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onTrainEmployee(emp.id, meta.primarySkill)}
          className="pixel-btn w-full min-h-[40px] py-2 bg-[#232f42] hover:bg-[#2d3d56] border border-[#364763] text-xs font-medium text-white cursor-pointer"
        >
          Train {meta.primarySkill} (${PRICING_CONFIG.staff.trainingWorkshopCost.toLocaleString()})
        </button>
      </div>
    );
  }

  if (furn) {
    const def = getCatalogItem(furn.type);
    const assigned = furn.assignedEmployeeId
      ? gameState.employees.find((e) => e.id === furn.assignedEmployeeId)
      : null;
    const resale = getFurnitureResaleValue(furn.type, gameState.date.year);
    const upkeep = getFurnitureMonthlyUpkeep(furn.type, gameState.date.year);

    return (
      <div className={positionClass}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white">{def.name}</div>
            <div className="text-[11px] text-slate-400">{def.description}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-[11px] text-slate-400 font-mono-tabular">
          {def.width}x{def.height} · ${upkeep.toLocaleString()}/mo upkeep · Sell +${resale.toLocaleString()}
        </div>

        {def.isWorkstation && (
          <div className="text-xs text-slate-300">
            Assigned: <span className="text-white font-medium">{assigned ? assigned.name : 'Open Desk'}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => onMoveFurnitureStart(furn.id)}
            className="pixel-btn min-h-[40px] py-1.5 px-2.5 bg-[#232f42] hover:bg-[#2d3d56] border border-[#34445e] text-xs text-white flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Move className="w-3.5 h-3.5 shrink-0" />
            <span>Move</span>
          </button>
          {def.rotatable && (
            <button
              type="button"
              onClick={() => onRotateFurniture(furn.id)}
              aria-label="Rotate furniture"
              className="pixel-btn min-h-[40px] py-1.5 px-2.5 bg-[#232f42] hover:bg-[#2d3d56] border border-[#34445e] text-xs text-white flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5 shrink-0" />
              <span>Rotate</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onStoreFurniture(furn.id);
              onClose();
            }}
            aria-label="Store furniture in inventory"
            className="pixel-btn min-h-[40px] py-1.5 px-2.5 bg-[#232f42] hover:bg-[#2d3d56] border border-[#34445e] text-xs text-amber-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5 shrink-0" />
            <span>Store</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSellFurniture(furn.id);
              onClose();
            }}
            aria-label="Sell furniture"
            className="pixel-btn min-h-[40px] py-1.5 px-2.5 bg-red-900/50 hover:bg-red-800/60 border border-red-700/60 text-xs text-red-200 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Sell</span>
          </button>
        </div>
      </div>
    );
  }

  return null;
};
