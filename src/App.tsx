/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { loadGameFromSlot, saveGameToSlot } from './save/indexedDb';
import { GameWorkspace } from './screens/GameWorkspace';
import { TitleScreen } from './screens/TitleScreen';
import { createNewGameState } from './simulation/engine/gameEngine';
import { GameState } from './types';

export default function App() {
  const [activeGame, setActiveGame] = useState<GameState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleStartNewGame = async (
    companyName: string,
    startYear: number,
    startingCapital: number
  ) => {
    setLoadError(null);
    const fresh = createNewGameState({ companyName, startYear, startingCapital });
    try {
      await saveGameToSlot(fresh.slotId, fresh);
    } catch {
      // Allow playing even if private browsing restricts IndexedDB
    }
    setActiveGame(fresh);
  };

  const handleLoadSave = async (slotId: string) => {
    setLoadError(null);
    try {
      const loaded = await loadGameFromSlot(slotId);
      if (loaded) {
        setActiveGame(loaded);
      } else {
        setLoadError('Saved studio not found.');
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load save file.');
    }
  };

  if (!activeGame) {
    return (
      <>
        {loadError && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-red-900/90 border border-red-500 text-xs text-white rounded">
            {loadError}
          </div>
        )}
        <TitleScreen onStartNewGame={handleStartNewGame} onLoadSave={handleLoadSave} />
      </>
    );
  }

  return (
    <GameWorkspace
      initialState={activeGame}
      onLoadSlot={handleLoadSave}
      onReturnToTitle={() => setActiveGame(null)}
    />
  );
}
