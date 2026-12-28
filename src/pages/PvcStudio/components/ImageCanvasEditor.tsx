import { useEffect, useMemo, useRef, useState } from 'react';
import { Crop, ImagePlus, Maximize2 } from 'lucide-react';
import type { CardDimensions, CardSide, CropRect, SideImageInfo } from '@/types/pvc';
import { FULL_CROP, computeFitCrop, computePlacedSize } from '@/utils/pvc/cropUtils';
import { describeAspectRatio, roundTo } from '@/utils/pvc/dimensionUtils';
import {
  getOrientedDimensions,
  renderEditedCanvas,
  resolveCropRegion,
} from '@/utils/pvc/imageProcessing';
import {
  clampCropRect,
  clampZoom,
  computeNextCrop,
  type DragHandle,
  type EditableSideState,
} from '../pvcEditorState';

interface ImageCanvasEditorProps {
  side: CardSide;
  image: SideImageInfo | null;
  edit: EditableSideState;
  card: CardDimensions;
  onCommitCrop: (crop: CropRect) => void;
  onEnterManualCrop: () => void;
}

interface DragSession {
  handle: DragHandle;
  pointerId: number;
  startX: number;
  startY: number;
  stageWidth: number;
  stageHeight: number;
  origin: CropRect;
}

const PREVIEW_MAX_WIDTH = 900;

const HANDLES: Array<{ id: Exclude<DragHandle, 'move'>; className: string; cursor: string; label: string }> = [
  { id: 'nw', className: '-left-2 -top-2 h-4 w-4 rounded-full', cursor: 'cursor-nwse-resize', label: 'Top-left crop handle' },
  { id: 'n', className: '-top-1.5 left-1/2 h-3 w-7 -translate-x-1/2 rounded-full', cursor: 'cursor-ns-resize', label: 'Top crop handle' },
  { id: 'ne', className: '-right-2 -top-2 h-4 w-4 rounded-full', cursor: 'cursor-nesw-resize', label: 'Top-right crop handle' },
  { id: 'e', className: '-right-1.5 top-1/2 h-7 w-3 -translate-y-1/2 rounded-full', cursor: 'cursor-ew-resize', label: 'Right crop handle' },
  { id: 'se', className: '-bottom-2 -right-2 h-4 w-4 rounded-full', cursor: 'cursor-nwse-resize', label: 'Bottom-right crop handle' },
  { id: 's', className: '-bottom-1.5 left-1/2 h-3 w-7 -translate-x-1/2 rounded-full', cursor: 'cursor-ns-resize', label: 'Bottom crop handle' },
  { id: 'sw', className: '-bottom-2 -left-2 h-4 w-4 rounded-full', cursor: 'cursor-nesw-resize', label: 'Bottom-left crop handle' },
  { id: 'w', className: '-left-1.5 top-1/2 h-7 w-3 -translate-y-1/2 rounded-full', cursor: 'cursor-ew-resize', label: 'Left crop handle' },
];

export default function ImageCanvasEditor({
  side,
  image,
  edit,
  card,
  onCommitCrop,
  onEnterManualCrop,
}: ImageCanvasEditorProps) {
  const orientedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const cropDisplayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<DragSession | null>(null);

  const [renderVersion, setRenderVersion] = useState(0);
  const [draftCrop, setDraftCrop] = useState<CropRect | null>(null);

  const cardRatio = card.widthMm > 0 && card.heightMm > 0 ? card.widthMm / card.heightMm : 85.6 / 54;
  const sideLabel = side === 'front' ? 'Front Side' : 'Back Side';

  const orientedSize = useMemo(() => {
    if (!image) return { width: 0, height: 0 };
    return getOrientedDimensions(image.sourceWidth, image.sourceHeight, edit.transform.rotation);
  }, [image, edit.transform.rotation]);

  const orientedRatio =
    orientedSize.width > 0 && orientedSize.height > 0
      ? orientedSize.width / orientedSize.height
      : 1;

  // Render the oriented + adjusted base canvas via imageProcessing.ts.
  // Debounce slightly so continuous slider drags remain responsive.
  useEffect(() => {
    if (!image) {
      orientedCanvasRef.current = null;
      setRenderVersion((v) => v + 1);
      return;
    }

    const timer = globalThis.setTimeout(() => {
      const rendered = renderEditedCanvas({
        source: image.source,
        transform: edit.transform,
        adjustments: edit.adjustments,
        crop: null,
      });
      orientedCanvasRef.current = rendered;
      setRenderVersion((v) => v + 1);
    }, 30);

    return () => globalThis.clearTimeout(timer);
  }, [image, edit.transform, edit.adjustments]);

  const activeCrop: CropRect = useMemo(() => {
    if (draftCrop) return draftCrop;
    if (edit.fitMode === 'manual') return clampCropRect(edit.crop ?? FULL_CROP);
    return computeFitCrop(edit.fitMode, orientedRatio, cardRatio, edit.crop);
  }, [draftCrop, edit.fitMode, edit.crop, orientedRatio, cardRatio]);

  // Draw the full oriented image canvas when in manual crop mode.
  useEffect(() => {
    const canvas = cropDisplayCanvasRef.current;
    const base = orientedCanvasRef.current;
    if (!canvas || !base || edit.fitMode !== 'manual') return;

    const scale = Math.min(1, PREVIEW_MAX_WIDTH / Math.max(1, base.width));
    const width = Math.max(1, Math.round(base.width * scale));
    const height = Math.max(1, Math.round(base.height * scale));
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(base, 0, 0, width, height);
  }, [renderVersion, edit.fitMode]);

  // Draw the exact card boundary preview using cropUtils.computePlacedSize
  // and imageProcessing.resolveCropRegion.
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    const base = orientedCanvasRef.current;
    if (!canvas) return;

    const width = PREVIEW_MAX_WIDTH;
    const height = Math.max(1, Math.round(PREVIEW_MAX_WIDTH / cardRatio));
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    if (!base) return;

    const region = resolveCropRegion(activeCrop, base.width, base.height);
    if (!region) return;

    const placed = computePlacedSize(
      edit.fitMode === 'cover' ? 'cover' : 'contain',
      region.width / region.height,
      card,
    );

    const scaleX = width / card.widthMm;
    const scaleY = height / card.heightMm;
    const dx = placed.offsetXMm * scaleX;
    const dy = placed.offsetYMm * scaleY;
    const dw = placed.widthMm * scaleX;
    const dh = placed.heightMm * scaleY;

    ctx.drawImage(base, region.x, region.y, region.width, region.height, dx, dy, dw, dh);
  }, [renderVersion, activeCrop, edit.fitMode, card, cardRatio]);

  const startDrag = (handle: DragHandle, e: React.PointerEvent<HTMLElement>) => {
    if (!image || edit.fitMode !== 'manual') return;
    const stage = cropStageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    const origin = clampCropRect(edit.crop ?? FULL_CROP);
    dragRef.current = {
      handle,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      stageWidth: rect.width,
      stageHeight: rect.height,
      origin,
    };
    setDraftCrop(origin);
  };

  const moveDrag = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();

    const dx = (e.clientX - drag.startX) / drag.stageWidth;
    const dy = (e.clientY - drag.startY) / drag.stageHeight;
    setDraftCrop(computeNextCrop(drag.origin, drag.handle, dx, dy));
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const finalCrop = draftCrop ?? drag.origin;
    dragRef.current = null;
    setDraftCrop(null);
    onCommitCrop(clampCropRect(finalCrop));
  };

  const zoom = clampZoom(edit.zoom);
  const zoomWidthPercent = `${Math.round(zoom * 100)}%`;

  return (
    <section
      className="card-surface flex min-w-0 flex-col overflow-hidden"
      aria-labelledby="pvc-canvas-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div>
          <h2 id="pvc-canvas-heading" className="text-sm font-bold text-navy-900">
            {sideLabel} Preview
          </h2>
          <p className="text-[11px] text-slate-500">
            Card boundary: {roundTo(card.widthMm, 1)} × {roundTo(card.heightMm, 1)} mm · Ratio{' '}
            {describeAspectRatio(card.widthMm, card.heightMm)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-navy-50 px-2 py-1 text-[11px] font-semibold capitalize text-navy-800">
            {edit.fitMode}
          </span>
          {image && edit.fitMode !== 'manual' && (
            <button
              type="button"
              onClick={onEnterManualCrop}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-navy-700 transition-colors hover:bg-navy-50"
            >
              <Crop className="h-3.5 w-3.5" />
              Adjust Crop
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 bg-slate-100/90 p-3 sm:p-6">
        {!image ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white/80 p-6 text-center sm:min-h-[360px]">
            <div
              className="flex w-full max-w-[280px] flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-6"
              style={{ aspectRatio: `${card.widthMm} / ${card.heightMm}` }}
            >
              <ImagePlus className="h-9 w-9 text-slate-400" strokeWidth={1.6} />
              <p className="mt-3 text-sm font-semibold text-navy-800">
                No {side === 'front' ? 'front' : 'back'} image yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Upload a JPG, PNG, or WebP scan to preview and edit inside the card frame.
              </p>
            </div>
          </div>
        ) : edit.fitMode === 'manual' ? (
          <div className="space-y-4">
            {/* Interactive crop stage on oriented source */}
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1 font-semibold text-navy-800">
                  <Crop className="h-3.5 w-3.5 text-sky-700" />
                  Drag box or handles to crop ({orientedSize.width} × {orientedSize.height} px)
                </span>
                <span className="font-mono text-slate-500">Zoom {Math.round(zoom * 100)}%</span>
              </div>

              <div className="max-h-[440px] w-full overflow-auto rounded-xl border border-slate-300 bg-slate-900/90 p-3 sm:p-4">
                <div
                  className="relative mx-auto select-none"
                  style={{ width: zoomWidthPercent, maxWidth: zoom === 1 ? '100%' : 'none' }}
                >
                  <div
                    ref={cropStageRef}
                    className="relative w-full overflow-hidden rounded-md bg-slate-800"
                    style={{ aspectRatio: `${orientedSize.width} / ${orientedSize.height}` }}
                  >
                    <canvas
                      ref={cropDisplayCanvasRef}
                      className="block h-full w-full"
                      aria-label={`${sideLabel} oriented source image for cropping`}
                    />

                    {/* Dimmed scrim surrounding the crop rectangle */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: 'rgba(15, 23, 42, 0.45)',
                        clipPath: `polygon(
                          0% 0%, 100% 0%, 100% 100%, 0% 100%,
                          0% ${activeCrop.y * 100}%,
                          ${activeCrop.x * 100}% ${activeCrop.y * 100}%,
                          ${activeCrop.x * 100}% ${(activeCrop.y + activeCrop.height) * 100}%,
                          ${(activeCrop.x + activeCrop.width) * 100}% ${(activeCrop.y + activeCrop.height) * 100}%,
                          ${(activeCrop.x + activeCrop.width) * 100}% ${activeCrop.y * 100}%,
                          0% ${activeCrop.y * 100}%
                        )`,
                      }}
                    />

                    {/* Interactive crop frame */}
                    <div
                      role="application"
                      aria-label="Interactive crop region"
                      onPointerDown={(e) => startDrag('move', e)}
                      onPointerMove={moveDrag}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                      className="absolute cursor-move border-2 border-sky-400 shadow-[0_0_0_1px_rgba(255,255,255,0.65)] touch-none"
                      style={{
                        left: `${activeCrop.x * 100}%`,
                        top: `${activeCrop.y * 100}%`,
                        width: `${activeCrop.width * 100}%`,
                        height: `${activeCrop.height * 100}%`,
                      }}
                    >
                      {/* Rule of thirds guides */}
                      <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                        {Array.from({ length: 9 }).map((_, idx) => (
                          <span key={idx} className="border border-white/30" />
                        ))}
                      </div>

                      {HANDLES.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          aria-label={h.label}
                          onPointerDown={(e) => startDrag(h.id, e)}
                          onPointerMove={moveDrag}
                          onPointerUp={endDrag}
                          onPointerCancel={endDrag}
                          className={`absolute border-2 border-navy-900 bg-white shadow touch-none ${h.className} ${h.cursor}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live card output preview */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 font-semibold text-navy-800">
                  <Maximize2 className="h-3.5 w-3.5 text-sky-700" />
                  Card Output Preview
                </span>
                <span className="text-slate-500">
                  {roundTo(card.widthMm, 1)} × {roundTo(card.heightMm, 1)} mm
                </span>
              </div>
              <div
                className="mx-auto w-full max-w-[420px] overflow-hidden rounded-lg border-2 border-navy-200 bg-white shadow-sm"
                style={{ aspectRatio: `${card.widthMm} / ${card.heightMm}` }}
              >
                <canvas
                  ref={previewCanvasRef}
                  className="block h-full w-full"
                  aria-label={`${sideLabel} cropped card output preview`}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="max-h-[500px] w-full overflow-auto rounded-xl border border-slate-200 bg-slate-200/60 p-4 sm:p-6">
            <div
              className="mx-auto"
              style={{
                width: zoom === 1 ? '100%' : zoomWidthPercent,
                maxWidth: zoom === 1 ? '560px' : 'none',
              }}
            >
              <div
                className="relative w-full overflow-hidden rounded-lg border-2 border-navy-700/80 bg-white shadow-md"
                style={{ aspectRatio: `${card.widthMm} / ${card.heightMm}` }}
              >
                <canvas
                  ref={previewCanvasRef}
                  className="block h-full w-full"
                  aria-label={`${sideLabel} card preview`}
                />
              </div>
            </div>
            <p className="mt-3 text-center text-[11px] text-slate-600">
              {edit.fitMode === 'contain'
                ? 'Full image is preserved inside the card boundary without stretching.'
                : 'Image fills the entire card boundary while preserving its aspect ratio.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
