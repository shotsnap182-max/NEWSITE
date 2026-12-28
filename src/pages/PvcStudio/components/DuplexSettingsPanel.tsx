import { BookOpen, Info } from 'lucide-react';
import type { DuplexMode } from '@/types/pvc';

interface DuplexSettingsPanelProps {
  duplexMode: DuplexMode;
  onChange: (mode: DuplexMode) => void;
}

const OPTIONS: Array<{
  id: DuplexMode;
  title: string;
  description: string;
}> = [
  {
    id: 'single-sided',
    title: 'Single-sided',
    description: 'Print front and back as separate sheets (or re-feed manually).',
  },
  {
    id: 'flip-long-edge',
    title: 'Double-sided · Long edge',
    description: 'Flip like a book along the long side of the paper.',
  },
  {
    id: 'flip-short-edge',
    title: 'Double-sided · Short edge',
    description: 'Flip like a notepad along the short side of the paper.',
  },
];

function FlipDiagram({ mode }: { mode: DuplexMode }) {
  if (mode === 'single-sided') {
    return (
      <svg viewBox="0 0 44 32" className="h-8 w-11 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="16" height="24" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
        <rect x="24" y="4" width="16" height="24" rx="2" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="3 2" />
        <text x="12" y="19" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1e3255">F</text>
        <text x="32" y="19" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0369a1">B</text>
      </svg>
    );
  }
  if (mode === 'flip-long-edge') {
    return (
      <svg viewBox="0 0 44 32" className="h-8 w-11 shrink-0" aria-hidden="true">
        <rect x="6" y="4" width="15" height="24" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
        <rect x="23" y="4" width="15" height="24" rx="2" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
        <line x1="22" y1="2" x2="22" y2="30" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="2 2" />
        <text x="13.5" y="19" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1e3255">F</text>
        <text x="30.5" y="19" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0369a1">B</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 32" className="h-8 w-11 shrink-0" aria-hidden="true">
      <rect x="9" y="2" width="26" height="12" rx="2" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
      <rect x="9" y="18" width="26" height="12" rx="2" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
      <line x1="4" y1="16" x2="40" y2="16" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="2 2" />
      <text x="22" y="10.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#1e3255">F</text>
      <text x="22" y="26.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#0369a1">B</text>
    </svg>
  );
}

export default function DuplexSettingsPanel({ duplexMode, onChange }: DuplexSettingsPanelProps) {
  return (
    <section className="card-surface p-4 sm:p-5" aria-labelledby="pvc-duplex-heading">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
          <BookOpen className="h-4 w-4" />
        </span>
        <div>
          <h2 id="pvc-duplex-heading" className="text-sm font-bold text-navy-900">
            Duplex Mode
          </h2>
          <p className="text-[11px] text-slate-500">Paper flipping preference</p>
        </div>
      </div>

      <div className="mt-4 space-y-2" role="radiogroup" aria-label="Duplex printing mode">
        {OPTIONS.map((opt) => {
          const active = duplexMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.id)}
              className={`flex w-full items-center gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                active
                  ? 'border-sky-accent bg-sky-50/70'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <FlipDiagram mode={opt.id} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-navy-900">{opt.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{opt.description}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-600 ring-1 ring-slate-200">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-600" />
        <span>
          Logical card positions remain identical and artwork is never mirrored. Your printer
          driver controls physical duplex flipping — verify with a plain test sheet.
        </span>
      </div>
    </section>
  );
}
