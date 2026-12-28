import { Scissors } from 'lucide-react';

interface CutGuideSettingsPanelProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

export default function CutGuideSettingsPanel({ enabled, onChange }: CutGuideSettingsPanelProps) {
  return (
    <section className="card-surface p-4 sm:p-5" aria-labelledby="pvc-cut-guides-heading">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
            <Scissors className="h-4 w-4" />
          </span>
          <div>
            <h2 id="pvc-cut-guides-heading" className="text-sm font-bold text-navy-900">
              Cut Guides
            </h2>
            <p className="text-[11px] text-slate-500">Outer trim marks &amp; card outlines</p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Toggle cut guides"
          onClick={() => onChange(!enabled)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-accent focus-visible:ring-offset-2 ${
            enabled ? 'bg-sky-accent' : 'bg-slate-300'
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
              enabled ? 'translate-x-[22px]' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-600">
        {enabled
          ? 'Subtle trim marks are placed strictly outside each card corner (never crossing card artwork), alongside hairline boundary outlines.'
          : 'Cut guides are hidden. Enable them to preview outer corner trim marks around every card slot.'}
      </p>
    </section>
  );
}
