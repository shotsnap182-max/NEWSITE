import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileImage,
  FileText,
  Info,
  Loader2,
  Printer,
  Scissors,
  X,
} from 'lucide-react';
import type {
  CardDimensions,
  CardSide,
  DuplexMode,
  ExportDpi,
  PrintSettings,
  SheetLayout,
  SideImageInfo,
  SideMap,
} from '@/types/pvc';
import { getOrientedDimensions } from '@/utils/pvc/imageProcessing';
import { roundTo } from '@/utils/pvc/dimensionUtils';
import {
  PRINT_HINTS,
  type SideRenderInput,
  buildPdfFileName,
  buildPrintPdf,
  downloadBlob,
  getPdfPageSizePoints,
  sanitizeFileName,
  validateExportReadiness,
} from '@/utils/pvc/pdfExport';
import {
  ALLOWED_EXPORT_DPIS,
  type GeneratedPngPage,
  assessCanvasSafety,
  buildSheetPngs,
  getA4PixelDimensions,
} from '@/utils/pvc/pngExport';
import {
  computeDetailedResolution,
  formatFileSize,
  type EditableSideState,
} from '../pvcEditorState';

type ExportScope = 'all' | 'current';
type ActiveExportKind = 'pdf' | 'png' | null;

interface ExportPanelProps {
  layout: SheetLayout;
  card: CardDimensions;
  settings: PrintSettings;
  duplexMode: DuplexMode;
  showCutGuides: boolean;
  pageIndex: number;
  images: SideMap<SideImageInfo | null>;
  edits: SideMap<EditableSideState>;
}

const MULTI_DOWNLOAD_INTERVAL_MS = 250;

function buildSinglePagePdfFileName(pageNumber1Based: number, side: CardSide): string {
  const padded = String(Math.max(1, Math.floor(pageNumber1Based))).padStart(2, '0');
  const sideToken = side === 'front' ? 'Front' : 'Back';
  return sanitizeFileName(`SmartPrintStudio_PVC_Page_${padded}_${sideToken}_A4.pdf`);
}

export default function ExportPanel({
  layout,
  card,
  settings,
  duplexMode,
  showCutGuides,
  pageIndex,
  images,
  edits,
}: ExportPanelProps) {
  const [dpi, setDpi] = useState<ExportDpi>(300);
  const [scope, setScope] = useState<ExportScope>('all');
  const [activeExport, setActiveExport] = useState<ActiveExportKind>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generatedPngs, setGeneratedPngs] = useState<GeneratedPngPage[]>([]);

  const abortRef = useRef<AbortController | null>(null);
  const downloadTimersRef = useRef<number[]>([]);

  const clearDownloadTimers = () => {
    for (const id of downloadTimersRef.current) {
      window.clearTimeout(id);
    }
    downloadTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      clearDownloadTimers();
    };
  }, []);

  const safePageIndex =
    layout.pages.length > 0 ? Math.min(Math.max(0, pageIndex), layout.pages.length - 1) : 0;
  const activePage = layout.pages[safePageIndex] ?? null;

  // Scope layout sent to PDF/PNG builders (reuses the exact computed coordinates).
  const targetLayout: SheetLayout = useMemo(() => {
    if (scope === 'current' && activePage) {
      return {
        ...layout,
        totalPages: 1,
        pages: [activePage],
      };
    }
    return layout;
  }, [layout, scope, activePage]);

  // Clear stale generated PNG results whenever any export input changes.
  useEffect(() => {
    clearDownloadTimers();
    setGeneratedPngs([]);
    setStatusMessage(null);
    setErrorMessage(null);
  }, [layout, card, settings, duplexMode, showCutGuides, dpi, scope, safePageIndex, images, edits]);

  const frontInput: SideRenderInput | null = useMemo(
    () =>
      images.front
        ? { info: images.front, edit: edits.front, fitMode: edits.front.fitMode }
        : null,
    [images.front, edits.front],
  );

  const backInput: SideRenderInput | null = useMemo(
    () =>
      images.back
        ? { info: images.back, edit: edits.back, fitMode: edits.back.fitMode }
        : null,
    [images.back, edits.back],
  );

  const readinessError = useMemo(
    () =>
      validateExportReadiness({
        layout: targetLayout,
        hasFront: Boolean(frontInput),
        hasBack: Boolean(backInput),
      }),
    [targetLayout, frontInput, backInput],
  );

  const pageSizePt = useMemo(() => getPdfPageSizePoints(layout.orientation), [layout.orientation]);
  const pixelDims = useMemo(
    () => getA4PixelDimensions(layout.orientation, dpi),
    [layout.orientation, dpi],
  );

  const deviceMemoryGb = useMemo(() => {
    const nav = globalThis.navigator as (Navigator & { deviceMemory?: number }) | undefined;
    return nav?.deviceMemory;
  }, []);

  const canvasSafety = useMemo(
    () => assessCanvasSafety(pixelDims.widthPx, pixelDims.heightPx, deviceMemoryGb),
    [pixelDims.widthPx, pixelDims.heightPx, deviceMemoryGb],
  );

  const requiredSides = useMemo(() => {
    const sides = new Set<CardSide>();
    for (const p of targetLayout.pages) {
      sides.add(p.side);
    }
    return Array.from(sides);
  }, [targetLayout.pages]);

  const resolutionWarnings = useMemo(() => {
    const warnings: Array<{ side: CardSide; effectiveDpi: number; message: string }> = [];
    for (const side of requiredSides) {
      const image = images[side];
      if (!image) continue;
      const edit = edits[side];
      const oriented = getOrientedDimensions(
        image.sourceWidth,
        image.sourceHeight,
        edit.transform.rotation,
      );
      const metrics = computeDetailedResolution(oriented.width, oriented.height, card, dpi);
      if (!metrics.assessment.sufficient && metrics.assessment.message) {
        warnings.push({
          side,
          effectiveDpi: metrics.assessment.effectiveDpi,
          message: metrics.assessment.message,
        });
      }
    }
    return warnings;
  }, [requiredSides, images, edits, card, dpi]);

  const hasFrontBackInTarget =
    requiredSides.includes('front') && requiredSides.includes('back');
  const isBusy = activeExport !== null;
  const targetPageCount = targetLayout.pages.length;

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleExportPdf = async () => {
    if (isBusy || readinessError) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setActiveExport('pdf');
    setProgress({ done: 0, total: targetPageCount });
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const result = await buildPrintPdf({
        layout: targetLayout,
        card,
        fitMode: 'contain',
        dpi,
        front: frontInput,
        back: backInput,
        showCutGuides,
        signal: controller.signal,
        onProgress: (done, total) => setProgress({ done, total }),
      });

      const fileName =
        scope === 'current' && activePage
          ? buildSinglePagePdfFileName(safePageIndex + 1, activePage.side)
          : buildPdfFileName(settings.arrangement);

      downloadBlob(result.blob, fileName);
      setStatusMessage(
        `Download triggered for ${fileName} (${result.pageCount} page${result.pageCount === 1 ? '' : 's'}, ~${formatFileSize(result.blob.size)}). Check your browser downloads.`,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'PDF export failed. Please try again.';
      setErrorMessage(message);
    } finally {
      abortRef.current = null;
      setActiveExport(null);
      setProgress(null);
    }
  };

  const handleExportPng = async () => {
    if (isBusy || readinessError || !canvasSafety.safe) return;

    clearDownloadTimers();
    const controller = new AbortController();
    abortRef.current = controller;
    setActiveExport('png');
    setProgress({ done: 0, total: targetPageCount });
    setErrorMessage(null);
    setStatusMessage(null);
    setGeneratedPngs([]);

    try {
      const pages = await buildSheetPngs({
        layout: targetLayout,
        card,
        fitMode: 'contain',
        dpi,
        front: frontInput,
        back: backInput,
        showCutGuides,
        pageNumberOffset: scope === 'current' ? safePageIndex : 0,
        signal: controller.signal,
        onProgress: (done, total) => setProgress({ done, total }),
      });

      if (pages.length === 1) {
        const single = pages[0];
        downloadBlob(single.blob, single.fileName);
        setGeneratedPngs(pages);
        setStatusMessage(
          `Download triggered for ${single.fileName} (${single.widthPx} × ${single.heightPx} px, ~${formatFileSize(single.blob.size)}). Check your browser downloads.`,
        );
      } else {
        setGeneratedPngs(pages);
        setStatusMessage(
          `Generated ${pages.length} PNG sheets (${pixelDims.widthPx} × ${pixelDims.heightPx} px each). Download individually below or trigger all downloads.`,
        );
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'PNG export failed. Please try again.';
      setErrorMessage(message);
    } finally {
      abortRef.current = null;
      setActiveExport(null);
      setProgress(null);
    }
  };

  const handleDownloadAllPngs = () => {
    if (generatedPngs.length === 0) return;
    clearDownloadTimers();
    generatedPngs.forEach((page, index) => {
      if (index === 0) {
        downloadBlob(page.blob, page.fileName);
      } else {
        const timerId = window.setTimeout(() => {
          downloadBlob(page.blob, page.fileName);
        }, index * MULTI_DOWNLOAD_INTERVAL_MS);
        downloadTimersRef.current.push(timerId);
      }
    });
    setStatusMessage(
      `Triggered downloads for ${generatedPngs.length} PNG files. Your browser may ask permission for multiple downloads.`,
    );
  };

  const estimatedMb = roundTo(canvasSafety.estimatedBytes / (1024 * 1024), 1);

  return (
    <section
      className="card-surface overflow-hidden"
      aria-labelledby="pvc-export-heading"
    >
      <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 id="pvc-export-heading" className="text-sm font-bold text-navy-900">
            Export Print-Ready Files
          </h2>
          <p className="text-[11px] text-slate-500">
            Generated locally in your browser · Exact A4 size: {roundTo(pageSizePt.widthPt, 2)} ×{' '}
            {roundTo(pageSizePt.heightPt, 2)} pt
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-navy-800 sm:self-auto">
          <Scissors className="h-3.5 w-3.5 text-sky-700" />
          Cut guides: {showCutGuides ? 'Included' : 'Hidden'}
        </span>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Export scope & DPI */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-navy-800">
              Export scope
            </span>
            <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Export scope">
              <button
                type="button"
                disabled={isBusy}
                aria-pressed={scope === 'all'}
                onClick={() => setScope('all')}
                className={`min-h-[38px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                  scope === 'all'
                    ? 'border-navy-800 bg-navy-800 text-white'
                    : 'border-slate-200 bg-white text-navy-700 hover:bg-navy-50'
                }`}
              >
                All sheets ({layout.pages.length})
              </button>
              <button
                type="button"
                disabled={isBusy || layout.pages.length === 0}
                aria-pressed={scope === 'current'}
                onClick={() => setScope('current')}
                className={`min-h-[38px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                  scope === 'current'
                    ? 'border-navy-800 bg-navy-800 text-white'
                    : 'border-slate-200 bg-white text-navy-700 hover:bg-navy-50'
                }`}
              >
                Current page ({layout.pages.length > 0 ? safePageIndex + 1 : 0})
              </button>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-navy-800">
              Export resolution (DPI)
            </span>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Export DPI">
              {ALLOWED_EXPORT_DPIS.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={isBusy}
                  aria-pressed={dpi === option}
                  onClick={() => setDpi(option)}
                  className={`min-h-[38px] rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                    dpi === option
                      ? 'border-navy-800 bg-navy-800 text-white'
                      : 'border-slate-200 bg-white text-navy-700 hover:bg-navy-50'
                  }`}
                >
                  {option} DPI
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              PNG sheet: {pixelDims.widthPx} × {pixelDims.heightPx} px (~{estimatedMb} MB raw buffer
              per page)
            </p>
          </div>
        </div>

        {/* Print accuracy warning (required copy) */}
        <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-3 text-xs text-navy-900">
          <Printer className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <div className="space-y-1">
            <p className="font-semibold">{PRINT_HINTS[0]}</p>
            <p className="text-[11px] text-slate-600">{PRINT_HINTS[3]}</p>
          </div>
        </div>

        {/* Duplex reminder */}
        {hasFrontBackInTarget && (
          <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-700">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-700" />
            <span>
              <strong>Duplex setting ({duplexMode.replace(/-/g, ' ')}):</strong> front and back
              pages use identical card coordinates and artwork is never mirrored automatically.
              Print one test sheet first to verify physical front/back alignment on your printer.
            </span>
          </div>
        )}

        {/* Blocking missing-side / invalid-layout alert */}
        {readinessError && (
          <div
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
            role="alert"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{readinessError}</span>
          </div>
        )}

        {/* Canvas memory safety warning */}
        {!canvasSafety.safe && (
          <div
            className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
            role="alert"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{canvasSafety.reason}</span>
          </div>
        )}

        {/* Source resolution warnings */}
        {resolutionWarnings.length > 0 && (
          <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-[11px] text-amber-950">
            {resolutionWarnings.map((warn) => (
              <div key={warn.side} className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  <strong className="capitalize">{warn.side} image:</strong> {warn.message}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Action buttons & progress */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isBusy || Boolean(readinessError)}
            onClick={handleExportPdf}
            className="btn-primary !px-4 !py-2.5 !text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeExport === 'pdf' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {activeExport === 'pdf'
              ? 'Generating PDF…'
              : `Export PDF (${targetPageCount} page${targetPageCount === 1 ? '' : 's'})`}
          </button>

          <button
            type="button"
            disabled={isBusy || Boolean(readinessError) || !canvasSafety.safe}
            onClick={handleExportPng}
            className="btn-secondary !px-4 !py-2.5 !text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {activeExport === 'png' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileImage className="h-4 w-4" />
            )}
            {activeExport === 'png'
              ? 'Rendering PNG…'
              : `Export PNG (${dpi} DPI)`}
          </button>

          {isBusy && (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
          )}

          {progress && (
            <span className="text-xs font-medium text-slate-600" aria-live="polite">
              Processing page {Math.min(progress.done + 1, progress.total)} of {progress.total}…
            </span>
          )}
        </div>

        {/* Status / error feedback */}
        {statusMessage && (
          <div
            className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950"
            role="status"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
            role="alert"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Multi-page PNG download list (no ZIP library installed) */}
        {generatedPngs.length > 1 && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-navy-900">
                Ready to download ({generatedPngs.length} PNG sheets)
              </p>
              <button
                type="button"
                onClick={handleDownloadAllPngs}
                className="btn-secondary !px-3 !py-1.5 !text-[11px]"
              >
                <Download className="h-3.5 w-3.5" />
                Download All PNGs
              </button>
            </div>
            <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
              {generatedPngs.map((page) => (
                <li
                  key={page.fileName}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[11px] font-semibold text-navy-900">
                      {page.fileName}
                    </p>
                    <p className="text-[11px] capitalize text-slate-500">
                      Page {page.pageNumber} · {page.side} · {page.widthPx} × {page.heightPx} px ·{' '}
                      {formatFileSize(page.blob.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(page.blob, page.fileName)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-navy-800 hover:bg-navy-50"
                  >
                    <Download className="h-3 w-3" />
                    Download
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
