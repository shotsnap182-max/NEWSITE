import { Link } from 'react-router-dom';
import { ArrowLeft, CreditCard, ShieldCheck } from 'lucide-react';
import type { LengthUnit } from '@/types/pvc';
import { formatLength } from '@/utils/pvc/dimensionUtils';

interface PvcWorkspaceHeaderProps {
  presetName: string;
  widthMm: number;
  heightMm: number;
  unit: LengthUnit;
}

export default function PvcWorkspaceHeader({
  presetName,
  widthMm,
  heightMm,
  unit,
}: PvcWorkspaceHeaderProps) {
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="min-w-0">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-600 transition-colors hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Services
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-sky-accent">
              <CreditCard className="h-5 w-5" strokeWidth={2} />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-navy-900 sm:text-2xl">
                PVC Card Studio
              </h1>
              <p className="text-xs text-slate-600 sm:text-sm">
                {presetName} · {formatLength(widthMm, unit)} × {formatLength(heightMm, unit)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            Processed locally in your browser
          </span>
        </div>
      </div>
    </div>
  );
}
