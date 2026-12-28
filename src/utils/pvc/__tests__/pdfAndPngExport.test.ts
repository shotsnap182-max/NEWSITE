import { describe, expect, it } from 'vitest';
import type { CardDimensions, PrintSettings } from '@/types/pvc';
import { mmToPoints } from '@/utils/pvc/dimensionUtils';
import { computeCutGuides, computeSheetLayout } from '@/utils/pvc/printLayoutEngine';
import { assessResolution } from '@/utils/pvc/resolutionUtils';
import {
  CUT_GUIDE_OFFSET_MM,
  CUT_GUIDE_TICK_MM,
  PRINT_HINTS,
  buildPdfFileName,
  buildPngFileName,
  getPdfPageSizePoints,
  layoutRectToPdfRect,
  layoutSegmentToPdfSegment,
  sanitizeFileName,
  validateExportReadiness,
} from '@/utils/pvc/pdfExport';
import {
  ALLOWED_EXPORT_DPIS,
  CANVAS_SAFETY_LIMITS,
  assessCanvasSafety,
  getA4PixelDimensions,
  isValidExportDpi,
} from '@/utils/pvc/pngExport';

const CR80: CardDimensions = { widthMm: 85.6, heightMm: 54 };

const BASE_SETTINGS: PrintSettings = {
  orientation: 'portrait',
  arrangement: 'front-only',
  copies: 1,
  marginMm: 10,
  gapXMm: 3,
  gapYMm: 3,
  alignH: 'center',
  alignV: 'middle',
};

describe('PDF physical geometry and coordinate conversion', () => {
  it('matches exact A4 portrait and landscape dimensions in PDF points', () => {
    const portrait = getPdfPageSizePoints('portrait');
    const landscape = getPdfPageSizePoints('landscape');

    expect(portrait.widthPt).toBeCloseTo(595.27559, 4);
    expect(portrait.heightPt).toBeCloseTo(841.88976, 4);
    expect(landscape.widthPt).toBeCloseTo(841.88976, 4);
    expect(landscape.heightPt).toBeCloseTo(595.27559, 4);
  });

  it('converts top-left mm card rectangles to bottom-left PDF points without distortion', () => {
    const topLeft = layoutRectToPdfRect(
      { xMm: 10, yMm: 20, widthMm: CR80.widthMm, heightMm: CR80.heightMm },
      'portrait',
    );
    expect(topLeft.x).toBeCloseTo(mmToPoints(10), 6);
    expect(topLeft.y).toBeCloseTo(mmToPoints(297 - 20 - 54), 6);
    expect(topLeft.width).toBeCloseTo(mmToPoints(85.6), 6);
    expect(topLeft.height).toBeCloseTo(mmToPoints(54), 6);

    // Top-right corner on landscape sheet sits at y = 210 - heightMm.
    const landscapeRect = layoutRectToPdfRect(
      { xMm: 297 - 10 - 85.6, yMm: 0, widthMm: 85.6, heightMm: 54 },
      'landscape',
    );
    expect(landscapeRect.x).toBeCloseTo(mmToPoints(297 - 10 - 85.6), 6);
    expect(landscapeRect.y).toBeCloseTo(mmToPoints(210 - 54), 6);
  });

  it('preserves first and last card bounds across portrait and landscape multi-copy layouts', () => {
    const portraitLayout = computeSheetLayout(CR80, {
      ...BASE_SETTINGS,
      orientation: 'portrait',
      arrangement: 'front-back',
      copies: 9,
    });
    expect(portraitLayout.fits).toBe(true);
    // Portrait CR80 with 10 mm margin / 3 mm gap fits 8/sheet -> 2 front + 2 back = 4 pages.
    expect(portraitLayout.pages).toHaveLength(4);
    expect(portraitLayout.pages.map((p) => p.side)).toEqual([
      'front',
      'front',
      'back',
      'back',
    ]);

    const portraitPt = getPdfPageSizePoints('portrait');
    for (const page of portraitLayout.pages) {
      for (const card of page.cards) {
        const pdfRect = layoutRectToPdfRect(card, 'portrait');
        expect(pdfRect.width).toBeCloseTo(mmToPoints(CR80.widthMm), 5);
        expect(pdfRect.height).toBeCloseTo(mmToPoints(CR80.heightMm), 5);
        expect(pdfRect.x).toBeGreaterThanOrEqual(0);
        expect(pdfRect.y).toBeGreaterThanOrEqual(0);
        expect(pdfRect.x + pdfRect.width).toBeLessThanOrEqual(portraitPt.widthPt + 1e-4);
        expect(pdfRect.y + pdfRect.height).toBeLessThanOrEqual(portraitPt.heightPt + 1e-4);
      }
    }

    const landscapeLayout = computeSheetLayout(CR80, {
      ...BASE_SETTINGS,
      orientation: 'landscape',
      copies: 9,
    });
    expect(landscapeLayout.pages).toHaveLength(1);
    expect(landscapeLayout.pages[0].cards).toHaveLength(9);

    const first = layoutRectToPdfRect(landscapeLayout.pages[0].cards[0], 'landscape');
    const last = layoutRectToPdfRect(landscapeLayout.pages[0].cards[8], 'landscape');
    expect(first.y).toBeGreaterThan(last.y);
    expect(last.x).toBeGreaterThan(first.x);
  });

  it('rejects invalid, non-finite, or out-of-bounds card rectangles', () => {
    expect(() =>
      layoutRectToPdfRect({ xMm: -1, yMm: 10, widthMm: 85.6, heightMm: 54 }, 'portrait'),
    ).toThrow(/outside/i);
    expect(() =>
      layoutRectToPdfRect({ xMm: 150, yMm: 10, widthMm: 85.6, heightMm: 54 }, 'portrait'),
    ).toThrow(/outside/i);
    expect(() =>
      layoutRectToPdfRect({ xMm: 10, yMm: 260, widthMm: 85.6, heightMm: 54 }, 'portrait'),
    ).toThrow(/outside/i);
    expect(() =>
      layoutRectToPdfRect({ xMm: 10, yMm: 10, widthMm: 0, heightMm: 54 }, 'portrait'),
    ).toThrow(/invalid/i);
    expect(() =>
      layoutRectToPdfRect({ xMm: Number.NaN, yMm: 10, widthMm: 85.6, heightMm: 54 }, 'portrait'),
    ).toThrow(/invalid/i);
  });

  it('converts outer cut guide segments accurately to PDF points', () => {
    const layout = computeSheetLayout(CR80, {
      ...BASE_SETTINGS,
      orientation: 'portrait',
      copies: 2,
    });
    const guides = computeCutGuides(
      layout.pages[0],
      'portrait',
      CUT_GUIDE_TICK_MM,
      CUT_GUIDE_OFFSET_MM,
    );
    expect(guides.length).toBeGreaterThan(0);

    const firstSeg = layoutSegmentToPdfSegment(guides[0], 'portrait');
    expect(firstSeg.start.x).toBeCloseTo(mmToPoints(guides[0].x1Mm), 6);
    expect(firstSeg.start.y).toBeCloseTo(mmToPoints(297 - guides[0].y1Mm), 6);
    expect(firstSeg.end.x).toBeCloseTo(mmToPoints(guides[0].x2Mm), 6);
    expect(firstSeg.end.y).toBeCloseTo(mmToPoints(297 - guides[0].y2Mm), 6);
  });
});

describe('validateExportReadiness', () => {
  it('blocks empty or unfit layouts', () => {
    const impossible = computeSheetLayout({ widthMm: 300, heightMm: 300 }, BASE_SETTINGS);
    expect(
      validateExportReadiness({ layout: impossible, hasFront: true, hasBack: true }),
    ).toMatch(/invalid or empty/i);
  });

  it('blocks missing front or missing back images without duplicating sides', () => {
    const frontOnly = computeSheetLayout(CR80, { ...BASE_SETTINGS, arrangement: 'front-only' });
    const backOnly = computeSheetLayout(CR80, { ...BASE_SETTINGS, arrangement: 'back-only' });
    const duplex = computeSheetLayout(CR80, { ...BASE_SETTINGS, arrangement: 'front-back' });

    expect(validateExportReadiness({ layout: frontOnly, hasFront: false, hasBack: true })).toMatch(
      /front image is missing/i,
    );
    expect(validateExportReadiness({ layout: frontOnly, hasFront: true, hasBack: false })).toBeNull();

    expect(validateExportReadiness({ layout: backOnly, hasFront: true, hasBack: false })).toMatch(
      /back image is missing/i,
    );
    expect(validateExportReadiness({ layout: backOnly, hasFront: false, hasBack: true })).toBeNull();

    expect(validateExportReadiness({ layout: duplex, hasFront: true, hasBack: false })).toMatch(
      /back image is missing/i,
    );
    expect(validateExportReadiness({ layout: duplex, hasFront: false, hasBack: true })).toMatch(
      /front image is missing/i,
    );
    expect(validateExportReadiness({ layout: duplex, hasFront: true, hasBack: true })).toBeNull();
  });
});

describe('PNG export dimensions and safety limits', () => {
  it('returns exact A4 pixel sizes for 150, 300, and 600 DPI in both orientations', () => {
    expect(ALLOWED_EXPORT_DPIS).toEqual([150, 300, 600]);

    expect(getA4PixelDimensions('portrait', 150)).toEqual({ widthPx: 1240, heightPx: 1754 });
    expect(getA4PixelDimensions('portrait', 300)).toEqual({ widthPx: 2480, heightPx: 3508 });
    expect(getA4PixelDimensions('portrait', 600)).toEqual({ widthPx: 4961, heightPx: 7016 });

    expect(getA4PixelDimensions('landscape', 150)).toEqual({ widthPx: 1754, heightPx: 1240 });
    expect(getA4PixelDimensions('landscape', 300)).toEqual({ widthPx: 3508, heightPx: 2480 });
    expect(getA4PixelDimensions('landscape', 600)).toEqual({ widthPx: 7016, heightPx: 4961 });
  });

  it('rejects unsupported DPI values', () => {
    expect(isValidExportDpi(300)).toBe(true);
    expect(isValidExportDpi(200)).toBe(false);
    expect(isValidExportDpi(1200)).toBe(false);
    expect(() => getA4PixelDimensions('portrait', 200 as 300)).toThrow(/unsupported export dpi/i);
  });

  it('enforces canvas memory safety limits without silently downgrading DPI', () => {
    const p600 = getA4PixelDimensions('portrait', 600);
    expect(assessCanvasSafety(p600.widthPx, p600.heightPx, 8).safe).toBe(true);
    // Low-memory device (<= 2 GB) flags 600 DPI (~133 MB raw buffer).
    const lowMem = assessCanvasSafety(p600.widthPx, p600.heightPx, 2);
    expect(lowMem.safe).toBe(false);
    expect(lowMem.reason).toMatch(/limited memory/i);

    const oversized = assessCanvasSafety(
      CANVAS_SAFETY_LIMITS.maxWidthPx + 100,
      CANVAS_SAFETY_LIMITS.maxHeightPx,
    );
    expect(oversized.safe).toBe(false);
    expect(oversized.reason).toMatch(/exceeds safe browser canvas limits/i);

    expect(assessCanvasSafety(0, 1000).safe).toBe(false);
    expect(assessCanvasSafety(Number.NaN, 1000).safe).toBe(false);
  });
});

describe('Export filenames, copy, and source resolution checks', () => {
  it('generates clean sanitized PDF and PNG filenames', () => {
    expect(buildPdfFileName('front-only')).toBe('SmartPrintStudio_PVC_Front_A4.pdf');
    expect(buildPdfFileName('back-only')).toBe('SmartPrintStudio_PVC_Back_A4.pdf');
    expect(buildPdfFileName('front-back')).toBe('SmartPrintStudio_PVC_Duplex_A4.pdf');

    expect(buildPngFileName(1, 300, 'front')).toBe('SmartPrintStudio_PVC_Page_01_Front_300DPI.png');
    expect(buildPngFileName(12, 600, 'back')).toBe('SmartPrintStudio_PVC_Page_12_Back_600DPI.png');

    expect(sanitizeFileName('  my card/file:test?.pdf  ')).toBe('my_card_file_test_.pdf');
    expect(sanitizeFileName('   ')).toBe('smart-print-studio_export');
  });

  it('contains the required Actual Size / 100% print instruction', () => {
    expect(PRINT_HINTS[0]).toBe(
      'Print at Actual Size / 100%. Disable Fit to Page, Shrink to Printable Area, and automatic scaling.',
    );
  });

  it('flags insufficient source resolution against 150, 300, and 600 DPI targets', () => {
    // 1011 × 638 px ≈ 300 DPI for CR80 (85.6 × 54 mm)
    const at150 = assessResolution({
      sourceWidthPx: 1011,
      sourceHeightPx: 638,
      targetWidthMm: CR80.widthMm,
      targetHeightMm: CR80.heightMm,
      targetDpi: 150,
    });
    const at300 = assessResolution({
      sourceWidthPx: 1011,
      sourceHeightPx: 638,
      targetWidthMm: CR80.widthMm,
      targetHeightMm: CR80.heightMm,
      targetDpi: 300,
    });
    const at600 = assessResolution({
      sourceWidthPx: 1011,
      sourceHeightPx: 638,
      targetWidthMm: CR80.widthMm,
      targetHeightMm: CR80.heightMm,
      targetDpi: 600,
    });

    expect(at150.sufficient).toBe(true);
    expect(at300.sufficient).toBe(true);
    expect(at600.sufficient).toBe(false);
    expect(at600.message).toMatch(/effective/i);
  });
});
