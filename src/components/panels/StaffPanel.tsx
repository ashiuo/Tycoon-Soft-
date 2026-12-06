import React, { useState } from 'react';
import { Plus, RefreshCw, Trash2, UserPlus, Users } from 'lucide-react';
import { PROFESSION_META, SPECIALIZATION_META, TRAIT_META } from '../../data/names';
import { PRICING_CONFIG } from '../../data/pricingConfig';
import { getCatalogItem } from '../../simulation/office/gridSystem';
import {
  EmployeeSkills,
  GameState,
  RecruitmentCandidate,
  TeamTaskKind,
  TeamWorkloadMode,
} from '../../types';

interface StaffPanelProps {
  gameState: GameState;
  onHire: (candidate: RecruitmentCandidate, teamId?: string | null) => void;
  onFire: (employeeId: string) => void;
  onTrain: (employeeId: string, skill: keyof EmployeeSkills) => void;
  onRefreshCandidates: () => void;
  onCreateTeam: (name: string) => void;
  onDisbandTeam: (teamId: string) => void;
  onAssignEmployeeToTeam: (employeeId: string, teamId: string | null) => void;
  onUpdateTeamSettings: (
    teamId: string,
    updates: { name?: string; leaderId?: string | null; workloadMode?: TeamWorkloadMode }
  ) => void;
  onAssignTeamTask: (teamId: string, taskKind: TeamTaskKind, targetId?: string | null) => void;
}

export const StaffPanel: React.FC<StaffPanelProps> = ({
  gameState,
  onHire,
  onFire,
  onTrain,
  onRefreshCandidates,
  onCreateTeam,
  onDisbandTeam,
  onAssignEmployeeToTeam,
  onUpdateTeamSettings,
  onAssignTeamTask,
}) => {
  const [tab, setTab] = useState<'staff' | 'teams' | 'recruit'>('staff');
  const [confirmFireId, setConfirmFireId] = useState<string | null>(null);
  const [newTeamName, setNewTeamName] = useState('');
  const [hireTeamId, setHireTeamId] = useState<string>(gameState.teams[0]?.id ?? '');

  const freeDesks = gameState.office.furniture.filter(
    (f) => f.assignedEmployeeId === null && getCatalogItem(f.type).isWorkstation
  ).length;

  const handleCreateTeamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    onCreateTeam(newTeamName.trim());
    setNewTeamName('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-[#0f141c] p-1 rounded border border-[#242e3f] max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('staff')}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'staff' ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            Staff ({gameState.employees.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('teams')}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'teams' ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            Teams ({gameState.teams.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('recruit')}
            className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'recruit' ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            Recruit ({gameState.candidates.length})
          </button>
        </div>

        <div className="text-xs text-slate-400 font-mono-tabular">
          Open workstations: <span className="text-slate-200 font-semibold">{freeDesks}</span>
        </div>
      </div>

      {tab === 'staff' && (
        <div className="space-y-2.5">
          {gameState.employees.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">
              Your studio has no employees yet. Switch to Recruit to hire staff.
            </div>
          ) : (
            gameState.employees.map((emp) => {
              const meta = PROFESSION_META[emp.profession];
              const primarySkill = meta.primarySkill;
              const specMeta = SPECIALIZATION_META[emp.specialization ?? meta.specializations[0]];
              const activeProject = gameState.projects.find((p) => p.id === emp.assignedProjectId);
              const roomMismatch =
                emp.assignedDeskId &&
                emp.assignedRoomType &&
                emp.assignedRoomType !== 'unassigned' &&
                emp.assignedRoomType !== meta.preferredRoom;

              return (
                <div
                  key={emp.id}
                  className="bg-[#0f141c] border border-[#242e3f] rounded p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">
                        {emp.name}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          · {meta.label} · Lv.{emp.level}
                        </span>
                      </div>
                      <div className="text-[11px] text-amber-300/90 mt-0.5">
                        Spec: {specMeta.label} (Tier {emp.specializationLevel ?? 1})
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {emp.traits.map((t) => TRAIT_META[t].label).join(' · ')}
                        {' · '}
                        {!emp.assignedDeskId ? (
                          <span className="text-amber-400">Needs workstation</span>
                        ) : roomMismatch ? (
                          <span className="text-amber-400">Wrong room ({emp.assignedRoomType})</span>
                        ) : (
                          <span className="text-emerald-400">Desk assigned</span>
                        )}
                        {activeProject && (
                          <span className="text-sky-300"> · Project: {activeProject.title}</span>
                        )}
                      </div>
                    </div>

                    <div className="text-right font-mono-tabular shrink-0">
                      <div className="text-xs font-semibold text-slate-200">
                        ${emp.monthlySalary.toLocaleString()}/mo
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Prod {(emp.productivity * 100).toFixed(0)}%
                      </div>
                    </div>
                  </div>

                  {/* Skill & Well-being row */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-[11px] font-mono-tabular">
                    <div className="bg-[#151c27] px-2 py-1 rounded">
                      <span className="text-slate-400">Prog </span>
                      <span className="text-white">{emp.skills.programming}</span>
                    </div>
                    <div className="bg-[#151c27] px-2 py-1 rounded">
                      <span className="text-slate-400">Design </span>
                      <span className="text-white">{emp.skills.design}</span>
                    </div>
                    <div className="bg-[#151c27] px-2 py-1 rounded">
                      <span className="text-slate-400">Art </span>
                      <span className="text-white">{emp.skills.art}</span>
                    </div>
                    <div className="bg-[#151c27] px-2 py-1 rounded">
                      <span className="text-slate-400">Morale </span>
                      <span className={emp.morale >= 60 ? 'text-emerald-400' : 'text-amber-400'}>
                        {Math.round(emp.morale)}%
                      </span>
                    </div>
                    <div className="bg-[#151c27] px-2 py-1 rounded">
                      <span className="text-slate-400">Fatigue </span>
                      <span className={emp.fatigue < 65 ? 'text-slate-200' : 'text-red-400'}>
                        {Math.round(emp.fatigue)}%
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#1e2736]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onTrain(emp.id, primarySkill)}
                        className="px-2.5 py-1 text-xs bg-[#1d2738] hover:bg-[#27354c] text-slate-100 rounded cursor-pointer"
                      >
                        Train {primarySkill} (${PRICING_CONFIG.staff.trainingWorkshopCost.toLocaleString()})
                      </button>

                      <select
                        aria-label={`Assign ${emp.name} to team`}
                        value={emp.teamId ?? ''}
                        onChange={(e) => onAssignEmployeeToTeam(emp.id, e.target.value || null)}
                        className="px-2 py-1 text-xs bg-[#151c27] border border-[#2a3447] rounded text-slate-200"
                      >
                        <option value="">No Team</option>
                        {gameState.teams.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {confirmFireId === emp.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onFire(emp.id);
                            setConfirmFireId(null);
                          }}
                          className="px-2.5 py-1 text-xs bg-red-600 text-white rounded cursor-pointer"
                        >
                          Confirm Let Go
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmFireId(null)}
                          className="text-xs text-slate-400 hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmFireId(emp.id)}
                        className="text-xs text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'teams' && (
        <div className="space-y-3">
          <form onSubmit={handleCreateTeamSubmit} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              maxLength={32}
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="New team name (e.g. Strike Team B)..."
              className="flex-1 min-w-[180px] px-3 py-2 bg-[#0f141c] border border-[#2a3447] rounded text-xs text-white"
            />
            <button
              type="submit"
              className="px-3 py-2 text-xs font-semibold bg-[#e07a38] hover:bg-[#ea8748] text-slate-950 rounded flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Team</span>
            </button>
          </form>

          {gameState.teams.map((team) => {
            const members = gameState.employees.filter((e) => team.memberIds.includes(e.id));
            const assignedProject = team.assignedProjectId
              ? gameState.projects.find((p) => p.id === team.assignedProjectId)
              : null;
            const isBusyProject = assignedProject && assignedProject.status === 'in_development';

            return (
              <div
                key={team.id}
                className="bg-[#0f141c] border border-[#242e3f] rounded p-3.5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Users className="w-4 h-4 text-[#e07a38] shrink-0" />
                      <span className="truncate">{team.name}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {members.length} member(s) · Status:{' '}
                      {team.taskKind === 'project' && assignedProject ? (
                        <span className="text-sky-300">Developing "{assignedProject.title}"</span>
                      ) : team.taskKind === 'research' ? (
                        <span className="text-emerald-300">Dedicated to R&D</span>
                      ) : (
                        <span className="text-slate-300">Idle / Ready</span>
                      )}
                    </div>
                  </div>

                  {gameState.teams.length > 1 && (
                    <button
                      type="button"
                      disabled={Boolean(isBusyProject)}
                      onClick={() => onDisbandTeam(team.id)}
                      title={isBusyProject ? 'Finish active project before disbanding' : 'Disband team'}
                      className={`p-1.5 rounded border text-xs ${
                        isBusyProject
                          ? 'border-[#202836] text-slate-600 cursor-not-allowed'
                          : 'border-[#2a3447] text-slate-400 hover:text-red-400 cursor-pointer'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Team Lead</label>
                    <select
                      value={team.leaderId ?? ''}
                      onChange={(e) =>
                        onUpdateTeamSettings(team.id, { leaderId: e.target.value || null })
                      }
                      className="w-full px-2.5 py-1.5 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
                    >
                      <option value="">No Leader</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({PROFESSION_META[m.profession].label})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Workload Pace</label>
                    <select
                      value={team.workloadMode}
                      onChange={(e) =>
                        onUpdateTeamSettings(team.id, {
                          workloadMode: e.target.value as TeamWorkloadMode,
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-[#151c27] border border-[#2a3447] rounded text-xs text-white"
                    >
                      <option value="sustainable">Sustainable (Low Fatigue, 94% pace)</option>
                      <option value="focused">Focused (Balanced, 105% pace)</option>
                      <option value="crunch">Crunch (+18% pace, high fatigue/bug risk)</option>
                    </select>
                  </div>
                </div>

                {/* Members list */}
                <div className="space-y-1">
                  <div className="text-[11px] text-slate-400">Roster & Specializations</div>
                  {members.length === 0 ? (
                    <div className="text-xs text-slate-500 italic">
                      Assign staff to this team from the Staff tab.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {members.map((m) => (
                        <div
                          key={m.id}
                          className="bg-[#151c27] border border-[#222d3f] rounded px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <div className="text-slate-200 font-medium truncate">{m.name}</div>
                            <div className="text-slate-400 truncate">
                              {PROFESSION_META[m.profession].label} ·{' '}
                              {SPECIALIZATION_META[m.specialization]?.label}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onAssignEmployeeToTeam(m.id, null)}
                            className="text-slate-400 hover:text-red-300 shrink-0 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Task controls */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1e2736]">
                  {gameState.research.activeResearch && team.taskKind !== 'research' && (
                    <button
                      type="button"
                      disabled={Boolean(isBusyProject)}
                      onClick={() => onAssignTeamTask(team.id, 'research')}
                      className={`px-2.5 py-1.5 text-xs rounded border ${
                        isBusyProject
                          ? 'bg-[#151c27] border-[#202836] text-slate-500 cursor-not-allowed'
                          : 'bg-[#1b2638] border-sky-600/60 text-sky-200 hover:bg-[#23324a] cursor-pointer'
                      }`}
                    >
                      Assign to Active Research
                    </button>
                  )}
                  {team.taskKind !== 'idle' && (
                    <button
                      type="button"
                      onClick={() => onAssignTeamTask(team.id, 'idle')}
                      className="px-2.5 py-1.5 text-xs rounded border border-[#2a3447] text-slate-300 hover:text-white cursor-pointer"
                    >
                      Stand Down to Idle
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'recruit' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Candidates scaled to {gameState.date.year} market & studio reputation ({gameState.company.reputation}).
            </span>
            <button
              type="button"
              onClick={onRefreshCandidates}
              className="px-3 py-1.5 text-xs bg-[#0f141c] border border-[#2a3447] hover:border-slate-500 rounded text-slate-200 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Scout New Talent (${PRICING_CONFIG.staff.candidateSearchCost.toLocaleString()})</span>
            </button>
          </div>

          {gameState.teams.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">Assign new hires to:</span>
              <select
                value={hireTeamId}
                onChange={(e) => setHireTeamId(e.target.value)}
                className="px-2.5 py-1 bg-[#0f141c] border border-[#2a3447] rounded text-xs text-white"
              >
                <option value="">Unassigned (Pool)</option>
                {gameState.teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {gameState.candidates.map((cand) => {
              const meta = PROFESSION_META[cand.profession];
              const specMeta = SPECIALIZATION_META[cand.specialization ?? meta.specializations[0]];
              const primaryVal = cand.skills[meta.primarySkill];
              const canPay = Boolean(gameState.devOverrides?.unlimitedMoney) || gameState.finance.cash >= cand.hiringFee;
              return (
                <div
                  key={cand.id}
                  className="bg-[#0f141c] border border-[#242e3f] rounded p-3 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{cand.name}</div>
                        <div className="text-xs text-amber-300/90">
                          {meta.label} · Lv.{cand.level}
                        </div>
                        <div className="text-[11px] text-sky-300 mt-0.5">
                          {specMeta.label}
                        </div>
                      </div>
                      <div className="text-right font-mono-tabular text-xs shrink-0">
                        <div className="text-slate-200">${cand.requestedSalary.toLocaleString()}/mo</div>
                        <div className="text-slate-400">Fee ${cand.hiringFee.toLocaleString()}</div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 mt-1.5">
                      Primary {meta.primarySkill}:{' '}
                      <strong className="text-white font-mono-tabular">{primaryVal}</strong> ·{' '}
                      {cand.traits.map((t) => TRAIT_META[t].label).join(', ')}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canPay}
                    onClick={() => onHire(cand, hireTeamId || null)}
                    className={`w-full py-1.5 px-3 text-xs font-semibold rounded flex items-center justify-center gap-1.5 transition-colors ${
                      canPay
                        ? 'bg-[#e07a38] hover:bg-[#ea8748] text-slate-950 cursor-pointer'
                        : 'bg-[#1e2634] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Hire {cand.name.split(' ')[0]}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
