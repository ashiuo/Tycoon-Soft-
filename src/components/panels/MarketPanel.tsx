import React from 'react';
import { getAvailablePlatforms, getEraForYear } from '../../simulation/history/eraSystem';
import { GameState } from '../../types';

interface MarketPanelProps {
  gameState: GameState;
}

export const MarketPanel: React.FC<MarketPanelProps> = ({ gameState }) => {
  const era = getEraForYear(gameState.date.year);
  const platforms = getAvailablePlatforms(gameState.date.year);

  return (
    <div className="space-y-4">
      {/* Era & Trends Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-[#0f141c] border border-[#242e3f] rounded p-3.5">
          <div className="text-xs font-semibold text-white">{era.name}</div>
          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{era.description}</p>
          <div className="text-[11px] font-mono-tabular text-slate-300 mt-2">
            Market Scale: {era.marketSizeMultiplier}x · Quality Baseline: {era.qualityExpectation}/100
          </div>
        </div>

        <div className="bg-[#0f141c] border border-[#242e3f] rounded p-3.5 space-y-2">
          <div className="text-xs font-semibold text-white">Current Genre Demand</div>
          <div className="text-xs">
            <span className="text-emerald-400 font-medium">Hot Genres: </span>
            <span className="text-slate-200 capitalize">
              {gameState.market.trends.hotGenres.join(', ')}
            </span>
          </div>
          <div className="text-xs">
            <span className="text-amber-400 font-medium">Cooling Demand: </span>
            <span className="text-slate-300 capitalize">
              {gameState.market.trends.coldGenres.join(', ')}
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            Shipping a title in a hot genre boosts critic reception and launch sales.
          </div>
        </div>
      </div>

      {/* Active Platforms */}
      <div className="bg-[#0f141c] border border-[#242e3f] rounded overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-[#242e3f] text-xs font-semibold text-white">
          Active Platforms ({gameState.date.year})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#151c27] text-slate-400">
              <tr>
                <th className="py-2 px-3 font-medium">Platform</th>
                <th className="py-2 px-3 font-medium">Type</th>
                <th className="py-2 px-3 font-medium text-right">Share</th>
                <th className="py-2 px-3 font-medium text-right">License</th>
                <th className="py-2 px-3 font-medium text-right">Royalty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2736] font-mono-tabular">
              {platforms.map((p) => {
                const share = gameState.market.trends.platformShares[p.id] ?? p.baseMarketShare;
                return (
                  <tr key={p.id} className="hover:bg-[#151c27]/60">
                    <td className="py-2 px-3 font-sans font-medium text-slate-200">{p.name}</td>
                    <td className="py-2 px-3 font-sans capitalize text-slate-400">{p.category}</td>
                    <td className="py-2 px-3 text-right text-sky-300">{(share * 100).toFixed(1)}%</td>
                    <td className="py-2 px-3 text-right text-slate-300">
                      ${p.devLicenseCost.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400">
                      {(p.royaltyRate * 100).toFixed(0)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Competitor Studios */}
      <div className="bg-[#0f141c] border border-[#242e3f] rounded overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-[#242e3f] text-xs font-semibold text-white">
          Competing Studios
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#151c27] text-slate-400">
              <tr>
                <th className="py-2 px-3 font-medium">Company</th>
                <th className="py-2 px-3 font-medium">Specialty</th>
                <th className="py-2 px-3 font-medium text-right">Rep</th>
                <th className="py-2 px-3 font-medium text-right">Staff / R&D</th>
                <th className="py-2 px-3 font-medium">In Production / Latest</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2736]">
              {gameState.market.competitors.map((comp) => (
                <tr key={comp.id} className={!comp.active ? 'opacity-50' : ''}>
                  <td className="py-2 px-3 font-medium text-slate-200">
                    {comp.name} {!comp.active && '(Closed)'}
                  </td>
                  <td className="py-2 px-3 capitalize text-slate-400">{comp.specialtyGenre}</td>
                  <td className="py-2 px-3 text-right font-mono-tabular text-amber-300">
                    {comp.reputation}
                  </td>
                  <td className="py-2 px-3 text-right font-mono-tabular text-slate-300 whitespace-nowrap">
                    {comp.staffCount} · R&D {comp.researchLevel ?? 2}
                  </td>
                  <td className="py-2 px-3 text-slate-300">
                    {comp.activeProject && (
                      <div className="text-[11px] text-sky-300">
                        {comp.activeProject.title} ({Math.min(99, comp.activeProject.progressPct)}%)
                      </div>
                    )}
                    {comp.lastReleaseTitle && (
                      <div className="text-[11px] text-slate-400">
                        Last: {comp.lastReleaseTitle} ({comp.lastReleaseScore}/10)
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Industry News Feed */}
      <div className="bg-[#0f141c] border border-[#242e3f] rounded p-3.5 space-y-2">
        <div className="text-xs font-semibold text-white">Industry Feed</div>
        <div className="space-y-2 max-h-44 overflow-y-auto">
          {gameState.market.events.slice(0, 12).map((evt) => (
            <div key={evt.id} className="text-xs border-b border-[#1e2736] pb-1.5 last:border-b-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-200">{evt.title}</span>
                <span className="font-mono-tabular text-[11px] text-slate-500">
                  {evt.year}-{String(evt.month).padStart(2, '0')}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">{evt.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
