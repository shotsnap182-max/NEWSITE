import type { Adjustments, CropRect, Transform } from '@/types/pvc';

export const DEFAULT_ADJUSTMENTS: Adjustments = { brightness: 100, contrast: 100, sharpness: 0 };

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Compute oriented pixel dimensions after applying a 90° multiple rotation. */
export function getOrientedDimensions(
  sourceWidth: number,
  sourceHeight: number,
  rotation: Transform['rotation'],
): { width: number; height: number } {
  const swap = rotation === 90 || rotation === 270;
  return {
    width: swap ? sourceHeight : sourceWidth,
    height: swap ? sourceWidth : sourceHeight,
  };
}

/**
 * Resolve a normalised crop rectangle (0–1) to integer pixel bounds inside
 * the oriented image. Rejects non-finite, zero-sized, negative-sized, or
 * non-overlapping crops, and clamps overhanging edges so x + width <= orientedW
 * and y + height <= orientedH.
 */
export function resolveCropRegion(
  crop: CropRect | null,
  orientedW: number,
  orientedH: number,
): PixelRect | null {
  if (!Number.isFinite(orientedW) || !Number.isFinite(orientedH)) return null;
  const maxW = Math.floor(orientedW);
  const maxH = Math.floor(orientedH);
  if (maxW < 1 || maxH < 1) return null;

  if (!crop) {
    return { x: 0, y: 0, width: maxW, height: maxH };
  }

  if (
    !Number.isFinite(crop.x) ||
    !Number.isFinite(crop.y) ||
    !Number.isFinite(crop.width) ||
    !Number.isFinite(crop.height) ||
    crop.width <= 0 ||
    crop.height <= 0
  ) {
    return null;
  }

  // Clamp edges before converting to pixels so negative origins clip the
  // overhanging portion instead of shifting the crop rectangle.
  const normLeft = clamp01(crop.x);
  const normTop = clamp01(crop.y);
  const normRight = clamp01(crop.x + crop.width);
  const normBottom = clamp01(crop.y + crop.height);
  if (normRight <= normLeft || normBottom <= normTop) return null;

  const x = Math.min(maxW - 1, Math.max(0, Math.round(normLeft * maxW)));
  const y = Math.min(maxH - 1, Math.max(0, Math.round(normTop * maxH)));
  const right = Math.min(maxW, Math.max(x, Math.round(normRight * maxW)));
  const bottom = Math.min(maxH, Math.max(y, Math.round(normBottom * maxH)));
  const width = right - x;
  const height = bottom - y;
  if (width < 1 || height < 1) return null;

  return { x, y, width, height };
}

/**
 * Renders source pixels through the current edit state (transform, crop,
 * adjustments) onto a canvas at the crop's native pixel size. No DPI or
 * target-size logic here — callers decide the output resolution. Returns
 * null when the source or crop is too small or invalid to draw.
 */
export function renderEditedCanvas(options: {
  source: HTMLImageElement | null;
  transform: Transform;
  adjustments: Adjustments;
  crop: CropRect | null;
}): HTMLCanvasElement | null {
  const { source, transform, adjustments, crop } = options;
  if (!source || !source.naturalWidth) return null;

  const srcW = source.naturalWidth;
  const srcH = source.naturalHeight;

  // 1. Apply rotation/flip by drawing the full source into an oriented canvas.
  const { width: orientedW, height: orientedH } = getOrientedDimensions(srcW, srcH, transform.rotation);

  const oriented = document.createElement('canvas');
  oriented.width = orientedW;
  oriented.height = orientedH;
  const octx = oriented.getContext('2d');
  if (!octx) return null;

  octx.save();
  octx.translate(orientedW / 2, orientedH / 2);
  octx.rotate((transform.rotation * Math.PI) / 180);
  octx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);
  octx.drawImage(source, -srcW / 2, -srcH / 2, srcW, srcH);
  octx.restore();

  // 2. Resolve and clamp the crop rectangle in oriented-image pixels.
  const region = resolveCropRegion(crop, orientedW, orientedH);
  if (!region) return null;

  // 3. Draw the crop, then apply pixel-level adjustments in place.
  const out = document.createElement('canvas');
  out.width = region.width;
  out.height = region.height;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(
    oriented,
    region.x,
    region.y,
    region.width,
    region.height,
    0,
    0,
    region.width,
    region.height,
  );

  const needsPixels = adjustments.brightness !== 100 || adjustments.contrast !== 100 || adjustments.sharpness > 0;
  if (needsPixels) {
    const imageData = ctx.getImageData(0, 0, region.width, region.height);
    applyBrightnessContrast(imageData, adjustments.brightness, adjustments.contrast);
    if (adjustments.sharpness > 0) applySharpness(imageData, region.width, region.height, adjustments.sharpness);
    ctx.putImageData(imageData, 0, 0);
  }

  return out;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function applyBrightnessContrast(imageData: ImageData, brightness: number, contrast: number): void {
  // Normalise around unity: 100% => factor 1.
  const b = brightness / 100;
  const c = contrast / 100;
  // Contrast pivot at 127.5 keeps mid-grey fixed; combine as one LUT.
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i += 1) {
    const v = (i * b - 127.5) * c + 127.5;
    lut[i] = Math.max(0, Math.min(255, Math.round(v)));
  }
  const { data } = imageData;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = lut[data[i]];
    data[i + 1] = lut[data[i + 1]];
    data[i + 2] = lut[data[i + 2]];
  }
}

function applySharpness(imageData: ImageData, width: number, height: number, amount: number): void {
  // 3×3 unsharp mask; amount 0–100 maps to a blend factor of 0–1.
  const blend = Math.min(1, Math.max(0, amount)) / 100;
  if (blend === 0 || width < 3 || height < 3) return;

  const src = new Uint8ClampedArray(imageData.data);
  const { data } = imageData;
  const centerIdx = (y: number, x: number) => (y * width + x) * 4;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      for (let ch = 0; ch < 3; ch += 1) {
        const c = src[centerIdx(y, x) + ch];
        // Laplacian kernel detects edges; add scaled detail back to the centre.
        const lap =
          4 * c -
          src[centerIdx(y - 1, x) + ch] -
          src[centerIdx(y + 1, x) + ch] -
          src[centerIdx(y, x - 1) + ch] -
          src[centerIdx(y, x + 1) + ch];
        data[centerIdx(y, x) + ch] = c + lap * blend;
      }
    }
  }
}

export async function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))),
      type,
      quality,
    );
  });
}

/** Only natural image elements decode in jsdom — used by tests. */
export function isDrawableSource(source: HTMLImageElement): boolean {
  return source instanceof HTMLImageElement && source.naturalWidth > 0;
}
