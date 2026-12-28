import type {
  CardDimensions,
  CardSide,
  ExportDpi,
  PaperOrientation,
  SheetLayout,
} from '@/types/pvc';
import { mmToPx } from './dimensionUtils';
import { canvasToBlob } from './imageProcessing';
import { computeCutGuides, pageHeightMm, pageWidthMm } from './printLayoutEngine';
import {
  CUT_GUIDE_OFFSET_MM,
  CUT_GUIDE_OUTLINE_MM,
  CUT_GUIDE_STROKE_MM,
  CUT_GUIDE_TICK_MM,
  type SideRenderInput,
  buildPngFileName,
  releaseCanvas,
  renderExportSideCanvas,
  validateExportReadiness,
} from './pdfExport';

export const ALLOWED_EXPORT_DPIS: readonly ExportDpi[] = [150, 300, 600] as const;

export const CANVAS_SAFETY_LIMITS = {
  maxWidthPx: 8192,
  maxHeightPx: 8192,
  maxPixels: 40_000_000, // ~160 MB RGBA
  maxEstimatedBytes: 180 * 1024 * 1024, // 180 MB
} as const;

export function isValidExportDpi(dpi: number): dpi is ExportDpi {
  return (ALLOWED_EXPORT_DPIS as readonly number[]).includes(dpi);
}

/**
 * Exact A4 sheet dimensions in pixels using consistent rounding:
 * pixels = Math.round((mm / 25.4) * DPI)
 */
export function getA4PixelDimensions(
  orientation: PaperOrientation,
  dpi: ExportDpi,
): { widthPx: number; heightPx: number } {
  if (!isValidExportDpi(dpi)) {
    throw new Error(`Unsupported export DPI: ${String(dpi)}. Choose 150, 300, or 600 DPI.`);
  }
  return {
    widthPx: mmToPx(pageWidthMm(orientation), dpi),
    heightPx: mmToPx(pageHeightMm(orientation), dpi),
  };
}

export interface CanvasSafetyAssessment {
  safe: boolean;
  widthPx: number;
  heightPx: number;
  totalPixels: number;
  estimatedBytes: number;
  reason: string | null;
}

export function assessCanvasSafety(
  widthPx: number,
  heightPx: number,
  deviceMemoryGb?: number,
): CanvasSafetyAssessment {
  if (
    !Number.isFinite(widthPx) ||
    !Number.isFinite(heightPx) ||
    widthPx <= 0 ||
    heightPx <= 0
  ) {
    return {
      safe: false,
      widthPx: 0,
      heightPx: 0,
      totalPixels: 0,
      estimatedBytes: 0,
      reason: 'Invalid canvas dimensions requested for PNG export.',
    };
  }

  const totalPixels = widthPx * heightPx;
  const estimatedBytes = totalPixels * 4;

  if (
    widthPx > CANVAS_SAFETY_LIMITS.maxWidthPx ||
    heightPx > CANVAS_SAFETY_LIMITS.maxHeightPx ||
    totalPixels > CANVAS_SAFETY_LIMITS.maxPixels ||
    estimatedBytes > CANVAS_SAFETY_LIMITS.maxEstimatedBytes
  ) {
    return {
      safe: false,
      widthPx,
      heightPx,
      totalPixels,
      estimatedBytes,
      reason: `This sheet (${widthPx} × ${heightPx} px, ~${Math.round(estimatedBytes / (1024 * 1024))} MB raw buffer) exceeds safe browser canvas limits. Choose 300 DPI or 150 DPI instead.`,
    };
  }

  // Conservatively guard very low-memory devices at 600 DPI without silently downgrading.
  if (
    typeof deviceMemoryGb === 'number' &&
    Number.isFinite(deviceMemoryGb) &&
    deviceMemoryGb > 0 &&
    deviceMemoryGb <= 2 &&
    estimatedBytes > 100 * 1024 * 1024
  ) {
    return {
      safe: false,
      widthPx,
      heightPx,
      totalPixels,
      estimatedBytes,
      reason: `Your device reports limited memory (${deviceMemoryGb} GB), so rendering ${widthPx} × ${heightPx} px may crash the tab. Choose 300 DPI or 150 DPI instead.`,
    };
  }

  return {
    safe: true,
    widthPx,
    heightPx,
    totalPixels,
    estimatedBytes,
    reason: null,
  };
}

export interface GeneratedPngPage {
  pageNumber: number;
  side: CardSide;
  fileName: string;
  blob: Blob;
  widthPx: number;
  heightPx: number;
}

export async function buildSheetPngs(options: {
  layout: SheetLayout;
  card: CardDimensions;
  fitMode: 'contain' | 'cover';
  dpi: ExportDpi;
  front: SideRenderInput | null;
  back: SideRenderInput | null;
  showCutGuides?: boolean;
  pageNumberOffset?: number;
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}): Promise<GeneratedPngPage[]> {
  const {
    layout,
    card,
    fitMode,
    dpi,
    front,
    back,
    showCutGuides = false,
    pageNumberOffset = 0,
    signal,
    onProgress,
  } = options;

  if (!isValidExportDpi(dpi)) {
    throw new Error(`Unsupported export DPI: ${String(dpi)}. Choose 150, 300, or 600 DPI.`);
  }

  const readinessError = validateExportReadiness({
    layout,
    hasFront: Boolean(front),
    hasBack: Boolean(back),
  });
  if (readinessError) {
    throw new Error(readinessError);
  }

  const orientation = layout.orientation ?? 'portrait';
  const { widthPx, heightPx } = getA4PixelDimensions(orientation, dpi);
  const nav = globalThis.navigator as (Navigator & { deviceMemory?: number }) | undefined;
  const safety = assessCanvasSafety(widthPx, heightPx, nav?.deviceMemory);
  if (!safety.safe) {
    throw new Error(safety.reason ?? 'PNG resolution exceeds safe browser canvas limits.');
  }

  const sideCanvasCache = new Map<CardSide, HTMLCanvasElement>();
  const results: GeneratedPngPage[] = [];
  const total = layout.pages.length;

  try {
    const getSideCanvas = (side: CardSide): HTMLCanvasElement => {
      const existing = sideCanvasCache.get(side);
      if (existing) return existing;
      const input = side === 'front' ? front : back;
      if (!input) {
        throw new Error(`Missing ${side} image required for PNG export.`);
      }
      const rendered = renderExportSideCanvas(input, card, dpi, fitMode);
      sideCanvasCache.set(side, rendered);
      return rendered;
    };

    for (let i = 0; i < total; i += 1) {
      if (signal?.aborted) {
        throw new Error('Export cancelled.');
      }

      const pageLayout = layout.pages[i];
      const sideCanvas = getSideCanvas(pageLayout.side);

      const sheetCanvas = document.createElement('canvas');
      sheetCanvas.width = widthPx;
      sheetCanvas.height = heightPx;

      try {
        const ctx = sheetCanvas.getContext('2d');
        if (!ctx) {
          throw new Error(
            `Unable to allocate ${widthPx} × ${heightPx} px canvas. Try 300 DPI or 150 DPI.`,
          );
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, widthPx, heightPx);

        for (const rect of pageLayout.cards) {
          const xPx = mmToPx(rect.xMm, dpi);
          const yPx = mmToPx(rect.yMm, dpi);
          const wPx = mmToPx(rect.widthMm, dpi);
          const hPx = mmToPx(rect.heightMm, dpi);
          // Avoid 1px offset when xMm === 0 or yMm === 0.
          const drawX = rect.xMm === 0 ? 0 : xPx;
          const drawY = rect.yMm === 0 ? 0 : yPx;

          ctx.drawImage(sideCanvas, drawX, drawY, wPx, hPx);

          if (showCutGuides) {
            ctx.save();
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = Math.max(1, (CUT_GUIDE_OUTLINE_MM / 25.4) * dpi);
            ctx.setLineDash([
              Math.max(2, (1.2 / 25.4) * dpi),
              Math.max(2, (1.2 / 25.4) * dpi),
            ]);
            ctx.strokeRect(drawX, drawY, wPx, hPx);
            ctx.restore();
          }
        }

        if (showCutGuides) {
          const guides = computeCutGuides(
            pageLayout,
            orientation,
            CUT_GUIDE_TICK_MM,
            CUT_GUIDE_OFFSET_MM,
          );
          ctx.save();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = Math.max(1, (CUT_GUIDE_STROKE_MM / 25.4) * dpi);
          ctx.beginPath();
          for (const seg of guides) {
            const x1 = seg.x1Mm === 0 ? 0 : (seg.x1Mm / 25.4) * dpi;
            const y1 = seg.y1Mm === 0 ? 0 : (seg.y1Mm / 25.4) * dpi;
            const x2 = seg.x2Mm === 0 ? 0 : (seg.x2Mm / 25.4) * dpi;
            const y2 = seg.y2Mm === 0 ? 0 : (seg.y2Mm / 25.4) * dpi;
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
          }
          ctx.stroke();
          ctx.restore();
        }

        const blob = await canvasToBlob(sheetCanvas, 'image/png');
        const pageNumber = pageNumberOffset + i + 1;
        results.push({
          pageNumber,
          side: pageLayout.side,
          fileName: buildPngFileName(pageNumber, dpi, pageLayout.side),
          blob,
          widthPx,
          heightPx,
        });
      } finally {
        releaseCanvas(sheetCanvas);
      }

      onProgress?.(i + 1, total);
    }

    return results;
  } finally {
    sideCanvasCache.forEach((c) => releaseCanvas(c));
    sideCanvasCache.clear();
  }
}
