import { RotateCcw } from 'lucide-react';
import type { Adjustments } from '@/types/pvc';
import { DEFAULT_ADJUSTMENTS } from '@/utils/pvc/imageProcessing';
import { ADJUSTMENT_BOUNDS, clampAdjustment, isDefaultAdjustments } from '../pvcEditorState';

interface AdjustmentControlsProps {
  adjustments: Adjustments;
  disabled: boolean;
  onChange: (key: keyof Adjustments, value: number) => void;
  onResetSingle: (key: keyof Adjustments) => void;
  onResetAll: () => void;
}

const SLIDERS: Array<{ key: keyof Adjustments; label: string; suffix: string }> = [
  { key: 'brightness', label: 'Brightness', suffix: '%' },
  { key: 'contrast', label: 'Contrast', suffix: '%' },
  { key: 'sharpness', label: 'Sharpness', suffix: '%' },
];

export default function AdjustmentControls({
  adjustments,
  disabled,
  onChange,
  onResetSingle,
  onResetAll,
}: AdjustmentControlsProps) {
  const unchanged = isDefaultAdjustments(adjustments);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
          Adjustments
        </span>
        <button
          type="button"
          onClick={onResetAll}
          disabled={disabled || unchanged}
          className="text-xs font-semibold text-sky-700 transition-colors hover:text-navy-900 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          Reset All
        </button>
      </div>

      <div className="space-y-3.5">
        {SLIDERS.map(({ key, label, suffix }) => {
          const bounds = ADJUSTMENT_BOUNDS[key];
          const value = clampAdjustment(adjustments[key], key);
          const isModified = value !== DEFAULT_ADJUSTMENTS[key];
          const inputId = `pvc-adjust-${key}`;

          return (
            <div key={key}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor={inputId} className="text-xs font-semibold text-navy-800">
                  {label}
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="min-w-[44px] text-right font-mono text-xs font-semibold text-navy-900">
                    {value}
                    {suffix}
                  </span>
                  <button
                    type="button"
                    onClick={() => onResetSingle(key)}
                    disabled={disabled || !isModified}
                    aria-label={`Reset ${label.toLowerCase()}`}
                    title={`Reset ${label.toLowerCase()}`}
                    className="rounded p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-900 disabled:cursor-not-allowed disabled:text-slate-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <input
                id={inputId}
                type="range"
                min={bounds.min}
                max={bounds.max}
                step={1}
                value={value}
                disabled={disabled}
                onChange={(e) => onChange(key, clampAdjustment(Number(e.target.value), key))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                <span>
                  {bounds.min}
                  {suffix}
                </span>
                <span>
                  Default: {bounds.defaultValue}
                  {suffix}
                </span>
                <span>
                  {bounds.max}
                  {suffix}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
