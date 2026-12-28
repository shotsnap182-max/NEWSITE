import { describe, expect, it } from 'vitest';
import {
  toMm,
  fromMm,
  formatLength,
  roundTo,
  mmToPx,
  mmToPoints,
  aspectRatio,
  describeAspectRatio,
} from '@/utils/pvc/dimensionUtils';
import { A4 } from '@/utils/pvc/printLayoutEngine';

describe('length conversion', () => {
  it('converts mm to cm and inches', () => {
    expect(toMm(10, 'cm')).toBe(100);
    expect(toMm(1, 'in')).toBeCloseTo(25.4, 10);
    expect(toMm(5, 'mm')).toBe(5);
  });

  it('converts back to the original unit', () => {
    expect(fromMm(100, 'cm')).toBeCloseTo(10, 10);
    expect(fromMm(25.4, 'in')).toBeCloseTo(1, 10);
    expect(fromMm(42, 'mm')).toBe(42);
  });

  it('round-trips values', () => {
    expect(fromMm(toMm(3.7, 'in'), 'in')).toBeCloseTo(3.7, 10);
    expect(fromMm(toMm(8.56, 'cm'), 'cm')).toBeCloseTo(8.56, 10);
  });

  it('formats lengths with rounding and unit suffix', () => {
    expect(roundTo(3.14159, 2)).toBe(3.14);
    expect(formatLength(85.6, 'mm')).toBe('85.6 mm');
    expect(formatLength(85.6, 'cm', 2)).toBe('8.56 cm');
    expect(formatLength(25.4, 'in', 2)).toBe('1 in');
  });
});

describe('millimetre to pixel conversion', () => {
  it('computes pixels = (mm / 25.4) × DPI', () => {
    expect(mmToPx(25.4, 300)).toBe(300);
    expect(mmToPx(50.8, 300)).toBe(600);
    expect(mmToPx(210, 300)).toBe(Math.round((210 / 25.4) * 300));
  });

  it('A4 page size in pixels at 300 DPI', () => {
    expect(mmToPx(A4.widthMm, 300)).toBe(2480);
    expect(mmToPx(A4.heightMm, 300)).toBe(3508);
  });

  it('always returns at least 1 pixel', () => {
    expect(mmToPx(0.001, 72)).toBe(1);
  });
});

describe('points conversion', () => {
  it('uses 72 points per inch', () => {
    expect(mmToPoints(25.4)).toBeCloseTo(72, 10);
    expect(mmToPoints(210)).toBeCloseTo((210 / 25.4) * 72, 10);
  });
});

describe('aspect ratio helpers', () => {
  it('computes ratios', () => {
    expect(aspectRatio(85.6, 54)).toBeCloseTo(1.585, 3);
  });

  it('returns NaN for zero, negative, or non-finite inputs', () => {
    expect(Number.isNaN(aspectRatio(85.6, 0))).toBe(true);
    expect(Number.isNaN(aspectRatio(0, 54))).toBe(true);
    expect(Number.isNaN(aspectRatio(-10, -5))).toBe(true);
    expect(Number.isNaN(aspectRatio(Number.NaN, 54))).toBe(true);
    expect(Number.isNaN(aspectRatio(85.6, Number.POSITIVE_INFINITY))).toBe(true);
  });

  it('describes ratios in both directions and rejects invalid dimensions', () => {
    expect(describeAspectRatio(105, 74)).toBe('1.42 : 1');
    expect(describeAspectRatio(74, 105)).toBe('1 : 1.42');
    expect(describeAspectRatio(0, 10)).toBe('—');
    expect(describeAspectRatio(-10, -5)).toBe('—');
    expect(describeAspectRatio(Number.NaN, 10)).toBe('—');
  });
});
