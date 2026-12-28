import { describe, expect, it } from 'vitest';
import { getOrientedDimensions, resolveCropRegion } from '@/utils/pvc/imageProcessing';

describe('getOrientedDimensions', () => {
  it('keeps dimensions for 0 and 180 degree rotations', () => {
    expect(getOrientedDimensions(1000, 600, 0)).toEqual({ width: 1000, height: 600 });
    expect(getOrientedDimensions(1000, 600, 180)).toEqual({ width: 1000, height: 600 });
  });

  it('swaps dimensions for 90 and 270 degree rotations', () => {
    expect(getOrientedDimensions(1000, 600, 90)).toEqual({ width: 600, height: 1000 });
    expect(getOrientedDimensions(1000, 600, 270)).toEqual({ width: 600, height: 1000 });
  });
});

describe('resolveCropRegion', () => {
  it('returns the full oriented bounds when crop is null', () => {
    expect(resolveCropRegion(null, 800, 500)).toEqual({ x: 0, y: 0, width: 800, height: 500 });
  });

  it('clamps crops extending beyond the right edge', () => {
    const region = resolveCropRegion({ x: 0.8, y: 0.1, width: 0.5, height: 0.4 }, 1000, 500);
    expect(region).toEqual({ x: 800, y: 50, width: 200, height: 200 });
    expect(region!.x + region!.width).toBeLessThanOrEqual(1000);
  });

  it('clamps crops extending beyond the bottom edge', () => {
    const region = resolveCropRegion({ x: 0.1, y: 0.75, width: 0.5, height: 0.6 }, 1000, 400);
    expect(region).toEqual({ x: 100, y: 300, width: 500, height: 100 });
    expect(region!.y + region!.height).toBeLessThanOrEqual(400);
  });

  it('clips negative crop coordinates to the valid origin without shifting right/down', () => {
    const region = resolveCropRegion({ x: -0.2, y: -0.1, width: 0.5, height: 0.4 }, 1000, 500);
    expect(region).toEqual({ x: 0, y: 0, width: 300, height: 150 });
  });

  it('rejects crops completely outside the image', () => {
    expect(resolveCropRegion({ x: -0.6, y: 0, width: 0.4, height: 1 }, 1000, 500)).toBeNull();
    expect(resolveCropRegion({ x: 1.1, y: 0, width: 0.4, height: 1 }, 1000, 500)).toBeNull();
    expect(resolveCropRegion({ x: 0, y: 1.0, width: 1, height: 0.5 }, 1000, 500)).toBeNull();
  });

  it('rejects zero-sized and negative-sized crops', () => {
    expect(resolveCropRegion({ x: 0.2, y: 0.2, width: 0, height: 0.5 }, 1000, 500)).toBeNull();
    expect(resolveCropRegion({ x: 0.2, y: 0.2, width: 0.5, height: 0 }, 1000, 500)).toBeNull();
    expect(resolveCropRegion({ x: 0.2, y: 0.2, width: -0.3, height: 0.5 }, 1000, 500)).toBeNull();
    expect(resolveCropRegion({ x: 0.2, y: 0.2, width: 0.3, height: -0.2 }, 1000, 500)).toBeNull();
  });

  it('rejects non-finite crop values and invalid oriented dimensions', () => {
    expect(resolveCropRegion({ x: Number.NaN, y: 0, width: 1, height: 1 }, 1000, 500)).toBeNull();
    expect(resolveCropRegion({ x: 0, y: Number.POSITIVE_INFINITY, width: 1, height: 1 }, 1000, 500)).toBeNull();
    expect(resolveCropRegion({ x: 0, y: 0, width: Number.POSITIVE_INFINITY, height: 1 }, 1000, 500)).toBeNull();
    expect(resolveCropRegion({ x: 0, y: 0, width: 1, height: Number.NEGATIVE_INFINITY }, 1000, 500)).toBeNull();
    expect(resolveCropRegion({ x: 0, y: 0, width: 1, height: 1 }, 0, 500)).toBeNull();
    expect(resolveCropRegion({ x: 0, y: 0, width: 1, height: 1 }, Number.NaN, 500)).toBeNull();
  });

  it('enforces valid crop boundaries on rotated image dimensions', () => {
    const rotated = getOrientedDimensions(1200, 800, 90);
    expect(rotated).toEqual({ width: 800, height: 1200 });
    const region = resolveCropRegion({ x: 0.5, y: 0.75, width: 0.8, height: 0.5 }, rotated.width, rotated.height);
    expect(region).toEqual({ x: 400, y: 900, width: 400, height: 300 });
    expect(region!.x + region!.width).toBeLessThanOrEqual(rotated.width);
    expect(region!.y + region!.height).toBeLessThanOrEqual(rotated.height);
  });
});
