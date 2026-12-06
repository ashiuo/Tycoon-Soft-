import React, { useEffect, useState } from 'react';
import { FolderOpen, Play, Trash2 } from 'lucide-react';
import { deleteSaveSlot, listSaveSlots } from '../save/indexedDb';
import { getAvailablePlatforms, getEraForYear } from '../simulation/history/eraSystem';
import { SaveSlotMeta } from '../types';

interface TitleScreenProps {
  onStartNewGame: (companyName: string, startYear: number, startingCapital: number) => void;
  onLoadSave: (slotId: string) => void;
}

const YEAR_PRESETS = [1980, 1985, 1990, 1995, 2000, 2008, 2015, 2022];

const CAPITAL_PRESETS = [
  { label: 'Garage Indie ($45,000)', value: 45000, note: 'Lean budget, careful hiring' },
  { label: 'Standard Studio ($85,000)', value: 85000, note: 'Balanced start with room to build' },
  { label: 'Venture Backed ($160,000)', value: 160000, note: 'Fast expansion & larger launch team' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStartNewGame, onLoadSave }) => {
  const [companyName, setCompanyName] = useState('Silverline Interactive');
  const [startYear, setStartYear] = useState(1984);
  const [startingCapital, setStartingCapital] = useState(85000);
  const [saves, setSaves] = useState<SaveSlotMeta[]>([]);
  const [loadingSaves, setLoadingSaves] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const era = getEraForYear(startYear);
  const platforms = getAvailablePlatforms(startYear);

  const refreshSaves = async () => {
    setLoadingSaves(true);
    try {
      const list = await listSaveSlots();
      setSaves(list);
    } catch {
      setSaves([]);
    } finally {
      setLoadingSaves(false);
    }
  };

  useEffect(() => {
    refreshSaves();
  }, []);

  const handleDelete = async (slotId: string) => {
    await deleteSaveSlot(slotId);
    setConfirmDeleteId(null);
    refreshSaves();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNewGame(companyName.trim() || 'Silverline Interactive', startYear, startingCapital);
  };

  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const target = e.currentTarget;
    window.setTimeout(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0f141c] text-slate-100 px-3 py-4 sm:p-6 flex flex-col">
      <div className="my-auto mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Left Column: New Studio Setup */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 min-w-0 w-full bg-[#151c27] border border-[#283345] rounded-lg p-4 sm:p-6 flex flex-col gap-5"
        >
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-amber-400 tracking-wide">
                Business & Game Development Simulation
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Studio Tycoon
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1.5 leading-relaxed">
                Found an independent game studio in any era from 1980 onward. Design your pixel-art office, recruit specialists, ship original titles, and navigate shifting hardware generations.
              </p>
            </div>

            <div className="space-y-4 pt-3 border-t border-[#242e3f]">
              <div>
                <label htmlFor="company-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Company Name
                </label>
                <input
                  id="company-name"
                  type="text"
                  maxLength={36}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  onFocus={handleInputFocus}
                  className="w-full min-h-[42px] px-3.5 py-2.5 bg-[#0f141c] border border-[#2d394e] rounded text-sm text-white focus:outline-none focus:border-amber-500"
                  placeholder="Enter studio name..."
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="start-year" className="text-xs font-medium text-slate-300">
                    Starting Year
                  </label>
                  <span className="font-mono-tabular text-sm font-semibold text-amber-400">
                    {startYear}
                  </span>
                </div>
                <input
                  id="start-year"
                  type="range"
                  min={1980}
                  max={2025}
                  value={startYear}
                  onChange={(e) => setStartYear(Number(e.target.value))}
                  className="w-full accent-[#e07a38] min-h-[28px]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {YEAR_PRESETS.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setStartYear(yr)}
                      className={`px-2.5 py-1.5 min-h-[34px] text-xs font-mono-tabular rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        startYear === yr
                          ? 'bg-[#e07a38] text-slate-950 border-[#e07a38] font-semibold'
                          : 'bg-[#0f141c] text-slate-300 border-[#283345] hover:border-slate-500'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Historical Era Preview */}
              <div className="bg-[#0f141c] border border-[#242e3f] rounded p-3.5 space-y-2">
                <div className="text-xs font-semibold text-slate-200">{era.name}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{era.description}</p>
                <div className="text-xs text-slate-400 pt-1 break-words">
                  <span>Active Platforms: </span>
                  <strong className="text-slate-200 font-medium">
                    {platforms.map((p) => p.name).join(', ')}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Starting Capital
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {CAPITAL_PRESETS.map((cap) => (
                    <button
                      key={cap.value}
                      type="button"
                      onClick={() => setStartingCapital(cap.value)}
                      className={`p-2.5 min-h-[44px] rounded border text-left transition-colors cursor-pointer ${
                        startingCapital === cap.value
                          ? 'bg-[#1d2738] border-[#e07a38] text-white'
                          : 'bg-[#0f141c] border-[#283345] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-xs font-semibold font-mono-tabular">
                        ${cap.value.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{cap.note}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] py-3 px-4 bg-[#e07a38] hover:bg-[#ea8748] text-slate-950 font-semibold text-sm rounded transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>Start Studio in {startYear}</span>
          </button>
        </form>

        {/* Right Column: Saved Studios (IndexedDB) */}
        <div className="lg:col-span-5 min-w-0 w-full bg-[#151c27] border border-[#283345] rounded-lg p-4 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-[#242e3f]">
            <h2 className="font-display text-base font-semibold text-white">Saved Studios</h2>
            <span className="text-xs font-mono-tabular text-slate-400">
              {saves.length} {saves.length === 1 ? 'slot' : 'slots'}
            </span>
          </div>

          <div className="mt-4 space-y-2.5 lg:max-h-[68vh] lg:overflow-y-auto">
            {loadingSaves ? (
              <div className="text-xs text-slate-400 py-8 text-center">Loading local saves...</div>
            ) : saves.length === 0 ? (
              <div className="text-xs text-slate-400 py-8 text-center space-y-2">
                <p>No saved studios found in browser storage.</p>
                <p className="text-slate-500">Create a new company above to begin.</p>
              </div>
            ) : (
              saves.map((slot) => (
                <div
                  key={slot.slotId}
                  className="bg-[#0f141c] border border-[#242e3f] rounded p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{slot.companyName}</div>
                      <div className="text-xs text-slate-400 font-mono-tabular mt-0.5">
                        Year {slot.currentYear} · Founded {slot.foundedYear} · {slot.employeeCount} staff
                      </div>
                    </div>
                    <div className="text-right font-mono-tabular text-xs font-semibold text-emerald-400 shrink-0">
                      ${slot.cash.toLocaleString()}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1.5 border-t border-[#1e2736]">
                    <span>
                      {slot.releasedCount} games · Rep {slot.reputation}
                    </span>
                    <div className="flex items-center gap-2">
                      {confirmDeleteId === slot.slotId ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDelete(slot.slotId)}
                            className="px-2.5 py-1.5 min-h-[34px] text-xs bg-red-600 text-white rounded hover:bg-red-500 cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 min-h-[34px] text-xs text-slate-300 hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(slot.slotId)}
                            aria-label={`Delete ${slot.companyName}`}
                            className="p-2 text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadSave(slot.slotId)}
                            className="px-3 py-1.5 min-h-[34px] bg-[#232f42] hover:bg-[#2d3c54] text-slate-100 text-xs font-medium rounded flex items-center gap-1.5 cursor-pointer"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>Continue</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
