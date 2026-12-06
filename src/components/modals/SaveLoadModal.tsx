import React, { useEffect, useState } from 'react';
import { FolderOpen, Save, Trash2, X } from 'lucide-react';
import { deleteSaveSlot, listSaveSlots, saveGameToSlot } from '../../save/indexedDb';
import { GameState, SaveSlotMeta } from '../../types';

interface SaveLoadModalProps {
  gameState: GameState;
  onClose: () => void;
  onLoadSlot: (slotId: string) => void;
  onReturnToTitle: () => void;
  onNotify: (msg: string) => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  gameState,
  onClose,
  onLoadSlot,
  onReturnToTitle,
  onNotify,
}) => {
  const [slots, setSlots] = useState<SaveSlotMeta[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadList = async () => {
    try {
      setSlots(await listSaveSlots());
    } catch {
      setSlots([]);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleSaveCurrent = async (slotId: string) => {
    setSaving(true);
    try {
      await saveGameToSlot(slotId, gameState);
      await loadList();
      onNotify(`Saved "${gameState.company.name}" to local storage.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slotId: string) => {
    await deleteSaveSlot(slotId);
    setConfirmDeleteId(null);
    await loadList();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[calc(100dvh-1.5rem)] bg-[#151c27] border border-[#2d394e] rounded-lg flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#242e3f] shrink-0">
          <h2 className="font-display text-base font-semibold text-white">Save & Load Studio</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save menu"
            className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto overscroll-contain min-h-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveCurrent(gameState.slotId)}
              className="px-3.5 py-2 min-h-[38px] bg-[#e07a38] hover:bg-[#ea8748] text-slate-950 font-semibold text-xs rounded flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Current Slot</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveCurrent(`slot_${Date.now()}`)}
              disabled={saving}
              className="px-3.5 py-2 min-h-[38px] bg-[#232f42] hover:bg-[#2c3b52] text-slate-100 text-xs font-medium rounded cursor-pointer"
            >
              Save as New Slot
            </button>

            <button
              type="button"
              onClick={onReturnToTitle}
              className="px-3 py-2 min-h-[38px] text-xs text-slate-300 hover:text-white border border-[#2a3447] rounded cursor-pointer sm:ml-auto"
            >
              Title Screen
            </button>
          </div>

          <div className="space-y-2">
            {slots.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center">No saved slots yet.</div>
            ) : (
              slots.map((slot) => (
                <div
                  key={slot.slotId}
                  className="bg-[#0f141c] border border-[#242e3f] rounded p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{slot.companyName}</div>
                    <div className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                      Year {slot.currentYear} · ${slot.cash.toLocaleString()} · {slot.employeeCount} staff
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSaveCurrent(slot.slotId)}
                      className="px-2.5 py-1.5 min-h-[34px] text-xs bg-[#1b2433] hover:bg-[#253145] text-slate-200 rounded cursor-pointer"
                    >
                      Overwrite
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadSlot(slot.slotId)}
                      className="px-2.5 py-1.5 min-h-[34px] text-xs bg-[#232f42] hover:bg-[#2e3e57] text-white rounded flex items-center gap-1 cursor-pointer"
                    >
                      <FolderOpen className="w-3 h-3" />
                      <span>Load</span>
                    </button>
                    {confirmDeleteId === slot.slotId ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(slot.slotId)}
                        className="px-2.5 py-1.5 min-h-[34px] text-xs bg-red-600 text-white rounded cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(slot.slotId)}
                        aria-label={`Delete ${slot.companyName}`}
                        className="p-2 text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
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
