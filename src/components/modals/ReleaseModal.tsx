import React from 'react';
import { Award, X } from 'lucide-react';
import { DISTRIBUTION_CHANNELS, PUBLISHER_OFFERS } from '../../data/eras';
import { PLATFORMS } from '../../data/platforms';
import { ReleasedGame } from '../../types';

interface ReleaseModalProps {
  game: ReleasedGame;
  onClose: () => void;
}

export const ReleaseModal: React.FC<ReleaseModalProps> = ({ game, onClose }) => {
  const platform = PLATFORMS.find((p) => p.id === game.platformId);
  const dist = DISTRIBUTION_CHANNELS.find((d) => d.id === game.distributionChannel);
  const pub = PUBLISHER_OFFERS.find((p) => p.id === game.publisherId);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg max-h-[calc(100dvh-1.5rem)] pixel-panel flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b-2 border-[#232e42] shrink-0">
          <div className="flex items-center gap-2 text-amber-400">
            <Award className="w-4 h-4 shrink-0" />
            <h2 className="font-pixel text-sm sm:text-base font-bold text-white">Game Shipped!</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close release modal"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto overscroll-contain min-h-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-white truncate">{game.title}</h3>
              <div className="text-xs text-slate-400 capitalize mt-0.5">
                {game.primaryGenre}
                {game.secondaryGenre ? ` / ${game.secondaryGenre}` : ''} · {platform?.name} · ${game.retailPrice}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {dist?.name ?? 'Direct'} · {pub?.name ?? 'Self-Published'}
              </div>
            </div>

            <div className="pixel-inset px-3.5 py-2 text-center font-mono-tabular shrink-0">
              <div className="text-[10px] text-slate-400">Avg Review</div>
              <div
                className={`text-xl font-bold ${
                  game.reviewScore >= 7.5
                    ? 'text-emerald-400'
                    : game.reviewScore >= 5.5
                    ? 'text-amber-300'
                    : 'text-red-400'
                }`}
              >
                {game.reviewScore.toFixed(1)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs font-mono-tabular pixel-inset p-3">
            <div>
              <div className="text-slate-400 text-[11px]">Build Quality</div>
              <div className="text-white font-semibold">{game.qualityScore}/100</div>
            </div>
            <div>
              <div className="text-slate-400 text-[11px]">Launch Hype</div>
              <div className="text-sky-300 font-semibold">{game.hypeAtLaunch}</div>
            </div>
            <div>
              <div className="text-slate-400 text-[11px]">Reputation</div>
              <div
                className={`font-semibold ${
                  game.reputationDelta >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {game.reputationDelta >= 0 ? '+' : ''}
                {game.reputationDelta}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-200">Press Reviews</div>
            {game.reviews.map((rev) => (
              <div
                key={rev.outlet}
                className="pixel-inset p-2.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-200">{rev.outlet}</span>
                  <span className="font-mono-tabular font-bold text-amber-300 shrink-0">
                    {rev.score.toFixed(1)} / 10
                  </span>
                </div>
                <p className="text-slate-400 text-[11px]">{rev.quote}</p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn w-full min-h-[44px] py-2.5 bg-[#e07a38] hover:bg-[#ea8748] border-2 border-[#f59e0b] text-slate-950 font-semibold text-xs cursor-pointer"
          >
            Continue Managing Studio
          </button>
        </div>
      </div>
    </div>
  );
};
