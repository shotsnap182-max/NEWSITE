import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { CardDimensions, SideImageInfo } from '@/types/pvc';
import { computeDetailedResolution } from '../pvcEditorState';

interface ResolutionWarningProps {
  image: SideImageInfo | null;
  orientedWidth: number;
  orientedHeight: number;
  card: CardDimensions;
  targetDpi?: number;
}

export default function ResolutionWarning({
  image,
  orientedWidth,
  orientedHeight,
  card,
  targetDpi = 300,
}: ResolutionWarningProps) {
  if (!image) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <div>
            <p className="font-semibold text-navy-800">No image uploaded</p>
            <p className="mt-0.5 leading-relaxed">
              Upload a JPG, PNG, or WebP scan to check pixel dimensions and effective DPI at{' '}
              {targetDpi} DPI print target.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { assessment, horizontalDpi, verticalDpi } = computeDetailedResolution(
    orientedWidth,
    orientedHeight,
    card,
    targetDpi,
  );

  const isInvalid =
    orientedWidth <= 0 ||
    orientedHeight <= 0 ||
    card.widthMm <= 0 ||
    card.heightMm <= 0 ||
    !Number.isFinite(orientedWidth) ||
    !Number.isFinite(orientedHeight);

  const toneClass = isInvalid
    ? 'border-red-200 bg-red-50 text-red-800'
    : assessment.sufficient
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
      : 'border-amber-200 bg-amber-50 text-amber-900';

  const Icon = isInvalid || !assessment.sufficient ? AlertTriangle : CheckCircle2;
  const iconClass = isInvalid
    ? 'text-red-600'
    : assessment.sufficient
      ? 'text-emerald-600'
      : 'text-amber-600';

  const statusLabel = isInvalid
    ? 'Invalid dimensions'
    : assessment.sufficient
      ? `Ready for ${targetDpi} DPI`
      : 'Low source resolution';

  return (
    <div className={`rounded-lg border p-3 text-xs ${toneClass}`} role="status">
      <div className="flex items-start gap-2">
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconClass}`} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">{statusLabel}</span>
            <span className="font-mono text-[11px] font-semibold">
              {orientedWidth} × {orientedHeight} px
            </span>
          </div>

          <dl className="mt-2 grid grid-cols-3 gap-1.5 rounded-md bg-white/70 p-2 text-center">
            <div>
              <dt className="text-[10px] uppercase tracking-wide text-slate-500">Horiz.</dt>
              <dd className="font-mono text-xs font-bold text-navy-900">{horizontalDpi} DPI</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-wide text-slate-500">Vert.</dt>
              <dd className="font-mono text-xs font-bold text-navy-900">{verticalDpi} DPI</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-wide text-slate-500">Effective</dt>
              <dd className="font-mono text-xs font-bold text-navy-900">
                {assessment.effectiveDpi} DPI
              </dd>
            </div>
          </dl>

          {assessment.message && (
            <p className="mt-2 leading-relaxed opacity-90">{assessment.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
