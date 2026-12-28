import { describe, expect, it } from 'vitest';
import { toMm, fromMm, mmToPx, mmToPoints, aspectRatio, describeAspectRatio } from '@/utils/pvc/dimensionUtils';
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

  it('describes ratios in both directions', () => {
    expect(describeAspectRatio(105, 74)).toBe('1.42 : 1');
    expect(describeAspectRatio(74, 105)).toBe('1 : 1.42');
    expect(describeAspectRatio(0, 10)).toBe('—');
  });
});
