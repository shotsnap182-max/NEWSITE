import { useState } from 'react';
import { Undo2, Redo2, RotateCcw, Trash } from 'lucide-react';
import type { CardSide } from '@/types/pvc';

interface EditorToolbarProps {
  activeSide: CardSide;
  canUndo: boolean;
  canRedo: boolean;
  hasActiveEdits: boolean;
  hasAnyEdits: boolean;
  hasActiveImage: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onResetSide: () => void;
  onResetAllEdits: () => void;
}

export default function EditorToolbar({
  activeSide,
  canUndo,
  canRedo,
  hasActiveEdits,
  hasAnyEdits,
  hasActiveImage,
  onUndo,
  onRedo,
  onResetSide,
  onResetAllEdits,
}: EditorToolbarProps) {
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const sideLabel = activeSide === 'front' ? 'Front Side' : 'Back Side';

  return (
    <div
      className="card-surface flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
      role="toolbar"
      aria-label="PVC editor actions"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="btn-secondary !px-3.5 !py-2 !text-xs disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Undo2 className="h-3.5 w-3.5" />
          Undo
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="btn-secondary !px-3.5 !py-2 !text-xs disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Redo2 className="h-3.5 w-3.5" />
          Redo
        </button>

        <button
          type="button"
          onClick={onResetSide}
          disabled={!hasActiveEdits}
          className="btn-secondary !px-3.5 !py-2 !text-xs disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset {sideLabel}
        </button>

        {confirmResetAll ? (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs">
            <span className="font-medium text-red-800">Reset both sides?</span>
            <button
              type="button"
              onClick={() => {
                setConfirmResetAll(false);
                onResetAllEdits();
              }}
              className="rounded bg-red-600 px-2 py-1 font-semibold text-white hover:bg-red-700"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetAll(false)}
              className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmResetAll(true)}
            disabled={!hasAnyEdits}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash className="h-3.5 w-3.5" />
            Reset All Edits
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <span className="font-semibold text-navy-900">Editing: {sideLabel}</span>
        <span aria-hidden="true" className="text-slate-300">
          ·
        </span>
        <span>{hasActiveImage ? (hasActiveEdits ? 'Modified' : 'Original') : 'Waiting for image'}</span>
        <span aria-hidden="true" className="hidden text-slate-300 sm:inline">
          ·
        </span>
        <span className="hidden text-[11px] text-slate-500 sm:inline">
          Shortcuts: Ctrl+Z / Ctrl+Y
        </span>
      </div>
    </div>
  );
}
