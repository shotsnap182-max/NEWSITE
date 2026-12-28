import { PDFDocument, rgb } from 'pdf-lib';
import type {
  Arrangement,
  CardDimensions,
  CardSide,
  CutGuideSegment,
  ExportDpi,
  FitMode,
  PaperOrientation,
  SheetLayout,
  SideEditState,
  SideImageInfo,
} from '@/types/pvc';
import { computeCutGuides, pageHeightMm, pageWidthMm } from './printLayoutEngine';
import { FULL_CROP, computeFitCrop, computePlacedSize } from './cropUtils';
import { MM_PER_INCH, mmToPoints, mmToPx } from './dimensionUtils';
import { canvasToBlob, getOrientedDimensions, renderEditedCanvas } from './imageProcessing';

export const PRINT_HINTS = [
  'Print at Actual Size / 100%. Disable Fit to Page, Shrink to Printable Area, and automatic scaling.',
  'Select the correct paper size (A4) and orientation in the print dialog.',
  'For front/back sheets, verify your printer\u2019s duplex settings, or flip the paper manually. The layout does not assume duplex behaviour.',
  'Printer margins and scaling tolerances vary by device — verify your first print with a ruler before a large run.',
] as const;

export const CUT_GUIDE_TICK_MM = 3;
export const CUT_GUIDE_OFFSET_MM = 0.6;
export const CUT_GUIDE_STROKE_MM = 0.28;
export const CUT_GUIDE_OUTLINE_MM = 0.22;

const BLOB_REVOKE_DELAY_MS = 10_000;

export interface PdfRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfLineSegment {
  start: { x: number; y: number };
  end: { x: number; y: number };
}

export interface SideRenderInput {
  info: SideImageInfo;
  edit: SideEditState;
  fitMode?: FitMode;
}

export function sanitizeFileName(name: string): string {
  const cleaned = name.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.length > 0 ? cleaned : 'smart-print-studio_export';
}

export function buildPdfFileName(arrangement: Arrangement): string {
  if (arrangement === 'front-only') return 'SmartPrintStudio_PVC_Front_A4.pdf';
  if (arrangement === 'back-only') return 'SmartPrintStudio_PVC_Back_A4.pdf';
  return 'SmartPrintStudio_PVC_Duplex_A4.pdf';
}

export function buildPngFileName(
  pageNumber1Based: number,
  dpi: ExportDpi,
  side?: CardSide,
): string {
  const padded = String(Math.max(1, Math.floor(pageNumber1Based))).padStart(2, '0');
  const sideToken = side ? `_${side === 'front' ? 'Front' : 'Back'}` : '';
  return sanitizeFileName(`SmartPrintStudio_PVC_Page_${padded}${sideToken}_${dpi}DPI.png`);
}

export function printFileName(side: 'front' | 'back' | 'print', ext: string): string {
  const stamp = new Date().toISOString().slice(0, 10);
  return sanitizeFileName(`smart-print-studio_${side}_${stamp}.${ext}`);
}

export function getPdfPageSizePoints(orientation: PaperOrientation): {
  widthPt: number;
  heightPt: number;
} {
  return {
    widthPt: mmToPoints(pageWidthMm(orientation)),
    heightPt: mmToPoints(pageHeightMm(orientation)),
  };
}

/**
 * Convert a top-left origin card rectangle (mm) to bottom-left origin PDF
 * points for the given A4 orientation. Throws on invalid or out-of-bounds
 * geometry so corrupted coordinates can never be silently exported.
 */
export function layoutRectToPdfRect(
  rect: { xMm: number; yMm: number; widthMm: number; heightMm: number },
  orientation: PaperOrientation,
): PdfRect {
  const pageW = pageWidthMm(orientation);
  const pageH = pageHeightMm(orientation);
  if (
    !Number.isFinite(rect.xMm) ||
    !Number.isFinite(rect.yMm) ||
    !Number.isFinite(rect.widthMm) ||
    !Number.isFinite(rect.heightMm) ||
    rect.widthMm <= 0 ||
    rect.heightMm <= 0
  ) {
    throw new Error('Invalid card geometry encountered during PDF export.');
  }
  const yFromBottomMm = pageH - rect.yMm - rect.heightMm;
  if (
    rect.xMm < -1e-6 ||
    yFromBottomMm < -1e-6 ||
    rect.xMm + rect.widthMm > pageW + 1e-6 ||
    rect.yMm + rect.heightMm > pageH + 1e-6
  ) {
    throw new Error('Card placement extends outside the physical A4 page boundary.');
  }

  return {
    x: mmToPoints(Math.max(0, rect.xMm)),
    y: mmToPoints(Math.max(0, yFromBottomMm)),
    width: mmToPoints(rect.widthMm),
    height: mmToPoints(rect.heightMm),
  };
}

/** Convert a top-left mm cut-guide segment to bottom-left PDF points. */
export function layoutSegmentToPdfSegment(
  seg: CutGuideSegment,
  orientation: PaperOrientation,
): PdfLineSegment {
  const pageH = pageHeightMm(orientation);
  return {
    start: {
      x: mmToPoints(seg.x1Mm),
      y: mmToPoints(pageH - seg.y1Mm),
    },
    end: {
      x: mmToPoints(seg.x2Mm),
      y: mmToPoints(pageH - seg.y2Mm),
    },
  };
}

/**
 * Validate that the layout is exportable and that every required side has an
 * uploaded image. Missing sides block export rather than producing blank or
 * silently duplicated pages.
 */
export function validateExportReadiness(options: {
  layout: SheetLayout;
  hasFront: boolean;
  hasBack: boolean;
}): string | null {
  const { layout, hasFront, hasBack } = options;
  if (!layout.fits || layout.pages.length === 0) {
    return 'Cannot export an invalid or empty layout. Adjust card size, margins, or copies first.';
  }
  const needsFront = layout.pages.some((p) => p.side === 'front');
  const needsBack = layout.pages.some((p) => p.side === 'back');

  if (needsFront && !hasFront) {
    return 'Front image is missing. Upload a front image or switch arrangement to Back only before exporting.';
  }
  if (needsBack && !hasBack) {
    return 'Back image is missing. Upload a back image (front is never duplicated automatically) or switch to Front only before exporting.';
  }
  return null;
}

export function releaseCanvas(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Render a single edited side into an exact-DPI card canvas preserving aspect
 * ratio with no stretching or distortion. Caller is responsible for releasing
 * the returned canvas once consumed.
 */
export function renderExportSideCanvas(
  input: SideRenderInput,
  card: CardDimensions,
  dpi: ExportDpi,
  fallbackFitMode: 'contain' | 'cover' = 'contain',
): HTMLCanvasElement {
  const { info, edit } = input;
  const effectiveFitMode: FitMode = input.fitMode ?? fallbackFitMode;

  const oriented = getOrientedDimensions(
    info.sourceWidth,
    info.sourceHeight,
    edit.transform.rotation,
  );
  const orientedRatio =
    oriented.width > 0 && oriented.height > 0 ? oriented.width / oriented.height : 1;
  const cardRatio = card.widthMm > 0 && card.heightMm > 0 ? card.widthMm / card.heightMm : 1;

  const resolvedCrop =
    effectiveFitMode === 'manual'
      ? (edit.crop ?? FULL_CROP)
      : computeFitCrop(effectiveFitMode, orientedRatio, cardRatio, edit.crop);

  const edited = renderEditedCanvas({
    source: info.source,
    transform: edit.transform,
    adjustments: edit.adjustments,
    crop: resolvedCrop,
  });
  if (!edited) {
    throw new Error('Failed to render edited image for export.');
  }

  const cardWpx = mmToPx(card.widthMm, dpi);
  const cardHpx = mmToPx(card.heightMm, dpi);

  const canvas = document.createElement('canvas');
  canvas.width = cardWpx;
  canvas.height = cardHpx;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    releaseCanvas(edited);
    throw new Error('Unable to create 2D canvas context for export.');
  }

  try {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cardWpx, cardHpx);

    const placed = computePlacedSize(
      effectiveFitMode === 'cover' ? 'cover' : 'contain',
      edited.width / Math.max(1, edited.height),
      card,
    );
    const dx = Math.round((placed.offsetXMm / MM_PER_INCH) * dpi);
    const dy = Math.round((placed.offsetYMm / MM_PER_INCH) * dpi);
    const dw = mmToPx(placed.widthMm, dpi);
    const dh = mmToPx(placed.heightMm, dpi);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(edited, dx, dy, dw, dh);
    return canvas;
  } finally {
    releaseCanvas(edited);
  }
}

async function canvasToEmbed(pdfDoc: PDFDocument, canvas: HTMLCanvasElement) {
  const blob = await canvasToBlob(canvas, 'image/png');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return pdfDoc.embedPng(bytes);
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error('Export cancelled.');
  }
}

export interface PdfExportResult {
  blob: Blob;
  pageCount: number;
}

export async function buildPrintPdf(options: {
  layout: SheetLayout;
  card: CardDimensions;
  fitMode: 'contain' | 'cover';
  dpi: ExportDpi;
  front: SideRenderInput | null;
  back: SideRenderInput | null;
  showCutGuides?: boolean;
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}): Promise<PdfExportResult> {
  const {
    layout,
    card,
    fitMode,
    dpi,
    front,
    back,
    showCutGuides = false,
    signal,
    onProgress,
  } = options;

  const readinessError = validateExportReadiness({
    layout,
    hasFront: Boolean(front),
    hasBack: Boolean(back),
  });
  if (readinessError) {
    throw new Error(readinessError);
  }

  throwIfAborted(signal);

  const pdfDoc = await PDFDocument.create();
  const orientation: PaperOrientation = layout.orientation ?? 'portrait';
  const { widthPt: pageW, heightPt: pageH } = getPdfPageSizePoints(orientation);
  const total = layout.pages.length;
  let done = 0;

  type EmbedType = Awaited<ReturnType<typeof canvasToEmbed>>;
  const embedCache = new Map<CardSide, EmbedType>();

  const getEmbed = async (side: CardSide): Promise<EmbedType> => {
    const existing = embedCache.get(side);
    if (existing) return existing;

    const input = side === 'front' ? front : back;
    if (!input) {
      throw new Error(`Missing ${side} image required for PDF export.`);
    }

    const sideCanvas = renderExportSideCanvas(input, card, dpi, fitMode);
    try {
      const embedded = await canvasToEmbed(pdfDoc, sideCanvas);
      embedCache.set(side, embedded);
      return embedded;
    } finally {
      releaseCanvas(sideCanvas);
    }
  };

  for (const pageLayout of layout.pages) {
    throwIfAborted(signal);
    const page = pdfDoc.addPage([pageW, pageH]);
    const embed = await getEmbed(pageLayout.side);

    for (const rect of pageLayout.cards) {
      const pdfRect = layoutRectToPdfRect(rect, orientation);
      page.drawImage(embed, pdfRect);

      if (showCutGuides) {
        page.drawRectangle({
          ...pdfRect,
          borderWidth: mmToPoints(CUT_GUIDE_OUTLINE_MM),
          borderColor: rgb(0.39, 0.45, 0.55),
          borderDashArray: [mmToPoints(1.2), mmToPoints(1.2)],
        });
      }
    }

    if (showCutGuides) {
      const guides = computeCutGuides(
        pageLayout,
        orientation,
        CUT_GUIDE_TICK_MM,
        CUT_GUIDE_OFFSET_MM,
      );
      for (const seg of guides) {
        const pdfSeg = layoutSegmentToPdfSegment(seg, orientation);
        page.drawLine({
          start: pdfSeg.start,
          end: pdfSeg.end,
          thickness: mmToPoints(CUT_GUIDE_STROKE_MM),
          color: rgb(0.2, 0.25, 0.33),
        });
      }
    }

    done += 1;
    onProgress?.(done, total);
  }

  throwIfAborted(signal);
  const bytes = await pdfDoc.save();
  return {
    blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }),
    pageCount: layout.pages.length,
  };
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const safeName = sanitizeFileName(fileName);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    a.remove();
    globalThis.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, BLOB_REVOKE_DELAY_MS);
  }
}
