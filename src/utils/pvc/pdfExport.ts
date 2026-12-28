import { PDFDocument, rgb } from 'pdf-lib';
import type { CardSide, ExportDpi, PaperOrientation, SheetLayout } from '@/types/pvc';
import { renderEditedCanvas, canvasToBlob } from './imageProcessing';
import { pageWidthMm, pageHeightMm } from './printLayoutEngine';
import { computePlacedSize } from './cropUtils';
import type { SideEditState, SideImageInfo } from '@/types/pvc';

export const PRINT_HINTS = [
  'Print at Actual Size / 100% scale — turn "Fit to Page" OFF.',
  'Select the correct paper size (A4) and orientation in the print dialog.',
  'For front/back sheets, verify your printer\u2019s duplex settings, or flip the paper manually. The layout does not assume duplex behaviour.',
  'Print accuracy depends on your printer; allow a test page before a large run.',
] as const;

const MM_TO_POINTS = 72 / 25.4;

export interface SideRenderInput {
  info: SideImageInfo;
  edit: SideEditState;
}

async function renderSideCanvas(
  side: CardSide,
  input: SideRenderInput | null,
  card: { widthMm: number; heightMm: number },
  fitMode: 'contain' | 'cover',
  dpi: ExportDpi,
): Promise<HTMLCanvasElement | null> {
  if (!input) return null;
  const { info, edit } = input;

  const cardWpx = Math.round((card.widthMm / 25.4) * dpi);
  const cardHpx = Math.round((card.heightMm / 25.4) * dpi);

  const canvas = document.createElement('canvas');
  canvas.width = cardWpx;
  canvas.height = cardHpx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cardWpx, cardHpx);

  const edited = renderEditedCanvas({
    source: info.source,
    transform: edit.transform,
    adjustments: edit.adjustments,
    crop: edit.crop,
  });
  if (!edited) return null;

  // Place the edited pixels inside the card area without stretching.
  const placed = computePlacedSize(fitMode, edited.width / edited.height, card);
  const dx = Math.round((placed.offsetXMm / 25.4) * dpi);
  const dy = Math.round((placed.offsetYMm / 25.4) * dpi);
  const dw = Math.round((placed.widthMm / 25.4) * dpi);
  const dh = Math.round((placed.heightMm / 25.4) * dpi);
  ctx.drawImage(edited, dx, dy, dw, dh);
  return canvas;
}

async function canvasToEmbed(pdfDoc: PDFDocument, canvas: HTMLCanvasElement) {
  const blob = await canvasToBlob(canvas, 'image/png');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return pdfDoc.embedPng(bytes);
}

export interface PdfExportResult {
  blob: Blob;
  pageCount: number;
}

export async function buildPrintPdf(options: {
  layout: SheetLayout;
  card: { widthMm: number; heightMm: number };
  fitMode: 'contain' | 'cover';
  dpi: ExportDpi;
  front: SideRenderInput | null;
  back: SideRenderInput | null;
  onProgress?: (done: number, total: number) => void;
}): Promise<PdfExportResult> {
  const { layout, card, fitMode, dpi, front, back, onProgress } = options;

  const pdfDoc = await PDFDocument.create();
  const orientation: PaperOrientation = layout.orientation ?? 'portrait';
  const pageW = pageWidthMm(orientation) * MM_TO_POINTS;
  const pageH = pageHeightMm(orientation) * MM_TO_POINTS;
  const pageHeight = pageHeightMm(orientation);

  const total = layout.pages.length;
  let done = 0;
  type EmbedType = Awaited<ReturnType<typeof canvasToEmbed>>;
  const cache = new Map<CardSide, Promise<EmbedType | null>>();

  const getEmbed = (side: CardSide): Promise<EmbedType | null> => {
    const cached = cache.get(side);
    if (cached) return cached;
    const input = side === 'front' ? front : back;
    if (!input) return Promise.resolve(null);
    const promise = renderSideCanvas(side, input, card, fitMode, dpi).then((canvas) =>
      canvas ? canvasToEmbed(pdfDoc, canvas) : null,
    );
    cache.set(side, promise);
    return promise;
  };

  try {
    for (const pageLayout of layout.pages) {
      const page = pdfDoc.addPage([pageW, pageH]);
      const embed = await getEmbed(pageLayout.side);

      for (const rect of pageLayout.cards) {
        // PDF's y-axis grows upward; convert from top-left mm coordinates
        // relative to the actual (orientation-dependent) page height.
        const x = rect.xMm * MM_TO_POINTS;
        const y = (pageHeight - rect.yMm - rect.heightMm) * MM_TO_POINTS;
        const w = rect.widthMm * MM_TO_POINTS;
        const h = rect.heightMm * MM_TO_POINTS;

        if (embed) {
          page.drawImage(embed, { x, y, width: w, height: h });
        } else {
          page.drawRectangle({
            x,
            y,
            width: w,
            height: h,
            borderWidth: 0.5,
            borderColor: rgb(0.8, 0.8, 0.8),
          });
        }
      }

      done += 1;
      onProgress?.(done, total);
    }

    const bytes = await pdfDoc.save();
    return { blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }), pageCount: layout.pages.length };
  } finally {
    onProgress?.(total, total);
  }
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function printFileName(side: 'front' | 'back' | 'print', ext: string): string {
  const stamp = new Date().toISOString().slice(0, 10);
  return `smart-print-studio_${side}_${stamp}.${ext}`;
}
