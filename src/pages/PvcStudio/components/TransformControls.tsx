import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from 'lucide-react';
import type { Transform } from '@/types/pvc';
import { isDefaultTransform } from '../pvcEditorState';

interface TransformControlsProps {
  transform: Transform;
  disabled: boolean;
  onRotate: (delta: 90 | -90 | 180) => void;
  onFlip: (axis: 'h' | 'v') => void;
  onReset: () => void;
}

export default function TransformControls({
  transform,
  disabled,
  onRotate,
  onFlip,
  onReset,
}: TransformControlsProps) {
  const unchanged = isDefaultTransform(transform);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
          Transform
        </span>
        <button
          type="button"
          onClick={onReset}
          disabled={disabled || unchanged}
          className="text-xs font-semibold text-sky-700 transition-colors hover:text-navy-900 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          Reset
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onRotate(-90)}
          disabled={disabled}
          className="btn-secondary !px-2 !py-2 !text-xs disabled:opacity-50"
          aria-label="Rotate 90 degrees counter-clockwise"
          title="Rotate 90° counter-clockwise"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          −90°
        </button>
        <button
          type="button"
          onClick={() => onRotate(90)}
          disabled={disabled}
          className="btn-secondary !px-2 !py-2 !text-xs disabled:opacity-50"
          aria-label="Rotate 90 degrees clockwise"
          title="Rotate 90° clockwise"
        >
          <RotateCw className="h-3.5 w-3.5" />
          +90°
        </button>
        <button
          type="button"
          onClick={() => onRotate(180)}
          disabled={disabled}
          className="btn-secondary !px-2 !py-2 !text-xs disabled:opacity-50"
          aria-label="Rotate 180 degrees"
          title="Rotate 180°"
        >
          180°
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onFlip('h')}
          disabled={disabled}
          aria-pressed={transform.flipH}
          className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
            transform.flipH
              ? 'border-sky-accent bg-sky-50 text-sky-800'
              : 'border-navy-200 bg-white text-navy-700 hover:bg-navy-50'
          }`}
        >
          <FlipHorizontal2 className="h-3.5 w-3.5" />
          Flip H
        </button>
        <button
          type="button"
          onClick={() => onFlip('v')}
          disabled={disabled}
          aria-pressed={transform.flipV}
          className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
            transform.flipV
              ? 'border-sky-accent bg-sky-50 text-sky-800'
              : 'border-navy-200 bg-white text-navy-700 hover:bg-navy-50'
          }`}
        >
          <FlipVertical2 className="h-3.5 w-3.5" />
          Flip V
        </button>
      </div>

      <p className="text-[11px] text-slate-500">
        Rotation: <span className="font-mono font-semibold text-navy-800">{transform.rotation}°</span>
        {transform.flipH ? ' · Flipped H' : ''}
        {transform.flipV ? ' · Flipped V' : ''}
      </p>
    </div>
  );
}
