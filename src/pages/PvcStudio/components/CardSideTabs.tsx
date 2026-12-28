import { CheckCircle2, ImageOff } from 'lucide-react';
import type { CardSide, SideImageInfo, SideMap } from '@/types/pvc';

interface CardSideTabsProps {
  activeSide: CardSide;
  onSelectSide: (side: CardSide) => void;
  images: SideMap<SideImageInfo | null>;
}

const SIDES: Array<{ id: CardSide; label: string; hint: string }> = [
  { id: 'front', label: 'Front Side', hint: 'Primary card face' },
  { id: 'back', label: 'Back Side', hint: 'Optional reverse face' },
];

export default function CardSideTabs({
  activeSide,
  onSelectSide,
  images,
}: CardSideTabsProps) {
  return (
    <div
      className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-card"
      role="tablist"
      aria-label="Card side selection"
    >
      {SIDES.map((side) => {
        const isActive = activeSide === side.id;
        const hasImage = Boolean(images[side.id]);
        return (
          <button
            key={side.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectSide(side.id)}
            className={`flex min-h-[48px] items-center justify-between gap-2 rounded-lg px-3.5 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-accent ${
              isActive
                ? 'bg-navy-800 text-white shadow-sm'
                : 'text-navy-700 hover:bg-navy-50'
            }`}
          >
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold">{side.label}</span>
              <span
                className={`block truncate text-[11px] ${
                  isActive ? 'text-navy-200' : 'text-slate-500'
                }`}
              >
                {hasImage ? 'Image loaded' : side.hint}
              </span>
            </div>
            {hasImage ? (
              <CheckCircle2
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-emerald-300' : 'text-emerald-600'
                }`}
                aria-hidden="true"
              />
            ) : (
              <ImageOff
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-navy-300' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
