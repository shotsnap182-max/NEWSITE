import { Crop, Minus, Plus, RotateCcw } from 'lucide-react';
import type { CropRect, FitMode } from '@/types/pvc';
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP, clampZoom } from '../pvcEditorState';

interface CropControlsProps {
  fitMode: FitMode;
  zoom: number;
  crop: CropRect | null;
  disabled: boolean;
  onFitModeChange: (mode: FitMode) => void;
  onZoomChange: (zoom: number) => void;
  onResetCrop: () => void;
}

const FIT_MODES: Array<{ id: FitMode; label: string; hint: string }> = [
  { id: 'contain', label: 'Contain', hint: 'Keep full image' },
  { id: 'cover', label: 'Cover', hint: 'Fill card area' },
  { id: 'manual', label: 'Manual', hint: 'Custom crop box' },
];

export default function CropControls({
  fitMode,
  zoom,
  crop,
  disabled,
  onFitModeChange,
  onZoomChange,
  onResetCrop,
}: CropControlsProps) {
  const safeZoom = clampZoom(zoom);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
          <Crop className="h-3.5 w-3.5" />
          Fit &amp; Crop
        </span>
        <button
          type="button"
          onClick={onResetCrop}
          disabled={disabled || (fitMode === 'contain' && !crop && safeZoom === 1)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 transition-colors hover:text-navy-900 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Fit mode">
        {FIT_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            disabled={disabled}
            aria-pressed={fitMode === mode.id}
            title={mode.hint}
            onClick={() => onFitModeChange(mode.id)}
            className={`min-h-[38px] rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
              fitMode === mode.id
                ? 'border-navy-800 bg-navy-800 text-white'
                : 'border-slate-200 bg-white text-navy-700 hover:bg-navy-50'
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="pvc-zoom-range" className="text-xs font-semibold text-navy-800">
            Zoom
          </label>
          <span className="font-mono text-xs font-semibold text-navy-900">
            {Math.round(safeZoom * 100)}%
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled || safeZoom <= MIN_ZOOM}
            onClick={() => onZoomChange(clampZoom(safeZoom - ZOOM_STEP))}
            aria-label="Zoom out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <input
            id="pvc-zoom-range"
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.05}
            value={safeZoom}
            disabled={disabled}
            onChange={(e) => onZoomChange(clampZoom(Number(e.target.value)))}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
          />
          <button
            type="button"
            disabled={disabled || safeZoom >= MAX_ZOOM}
            onClick={() => onZoomChange(clampZoom(safeZoom + ZOOM_STEP))}
            aria-label="Zoom in"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {fitMode === 'manual' && crop && (
        <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5 text-[11px] text-sky-900">
          <p className="font-semibold">Manual crop active</p>
          <p className="mt-0.5 font-mono text-[10px] text-sky-800">
            X {Math.round(crop.x * 100)}% · Y {Math.round(crop.y * 100)}% · W{' '}
            {Math.round(crop.width * 100)}% · H {Math.round(crop.height * 100)}%
          </p>
          <p className="mt-1 text-sky-800/90">
            Drag the crop frame or its corner handles directly on the image.
          </p>
        </div>
      )}
    </div>
  );
}
