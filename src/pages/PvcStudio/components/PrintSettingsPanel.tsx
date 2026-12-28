import { useEffect, useState } from 'react';
import { LayoutGrid, Sparkles, Info } from 'lucide-react';
import type { AlignH, AlignV, Arrangement, CardDimensions, PaperOrientation, PrintSettings } from '@/types/pvc';
import { MAX_COPIES } from '@/utils/pvc/printLayoutEngine';
import { roundTo } from '@/utils/pvc/dimensionUtils';

interface PrintSettingsPanelProps {
  settings: PrintSettings;
  autoOrientation: boolean;
  effectiveOrientation: PaperOrientation;
  card: CardDimensions;
  cardsPerSheet: number;
  gridColumns: number;
  gridRows: number;
  cardRotationSuggestion: {
    betterWhenRotated: boolean;
    currentPerSheet: number;
    rotatedPerSheet: number;
  };
  onChange: (next: PrintSettings) => void;
  onAutoOrientationChange: (enabled: boolean) => void;
}

export default function PrintSettingsPanel({
  settings,
  autoOrientation,
  effectiveOrientation,
  card,
  cardsPerSheet,
  gridColumns,
  gridRows,
  cardRotationSuggestion,
  onChange,
  onAutoOrientationChange,
}: PrintSettingsPanelProps) {
  const [copiesDraft, setCopiesDraft] = useState(String(settings.copies));
  const [marginDraft, setMarginDraft] = useState(String(settings.marginMm));
  const [gapXDraft, setGapXDraft] = useState(String(settings.gapXMm));
  const [gapYDraft, setGapYDraft] = useState(String(settings.gapYMm));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCopiesDraft(String(settings.copies));
    setMarginDraft(String(settings.marginMm));
    setGapXDraft(String(settings.gapXMm));
    setGapYDraft(String(settings.gapYMm));
  }, [settings.copies, settings.marginMm, settings.gapXMm, settings.gapYMm]);

  const handleCopiesChange = (raw: string) => {
    setCopiesDraft(raw);
    const n = Number(raw);
    if (!raw.trim() || !Number.isInteger(n) || n <= 0) {
      setError('Copies must be a positive whole number.');
      return;
    }
    if (n > MAX_COPIES) {
      setError(`Maximum supported copies is ${MAX_COPIES}.`);
      return;
    }
    setError(null);
    onChange({ ...settings, copies: n });
  };

  const handleLengthChange = (
    field: 'marginMm' | 'gapXMm' | 'gapYMm',
    raw: string,
    label: string,
  ) => {
    if (field === 'marginMm') setMarginDraft(raw);
    else if (field === 'gapXMm') setGapXDraft(raw);
    else setGapYDraft(raw);

    const n = Number(raw);
    if (!raw.trim() || !Number.isFinite(n) || n < 0) {
      setError(`${label} must be 0 or a positive number.`);
      return;
    }
    if (n > 150) {
      setError(`${label} is too large for an A4 sheet.`);
      return;
    }
    setError(null);
    onChange({ ...settings, [field]: roundTo(n, 2) });
  };

  const restoreDrafts = () => {
    setCopiesDraft(String(settings.copies));
    setMarginDraft(String(settings.marginMm));
    setGapXDraft(String(settings.gapXMm));
    setGapYDraft(String(settings.gapYMm));
    setError(null);
  };

  const ARRANGEMENTS: Array<{ id: Arrangement; label: string }> = [
    { id: 'front-only', label: 'Front only' },
    { id: 'back-only', label: 'Back only' },
    { id: 'front-back', label: 'Front & Back' },
  ];

  const ALIGN_H: Array<{ id: AlignH; label: string }> = [
    { id: 'left', label: 'Left' },
    { id: 'center', label: 'Center' },
    { id: 'right', label: 'Right' },
  ];

  const ALIGN_V: Array<{ id: AlignV; label: string }> = [
    { id: 'top', label: 'Top' },
    { id: 'middle', label: 'Middle' },
    { id: 'bottom', label: 'Bottom' },
  ];

  return (
    <section className="card-surface p-4 sm:p-5" aria-labelledby="pvc-print-settings-heading">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
          <LayoutGrid className="h-4 w-4" />
        </span>
        <div>
          <h2 id="pvc-print-settings-heading" className="text-sm font-bold text-navy-900">
            A4 Print Settings
          </h2>
          <p className="text-[11px] text-slate-500">
            Paper: A4 (210 × 297 mm) · Card: {roundTo(card.widthMm, 1)} × {roundTo(card.heightMm, 1)} mm
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {/* Orientation */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-navy-800">Paper orientation</span>
            {autoOrientation && (
              <span className="text-[11px] font-semibold text-sky-700 capitalize">
                Auto: {effectiveOrientation}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Paper orientation">
            <button
              type="button"
              aria-pressed={!autoOrientation && settings.orientation === 'portrait'}
              onClick={() => {
                onAutoOrientationChange(false);
                onChange({ ...settings, orientation: 'portrait' });
              }}
              className={`min-h-[38px] rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
                !autoOrientation && settings.orientation === 'portrait'
                  ? 'border-navy-800 bg-navy-800 text-white'
                  : 'border-slate-200 bg-white text-navy-700 hover:bg-navy-50'
              }`}
            >
              Portrait
            </button>
            <button
              type="button"
              aria-pressed={!autoOrientation && settings.orientation === 'landscape'}
              onClick={() => {
                onAutoOrientationChange(false);
                onChange({ ...settings, orientation: 'landscape' });
              }}
              className={`min-h-[38px] rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
                !autoOrientation && settings.orientation === 'landscape'
                  ? 'border-navy-800 bg-navy-800 text-white'
                  : 'border-slate-200 bg-white text-navy-700 hover:bg-navy-50'
              }`}
            >
              Landscape
            </button>
            <button
              type="button"
              aria-pressed={autoOrientation}
              onClick={() => onAutoOrientationChange(true)}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
                autoOrientation
                  ? 'border-sky-accent bg-sky-50 text-sky-800'
                  : 'border-slate-200 bg-white text-navy-700 hover:bg-navy-50'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Auto
            </button>
          </div>
        </div>

        {/* Arrangement */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-navy-800">
            Card arrangement
          </span>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Card arrangement">
            {ARRANGEMENTS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={settings.arrangement === opt.id}
                onClick={() => onChange({ ...settings, arrangement: opt.id })}
                className={`min-h-[38px] rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold transition-colors sm:text-xs ${
                  settings.arrangement === opt.id
                    ? 'border-navy-800 bg-navy-800 text-white'
                    : 'border-slate-200 bg-white text-navy-700 hover:bg-navy-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Copies & Spacing */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="pvc-copies-input" className="mb-1 block text-[11px] font-semibold text-navy-800">
              Copies
            </label>
            <input
              id="pvc-copies-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_COPIES}
              step={1}
              value={copiesDraft}
              onChange={(e) => handleCopiesChange(e.target.value)}
              onBlur={restoreDrafts}
              className="input-field !px-2.5 !py-2 font-mono text-xs"
            />
          </div>

          <div>
            <label htmlFor="pvc-margin-input" className="mb-1 block text-[11px] font-semibold text-navy-800">
              Page margin (mm)
            </label>
            <input
              id="pvc-margin-input"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              value={marginDraft}
              onChange={(e) => handleLengthChange('marginMm', e.target.value, 'Margin')}
              onBlur={restoreDrafts}
              className="input-field !px-2.5 !py-2 font-mono text-xs"
            />
          </div>

          <div>
            <label htmlFor="pvc-gapx-input" className="mb-1 block text-[11px] font-semibold text-navy-800">
              Horiz. gap (mm)
            </label>
            <input
              id="pvc-gapx-input"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              value={gapXDraft}
              onChange={(e) => handleLengthChange('gapXMm', e.target.value, 'Horizontal gap')}
              onBlur={restoreDrafts}
              className="input-field !px-2.5 !py-2 font-mono text-xs"
            />
          </div>

          <div>
            <label htmlFor="pvc-gapy-input" className="mb-1 block text-[11px] font-semibold text-navy-800">
              Vert. gap (mm)
            </label>
            <input
              id="pvc-gapy-input"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              value={gapYDraft}
              onChange={(e) => handleLengthChange('gapYMm', e.target.value, 'Vertical gap')}
              onBlur={restoreDrafts}
              className="input-field !px-2.5 !py-2 font-mono text-xs"
            />
          </div>
        </div>

        {/* Grid alignment */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="pvc-align-h" className="mb-1 block text-[11px] font-semibold text-navy-800">
              Horiz. alignment
            </label>
            <select
              id="pvc-align-h"
              className="input-field !px-2.5 !py-2 text-xs"
              value={settings.alignH}
              onChange={(e) => onChange({ ...settings, alignH: e.target.value as AlignH })}
            >
              {ALIGN_H.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pvc-align-v" className="mb-1 block text-[11px] font-semibold text-navy-800">
              Vert. alignment
            </label>
            <select
              id="pvc-align-v"
              className="input-field !px-2.5 !py-2 text-xs"
              value={settings.alignV}
              onChange={(e) => onChange({ ...settings, alignV: e.target.value as AlignV })}
            >
              {ALIGN_V.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-red-600" role="alert">
            {error}
          </p>
        )}

        {/* Capacity summary */}
        <dl className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
          <div>
            <dt className="text-[10px] uppercase tracking-wide text-slate-500">Grid</dt>
            <dd className="mt-0.5 font-mono text-xs font-bold text-navy-900">
              {gridColumns} × {gridRows}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide text-slate-500">Per sheet</dt>
            <dd className="mt-0.5 font-mono text-xs font-bold text-navy-900">{cardsPerSheet}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wide text-slate-500">Orientation</dt>
            <dd className="mt-0.5 text-xs font-bold capitalize text-navy-900">
              {effectiveOrientation}
            </dd>
          </div>
        </dl>

        {cardRotationSuggestion.betterWhenRotated && (
          <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-2.5 text-[11px] text-sky-900">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-700" />
            <span>
              Tip: On {effectiveOrientation} A4, swapping card width/height fits{' '}
              <strong>{cardRotationSuggestion.rotatedPerSheet}</strong> cards/sheet instead of{' '}
              <strong>{cardRotationSuggestion.currentPerSheet}</strong>. Cards are never rotated
              automatically.
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
