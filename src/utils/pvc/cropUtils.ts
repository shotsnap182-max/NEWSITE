import type { CardDimensions, CropRect, FitMode } from '@/types/pvc';

export const FULL_CROP: CropRect = { x: 0, y: 0, width: 1, height: 1 };

/** Fit modes computed as normalised rectangles over the oriented image. */
export function computeFitCrop(
  mode: FitMode,
  imageRatio: number,
  cardRatio: number,
  previousCrop?: CropRect | null,
): CropRect {
  if (mode === 'manual') {
    return previousCrop ?? FULL_CROP;
  }

  if (imageRatio <= 0 || cardRatio <= 0 || !Number.isFinite(imageRatio) || !Number.isFinite(cardRatio)) {
    return FULL_CROP;
  }

  if (mode === 'cover') {
    // Crop to fill: the card ratio wins, image is cropped on its longer axis.
    if (imageRatio > cardRatio) {
      const width = cardRatio / imageRatio;
      return { x: (1 - width) / 2, y: 0, width, height: 1 };
    }
    const height = imageRatio / cardRatio;
    return { x: 0, y: (1 - height) / 2, width: 1, height };
  }

  // contain: keep the whole image; letterboxing is decided at layout time.
  return FULL_CROP;
}

/** Pixel size of the placed image inside a card area (contain = letterbox, cover = fill). */
export function computePlacedSize(
  mode: FitMode,
  imageRatio: number,
  card: CardDimensions,
): { widthMm: number; heightMm: number; offsetXMm: number; offsetYMm: number } {
  if (mode === 'cover') {
    return { widthMm: card.widthMm, heightMm: card.heightMm, offsetXMm: 0, offsetYMm: 0 };
  }

  // contain: fit the whole image inside the card, centred, never distorted.
  if (!Number.isFinite(imageRatio) || imageRatio <= 0 || card.widthMm <= 0 || card.heightMm <= 0) {
    return { widthMm: 0, heightMm: 0, offsetXMm: 0, offsetYMm: 0 };
  }

  const widthMm = Math.min(card.widthMm, card.heightMm * imageRatio);
  const heightMm = widthMm / imageRatio;

  return {
    widthMm,
    heightMm,
    offsetXMm: (card.widthMm - widthMm) / 2,
    offsetYMm: (card.heightMm - heightMm) / 2,
  };
}

export function cropsEqual(a: CropRect | null, b: CropRect | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}
