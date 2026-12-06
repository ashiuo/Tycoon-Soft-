import React, { useEffect, useState } from 'react';
import { FolderOpen, Save, ShieldAlert, Trash2, Wrench, X } from 'lucide-react';
import { deleteSaveSlot, isDevSandboxSlot, listSaveSlots, saveGameToSlot } from '../../save/indexedDb';
import { GameState, SaveSlotMeta } from '../../types';

interface SaveLoadModalProps {
  gameState: GameState;
  devModeAvailable?: boolean;
  devModeActive?: boolean;
  onClose: () => void;
  onLoadSlot: (slotId: string) => void;
  onReturnToTitle: () => void;
  onNotify: (msg: string) => void;
  onOpenDevSandbox?: (cloneCurrent: boolean) => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  gameState,
  devModeAvailable = false,
  devModeActive = false,
  onClose,
  onLoadSlot,
  onReturnToTitle,
  onNotify,
  onOpenDevSandbox,
}) => {
  const [slots, setSlots] = useState<SaveSlotMeta[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isSandbox = isDevSandboxSlot(gameState.slotId);
  const hasDevOverrides = Boolean(
    gameState.devOverrides &&
      Object.values(gameState.devOverrides).some(Boolean)
  );
  const blockNormalSaveWrite = isSandbox || devModeActive || hasDevOverrides;

  const loadList = async () => {
    try {
      setSlots(await listSaveSlots(false));
    } catch {
      setSlots([]);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleSaveCurrent = async (slotId: string) => {
    if (blockNormalSaveWrite && !isDevSandboxSlot(slotId)) {
      onNotify('Exit Dev Mode or leave Test Sandbox before overwriting player saves.');
      return;
    }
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
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[calc(100dvh-1.5rem)] pixel-panel flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b-2 border-[#232e42] shrink-0">
          <h2 className="font-pixel text-sm sm:text-base font-bold text-white">Save & Load Studio</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save menu"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto overscroll-contain min-h-0">
          {blockNormalSaveWrite && (
            <div className="bg-[#231709] border-2 border-amber-500/70 p-3 space-y-1.5 text-xs text-amber-100">
              <div className="flex items-center gap-1.5 font-bold text-amber-400">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Developer Mode Save Protection Active</span>
              </div>
              <p className="text-[11px] text-amber-100/85">
                {isSandbox
                  ? 'You are inside the isolated Developer Sandbox. Writing to ordinary player save slots is disabled to keep player saves clean.'
                  : 'Overwriting ordinary player saves is blocked while Developer God Mode is active. Clone to the isolated Test Sandbox or exit Dev Mode first.'}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving || (!isSandbox && blockNormalSaveWrite)}
              onClick={() => handleSaveCurrent(gameState.slotId)}
              className="pixel-btn px-3.5 py-2 min-h-[40px] bg-[#e07a38] hover:bg-[#ea8748] disabled:opacity-45 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>{isSandbox ? 'Save Sandbox Slot' : 'Save Current Slot'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveCurrent(`slot_${Date.now()}`)}
              disabled={saving || blockNormalSaveWrite}
              className="pixel-btn px-3.5 py-2 min-h-[40px] bg-[#232f42] hover:bg-[#2c3b52] disabled:opacity-45 text-slate-100 text-xs font-medium cursor-pointer"
            >
              Save as New Slot
            </button>

            <button
              type="button"
              onClick={onReturnToTitle}
              className="pixel-btn px-3 py-2 min-h-[40px] text-xs text-slate-300 hover:text-white border border-[#2a3447] sm:ml-auto cursor-pointer"
            >
              Title Screen
            </button>
          </div>

          <div className="space-y-2">
            {slots.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center">No saved studios yet.</div>
            ) : (
              slots.map((slot) => (
                <div
                  key={slot.slotId}
                  className="pixel-inset p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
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
                      disabled={blockNormalSaveWrite}
                      onClick={() => handleSaveCurrent(slot.slotId)}
                      className="pixel-btn px-2.5 py-1.5 min-h-[38px] text-xs bg-[#1b2433] hover:bg-[#253145] disabled:opacity-40 text-slate-200 cursor-pointer"
                    >
                      Overwrite
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadSlot(slot.slotId)}
                      className="pixel-btn px-2.5 py-1.5 min-h-[38px] text-xs bg-[#232f42] hover:bg-[#2e3e57] text-white flex items-center gap-1 cursor-pointer"
                    >
                      <FolderOpen className="w-3 h-3" />
                      <span>Load</span>
                    </button>
                    {confirmDeleteId === slot.slotId ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(slot.slotId)}
                        className="pixel-btn px-2.5 py-1.5 min-h-[38px] text-xs bg-red-600 text-white cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(slot.slotId)}
                        aria-label={`Delete ${slot.companyName}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {devModeAvailable && onOpenDevSandbox && (
            <div className="pt-3 border-t-2 border-[#232e42] space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-amber-400">
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>Developer Tools (Testing Only)</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Disabled for normal play by default. Launches an isolated test sandbox so player saves stay clean.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDevSandbox(true);
                  }}
                  className="pixel-btn px-3 py-2 min-h-[40px] bg-[#241c0f] hover:bg-[#332714] border border-amber-500/60 text-amber-200 text-xs font-mono cursor-pointer"
                >
                  Clone Studio & Open Dev Sandbox
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDevSandbox(false);
                  }}
                  className="pixel-btn px-3 py-2 min-h-[40px] bg-[#1a1610] hover:bg-[#292116] border border-amber-500/40 text-amber-300 text-xs font-mono cursor-pointer"
                >
                  Open Fresh QA Sandbox
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
