import React, { useState } from 'react';
import { Megaphone, Plus, Rocket } from 'lucide-react';
import { DISTRIBUTION_CHANNELS, PUBLISHER_OFFERS } from '../../data/eras';
import { GAME_FEATURES, GENRES, TARGET_AUDIENCES } from '../../data/genres';
import { PLATFORMS } from '../../data/platforms';
import {
  getAvailableDistributionChannels,
  getAvailableEngines,
  getAvailableFeatures,
  getAvailableMarketingChannels,
  getAvailablePlatforms,
  getAvailablePublisherOffers,
} from '../../simulation/history/eraSystem';
import {
  CreateProjectInput,
  DEV_STAGE_LABELS,
  evaluateTeamForProject,
  getGenreComboMultiplier,
  getProjectOverallProgress,
} from '../../simulation/projects/projectSystem';
import {
  DistributionChannelId,
  GameState,
  GenreId,
  MarketingChannelId,
  PublisherId,
  TargetAudience,
} from '../../types';

interface ProjectsPanelProps {
  gameState: GameState;
  onCreateProject: (input: CreateProjectInput) => void;
  onToggleEmployee: (projectId: string, employeeId: string) => void;
  onRunMarketing: (projectId: string, channelId: MarketingChannelId) => void;
  onReleaseProject: (projectId: string) => void;
}

export const ProjectsPanel: React.FC<ProjectsPanelProps> = ({
  gameState,
  onCreateProject,
  onToggleEmployee,
  onRunMarketing,
  onReleaseProject,
}) => {
  const [tab, setTab] = useState<'active' | 'new'>(
    gameState.projects.length > 0 ? 'active' : 'new'
  );

  const unlimitedMoney = Boolean(gameState.devOverrides?.unlimitedMoney);
  const bypassEra = Boolean(gameState.devOverrides?.bypassEraUnlocks);
  const platforms = getAvailablePlatforms(gameState.date.year, bypassEra);
  const engines = getAvailableEngines(gameState.date.year, gameState.research.availableEngines, bypassEra);
  const features = getAvailableFeatures(gameState.date.year, gameState.research.unlockedTechIds, bypassEra);
  const marketingChannels = getAvailableMarketingChannels(gameState.date.year, bypassEra);
  const distributionChannels = getAvailableDistributionChannels(gameState.date.year, bypassEra);
  const publisherOffers = getAvailablePublisherOffers(gameState.date.year, gameState.company.reputation, bypassEra);

  const availableTeams = gameState.teams.filter(
    (t) =>
      !(
        t.taskKind === 'project' &&
        t.assignedProjectId &&
        gameState.projects.some((p) => p.id === t.assignedProjectId && p.status === 'in_development')
      ) && t.memberIds.length > 0
  );

  const [title, setTitle] = useState('');
  const [primaryGenre, setPrimaryGenre] = useState<GenreId>('action');
  const [secondaryGenre, setSecondaryGenre] = useState<GenreId | ''>('');
  const [platformId, setPlatformId] = useState(platforms[0]?.id ?? 'ibm_dos');
  const [engineId, setEngineId] = useState(engines[0]?.id ?? 'engine_basic_text');
  const [targetAudience, setTargetAudience] = useState<TargetAudience>('everyone');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(['feat_high_score']);
  const [budget, setBudget] = useState(8000);
  const [retailPrice, setRetailPrice] = useState(gameState.date.year >= 2010 ? 25 : 40);
  const [distributionChannel, setDistributionChannel] = useState<DistributionChannelId>(
    distributionChannels[distributionChannels.length - 1]?.id ?? 'self_physical'
  );
  const [publisherId, setPublisherId] = useState<PublisherId>('self');
  const [selectedTeamId, setSelectedTeamId] = useState<string>(availableTeams[0]?.id ?? '');
  const [manualAssignedIds, setManualAssignedIds] = useState<string[]>(
    gameState.employees.filter((e) => !e.assignedProjectId).map((e) => e.id)
  );

  const selectedPlatform = platforms.find((p) => p.id === platformId) ?? platforms[0];
  const selectedEngine = engines.find((e) => e.id === engineId) ?? engines[0];
  const selectedDist =
    distributionChannels.find((d) => d.id === distributionChannel) ?? distributionChannels[0];
  const selectedPub = publisherOffers.find((p) => p.id === publisherId) ?? publisherOffers[0];

  const resolvedEmployeeIds = selectedTeamId
    ? gameState.teams.find((t) => t.id === selectedTeamId)?.memberIds ?? []
    : manualAssignedIds;

  const draftTeamMembers = gameState.employees.filter((e) => resolvedEmployeeIds.includes(e.id));
  const draftEvaluation = evaluateTeamForProject(
    draftTeamMembers,
    primaryGenre,
    selectedEngine,
    selectedFeatures
  );

  const featureCost = selectedFeatures.reduce((s, fid) => {
    const f = GAME_FEATURES.find((item) => item.id === fid);
    return s + (f ? f.budgetCost : 0);
  }, 0);
  const upfrontTotal =
    budget +
    featureCost +
    (selectedPlatform?.devLicenseCost ?? 0) +
    (selectedEngine && !selectedEngine.isProprietary ? selectedEngine.licenseCost : 0) +
    (selectedDist?.upfrontCost ?? 0);
  const netNeeded = Math.max(0, upfrontTotal - (selectedPub?.advanceAmount ?? 0));

  const comboMult = getGenreComboMultiplier(
    primaryGenre,
    secondaryGenre === '' ? null : secondaryGenre
  );

  const toggleFeature = (fid: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(fid) ? prev.filter((id) => id !== fid) : [...prev, fid]
    );
  };

  const toggleStaffDraft = (empId: string) => {
    setManualAssignedIds((prev) =>
      prev.includes(empId) ? prev.filter((id) => id !== empId) : [...prev, empId]
    );
  };

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlatform || !selectedEngine) return;
    onCreateProject({
      title: title.trim() || `Project ${gameState.releasedGames.length + gameState.projects.length + 1}`,
      primaryGenre,
      secondaryGenre: secondaryGenre === '' || secondaryGenre === primaryGenre ? null : secondaryGenre,
      platformId: selectedPlatform.id,
      engineId: selectedEngine.id,
      targetAudience,
      selectedFeatures,
      budget,
      assignedTeamId: selectedTeamId || null,
      assignedEmployeeIds: resolvedEmployeeIds,
      retailPrice,
      distributionChannel: selectedDist?.id ?? 'self_physical',
      publisherId: selectedPub?.id ?? 'self',
      startedDay: gameState.date.totalDays,
    });
    setTitle('');
    setTab('active');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 bg-[#0f141c] p-1 rounded border border-[#242e3f] w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tab === 'active' ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
          }`}
        >
          In Development ({gameState.projects.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('new')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
            tab === 'new' ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Game Project</span>
        </button>
      </div>

      {tab === 'active' && (
        <div className="space-y-3">
          {gameState.projects.length === 0 ? (
            <div className="bg-[#0f141c] border border-[#242e3f] rounded p-6 text-center space-y-3">
              <p className="text-xs text-slate-400">No active game projects in development.</p>
              <button
                type="button"
                onClick={() => setTab('new')}
                className="px-4 py-2 text-xs font-semibold bg-[#e07a38] text-slate-950 rounded hover:bg-[#ea8748] cursor-pointer"
              >
                Start First Game Project
              </button>
            </div>
          ) : (
            gameState.projects.map((proj) => {
              const pct = getProjectOverallProgress(proj);
              const stage = proj.stages[proj.currentStageIndex];
              const plat = PLATFORMS.find((p) => p.id === proj.platformId);
              const assignedTeam = gameState.teams.find((t) => t.id === proj.assignedTeamId);
              const distDef = DISTRIBUTION_CHANNELS.find((d) => d.id === proj.distributionChannel);
              const pubDef = PUBLISHER_OFFERS.find((p) => p.id === proj.publisherId);
              const ready = proj.status === 'ready_to_release';

              return (
                <div
                  key={proj.id}
                  className="bg-[#0f141c] border border-[#242e3f] rounded p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white truncate">{proj.title}</h3>
                      <div className="text-xs text-slate-400 mt-0.5 capitalize">
                        {proj.primaryGenre}
                        {proj.secondaryGenre ? ` / ${proj.secondaryGenre}` : ''} · {plat?.name} · ${proj.retailPrice}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {assignedTeam ? `Team: ${assignedTeam.name}` : 'Custom Squad'} ·{' '}
                        {distDef?.name ?? 'Direct'} · {pubDef?.name ?? 'Self-Published'}
                      </div>
                    </div>

                    <div className="text-right font-mono-tabular shrink-0">
                      <div className="text-xs font-semibold text-amber-400">
                        Est. Quality {proj.estimatedQuality}/100
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Hype {Math.round(proj.hype)} · Open Bugs {proj.openBugs}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-medium">
                        {ready ? 'Completed — Ready to Launch' : DEV_STAGE_LABELS[stage.stage]}
                      </span>
                      <span className="font-mono-tabular text-slate-200">{pct}%</span>
                    </div>
                    <div className="h-2 bg-[#1a2230] rounded overflow-hidden">
                      <div
                        className={`h-full transition-all ${ready ? 'bg-emerald-500' : 'bg-[#e07a38]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 text-[11px] font-mono-tabular text-center">
                    <div className="bg-[#151c27] py-1 rounded">
                      <div className="text-slate-400">Prog</div>
                      <div className="text-white">{Math.round(proj.points.programming)}</div>
                    </div>
                    <div className="bg-[#151c27] py-1 rounded">
                      <div className="text-slate-400">Des</div>
                      <div className="text-white">{Math.round(proj.points.design)}</div>
                    </div>
                    <div className="bg-[#151c27] py-1 rounded">
                      <div className="text-slate-400">Art</div>
                      <div className="text-white">{Math.round(proj.points.art)}</div>
                    </div>
                    <div className="bg-[#151c27] py-1 rounded">
                      <div className="text-slate-400">Audio</div>
                      <div className="text-white">{Math.round(proj.points.sound)}</div>
                    </div>
                    <div className="bg-[#151c27] py-1 rounded">
                      <div className="text-slate-400">Polish</div>
                      <div className="text-white">{Math.round(proj.points.polish)}</div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-slate-400 mb-1.5">
                      Assigned Developers ({proj.assignedEmployeeIds.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {gameState.employees.map((emp) => {
                        const active = proj.assignedEmployeeIds.includes(emp.id);
                        const busyElsewhere =
                          !active &&
                          emp.assignedProjectId !== null &&
                          emp.assignedProjectId !== proj.id &&
                          gameState.projects.some(
                            (p) => p.id === emp.assignedProjectId && p.status === 'in_development'
                          );
                        return (
                          <button
                            key={emp.id}
                            type="button"
                            disabled={busyElsewhere}
                            onClick={() => onToggleEmployee(proj.id, emp.id)}
                            title={busyElsewhere ? 'Assigned to another active project' : undefined}
                            className={`px-2.5 py-1 text-xs rounded border transition-colors ${
                              active
                                ? 'bg-[#223047] border-sky-500 text-white cursor-pointer'
                                : busyElsewhere
                                ? 'bg-[#121720] border-[#1f2633] text-slate-600 cursor-not-allowed'
                                : 'bg-[#151c27] border-[#263142] text-slate-400 hover:text-slate-200 cursor-pointer'
                            }`}
                          >
                            {emp.name.split(' ')[0]} ({emp.profession.slice(0, 4)})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#1e2736]">
                    <div className="text-[11px] font-medium text-slate-400 mb-1.5 flex items-center gap-1">
                      <Megaphone className="w-3 h-3" />
                      <span>Marketing Campaigns ({gameState.date.year})</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {marketingChannels.map((ch) => {
                        const used = proj.activeMarketing.includes(ch.id);
                        const canPay = unlimitedMoney || gameState.finance.cash >= ch.cost;
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            disabled={used || !canPay}
                            onClick={() => onRunMarketing(proj.id, ch.id)}
                            className={`px-2.5 py-1 text-[11px] rounded border transition-colors ${
                              used
                                ? 'bg-emerald-900/30 border-emerald-600 text-emerald-300'
                                : canPay
                                ? 'bg-[#151c27] border-[#2a3447] text-slate-200 hover:border-amber-500 cursor-pointer'
                                : 'bg-[#151c27] border-[#202836] text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {ch.name} ({used ? 'Active' : `$${ch.cost.toLocaleString()}`})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {ready && (
                    <button
                      type="button"
                      onClick={() => onReleaseProject(proj.id)}
                      className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Rocket className="w-4 h-4" />
                      <span>Release "{proj.title}" to Market</span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'new' && (
        <form onSubmit={handleSubmitNew} className="space-y-4 bg-[#0f141c] border border-[#242e3f] rounded p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Game Title</label>
              <input
                type="text"
                maxLength={40}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Starfall Chronicles"
                className="w-full px-3 py-2 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Target Audience</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value as TargetAudience)}
                className="w-full px-3 py-2 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
              >
                {TARGET_AUDIENCES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Primary Genre</label>
              <select
                value={primaryGenre}
                onChange={(e) => setPrimaryGenre(e.target.value as GenreId)}
                className="w-full px-3 py-2 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
              >
                {GENRES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-300">Secondary Genre</label>
                {secondaryGenre && (
                  <span
                    className={`text-[11px] font-mono-tabular ${
                      comboMult > 1 ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {comboMult > 1 ? 'Great Combo (+12%)' : 'Unusual Combo (-8%)'}
                  </span>
                )}
              </div>
              <select
                value={secondaryGenre}
                onChange={(e) => setSecondaryGenre(e.target.value as GenreId | '')}
                className="w-full px-3 py-2 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
              >
                <option value="">None (Pure Genre)</option>
                {GENRES.filter((g) => g.id !== primaryGenre).map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Platform</label>
              <select
                value={platformId}
                onChange={(e) => setPlatformId(e.target.value)}
                className="w-full px-3 py-2 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
              >
                {platforms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (T{p.techTier} · ${p.devLicenseCost.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Game Engine</label>
              <select
                value={engineId}
                onChange={(e) => setEngineId(e.target.value)}
                className="w-full px-3 py-2 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
              >
                {engines.map((eng) => (
                  <option key={eng.id} value={eng.id}>
                    {eng.name}
                    {eng.version ? ` v${eng.version}.0` : ''} (T{eng.techTier} ·{' '}
                    {eng.isProprietary ? 'Owned' : `$${eng.licenseCost.toLocaleString()}`})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Distribution Channel</label>
              <select
                value={distributionChannel}
                onChange={(e) => setDistributionChannel(e.target.value as DistributionChannelId)}
                className="w-full px-3 py-2 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
              >
                {distributionChannels.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({Math.round(d.revenueCut * 100)}% fee · {d.reachMultiplier}x reach)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Publishing Model</label>
              <select
                value={publisherId}
                onChange={(e) => setPublisherId(e.target.value as PublisherId)}
                className="w-full px-3 py-2 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
              >
                {publisherOffers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.advanceAmount > 0 ? `+$${p.advanceAmount.toLocaleString()} adv · ` : ''}
                    {Math.round(p.royaltyShare * 100)}% cut)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Game Features ({selectedFeatures.length} selected)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {features.map((feat) => {
                const active = selectedFeatures.includes(feat.id);
                const supported = selectedEngine?.supportedFeatures.includes(feat.id) ?? true;
                return (
                  <button
                    key={feat.id}
                    type="button"
                    onClick={() => toggleFeature(feat.id)}
                    className={`px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#223047] border-[#e07a38] text-white'
                        : 'bg-[#151c27] border-[#263142] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {feat.name} (${feat.budgetCost.toLocaleString()}
                    {!supported ? ' · Engine Gap' : ''})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Production Budget</span>
                <span className="font-mono-tabular text-white">${budget.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={2000}
                max={40000}
                step={1000}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full accent-[#e07a38]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Launch Retail Price</span>
                <span className="font-mono-tabular text-white">${retailPrice}</span>
              </div>
              <input
                type="range"
                min={5}
                max={70}
                step={5}
                value={retailPrice}
                onChange={(e) => setRetailPrice(Number(e.target.value))}
                className="w-full accent-[#e07a38]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-300">
              Assign Development Team
            </label>
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full px-3 py-2 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
            >
              <option value="">Manual Squad Selection (Idle Staff)</option>
              {gameState.teams.map((t) => {
                const busy =
                  t.taskKind === 'project' &&
                  t.assignedProjectId &&
                  gameState.projects.some(
                    (p) => p.id === t.assignedProjectId && p.status === 'in_development'
                  );
                return (
                  <option key={t.id} value={t.id} disabled={Boolean(busy) || t.memberIds.length === 0}>
                    {t.name} ({t.memberIds.length} staff{busy ? ' · Busy on active game' : ''})
                  </option>
                );
              })}
            </select>

            {!selectedTeamId && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {gameState.employees.map((emp) => {
                  const busy =
                    emp.assignedProjectId !== null &&
                    gameState.projects.some(
                      (p) => p.id === emp.assignedProjectId && p.status === 'in_development'
                    );
                  const active = manualAssignedIds.includes(emp.id) && !busy;
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      disabled={busy}
                      onClick={() => toggleStaffDraft(emp.id)}
                      className={`px-2.5 py-1 text-xs rounded border ${
                        busy
                          ? 'bg-[#121720] border-[#1e2634] text-slate-600 cursor-not-allowed'
                          : active
                          ? 'bg-[#223047] border-sky-500 text-white cursor-pointer'
                          : 'bg-[#151c27] border-[#263142] text-slate-400 cursor-pointer'
                      }`}
                    >
                      {emp.name} {busy ? '(Busy)' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="bg-[#151c27] border border-[#242e3f] rounded p-2.5 text-[11px] space-y-1">
              <div className="text-slate-300">
                Team Synergy Bonus:{' '}
                <span className="font-mono-tabular text-emerald-400">
                  +{draftEvaluation.synergyBonus.toFixed(1)}
                </span>{' '}
                · Matched Genre Specialists:{' '}
                <span className="font-mono-tabular text-sky-300">
                  {draftEvaluation.matchedSpecialists}
                </span>
              </div>
              {draftEvaluation.skillGaps.length > 0 && (
                <div className="text-amber-400">
                  Gaps: {draftEvaluation.skillGaps.join(' · ')}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#242e3f]">
            <div className="text-xs">
              <span className="text-slate-400">Net Upfront Cash Needed: </span>
              <span
                className={`font-mono-tabular font-semibold ${
                  unlimitedMoney || gameState.finance.cash >= netNeeded ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {unlimitedMoney ? '$0 (Dev Unlimited)' : `$${netNeeded.toLocaleString()}`}
              </span>
              {selectedPub && selectedPub.advanceAmount > 0 && (
                <span className="text-[11px] text-emerald-400 ml-1.5">
                  (${selectedPub.advanceAmount.toLocaleString()} advance)
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={(!unlimitedMoney && gameState.finance.cash < netNeeded) || resolvedEmployeeIds.length === 0}
              className={`px-4 py-2 text-xs font-semibold rounded transition-colors ${
                (unlimitedMoney || gameState.finance.cash >= netNeeded) && resolvedEmployeeIds.length > 0
                  ? 'bg-[#e07a38] hover:bg-[#ea8748] text-slate-950 cursor-pointer'
                  : 'bg-[#1e2634] text-slate-500 cursor-not-allowed'
              }`}
            >
              Begin Development
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
