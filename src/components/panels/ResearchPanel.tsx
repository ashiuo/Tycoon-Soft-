import React, { useState } from 'react';
import { ArrowUpCircle, Check, FlaskConical } from 'lucide-react';
import { GAME_FEATURES } from '../../data/genres';
import { calculateEngineUpgradeCost, calculateProprietaryEngineCost } from '../../data/pricingConfig';
import { TECHNOLOGIES } from '../../data/technologies';
import {
  getAvailableFeatures,
  getMaxProprietaryEngineTier,
  getResearchableTechnologies,
} from '../../simulation/history/eraSystem';
import { GameState, TechCategory } from '../../types';

interface ResearchPanelProps {
  gameState: GameState;
  onStartResearch: (techId: string, teamId?: string | null) => void;
  onCreateEngine: (name: string, featureIds: string[]) => void;
  onUpgradeEngine: (engineId: string, featureIds: string[]) => void;
}

const CATEGORIES: Array<{ id: 'all' | TechCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'engine', label: 'Engine' },
  { id: 'programming', label: 'Code' },
  { id: 'graphics', label: 'Graphics' },
  { id: 'audio', label: 'Audio' },
  { id: 'ai', label: 'AI' },
  { id: 'physics', label: 'Physics' },
  { id: 'networking', label: 'Net' },
  { id: 'design', label: 'Design' },
  { id: 'tools', label: 'Tools' },
];

export const ResearchPanel: React.FC<ResearchPanelProps> = ({
  gameState,
  onStartResearch,
  onCreateEngine,
  onUpgradeEngine,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | TechCategory>('all');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [engineName, setEngineName] = useState(`${gameState.company.name} Engine`);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(['feat_high_score']);
  const [upgradeEngineId, setUpgradeEngineId] = useState<string>('');
  const [upgradeFeatures, setUpgradeFeatures] = useState<string[]>([]);

  const unlimitedMoney = Boolean(gameState.devOverrides?.unlimitedMoney);
  const bypassEra = Boolean(gameState.devOverrides?.bypassEraUnlocks);
  const unlockedSet = new Set(gameState.research.unlockedTechIds);
  const researchable = getResearchableTechnologies(
    gameState.date.year,
    gameState.research.unlockedTechIds,
    bypassEra
  );
  const researchableIds = new Set(researchable.map((t) => t.id));
  const active = gameState.research.activeResearch;
  const activeTech = active ? TECHNOLOGIES.find((t) => t.id === active.techId) : null;

  const canBuildEngine = bypassEra || unlockedSet.has('tech_engine_arch_1');
  const availableFeatures = getAvailableFeatures(
    gameState.date.year,
    gameState.research.unlockedTechIds,
    bypassEra
  );
  const engineCost = calculateProprietaryEngineCost(selectedFeatures.length);

  const proprietaryEngines = gameState.research.availableEngines.filter(
    (e) => e.isProprietary && e.id !== 'engine_basic_text'
  );
  const targetUpgradeEngine =
    proprietaryEngines.find((e) => e.id === upgradeEngineId) ?? proprietaryEngines[0] ?? null;
  const newFeaturesForUpgrade = targetUpgradeEngine
    ? upgradeFeatures.filter((fid) => !targetUpgradeEngine.supportedFeatures.includes(fid))
    : [];
  const maxEngineTier = bypassEra ? 5 : getMaxProprietaryEngineTier(gameState.research.unlockedTechIds);
  const nextUpgradeTier = targetUpgradeEngine
    ? Math.min(
        maxEngineTier,
        Math.max(
          targetUpgradeEngine.techTier,
          2 + Math.floor((targetUpgradeEngine.supportedFeatures.length + newFeaturesForUpgrade.length) / 2)
        )
      )
    : 1;
  const upgradeCost = targetUpgradeEngine
    ? calculateEngineUpgradeCost(
        newFeaturesForUpgrade.length,
        nextUpgradeTier > targetUpgradeEngine.techTier
      )
    : 0;

  const idleTeams = gameState.teams.filter(
    (t) =>
      !(
        t.taskKind === 'project' &&
        t.assignedProjectId &&
        gameState.projects.some((p) => p.id === t.assignedProjectId && p.status === 'in_development')
      )
  );

  const visibleTechs = TECHNOLOGIES.filter(
    (t) =>
      (bypassEra || t.availableYear <= gameState.date.year + 2) &&
      (categoryFilter === 'all' || t.category === categoryFilter)
  );

  const handleEngineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateEngine(engineName, selectedFeatures);
  };

  return (
    <div className="space-y-4">
      {active && activeTech && (
        <div className="bg-[#0f141c] border border-sky-500/50 rounded p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white">
              Researching: {activeTech.name} (Tier {activeTech.techTier})
            </span>
            <span className="font-mono-tabular text-sky-300">
              {active.pointsCompleted} / {active.pointsRequired} pts
            </span>
          </div>
          <div className="h-2 bg-[#1a2230] rounded overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all"
              style={{
                width: `${Math.min(100, Math.round((active.pointsCompleted / active.pointsRequired) * 100))}%`,
              }}
            />
          </div>
          <div className="text-[11px] text-slate-400">
            Researchers, assigned R&D teams, and Research Labs accelerate progress.
          </div>
        </div>
      )}

      {/* Technology Filters & Dedicated Team */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-200">
            Technology Tree ({gameState.date.year} Era)
          </div>
          {idleTeams.length > 0 && (
            <select
              aria-label="Dedicated research team"
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="px-2.5 py-1 bg-[#0f141c] border border-[#2a3447] rounded text-xs text-slate-200"
            >
              <option value="">Researchers Only</option>
              {idleTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  Assign Team: {t.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1 bg-[#0f141c] p-1 rounded border border-[#242e3f] max-w-full overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-[#e07a38] text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {visibleTechs.map((tech) => {
            const isUnlocked = unlockedSet.has(tech.id);
            const isAvailable = researchableIds.has(tech.id);
            const isYearLocked = !bypassEra && tech.availableYear > gameState.date.year;
            const isActive = active?.techId === tech.id;
            const canAffordTech = unlimitedMoney || gameState.finance.cash >= tech.researchCost;

            return (
              <div
                key={tech.id}
                className={`p-3 rounded border flex flex-col justify-between gap-2 ${
                  isUnlocked
                    ? 'bg-[#121f1c] border-emerald-700/50'
                    : 'bg-[#0f141c] border-[#242e3f]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{tech.name}</span>
                    <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                      {tech.availableYear} · T{tech.techTier}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{tech.description}</div>
                  <div className="text-[11px] text-slate-500 mt-1 font-mono-tabular capitalize">
                    {tech.category} · +{tech.qualityBonus} quality · {tech.researchPoints} pts
                  </div>
                </div>

                {isUnlocked ? (
                  <div className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Researched</span>
                  </div>
                ) : isActive ? (
                  <div className="text-xs text-sky-400 font-medium">In Progress...</div>
                ) : isYearLocked ? (
                  <div className="text-[11px] text-slate-500">Unlocks in {tech.availableYear}</div>
                ) : !isAvailable ? (
                  <div className="text-[11px] text-amber-400/80">
                    Requires:{' '}
                    {tech.prerequisites
                      .map((pid) => TECHNOLOGIES.find((item) => item.id === pid)?.name ?? pid)
                      .join(', ')}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={Boolean(active) || !canAffordTech}
                    onClick={() => onStartResearch(tech.id, selectedTeamId || null)}
                    className={`w-full py-1.5 px-3 text-xs font-semibold rounded flex items-center justify-center gap-1.5 ${
                      !active && canAffordTech
                        ? 'bg-[#e07a38] hover:bg-[#ea8748] text-slate-950 cursor-pointer'
                        : 'bg-[#1d2534] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Research (${tech.researchCost.toLocaleString()})</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Proprietary Engine Builder & Upgrader */}
      <div className="bg-[#0f141c] border border-[#242e3f] rounded p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-white">Proprietary Game Engine Studio</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Build and upgrade custom engines to eliminate licensing fees and support higher-tier hardware.
            </p>
          </div>
          <span className="text-[11px] font-mono-tabular text-slate-400">
            Owned: {gameState.research.availableEngines.length}
          </span>
        </div>

        {!canBuildEngine ? (
          <div className="text-xs text-amber-300/90">
            Research "Modular Engine Architecture" (available 1992) to unlock custom engine development.
          </div>
        ) : (
          <div className="space-y-4 pt-2 border-t border-[#1e2736]">
            {proprietaryEngines.length > 0 && (
              <div className="bg-[#151c27] border border-[#242e3f] rounded p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">Upgrade Existing Engine</span>
                  <select
                    value={targetUpgradeEngine?.id ?? ''}
                    onChange={(e) => setUpgradeEngineId(e.target.value)}
                    className="px-2.5 py-1 bg-[#0f141c] border border-[#2a3447] rounded text-xs text-white"
                  >
                    {proprietaryEngines.map((eng) => (
                      <option key={eng.id} value={eng.id}>
                        {eng.name} v{eng.version ?? 1}.0 (Tier {eng.techTier})
                      </option>
                    ))}
                  </select>
                </div>

                {targetUpgradeEngine && (
                  <>
                    <div className="text-[11px] font-mono-tabular text-slate-400">
                      Current: +{targetUpgradeEngine.qualityBonus} Quality · {targetUpgradeEngine.speedBonus}x Speed · {targetUpgradeEngine.supportedFeatures.length} features
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {availableFeatures
                        .filter((f) => !targetUpgradeEngine.supportedFeatures.includes(f.id))
                        .map((f) => {
                          const on = upgradeFeatures.includes(f.id);
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() =>
                                setUpgradeFeatures((prev) =>
                                  on ? prev.filter((id) => id !== f.id) : [...prev, f.id]
                                )
                              }
                              className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                                on
                                  ? 'bg-[#223047] border-sky-400 text-white'
                                  : 'bg-[#0f141c] border-[#263142] text-slate-400'
                              }`}
                            >
                              + {f.name}
                            </button>
                          );
                        })}
                    </div>
                    <button
                      type="button"
                      disabled={!unlimitedMoney && gameState.finance.cash < upgradeCost}
                      onClick={() => {
                        onUpgradeEngine(targetUpgradeEngine.id, newFeaturesForUpgrade);
                        setUpgradeFeatures([]);
                      }}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded flex items-center gap-1.5 ${
                        unlimitedMoney || gameState.finance.cash >= upgradeCost
                          ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                          : 'bg-[#1e2634] text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      <span>
                        Upgrade to v{(targetUpgradeEngine.version ?? 1) + 1}.0 ($
                        {upgradeCost.toLocaleString()})
                      </span>
                    </button>
                  </>
                )}
              </div>
            )}

            <form onSubmit={handleEngineSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Build New Engine</label>
                <input
                  type="text"
                  value={engineName}
                  onChange={(e) => setEngineName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {availableFeatures.map((f) => {
                  const on = selectedFeatures.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        setSelectedFeatures((prev) =>
                          on ? prev.filter((id) => id !== f.id) : [...prev, f.id]
                        )
                      }
                      className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                        on
                          ? 'bg-[#223047] border-[#e07a38] text-white'
                          : 'bg-[#151c27] border-[#263142] text-slate-400'
                      }`}
                    >
                      {GAME_FEATURES.find((item) => item.id === f.id)?.name}
                    </button>
                  );
                })}
              </div>
              <button
                type="submit"
                disabled={!unlimitedMoney && gameState.finance.cash < engineCost}
                className={`px-4 py-2 text-xs font-semibold rounded ${
                  unlimitedMoney || gameState.finance.cash >= engineCost
                    ? 'bg-[#e07a38] hover:bg-[#ea8748] text-slate-950 cursor-pointer'
                    : 'bg-[#1e2634] text-slate-500 cursor-not-allowed'
                }`}
              >
                Build Engine (${engineCost.toLocaleString()})
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
