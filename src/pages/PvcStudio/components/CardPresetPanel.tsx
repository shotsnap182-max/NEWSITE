import { useEffect, useState } from 'react';
import { Lock, Unlock, Ruler, Info } from 'lucide-react';
import type { DimensionSettings, LengthUnit } from '@/types/pvc';
import { cardPresets, getPresetById } from '@/utils/pvc/cardPresets';
import { describeAspectRatio, formatLength } from '@/utils/pvc/dimensionUtils';
import {
  changeDimensionUnit,
  getDisplayDimension,
  selectPresetDimensions,
  updateCustomDimension,
} from '../pvcEditorState';

interface CardPresetPanelProps {
  dimensions: DimensionSettings;
  onChange: (next: DimensionSettings) => void;
}

const UNITS: Array<{ id: LengthUnit; label: string }> = [
  { id: 'mm', label: 'mm' },
  { id: 'cm', label: 'cm' },
  { id: 'in', label: 'in' },
];

export default function CardPresetPanel({ dimensions, onChange }: CardPresetPanelProps) {
  const preset = getPresetById(dimensions.presetId);
  const [widthDraft, setWidthDraft] = useState(
    String(getDisplayDimension(dimensions.widthMm, dimensions.unit)),
  );
  const [heightDraft, setHeightDraft] = useState(
    String(getDisplayDimension(dimensions.heightMm, dimensions.unit)),
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setWidthDraft(String(getDisplayDimension(dimensions.widthMm, dimensions.unit)));
    setHeightDraft(String(getDisplayDimension(dimensions.heightMm, dimensions.unit)));
  }, [dimensions.widthMm, dimensions.heightMm, dimensions.unit, dimensions.presetId]);

  const handlePresetChange = (presetId: string) => {
    setError(null);
    onChange(selectPresetDimensions(dimensions, presetId));
  };

  const handleUnitChange = (unit: LengthUnit) => {
    setError(null);
    onChange(changeDimensionUnit(dimensions, unit));
  };

  const handleDimensionInput = (axis: 'width' | 'height', raw: string) => {
    if (axis === 'width') setWidthDraft(raw);
    else setHeightDraft(raw);

    const trimmed = raw.trim();
    if (!trimmed) {
      setError('Enter a positive dimension greater than 0.');
      return;
    }
    const parsed = Number(trimmed);
    const result = updateCustomDimension(dimensions, axis, parsed);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(null);
    onChange(result.settings);
  };

  const handleDimensionBlur = (axis: 'width' | 'height') => {
    if (error) {
      // Restore valid canonical values when leaving an invalid input.
      setWidthDraft(String(getDisplayDimension(dimensions.widthMm, dimensions.unit)));
      setHeightDraft(String(getDisplayDimension(dimensions.heightMm, dimensions.unit)));
      setError(null);
    } else if (axis === 'width') {
      setWidthDraft(String(getDisplayDimension(dimensions.widthMm, dimensions.unit)));
    } else {
      setHeightDraft(String(getDisplayDimension(dimensions.heightMm, dimensions.unit)));
    }
  };

  const isCr80 =
    Math.abs(dimensions.widthMm - 85.6) < 0.05 && Math.abs(dimensions.heightMm - 54) < 0.05;

  return (
    <section className="card-surface p-4 sm:p-5" aria-labelledby="pvc-preset-heading">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
          <Ruler className="h-4 w-4" />
        </span>
        <div>
          <h2 id="pvc-preset-heading" className="text-sm font-bold text-navy-900">
            Card Preset &amp; Size
          </h2>
          <p className="text-[11px] text-slate-500">Physical print target dimensions</p>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="pvc-card-preset"
            className="mb-1.5 block text-xs font-semibold text-navy-800"
          >
            Card type
          </label>
          <select
            id="pvc-card-preset"
            className="input-field !py-2"
            value={dimensions.presetId}
            onChange={(e) => handlePresetChange(e.target.value)}
          >
            {cardPresets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-navy-800">Units</span>
            <div
              className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
              role="group"
              aria-label="Measurement unit"
            >
              {UNITS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleUnitChange(u.id)}
                  aria-pressed={dimensions.unit === u.id}
                  className={`min-w-[38px] rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                    dimensions.unit === u.id
                      ? 'bg-navy-800 text-white'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div>
              <label
                htmlFor="pvc-width-input"
                className="mb-1 block text-[11px] font-medium text-slate-600"
              >
                Width ({dimensions.unit})
              </label>
              <input
                id="pvc-width-input"
                type="number"
                inputMode="decimal"
                step={dimensions.unit === 'mm' ? '0.1' : '0.01'}
                min="0.1"
                value={widthDraft}
                onChange={(e) => handleDimensionInput('width', e.target.value)}
                onBlur={() => handleDimensionBlur('width')}
                className="input-field !px-2.5 !py-2 font-mono text-xs"
              />
            </div>

            <button
              type="button"
              onClick={() => onChange({ ...dimensions, lockRatio: !dimensions.lockRatio })}
              aria-pressed={dimensions.lockRatio}
              aria-label={dimensions.lockRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
              title={dimensions.lockRatio ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
              className={`mb-0.5 flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                dimensions.lockRatio
                  ? 'border-sky-accent bg-sky-50 text-sky-700'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
              }`}
            >
              {dimensions.lockRatio ? (
                <Lock className="h-4 w-4" />
              ) : (
                <Unlock className="h-4 w-4" />
              )}
            </button>

            <div>
              <label
                htmlFor="pvc-height-input"
                className="mb-1 block text-[11px] font-medium text-slate-600"
              >
                Height ({dimensions.unit})
              </label>
              <input
                id="pvc-height-input"
                type="number"
                inputMode="decimal"
                step={dimensions.unit === 'mm' ? '0.1' : '0.01'}
                min="0.1"
                value={heightDraft}
                onChange={(e) => handleDimensionInput('height', e.target.value)}
                onBlur={() => handleDimensionBlur('height')}
                className="input-field !px-2.5 !py-2 font-mono text-xs"
              />
            </div>
          </div>

          {error && (
            <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
              {error}
            </p>
          )}
        </div>

        <dl className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
          <div>
            <dt className="text-[10px] uppercase tracking-wide text-slate-500">Width</dt>
            <dd className="mt-0.5 font-mono text-xs font-bold text-navy-900">
              {formatLength(dimensions.widthMm, dimensions.unit, dimensions.unit === 'mm' ? 1 : 2)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide text-slate-500">Height</dt>
            <dd className="mt-0.5 font-mono text-xs font-bold text-navy-900">
              {formatLength(dimensions.heightMm, dimensions.unit, dimensions.unit === 'mm' ? 1 : 2)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide text-slate-500">Ratio</dt>
            <dd className="mt-0.5 font-mono text-xs font-bold text-navy-900">
              {describeAspectRatio(dimensions.widthMm, dimensions.heightMm)}
            </dd>
          </div>
        </dl>

        <div className="flex items-start gap-2 rounded-lg bg-navy-50/70 p-2.5 text-[11px] leading-relaxed text-navy-800">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-700" />
          <div>
            <span className="font-semibold">
              {preset.name}
              {isCr80 ? ' (CR80 standard)' : ''}:
            </span>{' '}
            {preset.dimensionsNote}
          </div>
        </div>
      </div>
    </section>
  );
}
