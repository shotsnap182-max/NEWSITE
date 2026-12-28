import { describe, expect, it } from 'vitest';
import { computeFitCrop, computePlacedSize } from '@/utils/pvc/cropUtils';
import type { CardDimensions } from '@/types/pvc';

const CR80: CardDimensions = { widthMm: 85.6, heightMm: 54 };

describe('computePlacedSize — contain mode', () => {
  it('square image fits by height and is centred', () => {
    const placed = computePlacedSize('contain', 1, CR80);
    expect(placed.heightMm).toBeCloseTo(54, 6);
    expect(placed.widthMm).toBeCloseTo(54, 6);
    expect(placed.offsetXMm).toBeCloseTo((85.6 - 54) / 2, 6);
    expect(placed.offsetYMm).toBeCloseTo(0, 6);
  });

  it('wider image fits by width and is centred vertically', () => {
    // 2:1 landscape image
    const placed = computePlacedSize('contain', 2, CR80);
    expect(placed.widthMm).toBeCloseTo(85.6, 6);
    expect(placed.heightMm).toBeCloseTo(42.8, 6);
    expect(placed.offsetXMm).toBeCloseTo(0, 6);
    expect(placed.offsetYMm).toBeCloseTo((54 - 42.8) / 2, 6);
  });

  it('taller image fits by height and is centred horizontally', () => {
    // 1:2 portrait image
    const placed = computePlacedSize('contain', 0.5, CR80);
    expect(placed.heightMm).toBeCloseTo(54, 6);
    expect(placed.widthMm).toBeCloseTo(27, 6);
    expect(placed.offsetXMm).toBeCloseTo((85.6 - 27) / 2, 6);
    expect(placed.offsetYMm).toBeCloseTo(0, 6);
  });

  it('exact matching aspect ratio fills the card exactly', () => {
    const ratio = 85.6 / 54;
    const placed = computePlacedSize('contain', ratio, CR80);
    expect(placed.widthMm).toBeCloseTo(85.6, 6);
    expect(placed.heightMm).toBeCloseTo(54, 6);
    expect(placed.offsetXMm).toBeCloseTo(0, 6);
    expect(placed.offsetYMm).toBeCloseTo(0, 6);
  });

  it('never exceeds the card boundary', () => {
    for (const ratio of [0.2, 0.5, 0.9, 1, 1.2, 1.585, 2.5, 5]) {
      const placed = computePlacedSize('contain', ratio, CR80);
      expect(placed.widthMm).toBeLessThanOrEqual(CR80.widthMm + 1e-9);
      expect(placed.heightMm).toBeLessThanOrEqual(CR80.heightMm + 1e-9);
    }
  });

  it('never distorts the image', () => {
    for (const ratio of [0.3, 1, 1.585, 3]) {
      const placed = computePlacedSize('contain', ratio, CR80);
      expect(placed.widthMm / placed.heightMm).toBeCloseTo(ratio, 6);
    }
  });

  it('handles invalid aspect ratios without throwing', () => {
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const placed = computePlacedSize('contain', bad, CR80);
      expect(placed.widthMm).toBe(0);
      expect(placed.heightMm).toBe(0);
    }
  });
});

describe('computePlacedSize — cover mode', () => {
  it('always fills the whole card', () => {
    const placed = computePlacedSize('cover', 2, CR80);
    expect(placed.widthMm).toBe(CR80.widthMm);
    expect(placed.heightMm).toBe(CR80.heightMm);
  });
});

describe('computeFitCrop', () => {
  it('cover crops a wider image horizontally, centred', () => {
    const crop = computeFitCrop('cover', 2, 85.6 / 54);
    expect(crop.width).toBeCloseTo((85.6 / 54) / 2, 6);
    expect(crop.height).toBe(1);
    expect(crop.x).toBeCloseTo((1 - crop.width) / 2, 6);
  });

  it('cover crops a taller image vertically, centred', () => {
    const crop = computeFitCrop('cover', 0.5, 85.6 / 54);
    expect(crop.height).toBeCloseTo(0.5 / (85.6 / 54), 6);
    expect(crop.width).toBe(1);
  });

  it('contain keeps the full image', () => {
    const crop = computeFitCrop('contain', 2, 85.6 / 54);
    expect(crop).toEqual({ x: 0, y: 0, width: 1, height: 1 });
  });

  it('manual keeps the previous crop', () => {
    const previous = { x: 0.1, y: 0.1, width: 0.5, height: 0.5 };
    expect(computeFitCrop('manual', 2, 2, previous)).toEqual(previous);
    expect(computeFitCrop('manual', 2, 2, null)).toEqual({ x: 0, y: 0, width: 1, height: 1 });
  });
});
