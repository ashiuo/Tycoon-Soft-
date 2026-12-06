import React from 'react';
import { DISTRIBUTION_CHANNELS, PUBLISHER_OFFERS } from '../../data/eras';
import { PLATFORMS } from '../../data/platforms';
import { GameState } from '../../types';

interface GamesCatalogPanelProps {
  gameState: GameState;
}

export const GamesCatalogPanel: React.FC<GamesCatalogPanelProps> = ({ gameState }) => {
  if (gameState.releasedGames.length === 0) {
    return (
      <div className="bg-[#0f141c] border border-[#242e3f] rounded p-8 text-center text-xs text-slate-400">
        No games shipped yet. Create and finish a project in the Projects panel to launch your studio's first title.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {gameState.releasedGames.map((game) => {
        const platform = PLATFORMS.find((p) => p.id === game.platformId);
        const dist = DISTRIBUTION_CHANNELS.find((d) => d.id === game.distributionChannel);
        const pub = PUBLISHER_OFFERS.find((p) => p.id === game.publisherId);
        const totalCost = game.developmentCost + game.marketingCost;
        const profit = game.totalRevenue + (game.publisherAdvance ?? 0) - totalCost;

        return (
          <div
            key={game.id}
            className="bg-[#0f141c] border border-[#242e3f] rounded p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-white truncate">{game.title}</h3>
                <div className="text-xs text-slate-400 capitalize mt-0.5">
                  {game.primaryGenre}
                  {game.secondaryGenre ? ` / ${game.secondaryGenre}` : ''} · {platform?.name} ·{' '}
                  {game.releaseYear}-{String(game.releaseMonth).padStart(2, '0')}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {dist?.name ?? 'Direct'} · {pub?.name ?? 'Self-Published'}
                </div>
              </div>

              <div className="text-right font-mono-tabular">
                <div
                  className={`text-sm font-bold ${
                    game.reviewScore >= 7.5
                      ? 'text-emerald-400'
                      : game.reviewScore >= 5.5
                      ? 'text-amber-300'
                      : 'text-red-400'
                  }`}
                >
                  {game.reviewScore.toFixed(1)} / 10
                </div>
                <div className="text-[11px] text-slate-400">
                  Quality {game.qualityScore} · {game.activeWeeksRemaining > 0 ? 'On Sale' : 'Catalog'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono-tabular bg-[#151c27] p-2.5 rounded">
              <div>
                <div className="text-[11px] text-slate-400">Units Sold</div>
                <div className="text-white font-semibold">{game.unitsSold.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Revenue</div>
                <div className="text-emerald-400 font-semibold">
                  ${game.totalRevenue.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Net Profit</div>
                <div
                  className={`font-semibold ${
                    profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {profit >= 0 ? '+' : '-'}${Math.abs(profit).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="space-y-1 pt-1">
              {game.reviews.map((rev) => (
                <div key={rev.outlet} className="text-[11px] text-slate-400">
                  <span className="text-slate-200 font-medium">{rev.outlet}</span>{' '}
                  <span className="font-mono-tabular text-amber-300">({rev.score})</span>: {rev.quote}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
