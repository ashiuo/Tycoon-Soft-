import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  FastForward,
  FlaskConical,
  Gamepad2,
  Hammer,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { FLOOR_CATALOG, FURNITURE_CATALOG } from '../../data/furniture';
import { GENRES } from '../../data/genres';
import { PROFESSION_META, SPECIALIZATION_META } from '../../data/names';
import { PLATFORMS } from '../../data/platforms';
import { TECHNOLOGIES } from '../../data/technologies';
import { renderFloorPreviewDataUrl, renderFurniturePreviewDataUrl } from '../../canvas/sprites/pixelSprites';
import { getEraDeviceVisualTier, getEraForYear } from '../../simulation/history/eraSystem';
import { getCatalogItem } from '../../simulation/office/gridSystem';
import { getProjectOverallProgress } from '../../simulation/projects/projectSystem';
import { formatSimDate } from '../../simulation/time/clock';
import {
  DEV_SANDBOX_SLOT_ID,
  DevRuntimeOverrides,
  Direction,
  EmployeeSpecialization,
  FurnitureType,
  GameSpeed,
  GameState,
  GenreId,
  IndustryEvent,
  Profession,
  ReducedMotionPreference,
  VisualEffectIntensity,
  VisualSettings,
} from '../../types';

export interface DevTelemetrySnapshot {
  fps: number;
  frameMs: number;
  lastSimTickMs: number;
  particleCount: number;
  viewportWidth: number;
  viewportHeight: number;
}

type DevTab = 'sandbox' | 'company' | 'staff' | 'office' | 'tech' | 'visuals';

interface DevGodModePanelProps {
  gameState: GameState;
  speed: GameSpeed;
  zoom: number;
  visualSettings: VisualSettings;
  selectedFurnitureId: string | null;
  telemetry: DevTelemetrySnapshot;
  onSetSpeed: (speed: GameSpeed) => void;
  onSetZoom: (zoom: number) => void;
  onUpdateVisualSettings: (next: VisualSettings) => void;
  onTriggerVisualTest: (kind: 'dust' | 'celebrate') => void;
  onCloneToSandbox: () => void;
  onCreateFreshSandbox: () => void;
  onResetSandbox: () => void;
  onDisableGodMode: () => void;
  onUpdateOverrides: (partial: Partial<DevRuntimeOverrides>) => void;
  onAdjustCash: (delta: number) => void;
  onSetCash: (cash: number) => void;
  onSetReputation: (rep: number) => void;
  onSetFans: (fans: number) => void;
  onAdvanceDays: (days: number) => void;
  onSetExactDate: (year: number, month: number, day: number) => void;
  onJumpToYear: (year: number) => void;
  onGenerateCandidates: () => void;
  onInstantHire: (
    profession: Profession,
    level: number,
    specialization: EmployeeSpecialization,
    teamId: string | null
  ) => void;
  onRemoveEmployee: (empId: string) => void;
  onUpdateEmployeeStats: (
    empId: string,
    updates: {
      skillBoostAll?: number;
      morale?: number;
      fatigue?: number;
      specialization?: EmployeeSpecialization;
    }
  ) => void;
  onReassignWorkstation: (empId: string, deskId: string | null) => void;
  onAddFurnitureInventory: (type: FurnitureType) => void;
  onSpawnFurnitureGrid: (type: FurnitureType, dir: Direction) => void;
  onRemoveSelectedFurniture: (fid: string) => void;
  onExpandStudio: () => void;
  onResetOfficeLayout: () => void;
  onUnlockTech: (techId: string) => void;
  onUnlockAllTechs: () => void;
  onSetResearchProgress: (pct: number) => void;
  onCompleteResearch: () => void;
  onUnlockAllEngines: () => void;
  onCreateTestProject: (genre: GenreId, platformId: string, ready: boolean) => void;
  onAdvanceProjectStage: (pid: string) => void;
  onCompleteProject: (pid: string) => void;
  onModifyProject: (
    pid: string,
    updates: { estimatedQuality?: number; hype?: number; openBugs?: number }
  ) => void;
  onGenerateTestRelease: (genre: GenreId, platformId: string) => void;
  onInjectMarketEvent: (title: string, desc: string, category: IndustryEvent['category']) => void;
  onSetMarketTrends: (hot: GenreId[], cold: GenreId[]) => void;
  onTriggerWeeklySales: () => void;
}

const DEV_TAB_ITEMS: Array<{ id: DevTab; label: string; icon: React.ReactNode }> = [
  { id: 'sandbox', label: 'Sandbox & Diag', icon: <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'company', label: 'Company & Time', icon: <Wrench className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'staff', label: 'Employees', icon: <Users className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'office', label: 'Office & Assets', icon: <Hammer className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'tech', label: 'Tech, Dev & Market', icon: <FlaskConical className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'visuals', label: 'Visual Testing', icon: <Sparkles className="w-3.5 h-3.5 shrink-0" /> },
];

const QUICK_YEARS = [1980, 1985, 1990, 1995, 2000, 2008, 2015, 2022, 2025];

export const DevGodModePanel: React.FC<DevGodModePanelProps> = ({
  gameState,
  speed,
  zoom,
  visualSettings,
  selectedFurnitureId,
  telemetry,
  onSetSpeed,
  onSetZoom,
  onUpdateVisualSettings,
  onTriggerVisualTest,
  onCloneToSandbox,
  onCreateFreshSandbox,
  onResetSandbox,
  onDisableGodMode,
  onUpdateOverrides,
  onAdjustCash,
  onSetCash,
  onSetReputation,
  onSetFans,
  onAdvanceDays,
  onSetExactDate,
  onJumpToYear,
  onGenerateCandidates,
  onInstantHire,
  onRemoveEmployee,
  onUpdateEmployeeStats,
  onReassignWorkstation,
  onAddFurnitureInventory,
  onSpawnFurnitureGrid,
  onRemoveSelectedFurniture,
  onExpandStudio,
  onResetOfficeLayout,
  onUnlockTech,
  onUnlockAllTechs,
  onSetResearchProgress,
  onCompleteResearch,
  onUnlockAllEngines,
  onCreateTestProject,
  onAdvanceProjectStage,
  onCompleteProject,
  onModifyProject,
  onGenerateTestRelease,
  onInjectMarketEvent,
  onSetMarketTrends,
  onTriggerWeeklySales,
}) => {
  const [tab, setTab] = useState<DevTab>('sandbox');
  const [cashInput, setCashInput] = useState(String(gameState.finance.cash));
  const [repInput, setRepInput] = useState(String(gameState.company.reputation));
  const [fansInput, setFansInput] = useState(String(gameState.company.fans));
  const [yearInput, setYearInput] = useState(String(gameState.date.year));
  const [monthInput, setMonthInput] = useState(String(gameState.date.month));
  const [dayInput, setDayInput] = useState(String(gameState.date.day));

  const [hireProfession, setHireProfession] = useState<Profession>('programmer');
  const [hireLevel, setHireLevel] = useState(5);
  const [hireSpec, setHireSpec] = useState<EmployeeSpecialization>(
    PROFESSION_META.programmer.specializations[0]
  );
  const [hireTeamId, setHireTeamId] = useState<string>(gameState.teams[0]?.id ?? '');
  const [confirmFireId, setConfirmFireId] = useState<string | null>(null);

  const [selectedFurnType, setSelectedFurnType] = useState<FurnitureType>('standing_desk');
  const [spawnDir, setSpawnDir] = useState<Direction>(0);
  const [previewEra, setPreviewEra] = useState<'retro_crt' | 'beige_tower' | 'flat_lcd' | 'modern_dual'>(
    () => getEraDeviceVisualTier(gameState.date.year)
  );
  const [confirmResetOffice, setConfirmResetOffice] = useState(false);
  const [confirmResetSandbox, setConfirmResetSandbox] = useState(false);
  const [confirmFreshSandbox, setConfirmFreshSandbox] = useState(false);
  const [confirmRemoveSelectedFurn, setConfirmRemoveSelectedFurn] = useState(false);

  const [techPick, setTechPick] = useState<string>(
    TECHNOLOGIES.find((t) => !gameState.research.unlockedTechIds.includes(t.id))?.id ?? TECHNOLOGIES[0].id
  );
  const [projGenre, setProjGenre] = useState<GenreId>('rpg');
  const [projPlatform, setProjPlatform] = useState<string>(PLATFORMS[0].id);
  const [projReady, setProjReady] = useState(true);
  const [evtTitle, setEvtTitle] = useState('Holiday Hardware Surge');
  const [evtCategory, setEvtCategory] = useState<IndustryEvent['category']>('trend');
  const [hotGenrePick, setHotGenrePick] = useState<GenreId>(gameState.market.trends.hotGenres[0] ?? 'rpg');
  const [coldGenrePick, setColdGenrePick] = useState<GenreId>(gameState.market.trends.coldGenres[0] ?? 'puzzle');

  const isSandbox = gameState.slotId === DEV_SANDBOX_SLOT_ID;
  const overrides = gameState.devOverrides;
  const workstations = useMemo(
    () => gameState.office.furniture.filter((f) => getCatalogItem(f.type).isWorkstation),
    [gameState.office.furniture]
  );

  // Real system warnings derived purely from current GameState
  const systemWarnings = useMemo(() => {
    const warnings: string[] = [];
    if (!isSandbox) {
      warnings.push('Loaded slot is a normal player studio. Clone to Sandbox before destructive testing.');
    }
    if (gameState.employees.length > workstations.length) {
      warnings.push(
        `Workstation deficit: ${gameState.employees.length} staff vs ${workstations.length} desks placed.`
      );
    }
    if (gameState.finance.isBankrupt) {
      warnings.push('Company is currently flagged bankrupt (insolvent).');
    }
    if (overrides?.unlimitedMoney) {
      warnings.push('Unlimited Money override active (cash deficits do not trigger bankruptcy).');
    }
    if (overrides?.bypassEraUnlocks) {
      warnings.push('Historical era & technology unlock restrictions bypassed.');
    }
    return warnings;
  }, [gameState.employees.length, gameState.finance.isBankrupt, isSandbox, overrides, workstations.length]);

  const selectedFurnitureDef = getCatalogItem(selectedFurnType);
  const previewSprites = useMemo(() => {
    return ([0, 1, 2, 3] as Direction[]).map((dir) => ({
      dir,
      url: renderFurniturePreviewDataUrl(
        selectedFurnType,
        dir,
        selectedFurnitureDef.width,
        selectedFurnitureDef.height,
        previewEra
      ),
    }));
  }, [selectedFurnType, selectedFurnitureDef.width, selectedFurnitureDef.height, previewEra]);

  const floorPreviews = useMemo(() => {
    return FLOOR_CATALOG.map((fl) => ({
      ...fl,
      url: renderFloorPreviewDataUrl(fl.type),
    }));
  }, []);

  const era = getEraForYear(gameState.date.year);

  return (
    <div className="space-y-4 font-mono text-xs text-amber-100">
      {/* Developer Environment Header Banner */}
      <div className="bg-[#1b160d] border-2 border-amber-500/80 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-400 font-bold">
            <Cpu className="w-4 h-4 shrink-0" />
            <span>Developer Testing Console</span>
          </div>
          <span
            className={`px-2 py-0.5 text-[11px] font-bold border ${
              isSandbox
                ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300'
                : 'bg-red-950/80 border-red-500 text-red-200'
            }`}
          >
            {isSandbox ? 'Isolated Sandbox Active' : 'Live Player Slot'}
          </span>
        </div>

        <p className="text-[11px] text-amber-200/80 font-sans leading-relaxed">
          {isSandbox
            ? 'Changes are isolated to the disposable developer test slot and excluded from player save slots.'
            : 'Auto-save to your normal studio save is paused while developer overrides are active. Clone to Sandbox for safe testing.'}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!isSandbox && (
            <button
              type="button"
              onClick={onCloneToSandbox}
              className="px-3 py-1.5 min-h-[38px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer whitespace-nowrap"
            >
              Clone Studio into Test Sandbox
            </button>
          )}
          {confirmFreshSandbox ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onCreateFreshSandbox();
                  setConfirmFreshSandbox(false);
                }}
                className="px-3 py-1.5 min-h-[38px] bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer whitespace-nowrap"
              >
                Confirm Fresh Sandbox
              </button>
              <button
                type="button"
                onClick={() => setConfirmFreshSandbox(false)}
                className="px-2.5 py-1.5 min-h-[38px] bg-[#241f18] text-amber-200 cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmFreshSandbox(true)}
              className="px-3 py-1.5 min-h-[38px] bg-[#2a2112] hover:bg-[#3a2d18] border border-amber-500/50 text-amber-200 cursor-pointer whitespace-nowrap"
            >
              New Fresh QA Sandbox
            </button>
          )}
          <button
            type="button"
            onClick={onDisableGodMode}
            className="px-3 py-1.5 min-h-[38px] bg-[#221b18] hover:bg-red-950 border border-red-500/50 text-red-200 cursor-pointer whitespace-nowrap"
          >
            Exit Dev Mode & Restore Rules
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {DEV_TAB_ITEMS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] px-3 py-1.5 border flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-amber-500 text-slate-950 border-amber-300 font-bold'
                  : 'bg-[#17130d] text-amber-200/85 border-amber-500/30 hover:border-amber-400'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SANDBOX & REAL DIAGNOSTICS */}
      {tab === 'sandbox' && (
        <div className="space-y-3">
          {systemWarnings.length > 0 && (
            <div className="bg-[#24160e] border border-amber-500/60 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Active State Warnings ({systemWarnings.length})</span>
              </div>
              <ul className="space-y-1 text-[11px] font-sans text-amber-100/90 list-disc pl-4">
                {systemWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="font-bold text-amber-300">Live Simulation & Performance Diagnostics</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-tabular text-[11px]">
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Simulation Date</div>
                <div className="text-white font-semibold">{formatSimDate(gameState.date)}</div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Historical Era</div>
                <div className="text-white font-semibold truncate">{era.name}</div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Speed & State</div>
                <div className="text-white font-semibold">
                  {speed === 0 ? 'Paused' : `${speed}x`} · {gameState.finance.isBankrupt ? 'Bankrupt' : 'Solvent'}
                </div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Save Slot ID</div>
                <div className="text-amber-200 truncate">{gameState.slotId}</div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Finances</div>
                <div className="text-emerald-300 font-semibold">${gameState.finance.cash.toLocaleString()}</div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Staff / Teams</div>
                <div className="text-white font-semibold">
                  {gameState.employees.length} staff · {gameState.teams.length} teams
                </div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Office Assets</div>
                <div className="text-white font-semibold">
                  {gameState.office.furniture.length} placed · {(gameState.office.inventory ?? []).length} stored
                </div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Games & Tech</div>
                <div className="text-white font-semibold">
                  {gameState.projects.length} active · {gameState.releasedGames.length} shipped · {gameState.research.unlockedTechIds.length} tech
                </div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Measured Render FPS</div>
                <div className="text-sky-300 font-semibold">
                  {telemetry.fps} fps ({telemetry.frameMs}ms frame)
                </div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Measured Sim Tick</div>
                <div className="text-sky-300 font-semibold">
                  {telemetry.lastSimTickMs.toFixed(2)} ms · {telemetry.particleCount} particles
                </div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Viewport Dimensions</div>
                <div className="text-white font-semibold">
                  {telemetry.viewportWidth} × {telemetry.viewportHeight}
                </div>
              </div>
              <div className="bg-[#100e0a] border border-amber-500/20 p-2">
                <div className="text-amber-300/60 font-sans">Schema Version</div>
                <div className="text-white font-semibold">v{gameState.version}</div>
              </div>
            </div>
          </div>

          {/* Sandbox Reset Controls with Explicit Confirmation */}
          <div className="bg-[#16130e] border border-amber-500/35 p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="font-sans text-[11px] text-amber-100/80">
              Resetting the test sandbox wipes sandbox progress back to a fresh 1995 QA studio without touching player saves.
            </div>
            {confirmResetSandbox ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSandbox();
                    setConfirmResetSandbox(false);
                  }}
                  className="px-3 py-1.5 min-h-[38px] bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
                >
                  Confirm Reset Sandbox
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetSandbox(false)}
                  className="px-3 py-1.5 min-h-[38px] bg-[#241f18] text-amber-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetSandbox(true)}
                className="px-3 py-1.5 min-h-[38px] bg-red-950/70 hover:bg-red-900 border border-red-500/60 text-red-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Test Sandbox</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: COMPANY, EXPENSES & TIME */}
      {tab === 'company' && (
        <div className="space-y-3">
          {/* Finances */}
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="font-bold text-amber-300">Company Cash & Operating Overrides</div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '+$10,000', delta: 10000 },
                { label: '+$100,000', delta: 100000 },
                { label: '+$1,000,000', delta: 1000000 },
                { label: '-$10,000', delta: -10000 },
                { label: '-$50,000', delta: -50000 },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => onAdjustCash(b.delta)}
                  className="px-2.5 py-1.5 min-h-[36px] bg-[#241e15] hover:bg-[#332a1d] border border-amber-500/40 text-amber-100 cursor-pointer"
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value)}
                aria-label="Exact cash amount"
                className="flex-1 min-w-[130px] min-h-[38px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
              />
              <button
                type="button"
                onClick={() => onSetCash(Number(cashInput) || 0)}
                className="px-3 py-1.5 min-h-[38px] bg-amber-500 text-slate-950 font-bold cursor-pointer"
              >
                Set Exact Cash
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {(
                [
                  { key: 'unlimitedMoney', label: 'Unlimited Money (Bypass Insolvency)' },
                  { key: 'bypassEraUnlocks', label: 'Bypass Era & Tech Restrictions' },
                  { key: 'waiveSalaries', label: 'Waive Monthly Salaries' },
                  { key: 'waiveRent', label: 'Waive Monthly Rent' },
                  { key: 'waiveUpkeep', label: 'Waive Furniture Upkeep' },
                ] as Array<{ key: keyof DevRuntimeOverrides; label: string }>
              ).map((item) => {
                const enabled = Boolean(overrides?.[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onUpdateOverrides({ [item.key]: !enabled })}
                    className={`min-h-[40px] px-3 py-2 border text-left flex items-center justify-between gap-2 cursor-pointer ${
                      enabled
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                        : 'bg-[#100e0a] border-amber-500/25 text-slate-300'
                    }`}
                  >
                    <span className="font-sans text-[11px]">{item.label}</span>
                    <span>{enabled ? 'ON' : 'OFF'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reputation & Fans */}
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="font-bold text-amber-300">Reputation & Fanbase</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={repInput}
                  onChange={(e) => setRepInput(e.target.value)}
                  aria-label="Company reputation"
                  className="w-24 min-h-[38px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
                />
                <button
                  type="button"
                  onClick={() => onSetReputation(Number(repInput) || 0)}
                  className="px-3 py-1.5 min-h-[38px] bg-[#241e15] border border-amber-500/40 text-amber-200 cursor-pointer"
                >
                  Set Rep (0-100)
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={fansInput}
                  onChange={(e) => setFansInput(e.target.value)}
                  aria-label="Company fans"
                  className="w-28 min-h-[38px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
                />
                <button
                  type="button"
                  onClick={() => onSetFans(Number(fansInput) || 0)}
                  className="px-3 py-1.5 min-h-[38px] bg-[#241e15] border border-amber-500/40 text-amber-200 cursor-pointer"
                >
                  Set Fans
                </button>
              </div>
            </div>
          </div>

          {/* Time Controls */}
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="font-bold text-amber-300">Simulation Clock & Era Jumping</div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetSpeed(0)}
                className={`px-2.5 py-1.5 min-h-[36px] border flex items-center gap-1 cursor-pointer ${
                  speed === 0 ? 'bg-amber-500 text-slate-950 font-bold border-amber-300' : 'bg-[#100e0a] border-amber-500/30'
                }`}
              >
                <Pause className="w-3.5 h-3.5" /> Pause
              </button>
              {([1, 2, 4] as GameSpeed[]).map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onSetSpeed(sp)}
                  className={`px-2.5 py-1.5 min-h-[36px] border flex items-center gap-1 cursor-pointer ${
                    speed === sp ? 'bg-amber-500 text-slate-950 font-bold border-amber-300' : 'bg-[#100e0a] border-amber-500/30'
                  }`}
                >
                  {sp === 1 ? <Play className="w-3 h-3" /> : <FastForward className="w-3 h-3" />}
                  {sp}x
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '+1 Day', days: 1 },
                { label: '+1 Week (7d)', days: 7 },
                { label: '+1 Month (30d)', days: 30 },
                { label: '+1 Year (360d)', days: 360 },
              ].map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => onAdvanceDays(step.days)}
                  className="px-3 py-1.5 min-h-[38px] bg-[#241e15] hover:bg-[#332a1d] border border-amber-500/40 text-amber-200 cursor-pointer"
                >
                  {step.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="number"
                min={1980}
                max={2035}
                value={yearInput}
                onChange={(e) => setYearInput(e.target.value)}
                aria-label="Target year"
                className="w-20 min-h-[38px] px-2 bg-[#0f0d09] border border-amber-500/40 text-white"
              />
              <input
                type="number"
                min={1}
                max={12}
                value={monthInput}
                onChange={(e) => setMonthInput(e.target.value)}
                aria-label="Target month"
                className="w-16 min-h-[38px] px-2 bg-[#0f0d09] border border-amber-500/40 text-white"
              />
              <input
                type="number"
                min={1}
                max={30}
                value={dayInput}
                onChange={(e) => setDayInput(e.target.value)}
                aria-label="Target day"
                className="w-16 min-h-[38px] px-2 bg-[#0f0d09] border border-amber-500/40 text-white"
              />
              <button
                type="button"
                onClick={() =>
                  onSetExactDate(
                    Number(yearInput) || 1984,
                    Number(monthInput) || 1,
                    Number(dayInput) || 1
                  )
                }
                className="px-3 py-1.5 min-h-[38px] bg-amber-500 text-slate-950 font-bold cursor-pointer"
              >
                Set Date
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_YEARS.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => {
                    onJumpToYear(yr);
                    setYearInput(String(yr));
                  }}
                  className={`px-2.5 py-1 min-h-[34px] border cursor-pointer ${
                    gameState.date.year === yr
                      ? 'bg-amber-500 text-slate-950 font-bold border-amber-300'
                      : 'bg-[#100e0a] border-amber-500/30 text-amber-200'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STAFF & WORKSTATION CONTROLS */}
      {tab === 'staff' && (
        <div className="space-y-3">
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-amber-300">Instant Hire & Candidate Seeding</div>
              <button
                type="button"
                onClick={onGenerateCandidates}
                className="px-3 py-1.5 min-h-[36px] bg-[#241e15] hover:bg-[#332a1d] border border-amber-500/40 text-amber-200 cursor-pointer"
              >
                Generate 6 Candidates
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={hireProfession}
                onChange={(e) => {
                  const prof = e.target.value as Profession;
                  setHireProfession(prof);
                  setHireSpec(PROFESSION_META[prof].specializations[0]);
                }}
                aria-label="Profession"
                className="min-h-[38px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                {(Object.keys(PROFESSION_META) as Profession[]).map((prof) => (
                  <option key={prof} value={prof}>
                    {PROFESSION_META[prof].label}
                  </option>
                ))}
              </select>

              <select
                value={hireSpec}
                onChange={(e) => setHireSpec(e.target.value as EmployeeSpecialization)}
                aria-label="Specialization"
                className="min-h-[38px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                {PROFESSION_META[hireProfession].specializations.map((sp) => (
                  <option key={sp} value={sp}>
                    {SPECIALIZATION_META[sp].label}
                  </option>
                ))}
              </select>

              <select
                value={hireLevel}
                onChange={(e) => setHireLevel(Number(e.target.value))}
                aria-label="Employee level"
                className="min-h-[38px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                {[1, 3, 5, 8, 10].map((lv) => (
                  <option key={lv} value={lv}>
                    Level {lv}
                  </option>
                ))}
              </select>

              <select
                value={hireTeamId}
                onChange={(e) => setHireTeamId(e.target.value)}
                aria-label="Target team"
                className="min-h-[38px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                <option value="">No Team</option>
                {gameState.teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onInstantHire(hireProfession, hireLevel, hireSpec, hireTeamId || null)}
              className="w-full min-h-[40px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
            >
              Instant Hire Employee (Free)
            </button>
          </div>

          <div className="space-y-2">
            {gameState.employees.map((emp) => {
              const specs = PROFESSION_META[emp.profession].specializations;
              return (
                <div
                  key={emp.id}
                  className="bg-[#16130e] border border-amber-500/30 p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-white">{emp.name}</span>{' '}
                      <span className="text-amber-300">
                        · {PROFESSION_META[emp.profession].label} Lv.{emp.level}
                      </span>
                    </div>
                    <div className="font-mono-tabular text-[11px] text-sky-300">
                      Prod {Math.round(emp.productivity * 100)}% · Morale {Math.round(emp.morale)}% · Fatigue {Math.round(emp.fatigue)}%
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateEmployeeStats(emp.id, { skillBoostAll: 10 })}
                      className="px-2 py-1 min-h-[34px] bg-[#241e15] border border-amber-500/30 text-amber-200 cursor-pointer"
                    >
                      +10 All Skills
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateEmployeeStats(emp.id, { morale: 100, fatigue: 0 })}
                      className="px-2 py-1 min-h-[34px] bg-[#241e15] border border-amber-500/30 text-emerald-300 cursor-pointer"
                    >
                      Full Rest & Morale
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateEmployeeStats(emp.id, { fatigue: 85, morale: 30 })}
                      className="px-2 py-1 min-h-[34px] bg-[#241e15] border border-amber-500/30 text-amber-300 cursor-pointer"
                    >
                      Test Fatigue Pose
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={emp.specialization}
                      onChange={(e) =>
                        onUpdateEmployeeStats(emp.id, {
                          specialization: e.target.value as EmployeeSpecialization,
                        })
                      }
                      aria-label={`Specialization for ${emp.name}`}
                      className="min-h-[36px] px-2 bg-[#0f0d09] border border-amber-500/30 text-white"
                    >
                      {specs.map((sp) => (
                        <option key={sp} value={sp}>
                          {SPECIALIZATION_META[sp].label}
                        </option>
                      ))}
                    </select>

                    <select
                      value={emp.assignedDeskId ?? ''}
                      onChange={(e) => onReassignWorkstation(emp.id, e.target.value || null)}
                      aria-label={`Workstation for ${emp.name}`}
                      className="min-h-[36px] px-2 bg-[#0f0d09] border border-amber-500/30 text-white"
                    >
                      <option value="">Unassigned Desk</option>
                      {workstations.map((desk, idx) => (
                        <option key={desk.id} value={desk.id}>
                          #{idx + 1} {getCatalogItem(desk.type).name} ({desk.x},{desk.y})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-end">
                    {confirmFireId === emp.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onRemoveEmployee(emp.id);
                            setConfirmFireId(null);
                          }}
                          className="px-2.5 py-1 min-h-[34px] bg-red-600 text-white font-bold cursor-pointer"
                        >
                          Confirm Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmFireId(null)}
                          className="px-2.5 py-1 min-h-[34px] bg-[#241e15] text-amber-200 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmFireId(emp.id)}
                        className="px-2.5 py-1 min-h-[34px] bg-red-950/60 border border-red-500/40 text-red-200 cursor-pointer"
                      >
                        Remove Safely
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: OFFICE, FURNITURE & PIXEL ASSET PREVIEW */}
      {tab === 'office' && (
        <div className="space-y-3">
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="font-bold text-amber-300">Furniture Spawner & Inventory Injector</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={selectedFurnType}
                onChange={(e) => setSelectedFurnType(e.target.value as FurnitureType)}
                aria-label="Furniture type"
                className="min-h-[38px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                {FURNITURE_CATALOG.map((item) => (
                  <option key={item.type} value={item.type}>
                    {item.name} ({item.availableYear}+)
                  </option>
                ))}
              </select>

              <select
                value={spawnDir}
                onChange={(e) => setSpawnDir(Number(e.target.value) as Direction)}
                aria-label="Spawn rotation"
                className="min-h-[38px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                <option value={0}>Rotation 0° (North)</option>
                <option value={1}>Rotation 90° (East)</option>
                <option value={2}>Rotation 180° (South)</option>
                <option value={3}>Rotation 270° (West)</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onAddFurnitureInventory(selectedFurnType)}
                className="px-3 py-1.5 min-h-[38px] bg-[#241e15] hover:bg-[#332a1d] border border-amber-500/40 text-amber-200 cursor-pointer"
              >
                Add +1 to Inventory
              </button>
              <button
                type="button"
                onClick={() => onSpawnFurnitureGrid(selectedFurnType, spawnDir)}
                className="px-3 py-1.5 min-h-[38px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
              >
                Spawn Onto Grid
              </button>
              <button
                type="button"
                onClick={onExpandStudio}
                className="px-3 py-1.5 min-h-[38px] bg-[#241e15] hover:bg-[#332a1d] border border-amber-500/40 text-sky-200 cursor-pointer"
              >
                Expand Studio (+12 Tiles)
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-500/20">
              {selectedFurnitureId ? (
                confirmRemoveSelectedFurn ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveSelectedFurniture(selectedFurnitureId);
                        setConfirmRemoveSelectedFurn(false);
                      }}
                      className="px-3 py-1.5 min-h-[36px] bg-red-600 text-white font-bold cursor-pointer"
                    >
                      Confirm Remove Selected
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveSelectedFurn(false)}
                      className="px-2.5 py-1.5 min-h-[36px] bg-[#241e15] text-amber-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveSelectedFurn(true)}
                    className="px-3 py-1.5 min-h-[36px] bg-red-950/60 border border-red-500/40 text-red-200 cursor-pointer"
                  >
                    Remove Selected Furniture
                  </button>
                )
              ) : (
                <span className="text-[11px] text-slate-400 font-sans">
                  Select any placed furniture on canvas to enable quick removal.
                </span>
              )}

              {confirmResetOffice ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetOfficeLayout();
                      setConfirmResetOffice(false);
                    }}
                    className="px-3 py-1.5 min-h-[36px] bg-red-600 text-white font-bold cursor-pointer"
                  >
                    Confirm Reset Office
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetOffice(false)}
                    className="px-2.5 py-1.5 min-h-[36px] bg-[#241e15] text-amber-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetOffice(true)}
                  className="px-3 py-1.5 min-h-[36px] bg-red-950/60 border border-red-500/40 text-red-200 cursor-pointer"
                >
                  Reset Office Test Layout
                </button>
              )}
            </div>
          </div>

          {/* Pixel Asset Sprite & Material Previewer */}
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-amber-300">Pixel Asset & Era Tier Previewer</div>
              <select
                value={previewEra}
                onChange={(e) =>
                  setPreviewEra(
                    e.target.value as 'retro_crt' | 'beige_tower' | 'flat_lcd' | 'modern_dual'
                  )
                }
                aria-label="Preview hardware tier"
                className="min-h-[34px] px-2 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                <option value="retro_crt">1980s Retro CRT</option>
                <option value="beige_tower">1990s Beige Tower</option>
                <option value="flat_lcd">2000s Flat LCD</option>
                <option value="modern_dual">Modern Dual OLED</option>
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {previewSprites.map((item) => (
                <div
                  key={item.dir}
                  className="bg-[#0f141c] border border-amber-500/25 p-2 flex flex-col items-center gap-1.5"
                >
                  {item.url ? (
                    <img
                      src={item.url}
                      alt={`${selectedFurnitureDef.name} ${item.dir * 90} degrees`}
                      className="pixel-canvas h-12 w-auto object-contain"
                    />
                  ) : null}
                  <span className="text-[10px] text-amber-200">{item.dir * 90}°</span>
                </div>
              ))}
            </div>

            <div className="pt-1">
              <div className="text-[11px] text-amber-200/80 mb-1.5">Floor Materials ({floorPreviews.length})</div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {floorPreviews.map((fl) => (
                  <div
                    key={fl.type}
                    title={`${fl.name} (${fl.availableYear}+)`}
                    className="bg-[#0f141c] border border-amber-500/25 p-1 flex flex-col items-center gap-1"
                  >
                    {fl.url ? (
                      <img src={fl.url} alt={fl.name} className="pixel-canvas w-7 h-7" />
                    ) : null}
                    <span className="text-[9px] text-slate-300 truncate max-w-full">
                      {fl.name.split(' ')[0]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: TECH, PROJECTS & MARKET */}
      {tab === 'tech' && (
        <div className="space-y-3">
          {/* Technologies & Engines */}
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="font-bold text-amber-300">Technology & Engine Unlocks</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onUnlockAllTechs}
                className="px-3 py-1.5 min-h-[38px] bg-amber-500 text-slate-950 font-bold cursor-pointer"
              >
                Unlock All Technologies
              </button>
              <button
                type="button"
                onClick={onUnlockAllEngines}
                className="px-3 py-1.5 min-h-[38px] bg-[#241e15] border border-amber-500/40 text-sky-200 cursor-pointer"
              >
                Unlock All & Max Engines
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={techPick}
                onChange={(e) => setTechPick(e.target.value)}
                aria-label="Select technology"
                className="flex-1 min-w-[160px] min-h-[38px] px-2 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                {TECHNOLOGIES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.availableYear})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onUnlockTech(techPick)}
                className="px-3 py-1.5 min-h-[38px] bg-[#241e15] border border-amber-500/40 text-amber-200 cursor-pointer"
              >
                Unlock Selected Tech
              </button>
            </div>

            {gameState.research.activeResearch && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-amber-200">Active R&D:</span>
                {[25, 50, 90].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => onSetResearchProgress(pct)}
                    className="px-2 py-1 min-h-[32px] bg-[#100e0a] border border-amber-500/30 text-amber-200 cursor-pointer"
                  >
                    {pct}%
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onCompleteResearch}
                  className="px-3 py-1 min-h-[32px] bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  Complete R&D Now
                </button>
              </div>
            )}
          </div>

          {/* Game Projects & Releases */}
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Test Projects & Release Scenarios</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={projGenre}
                onChange={(e) => setProjGenre(e.target.value as GenreId)}
                aria-label="Test project genre"
                className="min-h-[38px] px-2 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                {GENRES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>

              <select
                value={projPlatform}
                onChange={(e) => setProjPlatform(e.target.value)}
                aria-label="Test project platform"
                className="min-h-[38px] px-2 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                {PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.releaseYear})
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-[11px] font-sans text-amber-100 cursor-pointer">
              <input
                type="checkbox"
                checked={projReady}
                onChange={(e) => setProjReady(e.target.checked)}
                className="accent-amber-500"
              />
              Create test project already at 100% Ready-to-Release
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onCreateTestProject(projGenre, projPlatform, projReady)}
                className="px-3 py-1.5 min-h-[38px] bg-amber-500 text-slate-950 font-bold cursor-pointer"
              >
                Create Test Project
              </button>
              <button
                type="button"
                onClick={() => onGenerateTestRelease(projGenre, projPlatform)}
                className="px-3 py-1.5 min-h-[38px] bg-[#241e15] border border-amber-500/40 text-emerald-300 cursor-pointer"
              >
                Generate & Ship Instant Release
              </button>
            </div>

            {gameState.projects.map((proj) => (
              <div key={proj.id} className="bg-[#100e0a] border border-amber-500/25 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white truncate">{proj.title}</span>
                  <span className="text-amber-300">
                    {getProjectOverallProgress(proj)}% · Q{proj.estimatedQuality} · Bugs {proj.openBugs}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAdvanceProjectStage(proj.id)}
                    className="px-2 py-1 min-h-[32px] bg-[#241e15] border border-amber-500/30 text-amber-200 cursor-pointer"
                  >
                    +1 Stage
                  </button>
                  <button
                    type="button"
                    onClick={() => onCompleteProject(proj.id)}
                    className="px-2 py-1 min-h-[32px] bg-emerald-700 text-white cursor-pointer"
                  >
                    Finish 100%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onModifyProject(proj.id, {
                        estimatedQuality: Math.min(99, proj.estimatedQuality + 15),
                        hype: Math.min(100, proj.hype + 20),
                        openBugs: 0,
                      })
                    }
                    className="px-2 py-1 min-h-[32px] bg-[#241e15] border border-amber-500/30 text-sky-300 cursor-pointer"
                  >
                    Boost Q/Hype & Clear Bugs
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Market & Competitors */}
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Market Events, Trends & Sales Tick</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={evtTitle}
                onChange={(e) => setEvtTitle(e.target.value)}
                aria-label="Event title"
                className="flex-1 min-w-[160px] min-h-[36px] px-2.5 bg-[#0f0d09] border border-amber-500/40 text-white"
              />
              <select
                value={evtCategory}
                onChange={(e) => setEvtCategory(e.target.value as IndustryEvent['category'])}
                aria-label="Event category"
                className="min-h-[36px] px-2 bg-[#0f0d09] border border-amber-500/40 text-white"
              >
                <option value="trend">Trend</option>
                <option value="platform">Platform</option>
                <option value="competitor">Competitor</option>
                <option value="economy">Economy</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  onInjectMarketEvent(
                    evtTitle,
                    'Injected developer industry milestone for live testing.',
                    evtCategory
                  )
                }
                className="px-3 py-1.5 min-h-[36px] bg-[#241e15] border border-amber-500/40 text-amber-200 cursor-pointer"
              >
                Inject Event
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={hotGenrePick}
                onChange={(e) => setHotGenrePick(e.target.value as GenreId)}
                aria-label="Hot genre"
                className="min-h-[36px] px-2 bg-[#0f0d09] border border-amber-500/40 text-emerald-300"
              >
                {GENRES.map((g) => (
                  <option key={g.id} value={g.id}>
                    Hot: {g.name}
                  </option>
                ))}
              </select>
              <select
                value={coldGenrePick}
                onChange={(e) => setColdGenrePick(e.target.value as GenreId)}
                aria-label="Cold genre"
                className="min-h-[36px] px-2 bg-[#0f0d09] border border-amber-500/40 text-sky-300"
              >
                {GENRES.map((g) => (
                  <option key={g.id} value={g.id}>
                    Cold: {g.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onSetMarketTrends([hotGenrePick], [coldGenrePick])}
                className="px-3 py-1.5 min-h-[36px] bg-[#241e15] border border-amber-500/40 text-amber-200 cursor-pointer"
              >
                Apply Trends
              </button>
              <button
                type="button"
                onClick={onTriggerWeeklySales}
                className="px-3 py-1.5 min-h-[36px] bg-amber-500 text-slate-950 font-bold cursor-pointer"
              >
                Run Weekly Sales & Competitor Step
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: VISUAL TESTING & VIEWPORT QA */}
      {tab === 'visuals' && (
        <div className="space-y-3">
          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2.5">
            <div className="font-bold text-amber-300">Animation, Particle & Reduced-Motion Controls</div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateVisualSettings({
                    ...visualSettings,
                    animationsEnabled: !visualSettings.animationsEnabled,
                  })
                }
                className={`min-h-[40px] px-3 py-2 border flex items-center justify-between cursor-pointer ${
                  visualSettings.animationsEnabled
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                    : 'bg-[#100e0a] border-amber-500/25 text-slate-400'
                }`}
              >
                <span>Employee Animations</span>
                <span>{visualSettings.animationsEnabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateVisualSettings({
                    ...visualSettings,
                    particlesEnabled: !visualSettings.particlesEnabled,
                  })
                }
                className={`min-h-[40px] px-3 py-2 border flex items-center justify-between cursor-pointer ${
                  visualSettings.particlesEnabled
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                    : 'bg-[#100e0a] border-amber-500/25 text-slate-400'
                }`}
              >
                <span>Canvas Particles</span>
                <span>{visualSettings.particlesEnabled ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-amber-200/80">Effect Intensity</div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['off', 'low', 'medium', 'high'] as VisualEffectIntensity[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateVisualSettings({ ...visualSettings, effectIntensity: lvl })}
                    className={`min-h-[36px] border uppercase cursor-pointer ${
                      visualSettings.effectIntensity === lvl
                        ? 'bg-amber-500 text-slate-950 font-bold border-amber-300'
                        : 'bg-[#100e0a] border-amber-500/30 text-amber-200'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-amber-200/80">Reduced Motion Mode</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['system', 'on', 'off'] as ReducedMotionPreference[]).map((pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => onUpdateVisualSettings({ ...visualSettings, reducedMotion: pref })}
                    className={`min-h-[36px] border uppercase cursor-pointer ${
                      visualSettings.reducedMotion === pref
                        ? 'bg-amber-500 text-slate-950 font-bold border-amber-300'
                        : 'bg-[#100e0a] border-amber-500/30 text-amber-200'
                    }`}
                  >
                    {pref}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onTriggerVisualTest('dust')}
                className="px-3 py-1.5 min-h-[38px] bg-[#241e15] border border-amber-500/40 text-amber-200 cursor-pointer"
              >
                Trigger Placement Dust
              </button>
              <button
                type="button"
                onClick={() => onTriggerVisualTest('celebrate')}
                className="px-3 py-1.5 min-h-[38px] bg-amber-500 text-slate-950 font-bold cursor-pointer"
              >
                Trigger Launch Celebration Burst
              </button>
            </div>
          </div>

          <div className="bg-[#16130e] border border-amber-500/35 p-3 space-y-2">
            <div className="font-bold text-amber-300">Camera Zoom & Layout Targets</div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-amber-200">Zoom Level:</span>
              {[1, 2, 3, 4].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => onSetZoom(z)}
                  className={`px-3 py-1 min-h-[34px] border cursor-pointer ${
                    zoom === z ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-[#100e0a] border-amber-500/30'
                  }`}
                >
                  {z}x
                </button>
              ))}
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-300">
              Current Viewport: {telemetry.viewportWidth} × {telemetry.viewportHeight} · QA Breakpoints: 1920×1080, 1366×768, 768×1024, 390×844, 360×800
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
