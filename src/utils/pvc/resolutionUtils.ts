import type { ResolutionAssessment } from '@/types/pvc';
import { MM_PER_INCH, roundTo } from './dimensionUtils';

/**
 * Compare the source pixel resolution with what the target print size
 * requires. Effective DPI is the lower of the horizontal and vertical
 * values, computed from the source pixels and the physical target size. A
 * DPI number written into image metadata cannot restore missing pixels —
 * insufficient sources are warned about, never silently upscaled.
 */
export function assessResolution(options: {
  sourceWidthPx: number;
  sourceHeightPx: number;
  targetWidthMm: number;
  targetHeightMm: number;
  targetDpi: number;
}): ResolutionAssessment {
  const { sourceWidthPx, sourceHeightPx, targetWidthMm, targetHeightMm, targetDpi } = options;

  const validSource =
    Number.isFinite(sourceWidthPx) &&
    Number.isFinite(sourceHeightPx) &&
    sourceWidthPx > 0 &&
    sourceHeightPx > 0;
  const validTarget =
    Number.isFinite(targetWidthMm) &&
    Number.isFinite(targetHeightMm) &&
    Number.isFinite(targetDpi) &&
    targetWidthMm > 0 &&
    targetHeightMm > 0 &&
    targetDpi > 0;

  if (!validSource || !validTarget) {
    return {
      sourceWidthPx: Number.isFinite(sourceWidthPx) && sourceWidthPx > 0 ? sourceWidthPx : 0,
      sourceHeightPx: Number.isFinite(sourceHeightPx) && sourceHeightPx > 0 ? sourceHeightPx : 0,
      requiredWidthPx: validTarget ? Math.round((targetWidthMm / MM_PER_INCH) * targetDpi) : 0,
      requiredHeightPx: validTarget ? Math.round((targetHeightMm / MM_PER_INCH) * targetDpi) : 0,
      effectiveDpi: 0,
      sufficient: false,
      message: 'Invalid image dimensions, target print size, or target DPI. Positive finite values are required.',
    };
  }

  const requiredWidthPx = Math.round((targetWidthMm / MM_PER_INCH) * targetDpi);
  const requiredHeightPx = Math.round((targetHeightMm / MM_PER_INCH) * targetDpi);

  const horizontalDpi = sourceWidthPx / (targetWidthMm / MM_PER_INCH);
  const verticalDpi = sourceHeightPx / (targetHeightMm / MM_PER_INCH);
  const effectiveDpi = Math.round(Math.min(horizontalDpi, verticalDpi));

  const widthOk = sourceWidthPx >= requiredWidthPx;
  const heightOk = sourceHeightPx >= requiredHeightPx;
  const sufficient = widthOk && heightOk;

  let message: string | null = null;
  if (sufficient) {
    message = `Source resolution is sufficient for ${targetDpi} DPI at this print size.`;
  } else {
    const lacking = !widthOk && !heightOk ? 'both dimensions' : widthOk ? 'height' : 'width';
    message =
      `This image is ${sourceWidthPx} × ${sourceHeightPx} px. Printing at ${targetDpi} DPI for ` +
      `${roundTo(targetWidthMm, 1)} × ${roundTo(targetHeightMm, 1)} mm needs about ${requiredWidthPx} × ${requiredHeightPx} px ` +
      `(effective ≈ ${effectiveDpi} DPI; ${lacking} fall short). The image will be enlarged to fit the layout, ` +
      `which softens fine detail — a higher-resolution scan or original file will give a sharper print.`;
  }

  return {
    sourceWidthPx,
    sourceHeightPx,
    requiredWidthPx,
    requiredHeightPx,
    effectiveDpi,
    sufficient,
    message,
  };
}
