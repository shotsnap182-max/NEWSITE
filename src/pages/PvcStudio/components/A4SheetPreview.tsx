import { useMemo } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Minus,
  Plus,
  Printer,
} from 'lucide-react';
import type {
  CardSide,
  DuplexMode,
  PrintSettings,
  SheetLayout,
  SideMap,
} from '@/types/pvc';
import {
  computeCutGuides,
  pageHeightMm,
  pageWidthMm,
} from '@/utils/pvc/printLayoutEngine';
import { computePlacedSize } from '@/utils/pvc/cropUtils';
import { roundTo } from '@/utils/pvc/dimensionUtils';

export interface SidePreviewAsset {
  dataUrl: string;
  widthPx: number;
  heightPx: number;
  fitMode: 'contain' | 'cover' | 'manual';
}

interface A4SheetPreviewProps {
  layout: SheetLayout;
  settings: PrintSettings;
  duplexMode: DuplexMode;
  showCutGuides: boolean;
  pageIndex: number;
  zoom: number;
  previews: SideMap<SidePreviewAsset | null>;
  onPageChange: (nextIndex: number) => void;
  onZoomChange: (nextZoom: number) => void;
  onSelectSidePreview: (side: CardSide) => void;
}

const MIN_PREVIEW_ZOOM = 0.5;
const MAX_PREVIEW_ZOOM = 2;

export default function A4SheetPreview({
  layout,
  settings,
  duplexMode,
  showCutGuides,
  pageIndex,
  zoom,
  previews,
  onPageChange,
  onZoomChange,
  onSelectSidePreview,
}: A4SheetPreviewProps) {
  const safePageIndex =
    layout.pages.length > 0 ? Math.min(Math.max(0, pageIndex), layout.pages.length - 1) : 0;
  const activePage = layout.pages[safePageIndex] ?? null;

  const pageW = pageWidthMm(layout.orientation);
  const pageH = pageHeightMm(layout.orientation);

  const cutGuides = useMemo(() => {
    if (!showCutGuides || !activePage) return [];
    return computeCutGuides(activePage, layout.orientation, 3, 0.6);
  }, [showCutGuides, activePage, layout.orientation]);

  const frontPageCount = layout.pages.filter((p) => p.side === 'front').length;
  const backPageCount = layout.pages.filter((p) => p.side === 'back').length;
  const needsFront = settings.arrangement === 'front-only' || settings.arrangement === 'front-back';
  const needsBack = settings.arrangement === 'back-only' || settings.arrangement === 'front-back';
  const missingFront = needsFront && !previews.front;
  const missingBack = needsBack && !previews.back;

  const safeZoom = Math.min(MAX_PREVIEW_ZOOM, Math.max(MIN_PREVIEW_ZOOM, zoom));
  const baseWidthPx = layout.orientation === 'portrait' ? 480 : 620;
  const displayWidthPx = Math.round(baseWidthPx * safeZoom);

  return (
    <section
      className="card-surface flex min-w-0 flex-col overflow-hidden"
      aria-labelledby="pvc-a4-preview-heading"
    >
      {/* Preview toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <h2 id="pvc-a4-preview-heading" className="text-sm font-bold text-navy-900">
            Live A4 Sheet Preview
          </h2>
          <p className="text-[11px] text-slate-500">
            {pageW} × {pageH} mm ({layout.orientation}) · Margin {settings.marginMm} mm · Gap{' '}
            {settings.gapXMm} / {settings.gapYMm} mm
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick side switcher */}
          {settings.arrangement === 'front-back' && layout.fits && (
            <div
              className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
              role="group"
              aria-label="Preview side"
            >
              <button
                type="button"
                aria-pressed={activePage?.side === 'front'}
                onClick={() => onSelectSidePreview('front')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  activePage?.side === 'front'
                    ? 'bg-navy-800 text-white'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Front ({frontPageCount})
              </button>
              <button
                type="button"
                aria-pressed={activePage?.side === 'back'}
                onClick={() => onSelectSidePreview('back')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  activePage?.side === 'back'
                    ? 'bg-navy-800 text-white'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Back ({backPageCount})
              </button>
            </div>
          )}

          {/* Paper preview zoom (never affects physical layout dimensions) */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-1 py-0.5">
            <button
              type="button"
              onClick={() => onZoomChange(roundTo(Math.max(MIN_PREVIEW_ZOOM, safeZoom - 0.25), 2))}
              disabled={safeZoom <= MIN_PREVIEW_ZOOM}
              aria-label="Zoom out A4 preview"
              className="rounded p-1 text-navy-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[42px] text-center font-mono text-[11px] font-semibold text-navy-900">
              {Math.round(safeZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => onZoomChange(roundTo(Math.min(MAX_PREVIEW_ZOOM, safeZoom + 0.25), 2))}
              disabled={safeZoom >= MAX_PREVIEW_ZOOM}
              aria-label="Zoom in A4 preview"
              className="rounded p-1 text-navy-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Warnings */}
      {(missingFront || missingBack || layout.warnings.length > 0) && (
        <div className="space-y-2 border-b border-slate-100 bg-amber-50/60 px-4 py-3 text-xs text-amber-900 sm:px-5">
          {missingFront && (
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Front image missing:</strong> upload a front image in Edit Cards to fill
                front slots. Front slots are shown as empty outlines.
              </span>
            </div>
          )}
          {missingBack && (
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Back image missing:</strong> the front image is never duplicated as the
                back. Upload a back image or switch to Front only.
              </span>
            </div>
          )}
          {layout.warnings.map((w) => (
            <div key={w} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* A4 paper canvas */}
      <div className="max-h-[620px] w-full overflow-auto bg-slate-200/75 p-4 sm:p-6">
        {!layout.fits || !activePage ? (
          <div className="mx-auto flex min-h-[300px] max-w-md flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
            <ImageOff className="h-9 w-9 text-slate-400" strokeWidth={1.6} />
            <p className="mt-3 text-sm font-bold text-navy-900">Layout cannot fit on A4</p>
            <p className="mt-1 text-xs text-slate-600">
              Adjust card size, page margins, or orientation. Cards are never shrunk automatically.
            </p>
          </div>
        ) : (
          <div
            className="mx-auto"
            style={{ width: `${displayWidthPx}px`, maxWidth: safeZoom <= 1 ? '100%' : 'none' }}
          >
            <div
              className="relative w-full overflow-hidden rounded-[2px] bg-white shadow-[0_6px_28px_rgba(19,31,56,0.18)] ring-1 ring-slate-300"
              style={{ aspectRatio: `${pageW} / ${pageH}` }}
            >
              <svg
                viewBox={`0 0 ${pageW} ${pageH}`}
                className="block h-full w-full"
                role="img"
                aria-label={`A4 ${layout.orientation} sheet page ${safePageIndex + 1} of ${layout.pages.length}, ${activePage.side} side, ${activePage.cards.length} cards`}
              >
                {/* Printable margin guide */}
                {settings.marginMm > 0 && (
                  <rect
                    x={settings.marginMm}
                    y={settings.marginMm}
                    width={Math.max(0, pageW - settings.marginMm * 2)}
                    height={Math.max(0, pageH - settings.marginMm * 2)}
                    fill="none"
                    stroke="#cbd5e1"
                    strokeWidth={0.35}
                    strokeDasharray="2 1.5"
                  />
                )}

                {/* Card slots (reusing a single cached edited preview per side) */}
                {activePage.cards.map((cardRect, idx) => {
                  const preview = previews[cardRect.side];
                  const clipId = `pvc-slot-${safePageIndex}-${idx}`;

                  if (!preview) {
                    return (
                      <g key={idx}>
                        <rect
                          x={cardRect.xMm}
                          y={cardRect.yMm}
                          width={cardRect.widthMm}
                          height={cardRect.heightMm}
                          fill="#f8fafc"
                          stroke="#94a3b8"
                          strokeWidth={0.35}
                          strokeDasharray="1.5 1.2"
                        />
                        <text
                          x={cardRect.xMm + cardRect.widthMm / 2}
                          y={cardRect.yMm + cardRect.heightMm / 2 - 1.5}
                          textAnchor="middle"
                          fontSize={3.4}
                          fontWeight={600}
                          fill="#475569"
                        >
                          Missing {cardRect.side === 'front' ? 'Front' : 'Back'}
                        </text>
                        <text
                          x={cardRect.xMm + cardRect.widthMm / 2}
                          y={cardRect.yMm + cardRect.heightMm / 2 + 2.8}
                          textAnchor="middle"
                          fontSize={2.4}
                          fill="#64748b"
                        >
                          {roundTo(cardRect.widthMm, 1)} × {roundTo(cardRect.heightMm, 1)} mm
                        </text>
                      </g>
                    );
                  }

                  const placed = computePlacedSize(
                    preview.fitMode === 'cover' ? 'cover' : 'contain',
                    preview.widthPx / Math.max(1, preview.heightPx),
                    { widthMm: cardRect.widthMm, heightMm: cardRect.heightMm },
                  );

                  return (
                    <g key={idx}>
                      <defs>
                        <clipPath id={clipId}>
                          <rect
                            x={cardRect.xMm}
                            y={cardRect.yMm}
                            width={cardRect.widthMm}
                            height={cardRect.heightMm}
                          />
                        </clipPath>
                      </defs>
                      <rect
                        x={cardRect.xMm}
                        y={cardRect.yMm}
                        width={cardRect.widthMm}
                        height={cardRect.heightMm}
                        fill="#ffffff"
                      />
                      <image
                        href={preview.dataUrl}
                        x={cardRect.xMm + placed.offsetXMm}
                        y={cardRect.yMm + placed.offsetYMm}
                        width={placed.widthMm}
                        height={placed.heightMm}
                        preserveAspectRatio="xMidYMid meet"
                        clipPath={`url(#${clipId})`}
                      />
                      {showCutGuides && (
                        <rect
                          x={cardRect.xMm}
                          y={cardRect.yMm}
                          width={cardRect.widthMm}
                          height={cardRect.heightMm}
                          fill="none"
                          stroke="#64748b"
                          strokeWidth={0.22}
                          strokeDasharray="1.2 1.2"
                        />
                      )}
                    </g>
                  );
                })}

                {/* Outer corner cut guides (never cross card artwork) */}
                {showCutGuides &&
                  cutGuides.map((seg, i) => (
                    <line
                      key={i}
                      x1={seg.x1Mm}
                      y1={seg.y1Mm}
                      x2={seg.x2Mm}
                      y2={seg.y2Mm}
                      stroke="#334155"
                      strokeWidth={0.28}
                    />
                  ))}
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Pagination & Scaling Footer */}
      <div className="flex flex-col gap-3 border-t border-slate-100 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(0, safePageIndex - 1))}
            disabled={!layout.fits || safePageIndex <= 0}
            className="btn-secondary !px-3 !py-1.5 !text-xs disabled:opacity-45"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </button>
          <span className="px-1 text-xs font-semibold text-navy-900">
            {layout.pages.length > 0
              ? `Page ${safePageIndex + 1} of ${layout.pages.length}`
              : '0 pages'}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(layout.pages.length - 1, safePageIndex + 1))}
            disabled={!layout.fits || safePageIndex >= layout.pages.length - 1}
            className="btn-secondary !px-3 !py-1.5 !text-xs disabled:opacity-45"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          {activePage && (
            <span className="rounded-md bg-navy-50 px-2 py-1 text-[11px] font-semibold capitalize text-navy-800">
              {activePage.side} · {activePage.cards.length} card
              {activePage.cards.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1 font-medium text-navy-800">
            <Printer className="h-3.5 w-3.5 text-sky-700" />
            Print at Actual Size / 100%
          </span>
          <span aria-hidden="true" className="hidden text-slate-300 sm:inline">
            ·
          </span>
          <span className="capitalize">Duplex: {duplexMode.replace(/-/g, ' ')}</span>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50 px-4 py-2.5 sm:px-5">
        <p className="text-[11px] text-slate-600">
          Zoom only changes the preview on screen — physical card and A4 dimensions remain exact.
        </p>
      </div>
    </section>
  );
}
