import { describe, expect, it } from 'vitest';
import { cardPresets, getPresetById, validateCardDimensions } from '@/utils/pvc/cardPresets';
import { mmToPoints } from '@/utils/pvc/dimensionUtils';
import { getPdfPageSizePoints, PRINT_HINTS, printFileName } from '@/utils/pvc/pdfExport';

describe('cardPresets', () => {
  it('contains all 7 expected presets with valid CR80 dimensions', () => {
    expect(cardPresets.map((p) => p.id)).toEqual([
      'aadhaar',
      'voter-id',
      'pan',
      'driving-licence',
      'ayushman',
      'abha',
      'custom',
    ]);
    for (const preset of cardPresets) {
      expect(preset.dimensions.widthMm).toBe(85.6);
      expect(preset.dimensions.heightMm).toBe(54);
      expect(validateCardDimensions(preset.dimensions)).toBeNull();
    }
  });

  it('looks up presets by id and falls back to custom for unknown ids', () => {
    expect(getPresetById('aadhaar').name).toMatch(/aadhaar/i);
    expect(getPresetById('abha').name).toMatch(/abha/i);
    expect(getPresetById('non-existent').id).toBe('custom');
  });

  it('validates custom card dimensions', () => {
    expect(validateCardDimensions({ widthMm: 90, heightMm: 55 })).toBeNull();
    expect(validateCardDimensions({ widthMm: 0, heightMm: 54 })).toMatch(/positive finite/i);
    expect(validateCardDimensions({ widthMm: 85.6, heightMm: -2 })).toMatch(/positive finite/i);
    expect(validateCardDimensions({ widthMm: Number.NaN, heightMm: 54 })).toMatch(/positive finite/i);
    expect(validateCardDimensions({ widthMm: 85.6, heightMm: Number.POSITIVE_INFINITY })).toMatch(/positive finite/i);
  });
});

describe('pdfExport Node-safe helpers', () => {
  it('computes A4 portrait and landscape page dimensions in PDF points', () => {
    const portrait = getPdfPageSizePoints('portrait');
    const landscape = getPdfPageSizePoints('landscape');

    expect(portrait.widthPt).toBeCloseTo(mmToPoints(210), 6);
    expect(portrait.heightPt).toBeCloseTo(mmToPoints(297), 6);
    expect(landscape.widthPt).toBeCloseTo(mmToPoints(297), 6);
    expect(landscape.heightPt).toBeCloseTo(mmToPoints(210), 6);
    expect(landscape.widthPt).toBeGreaterThan(landscape.heightPt);
  });

  it('generates clean export filenames and includes print hints', () => {
    expect(printFileName('front', 'png')).toMatch(/^smart-print-studio_front_\d{4}-\d{2}-\d{2}\.png$/);
    expect(printFileName('print', 'pdf')).toMatch(/^smart-print-studio_print_\d{4}-\d{2}-\d{2}\.pdf$/);
    expect(PRINT_HINTS.length).toBeGreaterThan(0);
  });
});
